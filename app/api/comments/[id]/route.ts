import { NextRequest } from 'next/server'
import { CommentService } from '@/services/comment.service'
import { withAuth, noContent, errorResponse, serverError } from '@/lib/api-helpers'

const commentService = new CommentService()

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withAuth(request, async (user) => {
    try {
      const { id } = await params

      const comment = await commentService.findCommentById(id)
      if (!comment) return errorResponse('Comentário não encontrado', 404)

      const canDelete = await commentService.canUserDeleteComment(id, user.id, user.role)
      if (!canDelete) {
        return errorResponse('Acesso negado. Você só pode excluir seus próprios comentários.', 403)
      }

      await commentService.deleteComment(id)
      return noContent()
    } catch (err) {
      return serverError(err)
    }
  })
}
