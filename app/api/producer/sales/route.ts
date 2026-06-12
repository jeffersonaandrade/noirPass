import { NextRequest } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getPaginationParams, getRequestId, getSearchParams, ok, serverError, withRole } from '@/lib/api-helpers'

type ProducerEventRow = {
  id: string
  title: string
  date: string
  location?: string | null
}

type ProducerOrderRow = Record<string, unknown> & {
  id: string
  status?: string | null
  total_cents?: number | null
  payment_provider?: string | null
  payment_external_id?: string | null
  created_at?: string | null
  paid_at?: string | null
  user?: { id: string; name?: string | null; email?: string | null } | null
  event?: ProducerEventRow | null
  order_items?: Array<{
    quantity?: number | null
    unit_price_cents?: number | null
    ticket_type?: { id: string; name?: string | null; price_cents?: number | null } | null
  }>
}

type ProducerTicketRow = {
  event_id: string
  status?: string | null
  ticket_type_id?: string | null
  ticket_type?: { id: string; name?: string | null } | Array<{ id: string; name?: string | null }> | null
}

function matchesSaleSearch(order: ProducerOrderRow, term: string) {
  if (!term) return true
  const haystack = [
    order.id,
    order.status,
    order.payment_provider,
    order.payment_external_id,
    order.user?.name,
    order.user?.email,
    order.event?.title,
    order.event?.location,
    ...(order.order_items || []).map((item) => item.ticket_type?.name),
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()

  return haystack.includes(term)
}

export async function GET(request: NextRequest) {
  return withRole(request, ['PRODUCER'], async (user) => {
    const requestId = getRequestId(request)

    try {
      const params = getSearchParams(request)
      const { page, limit } = getPaginationParams(params)
      const q = (params.get('q') || '').trim().toLowerCase()
      const eventIdFilter = (params.get('event_id') || '').trim()

      const { data: events, error: eventsError } = await supabaseAdmin.instance
        .from('events')
        .select('id, title, date, location')
        .eq('created_by_id', user.id)

      if (eventsError) throw eventsError

      const ownEvents = (events || []) as ProducerEventRow[]

      if (eventIdFilter && !ownEvents.some((event) => event.id === eventIdFilter)) {
        return ok(
          {
            summary: {
              total_orders: 0,
              paid_orders: 0,
              pending_orders: 0,
              cancelled_orders: 0,
              total_revenue_cents: 0,
              tickets_issued: 0,
              checkins_count: 0,
            },
            orders: [],
            lots: [],
            events: ownEvents,
            pagination: { page, limit, total: 0, totalPages: 0 },
          },
          200,
          requestId
        )
      }

      const eventIds = eventIdFilter
        ? [eventIdFilter]
        : ownEvents.map((event) => event.id)

      if (eventIds.length === 0) {
        return ok(
          {
            summary: {
              total_orders: 0,
              paid_orders: 0,
              pending_orders: 0,
              cancelled_orders: 0,
              total_revenue_cents: 0,
              tickets_issued: 0,
              checkins_count: 0,
            },
            orders: [],
            lots: [],
            events: [],
            pagination: { page, limit, total: 0, totalPages: 0 },
          },
          200,
          requestId
        )
      }

      const { data: orders, error: ordersError } = await supabaseAdmin.instance
        .from('orders')
        .select(
          `
          *,
          user:users(id, name, email),
          event:events(id, title, date, location),
          order_items(*, ticket_type:ticket_types(id, name, price_cents))
        `
        )
        .in('event_id', eventIds)
        .order('created_at', { ascending: false })

      if (ordersError) throw ordersError

      const rows = ((orders || []) as ProducerOrderRow[]).filter((order) => matchesSaleSearch(order, q))
      const paginated = rows.slice((page - 1) * limit, page * limit)

      const { data: tickets, error: ticketsError } = await supabaseAdmin.instance
        .from('tickets')
        .select('event_id, status, ticket_type_id, ticket_type:ticket_types(id, name)')
        .in('event_id', eventIds)

      if (ticketsError) throw ticketsError

      const ticketRows = (tickets || []) as unknown as ProducerTicketRow[]
      const { count: checkinsCount, error: checkinsError } = await supabaseAdmin.instance
        .from('checkin_logs')
        .select('id', { count: 'exact', head: true })
        .in('event_id', eventIds)

      if (checkinsError) throw checkinsError

      const lots = new Map<string, {
        ticket_type_id: string
        name: string
        tickets_issued: number
        tickets_used: number
        revenue_cents: number
      }>()

      for (const order of rows) {
        if (order.status !== 'paid') continue
        for (const item of order.order_items || []) {
          const ticketTypeId = item.ticket_type?.id || 'unknown'
          const current = lots.get(ticketTypeId) || {
            ticket_type_id: ticketTypeId,
            name: item.ticket_type?.name || 'Lote',
            tickets_issued: 0,
            tickets_used: 0,
            revenue_cents: 0,
          }
          current.tickets_issued += item.quantity || 0
          current.revenue_cents += (item.quantity || 0) * (item.unit_price_cents || 0)
          lots.set(ticketTypeId, current)
        }
      }

      for (const ticket of ticketRows) {
        const ticketTypeId = ticket.ticket_type_id || 'unknown'
        const ticketType = Array.isArray(ticket.ticket_type) ? ticket.ticket_type[0] : ticket.ticket_type
        const current = lots.get(ticketTypeId) || {
          ticket_type_id: ticketTypeId,
          name: ticketType?.name || 'Lote',
          tickets_issued: 0,
          tickets_used: 0,
          revenue_cents: 0,
        }
        if (ticket.status === 'used') current.tickets_used += 1
        lots.set(ticketTypeId, current)
      }

      const summary = rows.reduce(
        (acc, order) => {
          acc.total_orders += 1
          if (order.status === 'paid') {
            acc.paid_orders += 1
            acc.total_revenue_cents += order.total_cents || 0
          }
          if (order.status === 'pending') acc.pending_orders += 1
          if (order.status === 'cancelled' || order.status === 'refunded') acc.cancelled_orders += 1
          return acc
        },
        {
          total_orders: 0,
          paid_orders: 0,
          pending_orders: 0,
          cancelled_orders: 0,
          total_revenue_cents: 0,
          tickets_issued: ticketRows.filter((ticket) => ticket.status !== 'cancelled').length,
          checkins_count: checkinsCount || 0,
        }
      )

      return ok(
        {
          summary,
          orders: paginated,
          lots: Array.from(lots.values()).sort((a, b) => b.tickets_issued - a.tickets_issued),
          events: ownEvents,
          pagination: {
            page,
            limit,
            total: rows.length,
            totalPages: Math.ceil(rows.length / limit),
          },
        },
        200,
        requestId
      )
    } catch (err) {
      return serverError(err, {
        requestId,
        route: '/api/producer/sales',
        operation: 'listProducerSales',
        module: 'producer',
        userId: user.id,
      })
    }
  })
}
