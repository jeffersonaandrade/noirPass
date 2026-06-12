import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { logger } from '@/lib/logger'

function lastLogEntry(spy: ReturnType<typeof vi.spyOn>) {
  const call = spy.mock.calls.at(-1)
  expect(call).toBeDefined()
  return JSON.parse(call![0] as string)
}

describe('logger.warn', () => {
  let warnSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  afterEach(() => {
    warnSpy.mockRestore()
  })

  it('preserva o contexto quando chamado como warn(message, context)', () => {
    logger.warn('login failed', { requestId: 'r1', operation: 'login', reason: 'invalid_credentials' })

    const entry = lastLogEntry(warnSpy)
    expect(entry.context.requestId).toBe('r1')
    expect(entry.context.operation).toBe('login')
    expect(entry.context.reason).toBe('invalid_credentials')
  })

  it('extrai dados do erro quando chamado como warn(message, err, context)', () => {
    logger.warn('rpc failed', new Error('boom'), { operation: 'createOrder' })

    const entry = lastLogEntry(warnSpy)
    expect(entry.context.errorName).toBe('Error')
    expect(entry.context.errorMessage).toBe('boom')
    expect(entry.context.operation).toBe('createOrder')
  })

  it('trata objetos erro-like (PostgrestError) como erro', () => {
    logger.warn('db issue', { code: 'PGRST202', message: 'function not found' }, { operation: 'rpc' })

    const entry = lastLogEntry(warnSpy)
    expect(entry.context.dbCode).toBe('PGRST202')
    expect(entry.context.errorMessage).toBe('function not found')
    expect(entry.context.operation).toBe('rpc')
  })

  it('redige dados sensíveis do contexto', () => {
    logger.warn('auth event', { email: 'user@host.com', operation: 'login' })

    const entry = lastLogEntry(warnSpy)
    expect(entry.context.email).toBe('[REDACTED]')
    expect(entry.context.operation).toBe('login')
  })
})

describe('logger.error', () => {
  it('inclui nome e mensagem do erro no contexto', () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    logger.error('something broke', new TypeError('bad input'), { module: 'test' })

    const entry = lastLogEntry(errorSpy)
    expect(entry.level).toBe('error')
    expect(entry.context.errorName).toBe('TypeError')
    expect(entry.context.errorMessage).toBe('bad input')
    expect(entry.context.module).toBe('test')

    errorSpy.mockRestore()
  })
})

describe('logger.child', () => {
  it('herda o contexto base nas chamadas', () => {
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {})

    logger.child({ module: 'OrderService' }).info('order created', { orderId: 'o1' })

    const entry = lastLogEntry(logSpy)
    expect(entry.context.module).toBe('OrderService')
    expect(entry.context.orderId).toBe('o1')

    logSpy.mockRestore()
  })
})
