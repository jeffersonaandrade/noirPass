import { randomUUID } from 'crypto'
import { supabaseAdmin } from '@/lib/supabase'
import { TicketTypeService } from './ticket-type.service'

const RESERVATION_TTL_MINUTES = 15

export type ReservationStatus = 'RESERVED' | 'EXPIRED' | 'CONVERTED'

export class ReservationService {
  private ticketTypeService = new TicketTypeService()

  async createReservation(userId: string, ticketTypeId: string, quantity: number, orderId: string) {
    const available = await this.ticketTypeService.getAvailableQuantity(ticketTypeId)
    if (available < quantity) {
      throw new Error('Estoque insuficiente')
    }

    const expiresAt = new Date(Date.now() + RESERVATION_TTL_MINUTES * 60 * 1000).toISOString()

    const { data, error } = await supabaseAdmin.instance
      .from('ticket_reservations')
      .insert({
        id: randomUUID(),
        user_id: userId,
        ticket_type_id: ticketTypeId,
        quantity,
        status: 'RESERVED',
        expires_at: expiresAt,
        order_id: orderId,
      })
      .select('*')
      .single()

    if (error) throw error
    return data
  }

  async convertReservations(orderId: string) {
    const { error } = await supabaseAdmin.instance
      .from('ticket_reservations')
      .update({ status: 'CONVERTED' })
      .eq('order_id', orderId)
      .eq('status', 'RESERVED')

    if (error) throw error
  }

  async expireStaleReservations() {
    const { data: expired, error } = await supabaseAdmin.instance
      .from('ticket_reservations')
      .update({ status: 'EXPIRED' })
      .eq('status', 'RESERVED')
      .lt('expires_at', new Date().toISOString())
      .select('id, ticket_type_id, quantity')

    if (error) throw error
    return expired || []
  }

  async releaseReservation(orderId: string) {
    const { error } = await supabaseAdmin.instance
      .from('ticket_reservations')
      .update({ status: 'EXPIRED' })
      .eq('order_id', orderId)
      .eq('status', 'RESERVED')

    if (error) throw error
  }
}
