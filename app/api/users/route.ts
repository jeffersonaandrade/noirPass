import { NextRequest } from 'next/server'
import { UserService } from '@/services/user.service'
import { withRole, getSearchParams, serverError } from '@/lib/api-helpers'
import { ok } from '@/lib/api-helpers'

const userService = new UserService()

export async function GET(request: NextRequest) {
  return withRole(request, ['ADMIN'], async () => {
    try {
      const params = getSearchParams(request)
      const page = parseInt(params.get('page') || '1') || 1
      const limit = parseInt(params.get('limit') || '10') || 10
      const result = await userService.listUsers(page, limit)
      return ok(result)
    } catch (err) {
      return serverError(err)
    }
  })
}
