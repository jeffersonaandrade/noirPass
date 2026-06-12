import { NextRequest, NextResponse } from 'next/server'
import { verifyToken, extractToken } from '@/lib/auth'
import { logger } from '@/lib/logger'

const PROTECTED_PAGES = ['/profile', '/wallet', '/orders', '/notifications']
const PRODUCER_PAGES = ['/producer', '/events/create']
const ADMIN_PAGES = ['/admin']

const log = logger.child({ module: 'middleware' })

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  const isProtectedPage = PROTECTED_PAGES.some((p) => pathname.startsWith(p))
  const isProducerPage = PRODUCER_PAGES.some((p) => pathname.startsWith(p))
  const isAdminPage = ADMIN_PAGES.some((p) => pathname.startsWith(p))

  if (!isProtectedPage && !isProducerPage && !isAdminPage) {
    return NextResponse.next()
  }

  const authHeader = request.headers.get('authorization')
  const cookieToken = request.cookies.get('token')?.value
  const token = extractToken(authHeader) ?? cookieToken ?? null

  if (!token) {
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(loginUrl)
  }

  try {
    const payload = await verifyToken(token)

    if (isProducerPage && payload.role !== 'PRODUCER' && payload.role !== 'ADMIN') {
      log.warn('access denied: insufficient role for producer page', {
        operation: 'middleware',
        path: pathname,
        userId: payload.id,
      })
      return NextResponse.redirect(new URL('/', request.url))
    }

    if (isAdminPage && payload.role !== 'ADMIN') {
      log.warn('access denied: insufficient role for admin page', {
        operation: 'middleware',
        path: pathname,
        userId: payload.id,
      })
      return NextResponse.redirect(new URL('/', request.url))
    }

    return NextResponse.next()
  } catch {
    if (process.env.NODE_ENV === 'development') {
      log.warn('invalid token in middleware', {
        operation: 'verifyToken',
        path: pathname,
      })
    }
    const loginUrl = new URL('/login', request.url)
    loginUrl.searchParams.set('redirect', pathname)
    return NextResponse.redirect(loginUrl)
  }
}

export const config = {
  matcher: ['/profile/:path*', '/wallet/:path*', '/orders/:path*', '/notifications/:path*', '/producer/:path*', '/events/create/:path*', '/admin/:path*'],
}
