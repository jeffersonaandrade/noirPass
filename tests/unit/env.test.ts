import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// getEnv usa cache de módulo, então cada caso reimporta o módulo do zero
async function freshGetEnv() {
  vi.resetModules()
  const mod = await import('@/lib/env')
  return mod.getEnv
}

describe('getEnv', () => {
  beforeEach(() => {
    vi.stubEnv('SUPABASE_URL', 'https://example.supabase.co')
    vi.stubEnv('SUPABASE_ANON_KEY', 'anon-key')
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'service-key')
    vi.stubEnv('JWT_SECRET', 'a-secret-with-more-than-16-chars')
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('retorna a configuração validada', async () => {
    const getEnv = await freshGetEnv()
    const env = getEnv()
    expect(env.SUPABASE_URL).toBe('https://example.supabase.co')
    expect(env.JWT_SECRET).toBe('a-secret-with-more-than-16-chars')
  })

  it('lança quando SUPABASE_URL não é uma URL válida', async () => {
    vi.stubEnv('SUPABASE_URL', 'not-a-url')
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const getEnv = await freshGetEnv()
    expect(() => getEnv()).toThrow('Variáveis de ambiente inválidas')

    consoleSpy.mockRestore()
  })

  it('lança quando JWT_SECRET é curto demais', async () => {
    vi.stubEnv('JWT_SECRET', 'short')
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const getEnv = await freshGetEnv()
    expect(() => getEnv()).toThrow('Variáveis de ambiente inválidas')

    consoleSpy.mockRestore()
  })

  it('em produção, rejeita o JWT_SECRET default', async () => {
    vi.stubEnv('NODE_ENV', 'production')
    vi.stubEnv('JWT_SECRET', 'change-me-in-production-please')

    const getEnv = await freshGetEnv()
    expect(() => getEnv()).toThrow('JWT_SECRET deve ser definido com valor seguro em produção')
  })
})
