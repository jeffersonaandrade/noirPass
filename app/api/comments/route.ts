import { NextRequest } from 'next/server'
import { CommentService } from '@/services/comment.service'
import { withAuth, getSearchParams, ok, serverError } from '@/lib/api-helpers'

const commentService = new CommentService()

export async function GET(request: NextRequest) {
  return withAuth(request, async (user) => {
    try {
      const params = getSearchParams(request)
      const page = parseInt(params.get('page') || '1') || 1
      const limit = parseInt(params.get('limit') || '10') || 10
      const result = await commentService.listCommentsByUser(user.id, page, limit)
      return ok(result)
    } catch (err) {
      return serverError(err)
    }
  })
}
