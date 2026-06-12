import { describe, expect, it } from 'vitest'
import { getApiErrorMessage } from '@/lib/get-api-error-message'

describe('getApiErrorMessage', () => {
  it('prioriza a mensagem de erro do corpo da resposta', () => {
    const err = { response: { status: 400, data: { error: 'Estoque insuficiente' } } }
    expect(getApiErrorMessage(err)).toBe('Estoque insuficiente')
  })

  it('usa o campo message do corpo quando error não existe', () => {
    const err = { response: { status: 400, data: { message: 'Dados incorretos' } } }
    expect(getApiErrorMessage(err)).toBe('Dados incorretos')
  })

  it('mapeia status HTTP conhecidos para mensagens amigáveis', () => {
    expect(getApiErrorMessage({ response: { status: 401 } })).toBe('Não autorizado')
    expect(getApiErrorMessage({ response: { status: 404 } })).toBe('Recurso não encontrado')
    expect(getApiErrorMessage({ response: { status: 500 } })).toBe('Erro interno do servidor')
  })

  it('ignora a mensagem genérica do axios', () => {
    const err = { message: 'Request failed with status code 418' }
    expect(getApiErrorMessage(err)).toBe('Ocorreu um erro inesperado')
  })

  it('usa a mensagem do erro quando não é genérica', () => {
    expect(getApiErrorMessage(new Error('Network Error'))).toBe('Network Error')
  })

  it('não lança para null/undefined/primitivos', () => {
    expect(getApiErrorMessage(null)).toBe('Ocorreu um erro inesperado')
    expect(getApiErrorMessage(undefined)).toBe('Ocorreu um erro inesperado')
    expect(getApiErrorMessage(42)).toBe('Ocorreu um erro inesperado')
  })

  it('retorna a própria string quando o erro é uma string', () => {
    expect(getApiErrorMessage('Falha ao conectar')).toBe('Falha ao conectar')
  })

  it('aceita fallback customizado', () => {
    expect(getApiErrorMessage(null, 'Erro ao carregar eventos')).toBe('Erro ao carregar eventos')
  })
})
