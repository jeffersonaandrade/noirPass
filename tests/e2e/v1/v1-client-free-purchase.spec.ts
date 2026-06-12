import { test, expect } from '@playwright/test'
import { loginViaAPI } from '../helpers/auth'
import { apiLogin, createApprovedEventWithFreeTicket } from '../helpers/marketplace'
import { assertAppIsVelvetPass, skipUnlessSupabase } from '../helpers/env'

test.beforeAll(async ({ request }) => {
  await assertAppIsVelvetPass(request)
})

test.describe('V1 Cliente — compra grátis ponta a ponta', () => {
  test.beforeEach(async ({ request }) => {
    await skipUnlessSupabase(request)
  })

  test('pedido grátis → confirmação → pedido visível → ingresso com QR', async ({ page, context }) => {
    const { token: producerToken } = await apiLogin(page, 'producer')
    const { token: adminToken } = await apiLogin(page, 'admin')
    const { token: clientToken } = await apiLogin(page, 'client')

    const { eventId, ticketTypeId } = await createApprovedEventWithFreeTicket(
      page,
      producerToken,
      adminToken
    )

    // 1. Cria o pedido grátis
    const orderResp = await page.request.post('/api/orders', {
      headers: { Authorization: `Bearer ${clientToken}` },
      data: { event_id: eventId, items: [{ ticket_type_id: ticketTypeId, quantity: 1 }] },
    })
    expect(orderResp.ok(), await orderResp.text()).toBeTruthy()
    const order = await orderResp.json()
    expect(order.total_cents).toBe(0)
    expect(order.status).toBe('pending')

    // 2. Confirma o pedido grátis → tickets emitidos
    const confirmResp = await page.request.post(`/api/orders/${order.id}/confirm-free`, {
      headers: { Authorization: `Bearer ${clientToken}` },
    })
    expect(confirmResp.ok(), await confirmResp.text()).toBeTruthy()
    const confirmBody = await confirmResp.json()
    expect(confirmBody.order.status).toBe('paid')
    expect(confirmBody.tickets.length).toBe(1)
    const ticketCode = confirmBody.tickets[0].code as string

    // 3. Confirmação é idempotente — repetir não duplica tickets
    const confirmAgain = await page.request.post(`/api/orders/${order.id}/confirm-free`, {
      headers: { Authorization: `Bearer ${clientToken}` },
    })
    expect(confirmAgain.ok()).toBeTruthy()
    const confirmAgainBody = await confirmAgain.json()
    expect(confirmAgainBody.tickets.length).toBe(1)

    // 4. UI: lista de pedidos mostra o pedido pago
    await loginViaAPI(page, context, 'client')
    await page.goto('/orders', { waitUntil: 'domcontentloaded' })
    const orderShortCode = order.id.slice(0, 8)
    await expect(
      page.getByText(new RegExp(orderShortCode, 'i')).or(page.getByText(/\[E2E\] Grátis/)).first()
    ).toBeVisible({ timeout: 10_000 })

    // 5. UI: detalhe do pedido com status pago
    await page.goto(`/orders/${order.id}`, { waitUntil: 'domcontentloaded' })
    await expect(page.getByRole('heading', { name: /Pedido #/i })).toBeVisible({ timeout: 10_000 })
    await expect(page.getByText(/pago|confirmado/i).first()).toBeVisible()

    // 6. UI: detalhe do ingresso com QR e código copiável
    await page.goto(`/tickets/${ticketCode}`, { waitUntil: 'domcontentloaded' })
    await expect(page.locator('svg').first()).toBeVisible({ timeout: 10_000 })
    await expect(page.getByText(ticketCode)).toBeVisible()
    await expect(page.getByText(/Copiar/i)).toBeVisible()

    // 7. API: wallet contém o ticket válido
    const walletResp = await page.request.get('/api/tickets', {
      headers: { Authorization: `Bearer ${clientToken}` },
    })
    expect(walletResp.ok()).toBeTruthy()
    const walletBody = await walletResp.json()
    const tickets = (walletBody.tickets ?? walletBody) as Array<{ code: string; status: string }>
    expect(tickets.some((t) => t.code === ticketCode && t.status === 'valid')).toBe(true)
  })

  test('pedido grátis de outro usuário não pode ser confirmado por terceiro', async ({ page }) => {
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
    expect(orderResp.ok()).toBeTruthy()
    const order = await orderResp.json()

    // producer (outro usuário) tenta confirmar o pedido do client
    const hijack = await page.request.post(`/api/orders/${order.id}/confirm-free`, {
      headers: { Authorization: `Bearer ${producerToken}` },
    })
    expect([403, 404]).toContain(hijack.status())
  })
})
