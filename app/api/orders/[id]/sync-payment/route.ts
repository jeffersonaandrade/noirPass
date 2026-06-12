import { NextRequest } from 'next/server'
import { OrderService } from '@/services/order.service'
import { PaymentService } from '@/services/payment.service'
import { orderEventService } from '@/services/order-event.service'
import { withRole, ok, errorResponse, serverError, getRequestId } from '@/lib/api-helpers'
import { logger } from '@/lib/logger'

const orderService = new OrderService()
const paymentService = new PaymentService()
const log = logger.child({ module: 'orders' })

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withRole(request, ['ADMIN'], async (user) => {
    const requestId = getRequestId(request)

    try {
      const { id: orderId } = await params
      const order = await orderService.findById(orderId)
      if (!order) return errorResponse('Pedido não encontrado', 404)
      if (order.status === 'paid') {
        return ok({ message: 'Pedido já pago', order }, 200, requestId)
      }
      if (!order.payment_external_id) {
        return errorResponse('Pedido sem referência de pagamento externo', 400)
      }

      const provider = (order.payment_provider || 'mercadopago') as 'mercadopago' | 'stripe'
      await orderEventService.appendFinancial({
        orderId,
        eventType: 'SYNC_PAYMENT_ADMIN',
        source: 'admin',
        provider,
        statusBefore: order.status,
        statusAfter: 'paid',
        payload: { payment_external_id: order.payment_external_id },
      })

      const result = await paymentService.processWebhook(
        provider,
        order.payment_external_id,
        orderId,
        'approved'
      )

      log.info('payment synced manually', {
        requestId,
        operation: 'syncPayment',
        orderId,
        userId: user.id,
        eventId: order.event_id,
        provider,
      })

      return ok({ message: 'Pagamento sincronizado', result }, 200, requestId)
    } catch (err) {
      return serverError(err, {
        requestId,
        route: '/api/orders/[id]/sync-payment',
        operation: 'syncPayment',
        module: 'orders',
        userId: user.id,
      })
    }
  })
}
