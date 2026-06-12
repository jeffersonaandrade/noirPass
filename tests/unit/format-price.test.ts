import { describe, expect, it } from 'vitest'
import { formatPrice, formatFreeEvent } from '@/utils/formatPrice'

// Intl usa espaco nao separavel (NBSP, U+00A0) entre "R$" e o numero
const NBSP = String.fromCharCode(0x00a0)
const normalize = (s: string) => s.split(NBSP).join(' ')

describe('formatPrice', () => {
  it('formata valores em BRL', () => {
    expect(normalize(formatPrice(1234.56))).toBe('R$ 1.234,56')
    expect(normalize(formatPrice(0))).toBe('R$ 0,00')
  })

  it('nao exibe "R$ NaN" para entradas invalidas', () => {
    expect(normalize(formatPrice(NaN))).toBe('R$ 0,00')
    expect(normalize(formatPrice(Infinity))).toBe('R$ 0,00')
  })
})

describe('formatFreeEvent', () => {
  it('retorna "Gratuito"', () => {
    expect(formatFreeEvent()).toBe('Gratuito')
  })
})
