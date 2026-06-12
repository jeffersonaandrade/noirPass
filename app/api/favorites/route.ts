import { NextRequest } from 'next/server'
import { FavoriteService } from '@/services/favorite.service'
import { withAuth, getSearchParams, ok, serverError } from '@/lib/api-helpers'

const favoriteService = new FavoriteService()

export async function GET(request: NextRequest) {
  return withAuth(request, async (user) => {
    try {
      const params = getSearchParams(request)
      const page = parseInt(params.get('page') || '1') || 1
      const limit = parseInt(params.get('limit') || '10') || 10
      const result = await favoriteService.listFavoritesByUser(user.id, page, limit)
      return ok(result)
    } catch (err) {
      return serverError(err)
    }
  })
}
