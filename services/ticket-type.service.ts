import { supabaseAdmin } from '@/lib/supabase'
import { CreateTicketTypeInput, UpdateTicketTypeInput } from '@/schemas/ticket-type.schema'

export class TicketTypeBusinessError extends Error {
  constructor(
    message: string,
    public code: 'NOT_FOUND' | 'QUANTITY_BELOW_SOLD' | 'PRICE_LOCKED'
  ) {
    super(message)
    this.name = 'TicketTypeBusinessError'
  }
}

export class TicketTypeService {
  async listByEvent(eventId: string, activeOnly = false) {
    let query = supabaseAdmin.instance
      .from('ticket_types')
      .select('*')
      .eq('event_id', eventId)
      .order('price_cents', { ascending: true })

    if (activeOnly) {
      query = query.eq('is_active', true)
    }

    const { data, error } = await query
    if (error) throw error
    return data || []
  }

  async findById(id: string) {
    const { data, error } = await supabaseAdmin.instance
      .from('ticket_types')
      .select('*')
      .eq('id', id)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data
  }

  async create(eventId: string, input: CreateTicketTypeInput) {
    const { data, error } = await supabaseAdmin.instance
      .from('ticket_types')
      .insert({
        event_id: eventId,
        name: input.name,
        price_cents: input.price_cents,
        quantity_total: input.quantity_total,
        quantity_sold: 0,
        sales_start: input.sales_start ?? null,
        sales_end: input.sales_end ?? null,
        is_active: input.is_active ?? true,
      })
      .select('*')
      .single()

    if (error) throw error
    return data
  }

  async update(id: string, input: UpdateTicketTypeInput) {
    const { data, error } = await supabaseAdmin.instance
      .from('ticket_types')
      .update(input)
      .eq('id', id)
      .select('*')
      .single()

    if (error) throw error
    return data
  }

  async updateWithRules(id: string, input: UpdateTicketTypeInput) {
    const ticketType = await this.findById(id)
    if (!ticketType) {
      throw new TicketTypeBusinessError('Lote não encontrado', 'NOT_FOUND')
    }

    if (input.quantity_total !== undefined && input.quantity_total < ticketType.quantity_sold) {
      throw new TicketTypeBusinessError(
        'A quantidade total não pode ser menor que a quantidade vendida',
        'QUANTITY_BELOW_SOLD'
      )
    }

    if (
      input.price_cents !== undefined &&
      input.price_cents !== ticketType.price_cents &&
      ticketType.quantity_sold > 0
    ) {
      throw new TicketTypeBusinessError(
        'O preço não pode ser alterado após vendas registradas',
        'PRICE_LOCKED'
      )
    }

    const updateData: UpdateTicketTypeInput = {}
    if (input.name !== undefined) updateData.name = input.name
    if (input.quantity_total !== undefined) updateData.quantity_total = input.quantity_total
    if (input.is_active !== undefined) updateData.is_active = input.is_active
    if (input.sales_start !== undefined) updateData.sales_start = input.sales_start
    if (input.sales_end !== undefined) updateData.sales_end = input.sales_end
    if (input.price_cents !== undefined && ticketType.quantity_sold === 0) {
      updateData.price_cents = input.price_cents
    }

    if (Object.keys(updateData).length === 0) {
      return ticketType
    }

    return this.update(id, updateData)
  }

  async getAvailableQuantity(ticketTypeId: string): Promise<number> {
    const ticketType = await this.findById(ticketTypeId)
    if (!ticketType) return 0

    const { data: reserved } = await supabaseAdmin.instance
      .from('ticket_reservations')
      .select('quantity')
      .eq('ticket_type_id', ticketTypeId)
      .eq('status', 'RESERVED')
      .gt('expires_at', new Date().toISOString())

    const reservedQty = (reserved || []).reduce((sum, r) => sum + r.quantity, 0)
    return Math.max(0, ticketType.quantity_total - ticketType.quantity_sold - reservedQty)
  }

  async ensureDefaultFreeType(eventId: string) {
    const existing = await this.listByEvent(eventId)
    const freeType = existing.find((t) => t.name === 'Ingresso Gratuito')
    if (freeType) return freeType

    return this.create(eventId, {
      name: 'Ingresso Gratuito',
      price_cents: 0,
      quantity_total: 10000,
      is_active: true,
    })
  }
}
