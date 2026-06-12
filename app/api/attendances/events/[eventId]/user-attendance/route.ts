import { NextRequest } from 'next/server'
import { AttendanceService } from '@/services/attendance.service'
import { supabaseAdmin } from '@/lib/supabase'
import { withAuth, ok, errorResponse, serverError } from '@/lib/api-helpers'

const attendanceService = new AttendanceService()

export async function GET(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  return withAuth(request, async (user) => {
    try {
      const { eventId } = await params

      const { data: event, error: eventError } = await supabaseAdmin.instance
        .from('events')
        .select('id')
        .eq('id', eventId)
        .single()

      if (eventError || !event) return errorResponse('Evento não encontrado', 404)

      const attendance = await attendanceService.findAttendanceByUserAndEvent(user.id, eventId)
      if (!attendance) return errorResponse('Presença não encontrada', 404)

      return ok(attendance)
    } catch (err) {
      return serverError(err)
    }
  })
}
