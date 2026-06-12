import { supabaseAdmin } from '@/lib/supabase'

export interface CreateOrderRpcItem {
  ticket_type_id: string
  quantity: number
  unit_price_cents: number
}

export async function rpcMarkOrderPaidAndEmitTickets(
  orderId: string,
  paymentProvider: string,
  paymentExternalId: string
) {
  const { data, error } = await supabaseAdmin.instance.rpc('mark_order_paid_and_emit_tickets', {
    p_order_id: orderId,
    p_payment_provider: paymentProvider,
    p_payment_external_id: paymentExternalId,
  })

  if (error) throw error
  return data as { order: Record<string, unknown>; tickets: Record<string, unknown>[] }
}

export async function rpcCheckinTicket(
  eventId: string,
  ticketCode: string,
  scannedByUserId: string,
  method: 'manual' | 'camera'
) {
  const { data, error } = await supabaseAdmin.instance.rpc('checkin_ticket', {
    p_event_id: eventId,
    p_ticket_code: ticketCode,
    p_scanned_by_user_id: scannedByUserId,
    p_method: method,
  })

  if (error) throw error
  return data
}

export async function rpcCreateOrderWithReservations(
  userId: string,
  eventId: string,
  idempotencyKey: string,
  items: CreateOrderRpcItem[],
  totalCents: number
) {
  const { data, error } = await supabaseAdmin.instance.rpc('create_order_with_reservations', {
    p_user_id: userId,
    p_event_id: eventId,
    p_idempotency_key: idempotencyKey,
    p_items: items,
    p_total_cents: totalCents,
  })

  if (error) throw error
  return data
}

export function isRpcNotFoundError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false
  const e = err as { code?: string; message?: string }
  return e.code === 'PGRST202' || (e.message?.includes('function') ?? false)
}
