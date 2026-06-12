import { NextResponse } from 'next/server'
import { AppError, ErrorCodes, isAppError, isPostgrestError } from './errors'
import { logger, type LogContext } from './logger'

export interface ApiErrorContext extends LogContext {
  route?: string
  operation?: string
}

export function handleApiError(err: unknown, context?: ApiErrorContext): NextResponse {
  if (isAppError(err)) {
    if (err.httpStatus >= 500) {
      logger.error(err.message, err, { ...context, code: err.code, httpStatus: err.httpStatus })
    } else if (err.httpStatus >= 400) {
      logger.warn(err.message, { ...context, code: err.code, httpStatus: err.httpStatus })
    }

    const clientMessage = err.expose ? err.message : getSafeClientMessage(err.httpStatus)
    return jsonError(clientMessage, err.httpStatus)
  }

  if (isPostgrestError(err)) {
    logger.error('database error', err, {
      ...context,
      code: ErrorCodes.INTERNAL_ERROR,
      dbCode: err.code,
    })

    if (err.code === 'PGRST116') {
      return jsonError('Recurso não encontrado', 404)
    }

    return jsonError('Erro interno do servidor', 500)
  }

  if (err instanceof Error) {
    const businessMessage = err.message
    const businessStatus = mapBusinessError(businessMessage)

    if (businessStatus) {
      logger.warn(businessMessage, { ...context, code: ErrorCodes.BAD_REQUEST, httpStatus: businessStatus })
      return jsonError(businessMessage, businessStatus)
    }

    logger.error('unhandled error', err, { ...context, code: ErrorCodes.INTERNAL_ERROR })
    return jsonError('Erro interno do servidor', 500)
  }

  logger.error('unknown error', err, { ...context, code: ErrorCodes.INTERNAL_ERROR })
  return jsonError('Erro interno do servidor', 500)
}

function jsonError(message: string, status: number, details?: unknown) {
  return NextResponse.json(
    details ? { error: message, details } : { error: message },
    { status }
  )
}

function mapBusinessError(message: string): number | null {
  if (
    message.includes('Estoque') ||
    message.includes('inválido') ||
    message.includes('indisponível') ||
    message.includes('pendente') ||
    message.includes('pagamento') ||
    message.includes('negado') ||
    message.includes('gratuitos')
  ) {
    return 400
  }

  if (message.includes('não encontrado') || message.includes('nao encontrado')) {
    return 404
  }

  return null
}

function getSafeClientMessage(status: number): string {
  switch (status) {
    case 401:
      return 'Não autorizado'
    case 403:
      return 'Acesso negado'
    case 404:
      return 'Recurso não encontrado'
    case 409:
      return 'Conflito na operação'
    case 502:
      return 'Serviço de pagamento indisponível'
    default:
      return status >= 500 ? 'Erro interno do servidor' : 'Operação não permitida'
  }
}

export { AppError, ErrorCodes }
