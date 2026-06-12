import { randomUUID } from 'crypto'
import { supabaseAdmin } from '@/lib/supabase'
import { AppError, ErrorCodes } from '@/lib/errors'
import { CreateOrderInput } from '@/schemas/order.schema'
import { TicketTypeService } from './ticket-type.service'
import { ReservationService } from './reservation.service'
import { TicketService } from './ticket.service'
import { logger } from '@/lib/logger'
import { rpcCreateOrderWithReservations, rpcMarkOrderPaidAndEmitTickets, isRpcNotFoundError } from '@/lib/marketplace-rpc'
import { orderEventService } from '@/services/order-event.service'
import type { OrderEventSource, OrderEventType } from '@/lib/order-event-types'

const log = logger.child({ module: 'OrderService' })

type OrderStatus = 'pending' | 'paid' | 'cancelled' | 'refunded'

type TransitionOrderStatusInput = {
  orderId: string
  toStatus: OrderStatus
  fromStatus?: OrderStatus
  paymentMeta?: {
    payment_provider?: string
    payment_external_id?: string
    paid_at?: string
  }
}

export class OrderService {
  private ticketTypeService = new TicketTypeService()
  private reservationService = new ReservationService()
  private ticketService = new TicketService()

  /**
   * Único caminho de mutação de orders.status no código da aplicação.
   * RPCs versionadas em supabase/migrations também mutam status atomicamente.
   */
  private async transitionOrderStatus(input: TransitionOrderStatusInput) {
    const updatePayload: Record<string, unknown> = {
      status: input.toStatus,
      updated_at: new Date().toISOString(),
    }

    if (input.toStatus === 'paid' && input.paymentMeta) {
      updatePayload.payment_provider = input.paymentMeta.payment_provider
      updatePayload.payment_external_id = input.paymentMeta.payment_external_id
      updatePayload.paid_at = input.paymentMeta.paid_at ?? new Date().toISOString()
    }

    let query = supabaseAdmin.instance.from('orders').update(updatePayload).eq('id', input.orderId)

    if (input.fromStatus) {
      query = query.eq('status', input.fromStatus)
    }

    const { data, error } = await query.select('*').single()

    if (error) throw error
    return data
  }

  private async appendFinancialEvents(
    orderId: string,
    events: Array<{
      eventType: OrderEventType
      source: OrderEventSource
      provider?: string | null
      providerEventId?: string | null
      statusBefore?: string | null
      statusAfter?: string | null
      payload?: Record<string, unknown>
    }>
  ) {
    for (const event of events) {
      await orderEventService.appendFinancial({
        orderId,
        eventType: event.eventType,
        source: event.source,
        provider: event.provider,
        providerEventId: event.providerEventId,
        statusBefore: event.statusBefore,
        statusAfter: event.statusAfter,
        payload: event.payload,
      })
    }
  }

  async createOrder(userId: string, input: CreateOrderInput) {
    await this.reservationService.expireStaleReservations()
    await orderEventService.assertAvailable()

    const idempotencyKey = input.idempotency_key || randomUUID()

    const { data: existingOrder } = await supabaseAdmin.instance
      .from('orders')
      .select('*, order_items(*)')
      .eq('idempotency_key', idempotencyKey)
      .single()

    if (existingOrder) return existingOrder

    let totalCents = 0
    const orderItems: Array<{ ticket_type_id: string; quantity: number; unit_price_cents: number }> = []

    for (const item of input.items) {
      const ticketType = await this.ticketTypeService.findById(item.ticket_type_id)
      if (!ticketType || ticketType.event_id !== input.event_id) {
        throw new Error('Tipo de ingresso inválido')
      }
      if (!ticketType.is_active) throw new Error('Lote indisponível')

      const available = await this.ticketTypeService.getAvailableQuantity(item.ticket_type_id)
      if (available < item.quantity) throw new Error('Estoque insuficiente')

      totalCents += ticketType.price_cents * item.quantity
      orderItems.push({
        ticket_type_id: item.ticket_type_id,
        quantity: item.quantity,
        unit_price_cents: ticketType.price_cents,
      })
    }

    try {
      const rpcOrder = await rpcCreateOrderWithReservations(
        userId,
        input.event_id,
        idempotencyKey,
        orderItems,
        totalCents
      )
      if (rpcOrder) {
        log.info('order created via rpc', {
          operation: 'createOrder',
          orderId: (rpcOrder as { id?: string }).id,
          userId,
          eventId: input.event_id,
        })
        const orderId = (rpcOrder as { id: string }).id
        const created = await this.findById(orderId)
        if (created) {
          await this.appendFinancialEvents(orderId, [
            {
              eventType: 'ORDER_CREATED',
              source: 'api',
              statusBefore: null,
              statusAfter: 'pending',
              payload: { event_id: input.event_id, total_cents: totalCents, via: 'rpc' },
            },
            {
              eventType: 'RESERVATION_CREATED',
              source: 'system',
              statusBefore: 'pending',
              statusAfter: 'pending',
              payload: { via: 'rpc' },
            },
          ])
        }
        return created
      }
    } catch (err) {
      if (!isRpcNotFoundError(err)) throw err
      log.warn('create_order_with_reservations rpc unavailable, using fallback', err, {
        operation: 'createOrder',
      })
    }

    const { data: order, error: orderError } = await supabaseAdmin.instance
      .from('orders')
      .insert({
        user_id: userId,
        event_id: input.event_id,
        status: 'pending',
        total_cents: totalCents,
        idempotency_key: idempotencyKey,
      })
      .select('*')
      .single()

    if (orderError) throw orderError

    const itemsPayload = orderItems.map((item) => ({
      order_id: order.id,
      ...item,
    }))

    const { error: itemsError } = await supabaseAdmin.instance.from('order_items').insert(itemsPayload)

    if (itemsError) throw itemsError

    log.info('order created', {
      operation: 'createOrder',
      orderId: order.id,
      userId,
      eventId: input.event_id,
    })

    for (const item of orderItems) {
      await this.reservationService.createReservation(
        userId,
        item.ticket_type_id,
        item.quantity,
        order.id
      )
    }

    const { data: fullOrder } = await supabaseAdmin.instance
      .from('orders')
      .select('*, order_items(*, ticket_type:ticket_types(*))')
      .eq('id', order.id)
      .single()

    await this.appendFinancialEvents(order.id, [
      {
        eventType: 'ORDER_CREATED',
        source: 'api',
        statusBefore: null,
        statusAfter: 'pending',
        payload: { event_id: input.event_id, total_cents: totalCents, items: orderItems },
      },
      {
        eventType: 'RESERVATION_CREATED',
        source: 'system',
        statusBefore: 'pending',
        statusAfter: 'pending',
        payload: { items: orderItems },
      },
    ])

    return fullOrder
  }

  async confirmFreeOrder(orderId: string, userId: string) {
    const order = await this.findById(orderId)
    if (!order) throw new AppError('Pedido não encontrado', ErrorCodes.NOT_FOUND, 404, true)
    if (order.user_id !== userId) throw new AppError('Acesso negado', ErrorCodes.FORBIDDEN, 403, true)
    if (order.total_cents !== 0) throw new Error('Pedido requer pagamento')
    if (order.status === 'paid') {
      return { order, tickets: await this.ticketService.listByOrder(orderId) }
    }

    return this.markAsPaid(orderId, 'legacy_free', `free-${orderId}`, 'api')
  }

  async markAsPaid(
    orderId: string,
    paymentProvider: string,
    paymentExternalId: string,
    source: 'api' | 'webhook' | 'admin' | 'system' = 'system'
  ) {
    await orderEventService.assertAvailable()

    const before = await this.findById(orderId)
    const statusBefore = (before?.status as string | undefined) ?? null

    if (before?.status === 'paid') {
      return { order: before, tickets: await this.ticketService.listByOrder(orderId) }
    }

    let resultOrder: Record<string, unknown>
    let resultTickets: Record<string, unknown>[]

    try {
      const result = await rpcMarkOrderPaidAndEmitTickets(orderId, paymentProvider, paymentExternalId)
      log.info('order marked as paid via rpc', {
        operation: 'markAsPaid',
        orderId,
        provider: paymentProvider,
      })
      resultOrder = result.order
      resultTickets = result.tickets
    } catch (err) {
      if (!isRpcNotFoundError(err)) {
        if ((err as { code?: string }).code === 'PGRST116') {
          const existing = await this.findById(orderId)
          if (existing?.status === 'paid') {
            return { order: existing, tickets: await this.ticketService.listByOrder(orderId) }
          }
        }
        throw err
      }
      log.warn('mark_order_paid_and_emit_tickets rpc unavailable, using fallback', err, {
        operation: 'markAsPaid',
        orderId,
      })

      try {
        resultOrder = await this.transitionOrderStatus({
          orderId,
          toStatus: 'paid',
          fromStatus: 'pending',
          paymentMeta: {
            payment_provider: paymentProvider,
            payment_external_id: paymentExternalId,
            paid_at: new Date().toISOString(),
          },
        })
      } catch (transitionErr) {
        const existing = await this.findById(orderId)
        if (existing?.status === 'paid') {
          return { order: existing, tickets: await this.ticketService.listByOrder(orderId) }
        }
        throw transitionErr
      }

      await this.reservationService.convertReservations(orderId)
      resultTickets = await this.ticketService.emitTicketsForOrder(orderId)
    }

    const financialEvents: Parameters<OrderService['appendFinancialEvents']>[1] = []

    if (source === 'webhook') {
      financialEvents.push({
        eventType: 'PAYMENT_CONFIRMED',
        source: 'webhook',
        provider: paymentProvider,
        providerEventId: paymentExternalId,
        statusBefore,
        statusAfter: 'paid',
        payload: { payment_external_id: paymentExternalId },
      })
      financialEvents.push({
        eventType: 'ORDER_PAID',
        source: 'system',
        provider: paymentProvider,
        providerEventId: paymentExternalId,
        statusBefore,
        statusAfter: 'paid',
      })
    } else {
      financialEvents.push({
        eventType: 'ORDER_PAID',
        source,
        provider: paymentProvider,
        providerEventId: paymentExternalId,
        statusBefore,
        statusAfter: 'paid',
        payload: { payment_external_id: paymentExternalId },
      })
    }

    financialEvents.push({
      eventType: 'TICKETS_EMITTED',
      source: 'system',
      statusBefore: 'paid',
      statusAfter: 'paid',
      payload: { count: resultTickets?.length ?? 0 },
    })

    await this.appendFinancialEvents(orderId, financialEvents)

    log.info('order marked as paid', {
      operation: 'markAsPaid',
      orderId,
      provider: paymentProvider,
    })

    return { order: resultOrder, tickets: resultTickets }
  }

  async markAsRefunded(
    orderId: string,
    paymentProvider: string,
    paymentExternalId: string,
    source: OrderEventSource = 'webhook'
  ) {
    await orderEventService.assertAvailable()

    const before = await this.findById(orderId)
    if (!before) throw new Error('Pedido não encontrado')

    const statusBefore = before.status as string

    if (before.status === 'refunded') {
      return before
    }

    const updated = await this.transitionOrderStatus({
      orderId,
      toStatus: 'refunded',
    })

    const { error: ticketError } = await supabaseAdmin.instance
      .from('tickets')
      .update({ status: 'cancelled' })
      .eq('order_id', orderId)
      .eq('status', 'valid')

    if (ticketError) throw ticketError

    const { data: orderItems } = await supabaseAdmin.instance
      .from('order_items')
      .select('ticket_type_id, quantity')
      .eq('order_id', orderId)

    for (const item of orderItems || []) {
      const { data: tt } = await supabaseAdmin.instance
        .from('ticket_types')
        .select('quantity_sold')
        .eq('id', item.ticket_type_id)
        .single()

      if (tt) {
        await supabaseAdmin.instance
          .from('ticket_types')
          .update({ quantity_sold: Math.max(0, (tt.quantity_sold || 0) - item.quantity) })
          .eq('id', item.ticket_type_id)
      }
    }

    await this.appendFinancialEvents(orderId, [
      {
        eventType: 'REFUND_COMPLETED',
        source,
        provider: paymentProvider,
        providerEventId: paymentExternalId,
        statusBefore,
        statusAfter: 'refunded',
        payload: { payment_external_id: paymentExternalId },
      },
      {
        eventType: 'ORDER_REFUNDED',
        source: 'system',
        provider: paymentProvider,
        providerEventId: paymentExternalId,
        statusBefore,
        statusAfter: 'refunded',
      },
    ])

    log.info('order marked as refunded', {
      operation: 'markAsRefunded',
      orderId,
      provider: paymentProvider,
    })

    return updated
  }

  async findById(orderId: string) {
    const { data, error } = await supabaseAdmin.instance
      .from('orders')
      .select('*, order_items(*, ticket_type:ticket_types(*))')
      .eq('id', orderId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return data
  }

  async listByUser(userId: string, page = 1, limit = 20) {
    const from = (page - 1) * limit
    const to = from + limit - 1

    const { data, error, count } = await supabaseAdmin.instance
      .from('orders')
      .select(
        '*, event:events(id,title,date,location,address,image_url), order_items(*, ticket_type:ticket_types(*))',
        { count: 'exact' }
      )
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .range(from, to)

    if (error) throw error

    const total = count || 0
    return {
      orders: data || [],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    }
  }

  async cancelOrder(orderId: string, userId: string) {
    await orderEventService.assertAvailable()

    const order = await this.findById(orderId)
    if (!order) throw new Error('Pedido não encontrado')
    if (order.user_id !== userId) throw new Error('Acesso negado')
    if (order.status !== 'pending') throw new Error('Pedido não pode ser cancelado')

    await this.reservationService.releaseReservation(orderId)

    const statusBefore = order.status as string

    const data = await this.transitionOrderStatus({
      orderId,
      toStatus: 'cancelled',
      fromStatus: 'pending',
    })

    await orderEventService.appendFinancial({
      orderId,
      eventType: 'ORDER_CANCELLED',
      source: 'api',
      statusBefore,
      statusAfter: 'cancelled',
      payload: { cancelled_by_user_id: userId },
    })

    return data
  }
}
