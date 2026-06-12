import path from 'path'
import dotenv from 'dotenv'
import { SignJWT } from 'jose'

// JWT_SECRET vem do mesmo .env.local usado pelo servidor local.
// Permite testar a camada de autorização (middleware/withRole) sem depender do banco.
dotenv.config({ path: path.resolve(__dirname, '..', '..', '..', '.env.local'), override: false, quiet: true })

export type TestRole = 'CLIENT' | 'PRODUCER' | 'ADMIN'

export function jwtSecretAvailable(): boolean {
  return Boolean(process.env.JWT_SECRET)
}

export const JWT_DEP_MSG =
  'AMBIENTE INCOMPLETO: JWT_SECRET não encontrado em .env.local — necessário para assinar tokens de teste da camada de autorização.'

export async function signTestToken(
  role: TestRole,
  overrides: Partial<{ id: string; email: string; role: string; exp: string | number }> = {}
): Promise<string> {
  const secret = new TextEncoder().encode(process.env.JWT_SECRET)
  return new SignJWT({
    id: overrides.id ?? '00000000-0000-4000-8000-000000000aa1',
    email: overrides.email ?? `e2e-${role.toLowerCase()}@test.local`,
    role: overrides.role ?? role,
  })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime(overrides.exp ?? '15m')
    .setIssuedAt()
    .sign(secret)
}

/** Token sintaticamente válido porém sem os campos obrigatórios (id/email/role). */
export async function signMalformedToken(): Promise<string> {
  const secret = new TextEncoder().encode(process.env.JWT_SECRET)
  return new SignJWT({ foo: 'bar' })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('15m')
    .sign(secret)
}
