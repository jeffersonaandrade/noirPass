import { NextRequest } from 'next/server'
import { AttendanceService } from '@/services/attendance.service'
import { createAttendanceSchema } from '@/schemas/attendance.schema'
import { supabaseAdmin } from '@/lib/supabase'
import { withAuth, created, errorResponse, serverError } from '@/lib/api-helpers'

const attendanceService = new AttendanceService()

export async function POST(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  return withAuth(request, async (user) => {
    try {
      const { eventId } = await params
      const body = await request.json().catch(() => ({}))

      const result = createAttendanceSchema.safeParse(body)
      if (!result.success) {
        return errorResponse('Dados inválidos', 400, result.error.flatten())
      }

      const { data: event, error: eventError } = await supabaseAdmin.instance
        .from('events')
        .select('id')
        .eq('id', eventId)
        .single()

      if (eventError || !event) return errorResponse('Evento não encontrado', 404)

      const attendance = await attendanceService.createAttendance(result.data, user.id, eventId)
      return created(attendance)
    } catch (err) {
      return serverError(err)
    }
  })
}
