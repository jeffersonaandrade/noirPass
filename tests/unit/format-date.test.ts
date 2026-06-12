import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { formatEventDate, formatDate, formatDateTime } from '@/utils/formatDate'

describe('formatEventDate', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date(2026, 5, 15, 12, 0, 0)) // 15/06/2026 12:00 local
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('mostra "Hoje às" com a hora do evento', () => {
    expect(formatEventDate('2026-06-15', '20:30')).toBe('Hoje às 20:30')
  })

  it('mostra "Amanhã às" com a hora do evento', () => {
    expect(formatEventDate('2026-06-16', '09:00')).toBe('Amanhã às 09:00')
  })

  it('mostra "Ontem às" com a hora do evento', () => {
    expect(formatEventDate('2026-06-14', '18:00')).toBe('Ontem às 18:00')
  })

  it('inclui a hora real (não 00:00) para datas distantes', () => {
    const result = formatEventDate('2026-07-20', '21:15')
    expect(result).toContain('21:15')
    expect(result).toContain('20 de julho')
    expect(result).not.toContain('00:00')
  })

  it('retorna fallback para data inválida', () => {
    expect(formatEventDate('data-invalida', '20:00')).toBe('—')
    expect(formatEventDate('2026-06-15', 'hora-invalida')).toBe('—')
  })
})

describe('formatDate', () => {
  it('formata data ISO como dd/MM/yyyy', () => {
    expect(formatDate('2026-06-15T10:00:00')).toBe('15/06/2026')
  })

  it('retorna fallback para data inválida', () => {
    expect(formatDate('nope')).toBe('—')
  })
})

describe('formatDateTime', () => {
  it('formata data e hora', () => {
    expect(formatDateTime('2026-06-15T20:30:00')).toBe('15/06/2026 às 20:30')
  })

  it('retorna fallback para data inválida', () => {
    expect(formatDateTime('')).toBe('—')
  })
})
