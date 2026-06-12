import { NextRequest } from 'next/server'
import { FavoriteService } from '@/services/favorite.service'
import { supabaseAdmin } from '@/lib/supabase'
import { withAuth, created, noContent, errorResponse, serverError } from '@/lib/api-helpers'

const favoriteService = new FavoriteService()

export async function POST(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  return withAuth(request, async (user) => {
    try {
      const { eventId } = await params

      const { data: event, error: eventError } = await supabaseAdmin.instance
        .from('events')
        .select('id')
        .eq('id', eventId)
        .single()

      if (eventError || !event) return errorResponse('Evento não encontrado', 404)

      const existingFavorite = await favoriteService.findFavoriteByUserAndEvent(user.id, eventId)
      if (existingFavorite) return errorResponse('Evento já está nos favoritos', 409)

      const favorite = await favoriteService.createFavorite(user.id, eventId)
      return created(favorite)
    } catch (err) {
      return serverError(err)
    }
  })
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ eventId: string }> }) {
  return withAuth(request, async (user) => {
    try {
      const { eventId } = await params

      const existingFavorite = await favoriteService.findFavoriteByUserAndEvent(user.id, eventId)
      if (!existingFavorite) return errorResponse('Evento não está nos favoritos', 404)

      await favoriteService.deleteFavorite(user.id, eventId)
      return noContent()
    } catch (err) {
      return serverError(err)
    }
  })
}
