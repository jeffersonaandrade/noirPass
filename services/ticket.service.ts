import { randomUUID } from 'crypto'
import { supabaseAdmin } from '@/lib/supabase'
import { rpcCheckinTicket, isRpcNotFoundError } from '@/lib/marketplace-rpc'
import { logger } from '@/lib/logger'

const log = logger.child({ module: 'TicketService' })

export function asCheckinNotFoundError(err: unknown): Error | null {
  if (!err || typeof err !== 'object') return null
  const e = err as { code?: string; message?: string; details?: string }
  const msg = `${e.message ?? ''} ${e.details ?? ''}`.toLowerCase()
  if (
    e.code === 'PGRST116' ||
    e.code === '22P02' ||
    e.code === 'P0001' ||
    msg.includes('not found') ||
    msg.includes('não encontrado') ||
    msg.includes('already used') ||
    msg.includes('já utilizado') ||
    msg.includes('invalid input syntax for type uuid')
  ) {
    return Object.assign(new Error('Ingresso inválido ou já utilizado'), { code: 'PGRST116' })
  }
  return null
}

export class TicketService {
  async emitTicketsForOrder(orderId: string) {
    const { data: existing } = await supabaseAdmin.instance
      .from('tickets')
      .select('id')
      .eq('order_id', orderId)
      .limit(1)

    if (existing && existing.length > 0) {
      return this.listByOrder(orderId)
    }

    const { data: order, error: orderError } = await supabaseAdmin.instance
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', orderId)
      .single()

    if (orderError || !order) throw orderError || new Error('Pedido não encontrado')
    if (order.status !== 'paid') throw new Error('Pedido não está pago')

    const ticketsToInsert: Array<Record<string, unknown>> = []

    for (const item of order.order_items || []) {
      for (let i = 0; i < item.quantity; i++) {
        ticketsToInsert.push({
          order_id: orderId,
          ticket_type_id: item.ticket_type_id,
          event_id: order.event_id,
          owner_user_id: order.user_id,
          code: randomUUID(),
          status: 'valid',
        })
      }

      const { data: ticketType } = await supabaseAdmin.instance
        .from('ticket_types')
        .select('quantity_sold')
        .eq('id', item.ticket_type_id)
        .single()

      if (ticketType) {
        await supabaseAdmin.instance
          .from('ticket_types')
          .update({ quantity_sold: (ticketType.quantity_sold || 0) + item.quantity })
          .eq('id', item.ticket_type_id)
      }
    }

    const { data: tickets, error } = await supabaseAdmin.instance
      .from('tickets')
      .insert(ticketsToInsert)
      .select(`
        *,
        event:events(id, title, date, image_url, location, address),
        ticket_type:ticket_types(id, name, price_cents)
      `)

    if (error) throw error
    return tickets || []
  }

  async listByOrder(orderId: string) {
    const { data, error } = await supabaseAdmin.instance
      .from('tickets')
      .select(`
        *,
        event:events(id, title, date, image_url, location, address),
        ticket_type:ticket_types(id, name, price_cents)
      `)
      .eq('order_id', orderId)

    if (error) throw error
    return data || []
  }

  async listByUser(userId: string, page = 1, limit = 50) {
    const from = (page - 1) * limit
    const to = from + limit - 1

    const { data, error, count } = await supabaseAdmin.instance
      .from('tickets')
      .select(`
        *,
        event:events(id, title, date, image_url, location, address),
        ticket_type:ticket_types(id, name, price_cents)
      `, { count: 'exact' })
      .eq('owner_user_id', userId)
      .in('status', ['valid', 'used'])
      .order('created_at', { ascending: false })
      .range(from, to)

    if (error) throw error
    return { tickets: data || [], total: count || 0 }
  }

  async findByCode(code: string) {
    const { data, error } = await supabaseAdmin.instance
      .from('tickets')
      .select(`
        *,
        event:events(id, title, date, location, address, image_url),
        ticket_type:ticket_types(id, name),
        owner:users(id, name)
      `)
      .eq('code', code)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data
  }

  async checkinByCode(eventId: string, code: string, scannedByUserId: string, method: 'manual' | 'camera' = 'manual') {
    try {
      const result = await rpcCheckinTicket(eventId, code, scannedByUserId, method)
      if (result) return result
    } catch (err) {
      if (!isRpcNotFoundError(err)) {
        const mapped = asCheckinNotFoundError(err)
        if (mapped) throw mapped
        throw err
      }
      log.warn('checkin_ticket rpc unavailable, using fallback', err, {
        operation: 'checkinByCode',
        eventId,
      })
    }

    const ticket = await this.findByCode(code)
    if (!ticket) throw Object.assign(new Error('Ingresso não encontrado'), { code: 'PGRST116' })
    if (ticket.event_id !== eventId) throw Object.assign(new Error('Ingresso inválido para este evento'), { code: 'PGRST116' })
    if (ticket.status === 'used') throw Object.assign(new Error('Ingresso já utilizado'), { code: 'PGRST116' })
    if (ticket.status === 'cancelled') throw Object.assign(new Error('Ingresso cancelado'), { code: 'PGRST116' })

    const now = new Date().toISOString()

    const { data: updated, error } = await supabaseAdmin.instance
      .from('tickets')
      .update({ status: 'used', checked_in_at: now })
      .eq('id', ticket.id)
      .eq('status', 'valid')
      .select(`
        *,
        owner:users(id, name),
        event:events(id, title, date, location, address, image_url),
        ticket_type:ticket_types(id, name)
      `)
      .single()

    if (error) throw error

    await supabaseAdmin.instance.from('checkin_logs').insert({
      ticket_id: ticket.id,
      event_id: eventId,
      scanned_by_user_id: scannedByUserId,
      scanned_at: now,
      method,
    })

    return updated
  }

  async countByEvent(eventId: string) {
    const { count, error } = await supabaseAdmin.instance
      .from('tickets')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', eventId)
      .in('status', ['valid', 'used'])

    if (error) throw error
    return count || 0
  }

  async countCheckedInByEvent(eventId: string) {
    const { count, error } = await supabaseAdmin.instance
      .from('tickets')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', eventId)
      .eq('status', 'used')

    if (error) throw error
    return count || 0
  }
}
