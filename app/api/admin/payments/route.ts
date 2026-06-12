import { NextRequest } from 'next/server'
import { supabaseAdmin } from '@/lib/supabase'
import { getPaginationParams, getRequestId, getSearchParams, ok, serverError, withRole } from '@/lib/api-helpers'

type AdminPaymentRow = Record<string, unknown> & {
  id: string
  status?: string | null
  payment_provider?: string | null
  payment_external_id?: string | null
  user?: { name?: string | null; email?: string | null } | null
  event?: { title?: string | null } | null
  webhook_event?: { status?: string | null } | null
}

type WebhookEventRow = {
  id: string
  provider: string
  external_id: string
  status: string
  created_at: string
}

function matchesPaymentSearch(payment: AdminPaymentRow, term: string) {
  if (!term) return true
  const haystack = [
    payment.id,
    payment.status,
    payment.payment_provider,
    payment.payment_external_id,
    payment.user?.name,
    payment.user?.email,
    payment.event?.title,
    payment.webhook_event?.status,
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
          id,
          user_id,
          event_id,
          status,
          total_cents,
          payment_provider,
          payment_external_id,
          idempotency_key,
          paid_at,
          created_at,
          updated_at,
          user:users(id, name, email),
          event:events(id, title, date, location)
        `,
          { count: 'exact' }
        )
        .order('created_at', { ascending: false })
        .range(from, to)

      if (error) throw error

      const rows = (data || []) as AdminPaymentRow[]
      const externalIds = Array.from(new Set(rows.map((order) => order.payment_external_id).filter(Boolean))) as string[]
      const webhookByExternalId: Record<string, WebhookEventRow> = {}

      if (externalIds.length > 0) {
        const { data: webhooks } = await supabaseAdmin.instance
          .from('webhook_events')
          .select('id, provider, external_id, status, created_at')
          .in('external_id', externalIds)
          .order('created_at', { ascending: false })

        for (const webhook of ((webhooks || []) as WebhookEventRow[])) {
          if (!webhookByExternalId[webhook.external_id]) {
            webhookByExternalId[webhook.external_id] = webhook
          }
        }
      }

      const enriched = rows.map((order) => ({
        ...order,
        webhook_event: order.payment_external_id ? webhookByExternalId[order.payment_external_id] || null : null,
      }))
      const filtered = q ? enriched.filter((payment) => matchesPaymentSearch(payment, q)) : enriched
      const paginated = q ? filtered.slice((page - 1) * limit, page * limit) : filtered
      const total = q ? filtered.length : count || 0

      return ok(
        {
          payments: paginated,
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
        route: '/api/admin/payments',
        operation: 'listAdminPayments',
        module: 'admin',
        userId: user.id,
      })
    }
  })
}
