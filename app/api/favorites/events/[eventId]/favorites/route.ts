import { NextRequest } from 'next/server'
import { FavoriteService } from '@/services/favorite.service'
import { getSearchParams, ok, serverError } from '@/lib/api-helpers'

const favoriteService = new FavoriteService()

export async function GET(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  try {
    const { eventId } = await params
    const searchParams = getSearchParams(request)
    const page = parseInt(searchParams.get('page') || '1') || 1
    const limit = parseInt(searchParams.get('limit') || '10') || 10
    const result = await favoriteService.listFavoritesByEvent(eventId, page, limit)
    return ok(result)
  } catch (err) {
    return serverError(err)
  }
}
