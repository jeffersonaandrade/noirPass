export const ORDER_EVENT_TYPES = [
  'ORDER_CREATED',
  'RESERVATION_CREATED',
  'PAYMENT_INTENT_CREATED',
  'PIX_QR_GENERATED',
  'WEBHOOK_RECEIVED',
  'PAYMENT_CONFIRMED',
  'PAYMENT_REJECTED',
  'ORDER_PAID',
  'ORDER_CANCELLED',
  'ORDER_REFUNDED',
  'TICKETS_EMITTED',
  'EMAIL_SENT',
  'EMAIL_FAILED',
  'REFUND_REQUESTED',
  'REFUND_COMPLETED',
  'SYNC_PAYMENT_ADMIN',
  'CHECKIN_COMPLETED',
] as const

export type OrderEventType = (typeof ORDER_EVENT_TYPES)[number]

export type OrderEventSource = 'api' | 'webhook' | 'admin' | 'system' | 'email'

/** Eventos que exigem order_events em produção (appendFinancial). */
export const FINANCIAL_ORDER_EVENT_TYPES = [
  'ORDER_CREATED',
  'RESERVATION_CREATED',
  'PAYMENT_INTENT_CREATED',
  'PIX_QR_GENERATED',
  'WEBHOOK_RECEIVED',
  'PAYMENT_CONFIRMED',
  'PAYMENT_REJECTED',
  'ORDER_PAID',
  'ORDER_CANCELLED',
  'ORDER_REFUNDED',
  'REFUND_COMPLETED',
  'SYNC_PAYMENT_ADMIN',
  'TICKETS_EMITTED',
] as const satisfies readonly OrderEventType[]

export type FinancialOrderEventType = (typeof FINANCIAL_ORDER_EVENT_TYPES)[number]

export interface OrderEventRecord {
  id: string
  order_id: string
  event_type: OrderEventType
  source: OrderEventSource
  provider?: string | null
  provider_event_id?: string | null
  status_before?: string | null
  status_after?: string | null
  payload_json: Record<string, unknown>
  created_at: string
}

export interface AppendOrderEventInput {
  orderId: string
  eventType: OrderEventType
  source: OrderEventSource
  provider?: string | null
  providerEventId?: string | null
  statusBefore?: string | null
  statusAfter?: string | null
  payload?: Record<string, unknown>
}

export const ORDER_EVENT_LABELS: Record<OrderEventType, string> = {
  ORDER_CREATED: 'Pedido criado',
  RESERVATION_CREATED: 'Reserva de lote',
  PAYMENT_INTENT_CREATED: 'Intent de pagamento',
  PIX_QR_GENERATED: 'QR Pix gerado',
  WEBHOOK_RECEIVED: 'Webhook recebido',
  PAYMENT_CONFIRMED: 'Pagamento confirmado',
  PAYMENT_REJECTED: 'Pagamento recusado',
  ORDER_PAID: 'Pedido pago',
  ORDER_CANCELLED: 'Pedido cancelado',
  ORDER_REFUNDED: 'Pedido reembolsado',
  TICKETS_EMITTED: 'Ingressos emitidos',
  EMAIL_SENT: 'E-mail enviado',
  EMAIL_FAILED: 'Falha no e-mail',
  REFUND_REQUESTED: 'Reembolso solicitado',
  REFUND_COMPLETED: 'Reembolso concluído',
  SYNC_PAYMENT_ADMIN: 'Sync manual (admin)',
  CHECKIN_COMPLETED: 'Check-in concluído',
}
