import { NextRequest } from 'next/server'
import { OrderService } from '@/services/order.service'
import { TicketService } from '@/services/ticket.service'
import { withAuth, ok, errorResponse, serverError } from '@/lib/api-helpers'

const orderService = new OrderService()
const ticketService = new TicketService()

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withAuth(_request, async (user) => {
    try {
      const { id: orderId } = await params
      const order = await orderService.findById(orderId)
      if (!order) return errorResponse('Pedido não encontrado', 404)
      if (order.user_id !== user.id && user.role !== 'ADMIN') {
        return errorResponse('Acesso negado', 403)
      }

      const tickets =
        order.status === 'paid' ? await ticketService.listByOrder(orderId) : []

      return ok({ ...order, tickets })
    } catch (err) {
      return serverError(err)
    }
  })
}
