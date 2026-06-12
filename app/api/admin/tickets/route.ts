import { NextRequest } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getPaginationParams, getRequestId, getSearchParams, ok, serverError, withRole } from '@/lib/api-helpers'

type AdminTicketRow = Record<string, unknown> & {
  id: string
  code?: string | null
  status?: string | null
  order_id?: string | null
  owner?: { name?: string | null; email?: string | null } | null
  event?: { title?: string | null } | null
  ticket_type?: { name?: string | null } | null
  order?: { payment_external_id?: string | null } | null
}

function matchesTicketSearch(ticket: AdminTicketRow, term: string) {
  if (!term) return true
  const haystack = [
    ticket.id,
    ticket.code,
    ticket.status,
    ticket.order_id,
    ticket.owner?.name,
    ticket.owner?.email,
    ticket.event?.title,
    ticket.ticket_type?.name,
    ticket.order?.payment_external_id,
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
        .from('tickets')
        .select(
          `
          *,
          owner:users(id, name, email),
          event:events(id, title, date, location, address),
          ticket_type:ticket_types(id, name, price_cents),
          order:orders(id, status, total_cents, payment_provider, payment_external_id)
        `,
          { count: 'exact' }
        )
        .order('created_at', { ascending: false })
        .range(from, to)

      if (error) throw error

      const rows = (data || []) as AdminTicketRow[]
      const filtered = q ? rows.filter((ticket) => matchesTicketSearch(ticket, q)) : rows
      const paginated = q ? filtered.slice((page - 1) * limit, page * limit) : filtered
      const total = q ? filtered.length : count || 0

      return ok(
        {
          tickets: paginated,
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
        route: '/api/admin/tickets',
        operation: 'listAdminTickets',
        module: 'admin',
        userId: user.id,
      })
    }
  })
}
