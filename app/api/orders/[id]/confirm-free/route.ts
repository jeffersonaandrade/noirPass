import { NextRequest } from 'next/server'
import { OrderService } from '@/services/order.service'
import { withAuth, ok, serverError, getRequestId } from '@/lib/api-helpers'
import { orderEventService } from '@/services/order-event.service'
import { logger } from '@/lib/logger'

const orderService = new OrderService()
const log = logger.child({ module: 'orders' })

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withAuth(request, async (user) => {
    const requestId = getRequestId(request)

    try {
      const { id: orderId } = await params
      const result = await orderService.confirmFreeOrder(orderId, user.id)

      try {
        const { EmailService } = await import('@/services/email.service')
        await new EmailService().sendOrderConfirmation(user.id, result.order, result.tickets)
        await orderEventService.append({
          orderId,
          eventType: 'EMAIL_SENT',
          source: 'email',
          statusBefore: 'paid',
          statusAfter: 'paid',
          payload: { template: 'order_confirmation', free: true },
        })
      } catch (emailErr) {
        await orderEventService.append({
          orderId,
          eventType: 'EMAIL_FAILED',
          source: 'email',
          payload: { template: 'order_confirmation', free: true },
        })
        log.warn('confirmation email failed', emailErr, {
          requestId,
          operation: 'sendOrderConfirmation',
          orderId,
          userId: user.id,
        })
      }

      return ok(result, 200, requestId)
    } catch (err) {
      return serverError(err, {
        requestId,
        route: '/api/orders/[id]/confirm-free',
        operation: 'confirmFreeOrder',
        module: 'orders',
        userId: user.id,
      })
    }
  })
}
