import { NextRequest } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getPaginationParams, getRequestId, getSearchParams, ok, serverError, withRole } from '@/lib/api-helpers'

type ProducerEventRow = {
  id: string
  title: string
  date: string
  location?: string | null
}

type ProducerParticipantRow = Record<string, unknown> & {
  id: string
  code?: string | null
  status?: string | null
  checked_in_at?: string | null
  created_at?: string | null
  owner?: { id: string; name?: string | null; email?: string | null } | null
  event?: ProducerEventRow | null
  ticket_type?: { id: string; name?: string | null; price_cents?: number | null } | null
  order?: { id: string; status?: string | null; total_cents?: number | null; payment_provider?: string | null } | null
}

function matchesParticipantSearch(ticket: ProducerParticipantRow, term: string) {
  if (!term) return true
  const haystack = [
    ticket.id,
    ticket.code,
    ticket.status,
    ticket.owner?.name,
    ticket.owner?.email,
    ticket.event?.title,
    ticket.ticket_type?.name,
    ticket.order?.id,
    ticket.order?.status,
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
              total_tickets: 0,
              valid_tickets: 0,
              checked_in: 0,
              pending_checkin: 0,
              cancelled_tickets: 0,
            },
            participants: [],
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
              total_tickets: 0,
              valid_tickets: 0,
              checked_in: 0,
              pending_checkin: 0,
              cancelled_tickets: 0,
            },
            participants: [],
            events: [],
            pagination: { page, limit, total: 0, totalPages: 0 },
          },
          200,
          requestId
        )
      }

      const { data, error } = await supabaseAdmin.instance
        .from('tickets')
        .select(
          `
          *,
          owner:users(id, name, email),
          event:events(id, title, date, location),
          ticket_type:ticket_types(id, name, price_cents),
          order:orders(id, status, total_cents, payment_provider)
        `
        )
        .in('event_id', eventIds)
        .order('created_at', { ascending: false })

      if (error) throw error

      const rows = ((data || []) as ProducerParticipantRow[]).filter((ticket) =>
        matchesParticipantSearch(ticket, q)
      )
      const paginated = rows.slice((page - 1) * limit, page * limit)

      const summary = rows.reduce(
        (acc, ticket) => {
          acc.total_tickets += 1
          if (ticket.status === 'valid') {
            acc.valid_tickets += 1
            acc.pending_checkin += 1
          }
          if (ticket.status === 'used') acc.checked_in += 1
          if (ticket.status === 'cancelled') acc.cancelled_tickets += 1
          return acc
        },
        {
          total_tickets: 0,
          valid_tickets: 0,
          checked_in: 0,
          pending_checkin: 0,
          cancelled_tickets: 0,
        }
      )

      return ok(
        {
          summary,
          participants: paginated,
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
        route: '/api/producer/participants',
        operation: 'listProducerParticipants',
        module: 'producer',
        userId: user.id,
      })
    }
  })
}
