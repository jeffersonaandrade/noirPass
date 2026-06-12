import { createHmac } from 'crypto'
import { test, expect } from '@playwright/test'
import { apiLogin } from '../helpers/marketplace'
import { assertAppIsVelvetPass, skipUnlessSupabase } from '../helpers/env'
import '../helpers/tokens' // garante dotenv(.env.local) carregado para MERCADOPAGO_WEBHOOK_SECRET

test.beforeAll(async ({ request }) => {
  await assertAppIsVelvetPass(request)
})

/**
 * Monta os headers do webhook MercadoPago.
 * Sem secret configurado (dev), a verificação é skippada pelo servidor.
 * Com secret, assina o corpo com o fallback de hash suportado por lib/webhook-verify.
 */
function mpWebhookHeaders(rawBody: string): Record<string, string> {
  const headers: Record<string, string> = {
    'x-payment-provider': 'mercadopago',
    'content-type': 'application/json',
  }
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET
  if (secret) {
    const hash = createHmac('sha256', secret).update(rawBody).digest('hex')
    headers['x-signature'] = `ts=${Date.now()}, v1=${hash}`
  }
  return headers
}

test.describe('V1 Pagamento — webhook idempotente (mock seguro)', () => {
  test.beforeEach(async ({ request }) => {
    await skipUnlessSupabase(request)
  })

  test('webhook aprova pedido pago, duplicado não emite ticket extra, timeline correta', async ({ page }) => {
    const { token: producerToken } = await apiLogin(page, 'producer')
    const { token: adminToken } = await apiLogin(page, 'admin')
    const { token: clientToken } = await apiLogin(page, 'client')

    // evento aprovado com lote PAGO
    const suffix = Date.now()
    const eventResp = await page.request.post('/api/events', {
      headers: { Authorization: `Bearer ${producerToken}` },
      data: {
        title: `[E2E] Pago ${suffix}`,
        description: 'Evento de teste E2E webhook de pagamento',
        category: 'tecnologia',
        date: '2027-08-20T20:00:00.000Z',
        location: 'Salvador',
        address: 'Rua Teste E2E 200, Salvador, BA',
        valor: 50,
      },
    })
    expect(eventResp.ok(), await eventResp.text()).toBeTruthy()
    const eventId = (await eventResp.json()).id as string

    const approveResp = await page.request.post(`/api/events/${eventId}/approve`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
    expect(approveResp.ok()).toBeTruthy()

    const lotResp = await page.request.post(`/api/events/${eventId}/ticket-types`, {
      headers: { Authorization: `Bearer ${producerToken}` },
      data: { name: 'Lote Pago E2E', price_cents: 5000, quantity_total: 10 },
    })
    expect(lotResp.ok(), await lotResp.text()).toBeTruthy()
    const ticketTypeId = (await lotResp.json()).id as string

    // pedido pendente do cliente
    const orderResp = await page.request.post('/api/orders', {
      headers: { Authorization: `Bearer ${clientToken}` },
      data: { event_id: eventId, items: [{ ticket_type_id: ticketTypeId, quantity: 1 }] },
    })
    expect(orderResp.ok(), await orderResp.text()).toBeTruthy()
    const order = await orderResp.json()
    expect(order.status).toBe('pending')
    expect(order.total_cents).toBe(5000)

    // webhook de aprovação (mock MercadoPago)
    const externalId = `e2e-mp-${suffix}`
    const rawBody = JSON.stringify({
      data: { id: externalId },
      external_reference: order.id,
      status: 'approved',
    })

    const webhook1 = await page.request.post('/api/webhooks/payments', {
      headers: mpWebhookHeaders(rawBody),
      data: rawBody,
    })
    expect(webhook1.ok(), await webhook1.text()).toBeTruthy()

    // pedido pago + tickets emitidos
    const orderAfter = await page.request.get(`/api/orders/${order.id}`, {
      headers: { Authorization: `Bearer ${clientToken}` },
    })
    expect(orderAfter.ok()).toBeTruthy()
    const orderAfterBody = await orderAfter.json()
    expect(orderAfterBody.status).toBe('paid')
    expect(orderAfterBody.tickets?.length).toBe(1)

    // webhook duplicado → idempotente, sem ticket extra
    const webhook2 = await page.request.post('/api/webhooks/payments', {
      headers: mpWebhookHeaders(rawBody),
      data: rawBody,
    })
    expect(webhook2.ok(), await webhook2.text()).toBeTruthy()
    const webhook2Body = await webhook2.json()
    expect(webhook2Body.message).toMatch(/já processado|processado/i)

    const orderFinal = await page.request.get(`/api/orders/${order.id}`, {
      headers: { Authorization: `Bearer ${clientToken}` },
    })
    const orderFinalBody = await orderFinal.json()
    expect(orderFinalBody.tickets?.length, 'webhook duplicado não pode emitir ticket extra').toBe(1)
    expect(orderFinalBody.status).toBe('paid')

    // timeline de order_events
    const timelineResp = await page.request.get(`/api/orders/${order.id}/events`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    })
    expect(timelineResp.ok(), await timelineResp.text()).toBeTruthy()
    const types = ((await timelineResp.json()).events as Array<{ event_type: string }>).map(
      (e) => e.event_type
    )
    expect(types).toContain('ORDER_CREATED')
    expect(types).toContain('WEBHOOK_RECEIVED')
    expect(types).toContain('PAYMENT_CONFIRMED')
    expect(types).toContain('ORDER_PAID')
    expect(types).toContain('TICKETS_EMITTED')
  })

  test('webhook com payload sem order não processa pagamento', async ({ request }) => {
    const rawBody = JSON.stringify({ data: { id: `e2e-orphan-${Date.now()}` }, status: 'approved' })
    const resp = await request.post('/api/webhooks/payments', {
      headers: mpWebhookHeaders(rawBody),
      data: rawBody,
    })
    // sem external_reference → payload inválido (400), nunca 200 silencioso
    expect(resp.status()).toBe(400)
  })
})
