import { test, expect, type Page } from '@playwright/test'
import { apiLogin, createApprovedEventWithFreeTicket } from '../helpers/marketplace'
import { assertAppIsVelvetPass, skipUnlessSupabase } from '../helpers/env'

test.beforeAll(async ({ request }) => {
  await assertAppIsVelvetPass(request)
})

async function createPaidFreeOrder(page: Page) {
  const { token: producerToken } = await apiLogin(page, 'producer')
  const { token: adminToken } = await apiLogin(page, 'admin')
  const { token: clientToken } = await apiLogin(page, 'client')

  const { eventId, ticketTypeId } = await createApprovedEventWithFreeTicket(
    page,
    producerToken,
    adminToken
  )

  const orderResp = await page.request.post('/api/orders', {
    headers: { Authorization: `Bearer ${clientToken}` },
    data: { event_id: eventId, items: [{ ticket_type_id: ticketTypeId, quantity: 1 }] },
  })
  if (!orderResp.ok()) throw new Error(await orderResp.text())
  const order = await orderResp.json()

  const confirmResp = await page.request.post(`/api/orders/${order.id}/confirm-free`, {
    headers: { Authorization: `Bearer ${clientToken}` },
  })
  if (!confirmResp.ok()) throw new Error(await confirmResp.text())
  const { tickets } = await confirmResp.json()

  return { adminToken, orderId: order.id as string, ticketCode: tickets[0].code as string, eventId }
}

test.describe('V1 Admin — operação', () => {
  test.beforeEach(async ({ request }) => {
    await skipUnlessSupabase(request)
  })

  test('admin consulta pedidos, tickets, pagamentos e check-ins com o pedido recém-criado', async ({ page }) => {
    const { adminToken, orderId, ticketCode } = await createPaidFreeOrder(page)
    const auth = { Authorization: `Bearer ${adminToken}` }

    // Pedidos — busca pelo id do pedido
    const ordersResp = await page.request.get(`/api/admin/orders?q=${orderId}`, { headers: auth })
    expect(ordersResp.ok(), await ordersResp.text()).toBeTruthy()
    const orders = await ordersResp.json()
    expect(orders.orders.some((o: { id: string }) => o.id === orderId)).toBe(true)

    // Tickets — busca pelo código
    const ticketsResp = await page.request.get(`/api/admin/tickets?q=${ticketCode}`, { headers: auth })
    expect(ticketsResp.ok(), await ticketsResp.text()).toBeTruthy()
    const tickets = await ticketsResp.json()
    expect(tickets.tickets.some((t: { code: string }) => t.code === ticketCode)).toBe(true)

    // Pagamentos — pedido aparece na visão financeira
    const paymentsResp = await page.request.get(`/api/admin/payments?q=${orderId}`, { headers: auth })
    expect(paymentsResp.ok(), await paymentsResp.text()).toBeTruthy()

    // Check-ins — endpoint responde com paginação válida
    const checkinsResp = await page.request.get('/api/admin/checkins', { headers: auth })
    expect(checkinsResp.ok(), await checkinsResp.text()).toBeTruthy()
    const checkins = await checkinsResp.json()
    expect(checkins.pagination).toBeDefined()
  })

  test('timeline de order_events registra o ciclo do pedido grátis', async ({ page }) => {
    const { adminToken, orderId } = await createPaidFreeOrder(page)

    const eventsResp = await page.request.get(`/api/orders/${orderId}/events`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
    expect(eventsResp.ok(), await eventsResp.text()).toBeTruthy()
    const body = await eventsResp.json()
    const types = (body.events as Array<{ event_type: string }>).map((e) => e.event_type)

    expect(types).toContain('ORDER_CREATED')
    expect(types).toContain('ORDER_PAID')
    expect(types).toContain('TICKETS_EMITTED')
  })

  test('UI /admin carrega abas operacionais para o admin', async ({ page, context }) => {
    const { loginViaAPI } = await import('../helpers/auth')
    await loginViaAPI(page, context, 'admin')

    await page.goto('/admin', { waitUntil: 'domcontentloaded' })
    await expect(page.getByText(/Visao geral|Visão geral|Analytics/i).first()).toBeVisible({ timeout: 10_000 })
    await expect(page.getByText(/Pedidos/i).first()).toBeVisible()
    await expect(page.getByText(/Tickets/i).first()).toBeVisible()
  })
})
