import { describe, expect, it } from 'vitest'
import { getPaginationParams, errorResponse, ok, noContent } from '@/lib/api-helpers'

describe('getPaginationParams', () => {
  const params = (qs: string) => new URLSearchParams(qs)

  it('usa defaults quando ausentes', () => {
    expect(getPaginationParams(params(''))).toEqual({ page: 1, limit: 10 })
  })

  it('lê valores válidos', () => {
    expect(getPaginationParams(params('page=3&limit=25'))).toEqual({ page: 3, limit: 25 })
  })

  it('usa defaults para valores não numéricos', () => {
    expect(getPaginationParams(params('page=abc&limit=xyz'))).toEqual({ page: 1, limit: 10 })
  })

  it('clampa page negativa para 1', () => {
    expect(getPaginationParams(params('page=-5'))).toEqual({ page: 1, limit: 10 })
  })

  it('clampa limit ao máximo de 100', () => {
    expect(getPaginationParams(params('limit=99999'))).toEqual({ page: 1, limit: 100 })
  })

  it('clampa limit negativo para 1', () => {
    expect(getPaginationParams(params('limit=-1'))).toEqual({ page: 1, limit: 1 })
  })
})

describe('respostas HTTP', () => {
  it('ok retorna status 200 e propaga x-request-id', async () => {
    const res = ok({ message: 'ok' }, 200, 'req-1')
    expect(res.status).toBe(200)
    expect(res.headers.get('x-request-id')).toBe('req-1')
    expect(await res.json()).toEqual({ message: 'ok' })
  })

  it('errorResponse retorna corpo com error e details opcionais', async () => {
    const res = errorResponse('Dados inválidos', 422, { field: 'email' })
    expect(res.status).toBe(422)
    expect(await res.json()).toEqual({ error: 'Dados inválidos', details: { field: 'email' } })
  })

  it('errorResponse omite details quando ausentes', async () => {
    const res = errorResponse('Não autorizado', 401)
    expect(await res.json()).toEqual({ error: 'Não autorizado' })
  })

  it('noContent retorna 204 sem corpo', () => {
    const res = noContent()
    expect(res.status).toBe(204)
  })
})
