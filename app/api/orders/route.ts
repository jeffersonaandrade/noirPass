import { NextRequest } from 'next/server'
import { NextResponse } from 'next/server'
import { OrderService } from '@/services/order.service'
import { createOrderSchema } from '@/schemas/order.schema'
import { withAuth, created, errorResponse, serverError, getRequestId, parseJsonBody } from '@/lib/api-helpers'

const orderService = new OrderService()

export async function GET(request: NextRequest) {
  return withAuth(request, async (user) => {
    const requestId = getRequestId(request)

    try {
      const { searchParams } = new URL(request.url)
      const page = Math.max(1, Number(searchParams.get('page') || 1))
      const limit = Math.min(100, Math.max(1, Number(searchParams.get('limit') || 20)))

      const result = await orderService.listByUser(user.id, page, limit)
      return NextResponse.json(result, { headers: { 'x-request-id': requestId } })
    } catch (err) {
      return serverError(err, {
        requestId,
        route: '/api/orders',
        operation: 'listOrders',
        module: 'orders',
        userId: user.id,
      })
    }
  })
}

export async function POST(request: NextRequest) {
  return withAuth(request, async (user) => {
    const requestId = getRequestId(request)

    try {
      const parsed = await parseJsonBody(request)
      if ('error' in parsed) return parsed.error

      const result = createOrderSchema.safeParse(parsed.data)
      if (!result.success) return errorResponse('Dados inválidos', 400, result.error.flatten())

      const order = await orderService.createOrder(user.id, result.data)
      return created(order, requestId)
    } catch (err) {
      return serverError(err, {
        requestId,
        route: '/api/orders',
        operation: 'createOrder',
        module: 'orders',
        userId: user.id,
      })
    }
  })
}
