import { describe, expect, it } from 'vitest'
import { formatPhone } from '@/utils/formatPhone'

describe('formatPhone', () => {
  it('formata celular com 11 dígitos', () => {
    expect(formatPhone('11987654321')).toBe('(11) 98765-4321')
  })

  it('formata fixo com 10 dígitos', () => {
    expect(formatPhone('1133334444')).toBe('(11) 3333-4444')
  })

  it('remove caracteres não numéricos antes de formatar', () => {
    expect(formatPhone('(11) 98765-4321')).toBe('(11) 98765-4321')
    expect(formatPhone('11 3333.4444')).toBe('(11) 3333-4444')
  })

  it('retorna o original para número com DDI (12+ dígitos)', () => {
    expect(formatPhone('+55 11 3333-4444')).toBe('+55 11 3333-4444')
  })

  it('retorna travessão para vazio/nulo', () => {
    expect(formatPhone('')).toBe('—')
    expect(formatPhone(null)).toBe('—')
    expect(formatPhone(undefined)).toBe('—')
  })

  it('retorna o valor original quando o tamanho não é reconhecido', () => {
    expect(formatPhone('123')).toBe('123')
  })
})
