import { NextRequest } from 'next/server'
import { ReviewService } from '@/services/review.service'
import { createReviewSchema } from '@/schemas/review.schema'
import { supabaseAdmin } from '@/lib/supabase'
import { withAuth, created, errorResponse, serverError } from '@/lib/api-helpers'

const reviewService = new ReviewService()

export async function POST(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  return withAuth(request, async (user) => {
    try {
      const { eventId } = await params
      const body = await request.json()

      const result = createReviewSchema.safeParse(body)
      if (!result.success) {
        return errorResponse('Dados inválidos', 400, result.error.flatten())
      }

      const { data: eventCheck } = await supabaseAdmin.instance
        .from('events')
        .select('id')
        .eq('id', eventId)
        .single()

      if (!eventCheck) return errorResponse('Evento não encontrado', 404)

      const hasConfirmed = await reviewService.hasConfirmedAttendance(user.id, eventId)
      if (!hasConfirmed) {
        return errorResponse('Apenas quem confirmou presença no evento pode avaliá-lo.', 403)
      }

      const existing = await reviewService.findReviewByUserAndEvent(user.id, eventId)
      if (existing) {
        return errorResponse('Você já avaliou este evento. Use PUT para atualizar sua avaliação.', 409)
      }

      const review = await reviewService.createReview(result.data, user.id, eventId)
      return created(review)
    } catch (err) {
      return serverError(err)
    }
  })
}
