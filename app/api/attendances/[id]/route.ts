import { NextRequest } from 'next/server'
import { AttendanceService } from '@/services/attendance.service'
import { updateAttendanceSchema } from '@/schemas/attendance.schema'
import { supabaseAdmin } from '@/lib/supabase'
import { withAuth, ok, noContent, errorResponse, serverError } from '@/lib/api-helpers'

const attendanceService = new AttendanceService()

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withAuth(request, async (user) => {
    try {
      const { id } = await params

      const { data: attendance, error } = await supabaseAdmin.instance
        .from('attendances')
        .select('user_id')
        .eq('id', id)
        .single()

      if (error || !attendance) return errorResponse('Presença não encontrada', 404)

      const att = attendance as { user_id: string }
      if (att.user_id !== user.id && user.role !== 'ADMIN') {
        return errorResponse('Acesso negado', 403)
      }

      const body = await request.json()
      const result = updateAttendanceSchema.safeParse(body)
      if (!result.success) {
        return errorResponse('Dados inválidos', 400, result.error.flatten())
      }

      const updated = await attendanceService.updateAttendance(id, result.data)
      return ok(updated)
    } catch (err) {
      return serverError(err)
    }
  })
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withAuth(request, async (user) => {
    try {
      const { id } = await params

      const { data: attendance, error } = await supabaseAdmin.instance
        .from('attendances')
        .select('user_id, checked_in')
        .eq('id', id)
        .single()

      if (error || !attendance) return errorResponse('Presença não encontrada', 404)

      const att = attendance as { user_id: string; checked_in: boolean }
      if (att.user_id !== user.id && user.role !== 'ADMIN') {
        return errorResponse('Acesso negado', 403)
      }

      if (att.checked_in) {
        return errorResponse('Não é possível cancelar presença após o check-in no evento', 400)
      }

      await attendanceService.deleteAttendance(id)
      return noContent()
    } catch (err) {
      return serverError(err)
    }
  })
}
