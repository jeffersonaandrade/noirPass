import { describe, expect, it } from 'vitest'
import { redactValue, redactObject, summarizeWebhookPayload } from '@/lib/log-redact'

describe('redactValue', () => {
  it('redige chaves sensíveis independentemente do valor', () => {
    expect(redactValue('joao@exemplo.com', 'email')).toBe('[REDACTED]')
    expect(redactValue('123456', 'password')).toBe('[REDACTED]')
    expect(redactValue('11999998888', 'telefone')).toBe('[REDACTED]')
    expect(redactValue('abc', 'CPF')).toBe('[REDACTED]')
  })

  it('redige strings que parecem email mesmo sem chave', () => {
    expect(redactValue('alguem@dominio.com')).toBe('[REDACTED_EMAIL]')
  })

  it('redige tokens Bearer', () => {
    expect(redactValue('Bearer abc.def.ghi')).toBe('[REDACTED_TOKEN]')
  })

  it('preserva valores não sensíveis', () => {
    expect(redactValue('hello', 'title')).toBe('hello')
    expect(redactValue(42, 'count')).toBe(42)
    expect(redactValue(null)).toBeNull()
  })

  it('redige recursivamente arrays e objetos aninhados', () => {
    const result = redactValue({
      user: { email: 'a@b.com', name: 'João', id: '1' },
      list: ['x@y.com', 'plain'],
    }) as Record<string, unknown>

    expect(result.user).toEqual({ email: '[REDACTED]', name: '[REDACTED]', id: '1' })
    expect(result.list).toEqual(['[REDACTED_EMAIL]', 'plain'])
  })
})

describe('redactObject', () => {
  it('redige somente as chaves sensíveis do objeto', () => {
    const result = redactObject({ token: 'abc', operation: 'login', requestId: 'r1' })
    expect(result).toEqual({ token: '[REDACTED]', operation: 'login', requestId: 'r1' })
  })
})

describe('summarizeWebhookPayload', () => {
  it('resume payload do Stripe sem vazar dados', () => {
    const summary = summarizeWebhookPayload({
      type: 'payment_intent.succeeded',
      data: { id: 'pi_123', object: { status: 'succeeded', amount: 5000 } },
    })
    expect(summary).toEqual({
      type: 'payment_intent.succeeded',
      externalId: 'pi_123',
      paymentStatus: 'succeeded',
      amount: 5000,
    })
  })

  it('resume payload do Mercado Pago', () => {
    const summary = summarizeWebhookPayload({
      action: 'payment.updated',
      status: 'approved',
      transaction_amount: 120.5,
    })
    expect(summary).toEqual({ action: 'payment.updated', status: 'approved', amount: 120.5 })
  })

  it('lida com payload não-objeto', () => {
    expect(summarizeWebhookPayload(null)).toEqual({ type: 'object' })
    expect(summarizeWebhookPayload('raw')).toEqual({ type: 'string' })
  })
})
