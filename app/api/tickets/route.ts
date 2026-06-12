import { NextRequest } from 'next/server'
import { TicketService } from '@/services/ticket.service'
import { withAuth, getSearchParams, ok, serverError } from '@/lib/api-helpers'

const ticketService = new TicketService()

export async function GET(request: NextRequest) {
  return withAuth(request, async (user) => {
    try {
      const params = getSearchParams(request)
      const page = parseInt(params.get('page') || '1') || 1
      const limit = parseInt(params.get('limit') || '50') || 50
      const result = await ticketService.listByUser(user.id, page, limit)
      return ok(result)
    } catch (err) {
      return serverError(err)
    }
  })
}
