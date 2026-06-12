import { SignJWT, jwtVerify } from 'jose'
import { getEnv } from './env'

export type UserRoleType = 'CLIENT' | 'PRODUCER' | 'ADMIN'

export interface JwtPayload {
  id: string
  email: string
  role: UserRoleType
}

function getSecret() {
  const env = getEnv()
  return new TextEncoder().encode(env.JWT_SECRET)
}

export async function signToken(payload: JwtPayload): Promise<string> {
  return await new SignJWT({ ...payload })
    .setProtectedHeader({ alg: 'HS256' })
    .setExpirationTime('7d')
    .setIssuedAt()
    .sign(getSecret())
}

const VALID_ROLES: UserRoleType[] = ['CLIENT', 'PRODUCER', 'ADMIN']

export async function verifyToken(token: string): Promise<JwtPayload> {
  const { payload } = await jwtVerify(token, getSecret())
  const { id, email, role } = payload as Record<string, unknown>

  if (
    typeof id !== 'string' || !id ||
    typeof email !== 'string' || !email ||
    !VALID_ROLES.includes(role as UserRoleType)
  ) {
    throw new Error('Token com payload inválido')
  }

  return { id, email, role: role as UserRoleType }
}

export function extractToken(authHeader: string | null): string | null {
  if (!authHeader?.startsWith('Bearer ')) return null
  return authHeader.slice(7)
}
