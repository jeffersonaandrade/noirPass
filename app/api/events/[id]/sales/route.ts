import { NextRequest } from 'next/server'
import { EventService } from '@/services/event.service'
import { withRole, ok, errorResponse, serverError, getRequestId } from '@/lib/api-helpers'
import { supabaseAdmin } from '@/lib/supabase'

const eventService = new EventService()

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withRole(request, ['PRODUCER', 'ADMIN'], async (user) => {
    const requestId = getRequestId(request)

    try {
      const { id: eventId } = await params
      const canModify = await eventService.canUserModifyEvent(eventId, user.id, user.role)
      if (!canModify) return errorResponse('Acesso negado', 403)

      const page = Math.max(1, Number(request.nextUrl.searchParams.get('page') || 1))
      const limit = Math.min(50, Math.max(1, Number(request.nextUrl.searchParams.get('limit') || 20)))
      const offset = (page - 1) * limit

      const { data: paidOrders, count: ordersCount } = await supabaseAdmin.instance
        .from('orders')
        .select('id, status, total_cents, created_at, paid_at', { count: 'exact' })
        .eq('event_id', eventId)
        .eq('status', 'paid')
        .order('paid_at', { ascending: false })
        .range(offset, offset + limit - 1)

      const { count: ticketsCount } = await supabaseAdmin.instance
        .from('tickets')
        .select('id', { count: 'exact', head: true })
        .eq('event_id', eventId)
        .neq('status', 'cancelled')

      const { count: checkinsCount } = await supabaseAdmin.instance
        .from('checkin_logs')
        .select('id', { count: 'exact', head: true })
        .eq('event_id', eventId)

      const revenueCents = (paidOrders || []).reduce((sum, o) => sum + (o.total_cents || 0), 0)

      const { data: allPaid } = await supabaseAdmin.instance
        .from('orders')
        .select('total_cents')
        .eq('event_id', eventId)
        .eq('status', 'paid')

      const totalRevenueCents = (allPaid || []).reduce((sum, o) => sum + (o.total_cents || 0), 0)

      return ok(
        {
          summary: {
            paid_orders_count: ordersCount || 0,
            total_revenue_cents: totalRevenueCents,
            tickets_issued: ticketsCount || 0,
            checkins_count: checkinsCount || 0,
          },
          orders: (paidOrders || []).map((o) => ({
            id: o.id,
            total_cents: o.total_cents,
            created_at: o.created_at,
            paid_at: o.paid_at,
          })),
          pagination: {
            page,
            limit,
            total: ordersCount || 0,
            totalPages: Math.ceil((ordersCount || 0) / limit),
          },
          page_revenue_cents: revenueCents,
        },
        200,
        requestId
      )
    } catch (err) {
      return serverError(err, {
        requestId,
        route: '/api/events/[id]/sales',
        operation: 'getEventSales',
        module: 'events',
        userId: user.id,
      })
    }
  })
}
