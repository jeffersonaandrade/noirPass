import { NextRequest } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { withAuth, getSearchParams, ok, serverError } from '@/lib/api-helpers'

export async function GET(request: NextRequest) {
  return withAuth(request, async (user) => {
    try {
      const params = getSearchParams(request)
      const page = parseInt(params.get('page') || '1') || 1
      const limit = parseInt(params.get('limit') || '10') || 10

      const { data: reviews } = await supabaseAdmin.instance
        .from('reviews')
        .select(`
          *,
          user:users(id, name, email),
          event:events(id, title)
        `)
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .range((page - 1) * limit, page * limit - 1)

      const { count } = await supabaseAdmin.instance
        .from('reviews')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)

      return ok({
        reviews: reviews || [],
        pagination: {
          page,
          limit,
          total: count || 0,
          totalPages: Math.ceil((count || 0) / limit)
        }
      })
    } catch (err) {
      return serverError(err)
    }
  })
}
