import { EventService } from '@/services/event.service'
import { ok, serverError } from '@/lib/api-helpers'

const eventService = new EventService()

export async function GET() {
  try {
    const tags = await eventService.getDistinctTags()
    return ok({ tags })
  } catch (err) {
    return serverError(err)
  }
}
