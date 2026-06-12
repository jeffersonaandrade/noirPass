import { test, expect } from '@playwright/test'
import { apiLogin, createApprovedEventWithFreeTicket } from '../helpers/marketplace'
import { loginViaAPI } from '../helpers/auth'
import { assertAppIsVelvetPass, skipUnlessSupabase } from '../helpers/env'
import { jwtSecretAvailable, signTestToken, JWT_DEP_MSG } from '../helpers/tokens'

test.beforeAll(async ({ request }) => {
  await assertAppIsVelvetPass(request)
})

// ─── Estrutura das páginas operacionais (não depende de banco) ───────────────

test.describe('V1 Produtor — páginas operacionais renderizam', () => {
  test.skip(!jwtSecretAvailable(), JWT_DEP_MSG)

  test.beforeEach(async ({ page, baseURL }) => {
    const token = await signTestToken('PRODUCER')
    await page.context().addCookies([
      { name: 'token', value: token, url: baseURL ?? 'http://localhost:3000' },
    ])
    await page.addInitScript(
      ([t]) => {
        localStorage.setItem('token', t)
        localStorage.setItem(
          'user',
          JSON.stringify({
            id: '00000000-0000-4000-8000-000000000aa1',
            name: '[E2E] Producer',
            email: 'e2e-producer@test.local',
            role: 'PRODUCER',
          })
        )
      },
      [token]
    )
  })

  test('/producer/checkin renderiza heading e não trava em loading', async ({ page }) => {
    await page.goto('/producer/checkin')
    await expect(page.getByRole('heading', { name: 'Check-in' })).toBeVisible({ timeout: 10_000 })
  })

  test('/producer, /producer/sales e /producer/participants respondem 200 com nav operacional', async ({ page }) => {
    for (const route of ['/producer', '/producer/sales', '/producer/participants']) {
      const resp = await page.goto(route)
      expect(resp?.status(), `${route} deve responder 200`).toBe(200)
      await expect(page.getByText(/Vendas|Participantes|Eventos/i).first()).toBeVisible({ timeout: 10_000 })
    }
  })
})

// ─── Operação com dados reais (requer Supabase) ──────────────────────────────

test.describe('V1 Produtor — operação com dados reais', () => {
  test.beforeEach(async ({ request }) => {
    await skipUnlessSupabase(request)
  })

  test('hub do evento, lotes, vendas e participantes refletem o evento criado', async ({ page, context }) => {
    const { token: producerToken, user: producer } = await apiLogin(page, 'producer')
    const { token: adminToken } = await apiLogin(page, 'admin')
    const { token: clientToken } = await apiLogin(page, 'client')

    const { eventId, ticketTypeId } = await createApprovedEventWithFreeTicket(
      page,
      producerToken,
      adminToken
    )

    // emite um ticket para gerar venda/participante
    const orderResp = await page.request.post('/api/orders', {
      headers: { Authorization: `Bearer ${clientToken}` },
      data: { event_id: eventId, items: [{ ticket_type_id: ticketTypeId, quantity: 1 }] },
    })
    expect(orderResp.ok(), await orderResp.text()).toBeTruthy()
    const order = await orderResp.json()
    const confirmResp = await page.request.post(`/api/orders/${order.id}/confirm-free`, {
      headers: { Authorization: `Bearer ${clientToken}` },
    })
    expect(confirmResp.ok(), await confirmResp.text()).toBeTruthy()

    // APIs operacionais do produtor
    const salesResp = await page.request.get(`/api/producer/sales?event_id=${eventId}`, {
      headers: { Authorization: `Bearer ${producerToken}` },
    })
    expect(salesResp.ok(), await salesResp.text()).toBeTruthy()
    const sales = await salesResp.json()
    expect(sales.summary.tickets_issued).toBeGreaterThanOrEqual(1)
    expect(sales.summary.paid_orders).toBeGreaterThanOrEqual(1)

    const participantsResp = await page.request.get(`/api/producer/participants?event_id=${eventId}`, {
      headers: { Authorization: `Bearer ${producerToken}` },
    })
    expect(participantsResp.ok(), await participantsResp.text()).toBeTruthy()
    const participants = await participantsResp.json()
    expect(participants.summary.total_tickets).toBeGreaterThanOrEqual(1)

    // vendas por evento (rota do dono)
    const eventSales = await page.request.get(`/api/events/${eventId}/sales`, {
      headers: { Authorization: `Bearer ${producerToken}` },
    })
    expect(eventSales.ok()).toBeTruthy()
    expect((await eventSales.json()).summary.tickets_issued).toBeGreaterThanOrEqual(1)

    // UI: hub do evento e gestão de lotes
    await loginViaAPI(page, context, 'producer')
    expect(producer.role).toBe('PRODUCER')

    await page.goto(`/producer/events/${eventId}`, { waitUntil: 'domcontentloaded' })
    await expect(page.getByText(/\[E2E\] Grátis/).first()).toBeVisible({ timeout: 10_000 })

    await page.goto(`/producer/events/${eventId}/lots`, { waitUntil: 'domcontentloaded' })
    // O nome do lote é renderizado como valor de um input editável, não como texto
    await expect(page.getByRole('article').first().getByRole('textbox').first()).toHaveValue(
      'Ingresso Grátis E2E',
      { timeout: 10_000 }
    )
  })

  test('lote pausado some da vitrine mas continua na gestão', async ({ page }) => {
    const { token: producerToken } = await apiLogin(page, 'producer')
    const { token: adminToken } = await apiLogin(page, 'admin')

    const { eventId, ticketTypeId } = await createApprovedEventWithFreeTicket(
      page,
      producerToken,
      adminToken
    )

    // pausa o lote
    const pauseResp = await page.request.patch(`/api/ticket-types/${ticketTypeId}`, {
      headers: { Authorization: `Bearer ${producerToken}` },
      data: { is_active: false },
    })
    expect(pauseResp.ok(), await pauseResp.text()).toBeTruthy()

    // vitrine pública não exibe lote inativo
    const publicResp = await page.request.get(`/api/events/${eventId}/ticket-types`)
    expect(publicResp.ok()).toBeTruthy()
    const publicLots = (await publicResp.json()) as Array<{ id: string }>
    expect(publicLots.some((l) => l.id === ticketTypeId)).toBe(false)

    // gestão (all=1) ainda exibe
    const mgmtResp = await page.request.get(`/api/events/${eventId}/ticket-types?all=1`, {
      headers: { Authorization: `Bearer ${producerToken}` },
    })
    expect(mgmtResp.ok()).toBeTruthy()
    const mgmtLots = (await mgmtResp.json()) as Array<{ id: string; is_active: boolean }>
    const paused = mgmtLots.find((l) => l.id === ticketTypeId)
    expect(paused?.is_active).toBe(false)
  })
})
