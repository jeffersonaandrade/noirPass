import { NextRequest } from 'next/server'
import { TicketTypeService } from '@/services/ticket-type.service'
import { EventService } from '@/services/event.service'
import { createTicketTypeSchema } from '@/schemas/ticket-type.schema'
import { withRole, ok, created, errorResponse, serverError } from '@/lib/api-helpers'

const ticketTypeService = new TicketTypeService()
const eventService = new EventService()

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id: eventId } = await params
    const includeAll = request.nextUrl.searchParams.get('all') === '1'

    if (includeAll) {
      return withRole(request, ['PRODUCER', 'ADMIN'], async (user) => {
        const canModify = await eventService.canUserModifyEvent(eventId, user.id, user.role)
        if (!canModify) return errorResponse('Acesso negado', 403)

        const types = await ticketTypeService.listByEvent(eventId, false)
        return ok(types)
      })
    }

    const types = await ticketTypeService.listByEvent(eventId, true)

    if (types.length === 0) {
      const event = await eventService.findEventById(eventId)
      if (event && (event.valor === 0 || event.valor === null)) {
        const defaultType = await ticketTypeService.ensureDefaultFreeType(eventId)
        return ok([defaultType])
      }
    }

    return ok(types)
  } catch (err) {
    return serverError(err)
  }
}

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withRole(request, ['PRODUCER', 'ADMIN'], async (user) => {
    try {
      const { id: eventId } = await params

      const canModify = await eventService.canUserModifyEvent(eventId, user.id, user.role)
      if (!canModify) return errorResponse('Acesso negado', 403)

      const body = await request.json()
      const result = createTicketTypeSchema.safeParse(body)
      if (!result.success) return errorResponse('Dados inválidos', 400, result.error.flatten())

      const ticketType = await ticketTypeService.create(eventId, result.data)
      return created(ticketType)
    } catch (err) {
      return serverError(err)
    }
  })
}
