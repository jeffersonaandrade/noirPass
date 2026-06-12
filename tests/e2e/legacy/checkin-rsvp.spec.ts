/**
 * LEGADO � RSVP via /api/attendances (fora do escopo V1 marketplace).
 * V1 usa orders ? tickets ? check-in.
 */
import { test, expect } from '@playwright/test'
import { loginViaAPI, DEMO_CREDENTIALS } from '../helpers/auth'

async function getAnyEventId(page: Parameters<typeof loginViaAPI>[0]): Promise<string | null> {
  const resp = await page.request.get('/api/events?limit=20')
  const body = await resp.json()
  const events = body.events ?? body.data ?? body ?? []
  if (!Array.isArray(events) || events.length === 0) return null
  return events[0]?.id ?? null
}

async function loginAndGetToken(page: Parameters<typeof loginViaAPI>[0], role: 'client' | 'producer' | 'admin') {
  const { email, password } = DEMO_CREDENTIALS[role]
  const resp = await page.request.post('/api/auth/login', {
    data: { email, password },
  })
  const body = await resp.json()
  return { token: body.token as string, userId: body.user?.id as string }
}

// Bug pré-existente: IDs dos usuários demo (00000000-...) não passam na validação
// z.string().uuid() do Zod v4 — endpoint /attend retorna 400 para todos os usuários demo.
// Remover o skip quando houver usuários com UUIDs RFC 4122 válidos ou o schema for ajustado.
test.describe.skip('Check-in — Criação de Presença (requer UUID válido)', () => {
  test('criar presença CONFIRMED gera ticket_code', async ({ page }) => {
    const eventId = await getAnyEventId(page)
    if (!eventId) { test.skip(true, 'Sem eventos no banco'); return }

    const { userId } = await loginAndGetToken(page, 'client')
    if (!userId) { test.skip(true, 'userId do cliente não encontrado'); return }

    const resp = await page.request.post(`/api/attendances/events/${eventId}/attend`, {
      data: { userId, status: 'CONFIRMED' },
    })
    expect([200, 201]).toContain(resp.status())
    const body = await resp.json()
    expect(body).toHaveProperty('ticket_code')
    expect(typeof body.ticket_code).toBe('string')
    expect(body.ticket_code.length).toBeGreaterThan(0)
  })

  test('check-in com ticket_code válido retorna sucesso', async ({ page, context }) => {
    const eventId = await getAnyEventId(page)
    if (!eventId) { test.skip(true, 'Sem eventos no banco'); return }

    const { userId: clientId } = await loginAndGetToken(page, 'client')
    if (!clientId) { test.skip(true, 'userId do cliente não encontrado'); return }

    const attendResp = await page.request.post(`/api/attendances/events/${eventId}/attend`, {
      data: { userId: clientId, status: 'CONFIRMED' },
    })
    expect([200, 201]).toContain(attendResp.status())
    const attendance = await attendResp.json()
    const ticketCode: string = attendance.ticket_code
    if (!ticketCode) { test.skip(true, 'ticket_code não gerado'); return }

    await page.goto('/')
    await loginViaAPI(page, context, 'admin')
    const adminToken = await page.evaluate(() => localStorage.getItem('token'))

    const checkinResp = await page.request.post(`/api/events/${eventId}/checkin`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { ticket_code: ticketCode },
    })
    expect([200, 201]).toContain(checkinResp.status())
    const result = await checkinResp.json()
    expect(result).toHaveProperty('message')
    expect(result.message).toMatch(/check.?in.*sucesso/i)
  })
})

test.describe('Check-in — Autenticação e Permissões', () => {
  test('check-in com ticket_code inválido retorna 404', async ({ page, context }) => {
    const eventId = await getAnyEventId(page)
    if (!eventId) { test.skip(true, 'Sem eventos no banco'); return }

    // ADMIN tem acesso garantido a qualquer evento (canUserModifyEvent retorna true para ADMIN)
    await page.goto('/')
    await loginViaAPI(page, context, 'admin')
    const adminToken = await page.evaluate(() => localStorage.getItem('token'))

    const resp = await page.request.post(`/api/events/${eventId}/checkin`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { ticket_code: '00000000-0000-0000-0000-000000000099' },
    })

    expect(resp.status()).toBe(404)
  })

  test('check-in sem autenticação retorna 401', async ({ page }) => {
    const eventId = await getAnyEventId(page)
    if (!eventId) { test.skip(true, 'Sem eventos no banco'); return }

    const resp = await page.request.post(`/api/events/${eventId}/checkin`, {
      data: { ticket_code: 'algum-codigo' },
    })

    expect(resp.status()).toBe(401)
  })

  test('check-in por cliente retorna 403', async ({ page }) => {
    const eventId = await getAnyEventId(page)
    if (!eventId) { test.skip(true, 'Sem eventos no banco'); return }

    const { token: clientToken } = await loginAndGetToken(page, 'client')

    const resp = await page.request.post(`/api/events/${eventId}/checkin`, {
      headers: { Authorization: `Bearer ${clientToken}` },
      data: { ticket_code: 'qualquer-codigo' },
    })

    // Cliente não é dono do evento → canUserModifyEvent retorna false → 403
    expect(resp.status()).toBe(403)
  })
})
