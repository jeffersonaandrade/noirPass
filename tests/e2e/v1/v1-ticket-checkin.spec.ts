import { test, expect, type Page } from '@playwright/test'
import { apiLogin, createApprovedEventWithFreeTicket } from '../helpers/marketplace'
import { assertAppIsVelvetPass, skipUnlessSupabase } from '../helpers/env'

test.beforeAll(async ({ request }) => {
  await assertAppIsVelvetPass(request)
})

async function emitFreeTicket(page: Page, clientToken: string, eventId: string, ticketTypeId: string) {
  const orderResp = await page.request.post('/api/orders', {
    headers: { Authorization: `Bearer ${clientToken}` },
    data: { event_id: eventId, items: [{ ticket_type_id: ticketTypeId, quantity: 1 }] },
  })
  if (!orderResp.ok()) throw new Error(`order failed: ${await orderResp.text()}`)
  const order = await orderResp.json()

  const confirmResp = await page.request.post(`/api/orders/${order.id}/confirm-free`, {
    headers: { Authorization: `Bearer ${clientToken}` },
  })
  if (!confirmResp.ok()) throw new Error(`confirm failed: ${await confirmResp.text()}`)
  const body = await confirmResp.json()
  return body.tickets[0].code as string
}

test.describe('V1 Check-in — ticket real', () => {
  test.beforeEach(async ({ request }) => {
    await skipUnlessSupabase(request)
  })

  test('check-in válido → duplicado bloqueado → código inválido amigável', async ({ page }) => {
    const { token: producerToken } = await apiLogin(page, 'producer')
    const { token: adminToken } = await apiLogin(page, 'admin')
    const { token: clientToken } = await apiLogin(page, 'client')

    const { eventId, ticketTypeId } = await createApprovedEventWithFreeTicket(
      page,
      producerToken,
      adminToken
    )
    const ticketCode = await emitFreeTicket(page, clientToken, eventId, ticketTypeId)

    // 1. Check-in válido pelo produtor dono
    const checkinResp = await page.request.post(`/api/events/${eventId}/checkin`, {
      headers: { Authorization: `Bearer ${producerToken}` },
      data: { ticket_code: ticketCode, method: 'manual' },
    })
    expect(checkinResp.ok(), await checkinResp.text()).toBeTruthy()
    const checkinBody = await checkinResp.json()
    expect(checkinBody.message).toMatch(/sucesso/i)

    // 2. Check-in duplicado é bloqueado com mensagem amigável (sem 500)
    const dupResp = await page.request.post(`/api/events/${eventId}/checkin`, {
      headers: { Authorization: `Bearer ${producerToken}` },
      data: { ticket_code: ticketCode, method: 'manual' },
    })
    expect(dupResp.status()).toBe(404)
    const dupBody = await dupResp.json()
    expect(dupBody.error).toMatch(/inválido ou já utilizado/i)

    // 3. Código inexistente → 404 amigável
    const invalidResp = await page.request.post(`/api/events/${eventId}/checkin`, {
      headers: { Authorization: `Bearer ${producerToken}` },
      data: { ticket_code: 'CODIGO-QUE-NAO-EXISTE', method: 'manual' },
    })
    expect(invalidResp.status()).toBe(404)
    expect((await invalidResp.json()).error).toMatch(/inválido ou já utilizado/i)

    // 4. Sem ticket_code → 400
    const missingResp = await page.request.post(`/api/events/${eventId}/checkin`, {
      headers: { Authorization: `Bearer ${producerToken}` },
      data: { method: 'manual' },
    })
    expect(missingResp.status()).toBe(400)
  })

  test('CLIENT não faz check-in (403) e anônimo recebe 401', async ({ page }) => {
    const { token: producerToken } = await apiLogin(page, 'producer')
    const { token: adminToken } = await apiLogin(page, 'admin')
    const { token: clientToken } = await apiLogin(page, 'client')

    const { eventId, ticketTypeId } = await createApprovedEventWithFreeTicket(
      page,
      producerToken,
      adminToken
    )
    const ticketCode = await emitFreeTicket(page, clientToken, eventId, ticketTypeId)

    const clientCheckin = await page.request.post(`/api/events/${eventId}/checkin`, {
      headers: { Authorization: `Bearer ${clientToken}` },
      data: { ticket_code: ticketCode, method: 'manual' },
    })
    expect(clientCheckin.status()).toBe(403)

    const anonCheckin = await page.request.post(`/api/events/${eventId}/checkin`, {
      data: { ticket_code: ticketCode, method: 'manual' },
    })
    expect(anonCheckin.status()).toBe(401)

    // ticket continua válido após as tentativas negadas
    const adminCheckin = await page.request.post(`/api/events/${eventId}/checkin`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { ticket_code: ticketCode, method: 'manual' },
    })
    expect(adminCheckin.ok(), 'admin deve conseguir o primeiro check-in real').toBeTruthy()
  })
})
