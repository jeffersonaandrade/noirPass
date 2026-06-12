import { NextRequest } from 'next/server'
import { UserService } from '@/services/user.service'
import { loginSchema } from '@/schemas/user.schema'
import { signToken } from '@/lib/auth'
import { ok, errorResponse, serverError, getRequestId, parseJsonBody } from '@/lib/api-helpers'
import { logger } from '@/lib/logger'

const userService = new UserService()
const log = logger.child({ module: 'auth' })

export async function POST(request: NextRequest) {
  const requestId = getRequestId(request)

  try {
    const parsed = await parseJsonBody(request)
    if ('error' in parsed) return parsed.error

    const result = loginSchema.safeParse(parsed.data)
    if (!result.success) {
      return errorResponse('Dados inválidos', 400, result.error.flatten())
    }

    const user = await userService.findUserByEmail(result.data.email)
    if (!user) {
      log.warn('login failed', { requestId, operation: 'login', reason: 'invalid_credentials' })
      return errorResponse('Credenciais inválidas', 401)
    }

    const isValidPassword = await userService.verifyPassword(result.data.password, user.password)
    if (!isValidPassword) {
      log.warn('login failed', { requestId, operation: 'login', userId: user.id, reason: 'invalid_credentials' })
      return errorResponse('Credenciais inválidas', 401)
    }

    const token = await signToken({ id: user.id, email: user.email, role: user.role })
    const { password: _, ...userWithoutPassword } = user

    log.info('login successful', { requestId, operation: 'login', userId: user.id })

    return ok({ user: userWithoutPassword, token }, 200, requestId)
  } catch (err) {
    return serverError(err, { requestId, route: '/api/auth/login', operation: 'login', module: 'auth' })
  }
}
