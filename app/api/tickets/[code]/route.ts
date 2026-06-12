import { NextRequest } from 'next/server'
import { TicketService } from '@/services/ticket.service'
import { EventService } from '@/services/event.service'
import { withAuth, ok, errorResponse, serverError } from '@/lib/api-helpers'

const ticketService = new TicketService()
const eventService = new EventService()

export async function GET(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  return withAuth(request, async (user) => {
    try {
      const { code } = await params
      const ticket = await ticketService.findByCode(code)
      if (!ticket) return errorResponse('Ingresso não encontrado', 404)

      if (user.role === 'ADMIN') {
        return ok(ticket)
      }

      if (ticket.owner_user_id === user.id) {
        return ok(ticket)
      }

      if (user.role === 'PRODUCER') {
        const canModify = await eventService.canUserModifyEvent(ticket.event_id, user.id, user.role)
        if (!canModify) {
          return errorResponse('Acesso negado', 403)
        }
        const { owner, ...ticketWithoutOwnerEmail } = ticket as typeof ticket & {
          owner?: { id: string; name: string; email?: string }
        }
        return ok({
          ...ticketWithoutOwnerEmail,
          owner: owner ? { id: owner.id, name: owner.name } : undefined,
        })
      }

      return errorResponse('Acesso negado', 403)
    } catch (err) {
      return serverError(err)
    }
  })
}
