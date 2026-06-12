import { randomUUID } from 'crypto'
import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractToken, JwtPayload, UserRoleType } from './auth'
import { handleApiError, type ApiErrorContext } from './handle-api-error'
import { logger } from './logger'

export function ok(data: unknown, status = 200, requestId?: string) {
  const headers = requestId ? { 'x-request-id': requestId } : undefined
  return NextResponse.json(data, { status, headers })
}

export function created(data: unknown, requestId?: string) {
  return ok(data, 201, requestId)
}

export function noContent() {
  return new NextResponse(null, { status: 204 })
}

export function errorResponse(message: string, status: number, details?: unknown) {
  return NextResponse.json(
    details ? { error: message, details } : { error: message },
    { status }
  )
}

export function getRequestId(request: NextRequest): string {
  return request.headers.get('x-request-id') || randomUUID()
}

export async function parseJsonBody<T = unknown>(
  request: NextRequest
): Promise<{ data: T } | { error: NextResponse }> {
  try {
    const data = (await request.json()) as T
    return { data }
  } catch {
    return { error: errorResponse('Corpo da requisição JSON inválido', 400) }
  }
}

export function serverError(err: unknown, context?: ApiErrorContext) {
  return handleApiError(err, context)
}

export async function getAuthUser(request: NextRequest): Promise<JwtPayload | null> {
  const token = extractToken(request.headers.get('authorization'))
  if (!token) return null
  try {
    return await verifyToken(token)
  } catch {
    logger.warn('invalid or expired token', {
      module: 'auth',
      operation: 'verifyToken',
      requestId: getRequestId(request),
      route: request.nextUrl.pathname,
    })
    return null
  }
}

export async function withAuth(
  request: NextRequest,
  handler: (user: JwtPayload) => Promise<NextResponse>
): Promise<NextResponse> {
  const user = await getAuthUser(request)
  if (!user) return errorResponse('Token de acesso inválido ou expirado', 401)
  return handler(user)
}

export async function withRole(
  request: NextRequest,
  roles: UserRoleType[],
  handler: (user: JwtPayload) => Promise<NextResponse>
): Promise<NextResponse> {
  return withAuth(request, async (user) => {
    if (!roles.includes(user.role)) {
      return errorResponse('Acesso negado. Permissões insuficientes.', 403)
    }
    return handler(user)
  })
}

export function getSearchParams(request: NextRequest): URLSearchParams {
  return new URL(request.url).searchParams
}

const MAX_PAGE_LIMIT = 100

export function getPaginationParams(params: URLSearchParams) {
  const rawPage = parseInt(params.get('page') || '1') || 1
  const rawLimit = parseInt(params.get('limit') || '10') || 10
  const page = Math.max(1, rawPage)
  const limit = Math.min(MAX_PAGE_LIMIT, Math.max(1, rawLimit))
  return { page, limit }
}
