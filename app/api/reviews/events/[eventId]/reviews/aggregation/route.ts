import { NextRequest } from 'next/server'
import { ReviewService } from '@/services/review.service'
import { ok, serverError } from '@/lib/api-helpers'

const reviewService = new ReviewService()

export async function GET(_request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  try {
    const { eventId } = await params
    const aggregation = await reviewService.getReviewsAggregation(eventId)
    return ok(aggregation)
  } catch (err) {
    return serverError(err)
  }
}
