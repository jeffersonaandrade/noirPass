import { NextRequest } from 'next/server'
import { OrderService } from '@/services/order.service'
import { EventService } from '@/services/event.service'
import { orderEventService } from '@/services/order-event.service'
import { withAuth, ok, errorResponse, serverError, getRequestId } from '@/lib/api-helpers'

const orderService = new OrderService()
const eventService = new EventService()

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withAuth(request, async (user) => {
    const requestId = getRequestId(request)

    try {
      const { id: orderId } = await params
      const order = await orderService.findById(orderId)
      if (!order) return errorResponse('Pedido não encontrado', 404)

      if (user.role === 'ADMIN') {
        const events = await orderEventService.getTimeline(orderId)
        return ok({ order_id: orderId, events }, 200, requestId)
      }

      if (user.role === 'PRODUCER') {
        const canModify = await eventService.canUserModifyEvent(order.event_id, user.id, user.role)
        if (!canModify) return errorResponse('Acesso negado', 403)
        const events = await orderEventService.getTimeline(orderId)
        return ok({ order_id: orderId, events }, 200, requestId)
      }

      if (order.user_id !== user.id) return errorResponse('Acesso negado', 403)

      const events = await orderEventService.getTimeline(orderId)
      return ok({ order_id: orderId, events }, 200, requestId)
    } catch (err) {
      return serverError(err, {
        requestId,
        route: '/api/orders/[id]/events',
        operation: 'getOrderTimeline',
        module: 'orders',
        userId: user.id,
      })
    }
  })
}
