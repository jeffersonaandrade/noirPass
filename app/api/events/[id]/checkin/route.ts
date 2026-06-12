import { NextRequest } from 'next/server'
import { EventService } from '@/services/event.service'
import { TicketService, asCheckinNotFoundError } from '@/services/ticket.service'
import { AttendanceService } from '@/services/attendance.service'
import { withAuth, ok, errorResponse, serverError, getRequestId, parseJsonBody } from '@/lib/api-helpers'
import { logger } from '@/lib/logger'

const eventService = new EventService()
const ticketService = new TicketService()
const attendanceService = new AttendanceService()
const log = logger.child({ module: 'checkin' })

const LEGACY_CHECKIN = process.env.LEGACY_CHECKIN === 'true'

export async function POST(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withAuth(request, async (user) => {
    const requestId = getRequestId(request)

    try {
      const { id: eventId } = await params
      const parsed = await parseJsonBody<{ ticket_code?: string; method?: 'manual' | 'camera' }>(request)
      if ('error' in parsed) return parsed.error

      const { ticket_code, method } = parsed.data

      if (!ticket_code) {
        return errorResponse('ticket_code é obrigatório', 400)
      }

      const canModify = await eventService.canUserModifyEvent(eventId, user.id, user.role)
      if (!canModify) {
        return errorResponse('Apenas o produtor do evento ou um administrador podem realizar check-in', 403)
      }

      try {
        const ticket = await ticketService.checkinByCode(
          eventId,
          ticket_code,
          user.id,
          method || 'manual'
        )
        log.info('checkin via ticket successful', {
          requestId,
          operation: 'checkinByCode',
          eventId,
          userId: user.id,
          method: method || 'manual',
        })
        return ok({ message: 'Check-in realizado com sucesso', ticket }, 200, requestId)
      } catch (ticketErr) {
        const mapped = asCheckinNotFoundError(ticketErr)
        if (mapped) {
          return errorResponse('Ingresso inválido ou já utilizado', 404)
        }

        if (!LEGACY_CHECKIN) {
          const supabaseErr = ticketErr as { code?: string }
          if (supabaseErr?.code === 'PGRST116') {
            return errorResponse('Ingresso inválido ou já utilizado', 404)
          }
          throw ticketErr
        }

        log.warn('ticket checkin failed, trying legacy attendance', ticketErr, {
          requestId,
          operation: 'checkinByCode',
          eventId,
        })

        try {
          const attendance = await attendanceService.checkinByTicketCode(eventId, ticket_code)
          log.info('checkin via legacy attendance successful', {
            requestId,
            operation: 'checkinByTicketCode',
            eventId,
          })
          return ok({ message: 'Check-in realizado com sucesso', attendance }, 200, requestId)
        } catch (attendanceErr) {
          const supabaseErr = attendanceErr as { code?: string }
          if (supabaseErr?.code === 'PGRST116') {
            return errorResponse('Ingresso inválido ou já utilizado', 404)
          }
          throw attendanceErr
        }
      }
    } catch (err: unknown) {
      const mapped = asCheckinNotFoundError(err)
      if (mapped) {
        return errorResponse('Ingresso inválido ou já utilizado', 404)
      }

      const supabaseErr = err as { code?: string }
      if (supabaseErr?.code === 'PGRST116') {
        return errorResponse('Ingresso inválido ou já utilizado', 404)
      }
      return serverError(err, {
        requestId,
        route: '/api/events/[id]/checkin',
        operation: 'checkin',
        module: 'checkin',
        userId: user.id,
      })
    }
  })
}
