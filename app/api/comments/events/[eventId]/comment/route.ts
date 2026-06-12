import { NextRequest } from 'next/server'
import { CommentService } from '@/services/comment.service'
import { createCommentSchema } from '@/schemas/comment.schema'
import { supabaseAdmin } from '@/lib/supabase'
import { withAuth, created, errorResponse, serverError } from '@/lib/api-helpers'

const commentService = new CommentService()

export async function POST(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  return withAuth(request, async (user) => {
    try {
      const { eventId } = await params
      const body = await request.json()

      const result = createCommentSchema.safeParse(body)
      if (!result.success) {
        return errorResponse('Dados inválidos', 400, result.error.flatten())
      }

      const { data: event, error: eventError } = await supabaseAdmin.instance
        .from('events')
        .select('id')
        .eq('id', eventId)
        .single()

      if (eventError || !event) return errorResponse('Evento não encontrado', 404)

      const comment = await commentService.createComment(result.data, user.id, eventId)
      return created(comment)
    } catch (err) {
      return serverError(err)
    }
  })
}
