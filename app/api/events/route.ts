import { NextRequest } from 'next/server'
import { EventService } from '@/services/event.service'
import { eventQuerySchema, createEventSchema } from '@/schemas/event.schema'
import { withRole, getSearchParams, ok, created, errorResponse, serverError } from '@/lib/api-helpers'

const eventService = new EventService()

export async function GET(request: NextRequest) {
  try {
    const params = getSearchParams(request)
    const queryObj = Object.fromEntries(params.entries())
    const result = eventQuerySchema.safeParse(queryObj)
    if (!result.success) {
      return errorResponse('Parâmetros inválidos', 400, result.error.flatten())
    }
    const events = await eventService.listEvents(result.data)
    return ok(events)
  } catch (err) {
    return serverError(err)
  }
}

export async function POST(request: NextRequest) {
  return withRole(request, ['PRODUCER', 'ADMIN'], async (user) => {
    try {
      const body = await request.json()
      const result = createEventSchema.safeParse(body)
      if (!result.success) {
        return errorResponse('Dados inválidos', 400, result.error.flatten())
      }
      const event = await eventService.createEvent(result.data, user.id)
      return created(event)
    } catch (err) {
      return serverError(err)
    }
  })
}
