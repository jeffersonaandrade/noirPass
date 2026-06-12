import { NextRequest } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getPaginationParams, getRequestId, getSearchParams, ok, serverError, withRole } from '@/lib/api-helpers'

type AdminCheckinRow = Record<string, unknown> & {
  id: string
  method?: string | null
  event?: { title?: string | null } | null
  scanned_by?: { name?: string | null; email?: string | null } | null
  ticket?: {
    code?: string | null
    owner?: { name?: string | null; email?: string | null } | null
  } | null
}

function matchesCheckinSearch(log: AdminCheckinRow, term: string) {
  if (!term) return true
  const haystack = [
    log.id,
    log.method,
    log.event?.title,
    log.scanned_by?.name,
    log.scanned_by?.email,
    log.ticket?.code,
    log.ticket?.owner?.name,
    log.ticket?.owner?.email,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  return haystack.includes(term)
}

export async function GET(request: NextRequest) {
  return withRole(request, ['ADMIN'], async (user) => {
    const requestId = getRequestId(request)

    try {
      const params = getSearchParams(request)
      const { page, limit } = getPaginationParams(params)
      const q = (params.get('q') || '').trim().toLowerCase()
      const fetchLimit = q ? 200 : limit
      const from = q ? 0 : (page - 1) * limit
      const to = from + fetchLimit - 1

      const { data, error, count } = await supabaseAdmin.instance
        .from('checkin_logs')
        .select(
          `
          *,
          event:events(id, title, date, location),
          scanned_by:users(id, name, email),
          ticket:tickets(
            id,
            code,
            status,
            checked_in_at,
            owner:users(id, name, email),
            ticket_type:ticket_types(id, name)
          )
        `,
          { count: 'exact' }
        )
        .order('scanned_at', { ascending: false })
        .range(from, to)

      if (error) throw error

      const rows = (data || []) as AdminCheckinRow[]
      const filtered = q ? rows.filter((log) => matchesCheckinSearch(log, q)) : rows
      const paginated = q ? filtered.slice((page - 1) * limit, page * limit) : filtered
      const total = q ? filtered.length : count || 0

      return ok(
        {
          checkins: paginated,
          pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
          },
        },
        200,
        requestId
      )
    } catch (err) {
      return serverError(err, {
        requestId,
        route: '/api/admin/checkins',
        operation: 'listAdminCheckins',
        module: 'admin',
        userId: user.id,
      })
    }
  })
}
