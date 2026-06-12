import { describe, expect, it, vi, afterEach } from 'vitest'
import { getPaymentProvider, resolveWebhookProvider } from '@/lib/payments/payment-provider.factory'
import { StripeProvider } from '@/lib/payments/stripe.provider'
import { MercadoPagoProvider } from '@/lib/payments/mercadopago.provider'
import { AppError } from '@/lib/errors'

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('getPaymentProvider', () => {
  it('retorna o provider pedido', () => {
    expect(getPaymentProvider('stripe').name).toBe('stripe')
    expect(getPaymentProvider('mercadopago').name).toBe('mercadopago')
    expect(getPaymentProvider('asaas').name).toBe('asaas')
  })

  it('usa a env PAYMENT_PROVIDER como default', () => {
    vi.stubEnv('PAYMENT_PROVIDER', 'mercadopago')
    expect(getPaymentProvider().name).toBe('mercadopago')
  })

  it('cai para stripe quando nada está configurado', () => {
    vi.stubEnv('PAYMENT_PROVIDER', '')
    expect(getPaymentProvider().name).toBe('stripe')
  })

  it('lança AppError para provider desconhecido', () => {
    expect(() => getPaymentProvider('paypal')).toThrow(AppError)
  })
})

describe('resolveWebhookProvider', () => {
  it('usa o header quando presente', () => {
    expect(resolveWebhookProvider('mercadopago')).toBe('mercadopago')
  })

  it('lança AppError 400 para header inválido', () => {
    try {
      resolveWebhookProvider('invalid-provider')
      expect.unreachable('deveria ter lançado')
    } catch (err) {
      expect(err).toBeInstanceOf(AppError)
      expect((err as AppError).httpStatus).toBe(400)
    }
  })
})

describe('StripeProvider.parseWebhook', () => {
  const provider = new StripeProvider()

  it('extrai dados de payment_intent.succeeded', () => {
    const body = JSON.stringify({
      type: 'payment_intent.succeeded',
      data: { object: { id: 'pi_123', metadata: { order_id: 'order-1' } } },
    })
    expect(provider.parseWebhook(body)).toEqual({
      externalId: 'pi_123',
      orderId: 'order-1',
      status: 'approved',
    })
  })

  it('mapeia charge.refunded para refunded', () => {
    const body = JSON.stringify({
      type: 'charge.refunded',
      data: { object: { id: 'ch_1', metadata: { order_id: 'order-2' } } },
    })
    expect(provider.parseWebhook(body).status).toBe('refunded')
  })

  it('mapeia eventos desconhecidos para rejected', () => {
    const body = JSON.stringify({
      type: 'payment_intent.payment_failed',
      data: { object: { id: 'pi_9', metadata: { order_id: 'order-3' } } },
    })
    expect(provider.parseWebhook(body).status).toBe('rejected')
  })

  it('retorna campos vazios quando o payload não tem dados', () => {
    const parsed = provider.parseWebhook('{"type":"x","data":{"object":{}}}')
    expect(parsed.externalId).toBe('')
    expect(parsed.orderId).toBe('')
  })
})

describe('MercadoPagoProvider.parseWebhook', () => {
  const provider = new MercadoPagoProvider()

  it('extrai dados de pagamento aprovado', () => {
    const body = JSON.stringify({
      data: { id: 12345 },
      external_reference: 'order-1',
      status: 'approved',
    })
    expect(provider.parseWebhook(body)).toEqual({
      externalId: '12345',
      orderId: 'order-1',
      status: 'approved',
    })
  })

  it('mapeia refunded', () => {
    const body = JSON.stringify({ id: 1, external_reference: 'o', status: 'refunded' })
    expect(provider.parseWebhook(body).status).toBe('refunded')
  })

  it('mapeia status desconhecido para rejected', () => {
    const body = JSON.stringify({ id: 1, external_reference: 'o', status: 'in_process' })
    expect(provider.parseWebhook(body).status).toBe('rejected')
  })
})

describe('MercadoPagoProvider.createPaymentIntent (modo mock sem credenciais)', () => {
  it('gera PIX mock quando MERCADOPAGO_ACCESS_TOKEN não está configurado', async () => {
    vi.stubEnv('MERCADOPAGO_ACCESS_TOKEN', '')
    const provider = new MercadoPagoProvider()
    const intent = await provider.createPaymentIntent({
      orderId: 'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee',
      totalCents: 5000,
      method: 'pix',
      externalId: 'ext-1',
    })

    expect(intent.provider).toBe('mercadopago')
    expect(intent.external_id).toBe('ext-1')
    expect(intent.pix_qr_code).toBeTruthy()
    expect(intent.pix_copy_paste).toBeTruthy()
  })
})
