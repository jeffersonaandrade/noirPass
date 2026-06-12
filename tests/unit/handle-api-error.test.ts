import { beforeEach, describe, expect, it, vi } from 'vitest'
import { handleApiError } from '@/lib/handle-api-error'
import { AppError, ErrorCodes } from '@/lib/errors'

beforeEach(() => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  vi.spyOn(console, 'warn').mockImplementation(() => {})
})

describe('handleApiError', () => {
  it('expõe a mensagem de AppError quando expose=true', async () => {
    const err = new AppError('Estoque insuficiente', ErrorCodes.BAD_REQUEST, 400, true)
    const res = handleApiError(err)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'Estoque insuficiente' })
  })

  it('oculta a mensagem de AppError quando expose=false', async () => {
    const err = new AppError('detalhe interno sensível', ErrorCodes.UNAUTHORIZED, 401, false)
    const res = handleApiError(err)
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({ error: 'Não autorizado' })
  })

  it('mapeia PostgrestError PGRST116 para 404', async () => {
    const res = handleApiError({ code: 'PGRST116', message: 'no rows' })
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'Recurso não encontrado' })
  })

  it('mapeia outros erros de banco para 500 genérico', async () => {
    const res = handleApiError({ code: '23505', message: 'duplicate key' })
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'Erro interno do servidor' })
  })

  it('mapeia erros de negócio conhecidos para 400 com a mensagem original', async () => {
    const res = handleApiError(new Error('Estoque insuficiente'))
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'Estoque insuficiente' })
  })

  it('mapeia "não encontrado" para 404', async () => {
    const res = handleApiError(new Error('Pedido não encontrado'))
    expect(res.status).toBe(404)
  })

  it('não vaza mensagem de erro desconhecido', async () => {
    const res = handleApiError(new Error('stack trace secreta'))
    expect(res.status).toBe(500)
    expect(await res.json()).toEqual({ error: 'Erro interno do servidor' })
  })

  it('lida com valores não-Error', async () => {
    const res = handleApiError('string solta')
    expect(res.status).toBe(500)
  })
})
