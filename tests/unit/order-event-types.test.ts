import { describe, expect, it } from 'vitest'
import {
  ORDER_EVENT_TYPES,
  FINANCIAL_ORDER_EVENT_TYPES,
  ORDER_EVENT_LABELS,
} from '@/lib/order-event-types'
import { ErrorCodes, AppError, isAppError, isPostgrestError } from '@/lib/errors'

describe('order-event-types', () => {
  it('todo evento financeiro é um evento de pedido válido', () => {
    for (const type of FINANCIAL_ORDER_EVENT_TYPES) {
      expect(ORDER_EVENT_TYPES).toContain(type)
    }
  })

  it('todo tipo de evento tem label em português', () => {
    for (const type of ORDER_EVENT_TYPES) {
      expect(ORDER_EVENT_LABELS[type]).toBeTruthy()
    }
  })

  it('não há tipos duplicados', () => {
    expect(new Set(ORDER_EVENT_TYPES).size).toBe(ORDER_EVENT_TYPES.length)
    expect(new Set(FINANCIAL_ORDER_EVENT_TYPES).size).toBe(FINANCIAL_ORDER_EVENT_TYPES.length)
  })
})

describe('errors helpers', () => {
  it('isAppError identifica AppError', () => {
    expect(isAppError(new AppError('x', ErrorCodes.CONFLICT, 409))).toBe(true)
    expect(isAppError(new Error('x'))).toBe(false)
    expect(isAppError(null)).toBe(false)
  })

  it('isPostgrestError identifica objetos erro de banco', () => {
    expect(isPostgrestError({ code: 'PGRST116', message: 'no rows' })).toBe(true)
    expect(isPostgrestError({ code: 123, message: 'x' })).toBe(false)
    expect(isPostgrestError(new Error('x'))).toBe(false)
    expect(isPostgrestError(null)).toBe(false)
  })

  it('AppError carrega código, status e flag expose', () => {
    const err = new AppError('msg', ErrorCodes.PAYMENT_PROVIDER_ERROR, 502, true)
    expect(err.code).toBe('PAYMENT_PROVIDER_ERROR')
    expect(err.httpStatus).toBe(502)
    expect(err.expose).toBe(true)
    expect(err.name).toBe('AppError')
  })
})
