import { createHmac } from 'crypto'
import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  verifyStripeWebhookSignature,
  verifyMercadoPagoWebhookSignature,
  verifyWebhookSignature,
} from '@/lib/webhook-verify'

const STRIPE_SECRET = 'whsec_test_secret'
const MP_SECRET = 'mp_test_secret'

function stripeSignatureHeader(rawBody: string, secret: string, timestamp: number): string {
  const sig = createHmac('sha256', secret).update(`${timestamp}.${rawBody}`, 'utf8').digest('hex')
  return `t=${timestamp},v1=${sig}`
}

function mpSignatureHeader(requestId: string, secret: string, ts: string): string {
  const manifest = `id:${requestId};request-id:${requestId};ts:${ts};`
  const hash = createHmac('sha256', secret).update(manifest).digest('hex')
  return `ts=${ts}, v1=${hash}`
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('verifyStripeWebhookSignature', () => {
  it('aceita assinatura válida e recente', () => {
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', STRIPE_SECRET)
    const body = '{"type":"payment_intent.succeeded"}'
    const ts = Math.floor(Date.now() / 1000)
    const headers = new Headers({ 'stripe-signature': stripeSignatureHeader(body, STRIPE_SECRET, ts) })

    expect(verifyStripeWebhookSignature(body, headers)).toEqual({ valid: true })
  })

  it('rejeita assinatura com timestamp antigo (replay)', () => {
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', STRIPE_SECRET)
    const body = '{}'
    const oldTs = Math.floor(Date.now() / 1000) - 600
    const headers = new Headers({ 'stripe-signature': stripeSignatureHeader(body, STRIPE_SECRET, oldTs) })

    const result = verifyStripeWebhookSignature(body, headers)
    expect(result.valid).toBe(false)
    expect(result.reason).toContain('timestamp')
  })

  it('rejeita corpo adulterado', () => {
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', STRIPE_SECRET)
    const ts = Math.floor(Date.now() / 1000)
    const headers = new Headers({ 'stripe-signature': stripeSignatureHeader('{"a":1}', STRIPE_SECRET, ts) })

    const result = verifyStripeWebhookSignature('{"a":2}', headers)
    expect(result.valid).toBe(false)
  })

  it('rejeita quando o header está ausente', () => {
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', STRIPE_SECRET)
    const result = verifyStripeWebhookSignature('{}', new Headers())
    expect(result).toEqual({ valid: false, reason: 'missing stripe-signature header' })
  })

  it('rejeita header em formato inválido', () => {
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', STRIPE_SECRET)
    const headers = new Headers({ 'stripe-signature': 'garbage' })
    const result = verifyStripeWebhookSignature('{}', headers)
    expect(result.valid).toBe(false)
  })

  it('pula a validação fora de produção quando o secret não está configurado', () => {
    const result = verifyStripeWebhookSignature('{}', new Headers())
    expect(result).toEqual({ valid: true, skipped: true })
  })

  it('falha em produção quando o secret não está configurado', () => {
    vi.stubEnv('NODE_ENV', 'production')
    const result = verifyStripeWebhookSignature('{}', new Headers())
    expect(result.valid).toBe(false)
    expect(result.skipped).toBe(true)
  })
})

describe('verifyMercadoPagoWebhookSignature', () => {
  it('aceita assinatura válida baseada no manifest', () => {
    vi.stubEnv('MERCADOPAGO_WEBHOOK_SECRET', MP_SECRET)
    const ts = String(Date.now())
    const headers = new Headers({
      'x-signature': mpSignatureHeader('req-1', MP_SECRET, ts),
      'x-request-id': 'req-1',
    })

    expect(verifyMercadoPagoWebhookSignature('{}', headers)).toEqual({ valid: true })
  })

  it('aceita assinatura válida do corpo (fallback)', () => {
    vi.stubEnv('MERCADOPAGO_WEBHOOK_SECRET', MP_SECRET)
    const body = '{"data":{"id":"123"}}'
    const bodyHash = createHmac('sha256', MP_SECRET).update(body).digest('hex')
    const headers = new Headers({ 'x-signature': `ts=1, v1=${bodyHash}` })

    expect(verifyMercadoPagoWebhookSignature(body, headers)).toEqual({ valid: true })
  })

  it('rejeita assinatura inválida', () => {
    vi.stubEnv('MERCADOPAGO_WEBHOOK_SECRET', MP_SECRET)
    const headers = new Headers({
      'x-signature': 'ts=1, v1=deadbeef',
      'x-request-id': 'req-1',
    })

    const result = verifyMercadoPagoWebhookSignature('{}', headers)
    expect(result.valid).toBe(false)
  })

  it('rejeita quando o header está ausente', () => {
    vi.stubEnv('MERCADOPAGO_WEBHOOK_SECRET', MP_SECRET)
    const result = verifyMercadoPagoWebhookSignature('{}', new Headers())
    expect(result).toEqual({ valid: false, reason: 'missing x-signature header' })
  })
})

describe('verifyWebhookSignature', () => {
  it('roteia para o provider correto', () => {
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', STRIPE_SECRET)
    const result = verifyWebhookSignature('stripe', '{}', new Headers())
    expect(result.reason).toContain('stripe')
  })
})
