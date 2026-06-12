import { NextRequest } from 'next/server'
import { AttendanceService } from '@/services/attendance.service'
import { withAuth, getSearchParams, ok, serverError } from '@/lib/api-helpers'

const attendanceService = new AttendanceService()

export async function GET(request: NextRequest) {
  return withAuth(request, async (user) => {
    try {
      const params = getSearchParams(request)
      const page = parseInt(params.get('page') || '1') || 1
      const limit = parseInt(params.get('limit') || '10') || 10
      const result = await attendanceService.listAttendancesByUser(user.id, page, limit)
      return ok(result)
    } catch (err) {
      return serverError(err)
    }
  })
}
