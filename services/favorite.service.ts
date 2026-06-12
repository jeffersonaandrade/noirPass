import { supabaseAdmin } from '@/lib/supabase'

export class FavoriteService {

  async createFavorite(userId: string, eventId: string) {
    const { data: favorite, error } = await supabaseAdmin.instance
      .from('favorites')
      .insert({
        user_id: userId,
        event_id: eventId
      })
      .select(`
        *,
        user:users(id, name, email),
        event:events(id, title, date, location)
      `)
      .single()

    if (error) throw error
    return favorite
  }

  async deleteFavorite(userId: string, eventId: string) {
    const { error } = await supabaseAdmin.instance
      .from('favorites')
      .delete()
      .eq('user_id', userId)
      .eq('event_id', eventId)

    if (error) throw error
  }

  async findFavoriteByUserAndEvent(userId: string, eventId: string) {
    const { data: favorite, error } = await supabaseAdmin.instance
      .from('favorites')
      .select(`
        *,
        user:users(id, name, email),
        event:events(id, title, date, location)
      `)
      .eq('user_id', userId)
      .eq('event_id', eventId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return favorite
  }

  async listFavoritesByUser(userId: string, page: number = 1, limit: number = 10) {
    const from = (page - 1) * limit
    const to = from + limit - 1

    const [favoritesResult, countResult] = await Promise.all([
      supabaseAdmin.instance
        .from('favorites')
        .select(`
          *,
          user:users(id, name, email),
          event:events(id, title, date, location)
        `, { count: 'exact' })
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .range(from, to),
      supabaseAdmin.instance
        .from('favorites')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
    ])

    if (favoritesResult.error) throw favoritesResult.error
    if (countResult.error) throw countResult.error

    const total = countResult.count || 0

    return {
      favorites: favoritesResult.data || [],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  }

  async listFavoritesByEvent(eventId: string, page: number = 1, limit: number = 10) {
    const from = (page - 1) * limit
    const to = from + limit - 1

    const [favoritesResult, countResult] = await Promise.all([
      supabaseAdmin.instance
        .from('favorites')
        .select(`
          *,
          user:users(id, name, email),
          event:events(id, title, date, location)
        `, { count: 'exact' })
        .eq('event_id', eventId)
        .order('created_at', { ascending: false })
        .range(from, to),
      supabaseAdmin.instance
        .from('favorites')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', eventId)
    ])

    if (favoritesResult.error) throw favoritesResult.error
    if (countResult.error) throw countResult.error

    const total = countResult.count || 0

    return {
      favorites: favoritesResult.data || [],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  }
}
