import { NextRequest } from 'next/server'
import { ReviewService } from '@/services/review.service'
import { getSearchParams, ok, serverError } from '@/lib/api-helpers'

const reviewService = new ReviewService()

export async function GET(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  try {
    const { eventId } = await params
    const searchParams = getSearchParams(request)
    const page = parseInt(searchParams.get('page') || '1') || 1
    const limit = parseInt(searchParams.get('limit') || '10') || 10
    const result = await reviewService.listReviewsByEvent(eventId, page, limit)
    return ok(result)
  } catch (err) {
    return serverError(err)
  }
}
