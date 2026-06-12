import { NextRequest } from 'next/server'
import { EventService } from '@/services/event.service'
import { withRole, ok, errorResponse, serverError, getRequestId } from '@/lib/api-helpers'
import { logger } from '@/lib/logger'

const eventService = new EventService()
const log = logger.child({ module: 'events' })

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withRole(request, ['ADMIN'], async (user) => {
    const requestId = getRequestId(request)
    try {
      const { id } = await params
      const event = await eventService.findEventById(id)
      if (!event) return errorResponse('Evento não encontrado', 404)

      const rejectedEvent = await eventService.rejectEvent(id)
      log.info('event rejected', {
        requestId,
        operation: 'rejectEvent',
        eventId: id,
        userId: user.id,
      })
      return ok(rejectedEvent, 200, requestId)
    } catch (err) {
      return serverError(err, {
        requestId,
        route: '/api/events/[id]/reject',
        operation: 'rejectEvent',
        module: 'events',
        userId: user.id,
      })
    }
  })
}
