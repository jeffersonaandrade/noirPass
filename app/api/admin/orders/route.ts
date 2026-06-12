import { NextRequest } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getPaginationParams, getRequestId, getSearchParams, ok, serverError, withRole } from '@/lib/api-helpers'

type AdminOrderRow = Record<string, unknown> & {
  id: string
  payment_provider?: string | null
  payment_external_id?: string | null
  user?: { name?: string | null; email?: string | null } | null
  event?: { title?: string | null; location?: string | null } | null
}

type TicketSummaryRow = {
  id: string
  order_id: string
  code: string
  status: string
  checked_in_at?: string | null
  created_at?: string
}

function matchesOrderSearch(order: AdminOrderRow, term: string) {
  if (!term) return true
  const haystack = [
    order.id,
    order.payment_provider,
    order.payment_external_id,
    order.user?.name,
    order.user?.email,
    order.event?.title,
    order.event?.location,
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
        .from('orders')
        .select(
          `
          *,
          user:users(id, name, email),
          event:events(id, title, date, location, address),
          order_items(*, ticket_type:ticket_types(id, name, price_cents))
        `,
          { count: 'exact' }
        )
        .order('created_at', { ascending: false })
        .range(from, to)

      if (error) throw error

      const rows = (data || []) as AdminOrderRow[]
      const orderIds = rows.map((order) => order.id)
      const ticketsByOrder: Record<string, TicketSummaryRow[]> = {}

      if (orderIds.length > 0) {
        const { data: tickets, error: ticketsError } = await supabaseAdmin.instance
          .from('tickets')
          .select('id, order_id, code, status, checked_in_at, created_at')
          .in('order_id', orderIds)

        if (ticketsError) throw ticketsError

        for (const ticket of ((tickets || []) as TicketSummaryRow[])) {
          if (!ticketsByOrder[ticket.order_id]) ticketsByOrder[ticket.order_id] = []
          ticketsByOrder[ticket.order_id].push(ticket)
        }
      }

      const enriched = rows.map((order) => ({
        ...order,
        tickets: ticketsByOrder[order.id] || [],
      }))
      const filtered = q ? enriched.filter((order) => matchesOrderSearch(order, q)) : enriched
      const paginated = q ? filtered.slice((page - 1) * limit, page * limit) : filtered
      const total = q ? filtered.length : count || 0

      return ok(
        {
          orders: paginated,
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
        route: '/api/admin/orders',
        operation: 'listAdminOrders',
        module: 'admin',
        userId: user.id,
      })
    }
  })
}
