import { test, expect } from '@playwright/test'
import { loginViaAPI } from '../helpers/auth'
import { apiLogin, createApprovedEventWithFreeTicket } from '../helpers/marketplace'

test.describe('Compra grátis — ponta a ponta', () => {
  test('order → confirm-free → ticket → QR → check-in', async ({ page, context }) => {
    await page.goto('/')

    let producerToken: string
    let adminToken: string
    let clientToken: string

    try {
      ;({ token: producerToken } = await apiLogin(page, 'producer'))
      ;({ token: adminToken } = await apiLogin(page, 'admin'))
      ;({ token: clientToken } = await apiLogin(page, 'client'))
    } catch (err) {
      test.skip(true, `Supabase/auth indisponível: ${err instanceof Error ? err.message : String(err)}`)
      return
    }

    let eventId: string
    let ticketTypeId: string

    try {
      ;({ eventId, ticketTypeId } = await createApprovedEventWithFreeTicket(
        page,
        producerToken,
        adminToken
      ))
    } catch (err) {
      test.skip(true, `Setup marketplace falhou: ${err instanceof Error ? err.message : String(err)}`)
      return
    }

    const orderResp = await page.request.post('/api/orders', {
      headers: { Authorization: `Bearer ${clientToken}` },
      data: {
        event_id: eventId,
        items: [{ ticket_type_id: ticketTypeId, quantity: 1 }],
      },
    })
    expect(orderResp.ok(), await orderResp.text()).toBeTruthy()
    const order = await orderResp.json()
    expect(order.total_cents).toBe(0)

    const confirmResp = await page.request.post(`/api/orders/${order.id}/confirm-free`, {
      headers: { Authorization: `Bearer ${clientToken}` },
    })
    expect(confirmResp.ok(), await confirmResp.text()).toBeTruthy()
    const confirmBody = await confirmResp.json()
    expect(confirmBody.tickets?.length).toBeGreaterThan(0)

    const ticketCode = confirmBody.tickets[0].code as string
    expect(ticketCode).toBeTruthy()

    const walletResp = await page.request.get('/api/tickets', {
      headers: { Authorization: `Bearer ${clientToken}` },
    })
    expect(walletResp.ok()).toBeTruthy()
    const walletBody = await walletResp.json()
    const walletTickets = walletBody.tickets ?? walletBody
    expect(
      (walletTickets as Array<{ code: string; event_id: string; status: string }>).some(
        (t) => t.code === ticketCode && t.event_id === eventId && t.status === 'valid'
      )
    ).toBe(true)

    await loginViaAPI(page, context, 'client')
    await page.goto(`/events/${eventId}`, { waitUntil: 'domcontentloaded' })
    await expect(page.getByText('Seu Ingresso').or(page.getByText('Seus Ingressos'))).toBeVisible({
      timeout: 10_000,
    })
    await expect(page.locator('svg').first()).toBeVisible()
    await expect(page.getByText(ticketCode)).toBeVisible()

    const checkinResp = await page.request.post(`/api/events/${eventId}/checkin`, {
      headers: { Authorization: `Bearer ${producerToken}` },
      data: { ticket_code: ticketCode, method: 'manual' },
    })
    expect(checkinResp.ok(), await checkinResp.text()).toBeTruthy()

    const reCheckinResp = await page.request.post(`/api/events/${eventId}/checkin`, {
      headers: { Authorization: `Bearer ${producerToken}` },
      data: { ticket_code: ticketCode, method: 'manual' },
    })
    expect(reCheckinResp.status()).toBe(404)
  })
})
