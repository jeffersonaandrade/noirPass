import { NextRequest } from 'next/server'
import { ReviewService } from '@/services/review.service'
import { updateReviewSchema } from '@/schemas/review.schema'
import { withAuth, ok, noContent, errorResponse, serverError } from '@/lib/api-helpers'

const reviewService = new ReviewService()

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withAuth(request, async (user) => {
    try {
      const { id } = await params

      const review = await reviewService.findReviewById(id)
      if (!review) return errorResponse('Avaliação não encontrada', 404)

      if (review.user_id !== user.id && user.role !== 'ADMIN') {
        return errorResponse('Acesso negado', 403)
      }

      const body = await request.json()
      const result = updateReviewSchema.safeParse(body || {})
      if (!result.success) {
        return errorResponse('Dados inválidos', 400, result.error.flatten())
      }

      const updated = await reviewService.updateReview(id, result.data)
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

      const review = await reviewService.findReviewById(id)
      if (!review) return errorResponse('Avaliação não encontrada', 404)

      const canDelete = await reviewService.canUserDeleteReview(id, user.id, user.role)
      if (!canDelete) return errorResponse('Acesso negado', 403)

      await reviewService.deleteReview(id)
      return noContent()
    } catch (err) {
      return serverError(err)
    }
  })
}
