import { NextRequest } from 'next/server'
import { OrderService } from '@/services/order.service'
import { PaymentService } from '@/services/payment.service'
import { withAuth, ok, errorResponse, serverError, getRequestId, parseJsonBody } from '@/lib/api-helpers'

const orderService = new OrderService()
const paymentService = new PaymentService()

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withAuth(request, async (user) => {
    const requestId = getRequestId(request)

    try {
      const { id: orderId } = await params
      const parsed = await parseJsonBody<{ method?: 'pix' | 'card' }>(request)
      if ('error' in parsed) return parsed.error

      const method = parsed.data.method || 'pix'
      const providerName = process.env.PAYMENT_PROVIDER || 'stripe'

      const order = await orderService.findById(orderId)
      if (!order) return errorResponse('Pedido não encontrado', 404)
      if (order.user_id !== user.id) return errorResponse('Acesso negado', 403)

      const intent = await paymentService.createPaymentIntent(orderId, method, providerName as 'stripe' | 'mercadopago' | 'asaas')

      const { supabaseAdmin } = await import('@/lib/supabase')
      await supabaseAdmin.instance
        .from('orders')
        .update({
          payment_provider: intent.provider,
          payment_external_id: intent.external_id,
        })
        .eq('id', orderId)

      return ok({ ...intent, order }, 200, requestId)
    } catch (err) {
      return serverError(err, {
        requestId,
        route: '/api/orders/[id]/pay',
        operation: 'createPaymentIntent',
        module: 'orders',
        userId: user.id,
      })
    }
  })
}
