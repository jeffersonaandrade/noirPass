import { NextRequest } from 'next/server'
import { EventService } from '@/services/event.service'
import { TicketTypeBusinessError, TicketTypeService } from '@/services/ticket-type.service'
import { updateTicketTypeSchema } from '@/schemas/ticket-type.schema'
import { withRole, ok, errorResponse, serverError } from '@/lib/api-helpers'

const ticketTypeService = new TicketTypeService()
const eventService = new EventService()

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withRole(request, ['PRODUCER', 'ADMIN'], async (user) => {
    try {
      const { id: ticketTypeId } = await params
      const existing = await ticketTypeService.findById(ticketTypeId)
      if (!existing) return errorResponse('Lote não encontrado', 404)

      const canModify = await eventService.canUserModifyEvent(existing.event_id, user.id, user.role)
      if (!canModify) return errorResponse('Acesso negado', 403)

      const body = await request.json()
      const result = updateTicketTypeSchema.safeParse(body)
      if (!result.success) return errorResponse('Dados inválidos', 400, result.error.flatten())

      const updated = await ticketTypeService.updateWithRules(ticketTypeId, result.data)
      return ok(updated)
    } catch (err) {
      if (err instanceof TicketTypeBusinessError) {
        if (err.code === 'NOT_FOUND') return errorResponse(err.message, 404)
        return errorResponse(err.message, 400)
      }
      return serverError(err)
    }
  })
}
