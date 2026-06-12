import { NextRequest } from 'next/server'
import { UserService } from '@/services/user.service'
import { updateUserSchema } from '@/schemas/user.schema'
import { withAuth, ok, noContent, errorResponse, serverError } from '@/lib/api-helpers'

const userService = new UserService()

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withAuth(request, async (authUser) => {
    try {
      const { id } = await params
      if (authUser.id !== id && authUser.role !== 'ADMIN') {
        return errorResponse('Acesso negado', 403)
      }
      const user = await userService.findUserById(id)
      if (!user) return errorResponse('Usuário não encontrado', 404)
      return ok(user)
    } catch (err) {
      return serverError(err)
    }
  })
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withAuth(request, async (authUser) => {
    try {
      const { id } = await params

      if (authUser.id !== id && authUser.role !== 'ADMIN') {
        return errorResponse('Acesso negado', 403)
      }

      const body = await request.json()
      const result = updateUserSchema.safeParse(body)
      if (!result.success) {
        return errorResponse('Dados inválidos', 400, result.error.flatten())
      }

      const user = await userService.updateUser(id, result.data)
      if (!user) return errorResponse('Usuário não encontrado', 404)

      return ok(user)
    } catch (err) {
      return serverError(err)
    }
  })
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withAuth(request, async (authUser) => {
    try {
      if (authUser.role !== 'ADMIN') {
        return errorResponse('Acesso negado. Permissões insuficientes.', 403)
      }

      const { id } = await params
      const user = await userService.findUserById(id)
      if (!user) return errorResponse('Usuário não encontrado', 404)

      await userService.deleteUser(id)
      return noContent()
    } catch (err) {
      return serverError(err)
    }
  })
}
