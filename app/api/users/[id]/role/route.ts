import { NextRequest } from 'next/server'
import { UserService } from '@/services/user.service'
import { updateUserRoleSchema } from '@/schemas/user.schema'
import { withRole, ok, errorResponse, serverError, getRequestId, parseJsonBody } from '@/lib/api-helpers'
import { logger } from '@/lib/logger'

const userService = new UserService()
const log = logger.child({ module: 'users' })

export async function PATCH(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withRole(request, ['ADMIN'], async (admin) => {
    const requestId = getRequestId(request)

    try {
      const { id } = await params
      const parsed = await parseJsonBody(request)
      if ('error' in parsed) return parsed.error

      const result = updateUserRoleSchema.safeParse(parsed.data)
      if (!result.success) {
        return errorResponse('Dados inválidos', 400, result.error.flatten())
      }

      const target = await userService.findUserById(id)
      if (!target) return errorResponse('Usuário não encontrado', 404)

      const user = await userService.updateUserRole(id, result.data.role)

      log.info('user role updated', {
        requestId,
        operation: 'updateUserRole',
        userId: id,
        adminId: admin.id,
        newRole: result.data.role,
      })

      return ok(user, 200, requestId)
    } catch (err) {
      return serverError(err, {
        requestId,
        route: '/api/users/[id]/role',
        operation: 'updateUserRole',
        module: 'users',
      })
    }
  })
}
