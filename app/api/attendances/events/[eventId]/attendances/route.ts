import { NextRequest } from 'next/server'
import { AttendanceService } from '@/services/attendance.service'
import { EventService } from '@/services/event.service'
import { withRole, getSearchParams, ok, errorResponse, serverError } from '@/lib/api-helpers'

const attendanceService = new AttendanceService()
const eventService = new EventService()

export async function GET(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  return withRole(request, ['PRODUCER', 'ADMIN'], async (user) => {
    try {
      const { eventId } = await params

      const canModify = await eventService.canUserModifyEvent(eventId, user.id, user.role)
      if (!canModify) {
        return errorResponse('Acesso negado. Permissões insuficientes.', 403)
      }

      const searchParams = getSearchParams(request)
      const page = parseInt(searchParams.get('page') || '1') || 1
      const limit = parseInt(searchParams.get('limit') || '10') || 10
      const result = await attendanceService.listAttendancesByEvent(eventId, page, limit)
      return ok(result)
    } catch (err) {
      return serverError(err)
    }
  })
}
