import { SignJWT } from 'jose'
import { beforeAll, describe, expect, it } from 'vitest'
import { signToken, verifyToken, extractToken, type JwtPayload } from '@/lib/auth'

const JWT_SECRET = 'unit-test-secret-with-enough-length'

beforeAll(() => {
  process.env.SUPABASE_URL = 'https://example.supabase.co'
  process.env.SUPABASE_ANON_KEY = 'anon-key'
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'service-key'
  process.env.JWT_SECRET = JWT_SECRET
})

describe('signToken / verifyToken', () => {
  const payload: JwtPayload = { id: 'user-1', email: 'a@b.com', role: 'CLIENT' }

  it('assina e verifica um token de ida e volta', async () => {
    const token = await signToken(payload)
    const verified = await verifyToken(token)
    expect(verified).toEqual(payload)
  })

  it('rejeita token assinado com outro secret', async () => {
    const otherSecret = new TextEncoder().encode('another-secret-with-enough-length')
    const forged = await new SignJWT({ ...payload })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('7d')
      .sign(otherSecret)

    await expect(verifyToken(forged)).rejects.toThrow()
  })

  it('rejeita token expirado', async () => {
    const secret = new TextEncoder().encode(JWT_SECRET)
    const expired = await new SignJWT({ ...payload })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime(Math.floor(Date.now() / 1000) - 60)
      .sign(secret)

    await expect(verifyToken(expired)).rejects.toThrow()
  })

  it('rejeita token válido cujo payload não tem os campos obrigatórios', async () => {
    const secret = new TextEncoder().encode(JWT_SECRET)
    const incomplete = await new SignJWT({ foo: 'bar' })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('7d')
      .sign(secret)

    await expect(verifyToken(incomplete)).rejects.toThrow('Token com payload inválido')
  })

  it('rejeita token com role desconhecida', async () => {
    const secret = new TextEncoder().encode(JWT_SECRET)
    const badRole = await new SignJWT({ id: 'u1', email: 'a@b.com', role: 'SUPERUSER' })
      .setProtectedHeader({ alg: 'HS256' })
      .setExpirationTime('7d')
      .sign(secret)

    await expect(verifyToken(badRole)).rejects.toThrow('Token com payload inválido')
  })
})

describe('extractToken', () => {
  it('extrai o token do header Bearer', () => {
    expect(extractToken('Bearer abc.def.ghi')).toBe('abc.def.ghi')
  })

  it('retorna null para header ausente ou malformado', () => {
    expect(extractToken(null)).toBeNull()
    expect(extractToken('Basic abc')).toBeNull()
    expect(extractToken('abc.def.ghi')).toBeNull()
  })
})
