import { NextRequest } from 'next/server'
import { z } from 'zod'
import { ok, errorResponse, serverError, getRequestId, parseJsonBody } from '@/lib/api-helpers'
import { logger } from '@/lib/logger'

const log = logger.child({ module: 'auth' })

const forgotPasswordSchema = z.object({
  email: z.string().email('Email inválido'),
})

// Resposta sempre genérica — nunca revelar se o e-mail existe (enumeração de contas).
const GENERIC_MESSAGE =
  'Se existir uma conta com este e-mail, você receberá instruções em breve.'

export async function POST(request: NextRequest) {
  const requestId = getRequestId(request)

  try {
    const parsed = await parseJsonBody(request)
    if ('error' in parsed) return parsed.error

    const result = forgotPasswordSchema.safeParse(parsed.data)
    if (!result.success) {
      return errorResponse('Dados inválidos', 400, result.error.flatten())
    }

    // V1: stub sem envio real de e-mail. O log interno permite auditar solicitações
    // sem expor nada ao cliente.
    log.info('password reset requested', { requestId, operation: 'forgotPassword' })

    return ok({ message: GENERIC_MESSAGE }, 200, requestId)
  } catch (err) {
    return serverError(err, {
      requestId,
      route: '/api/auth/forgot-password',
      operation: 'forgotPassword',
      module: 'auth',
    })
  }
}
