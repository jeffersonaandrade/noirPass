'use client'

import React, { useEffect, useState } from 'react'
import { ChevronDown, ChevronRight, CreditCard, QrCode, ReceiptText, Search, ShieldCheck, Ticket } from 'lucide-react'
import {
  AdminCheckinLog,
  AdminOrder,
  AdminPayment,
  AdminTicket,
  adminService,
} from '@/services/api'
import { getApiErrorMessage } from '@/lib/get-api-error-message'
import { ORDER_EVENT_LABELS, OrderEventRecord } from '@/lib/order-event-types'

export type AdminOperationsView = 'orders' | 'tickets' | 'payments' | 'checkins'

interface AdminOperationsPanelProps {
  view: AdminOperationsView
}

const viewCopy: Record<AdminOperationsView, { title: string; description: string; placeholder: string }> = {
  orders: {
    title: 'Pedidos',
    description: 'Consulte compras por e-mail, ID do pedido, evento ou provider.',
    placeholder: 'Buscar por e-mail, pedido, evento...',
  },
  tickets: {
    title: 'Tickets',
    description: 'Valide ingresso real, comprador, evento e estado de check-in.',
    placeholder: 'Buscar por codigo, comprador, evento...',
  },
  payments: {
    title: 'Pagamentos',
    description: 'Acompanhe status financeiro simples e webhook recebido.',
    placeholder: 'Buscar por provider, external id, e-mail...',
  },
  checkins: {
    title: 'Check-ins',
    description: 'Audite entradas por operador, metodo, horario e ticket.',
    placeholder: 'Buscar por ticket, operador, comprador...',
  },
}

const orderStatusCopy: Record<string, string> = {
  pending: 'Pendente',
  paid: 'Pago',
  refunded: 'Reembolsado',
  cancelled: 'Cancelado',
}

const ticketStatusCopy: Record<string, string> = {
  valid: 'Valido',
  used: 'Usado',
  cancelled: 'Cancelado',
}

function formatCurrency(cents?: number) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format((cents || 0) / 100)
}

function formatDate(value?: string | null) {
  if (!value) return '-'
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value))
}

function statusClass(status?: string) {
  if (status === 'paid' || status === 'valid' || status === 'processed') {
    return 'border-success/30 bg-success/10 text-success'
  }
  if (status === 'pending') return 'border-warning/30 bg-warning/10 text-warning'
  if (status === 'used') return 'border-brand-primary/30 bg-brand-primary/10 text-brand-primary'
  return 'border-error/30 bg-error/10 text-error'
}

function statusLabel(map: Record<string, string>, status?: string | null) {
  if (!status) return '-'
  return map[status] || status
}

function ShortCode({ value }: { value?: string | null }) {
  if (!value) return <span>-</span>
  return <span className="font-mono text-xs">{value.slice(0, 8)}</span>
}

const AdminOperationsPanel: React.FC<AdminOperationsPanelProps> = ({ view }) => {
  const [query, setQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [orders, setOrders] = useState<AdminOrder[]>([])
  const [tickets, setTickets] = useState<AdminTicket[]>([])
  const [payments, setPayments] = useState<AdminPayment[]>([])
  const [checkins, setCheckins] = useState<AdminCheckinLog[]>([])
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null)
  const [orderTimeline, setOrderTimeline] = useState<Record<string, OrderEventRecord[]>>({})
  const [timelineLoading, setTimelineLoading] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError(null)

      try {
        const params = { q: submittedQuery || undefined, page: 1, limit: 50 }
        if (view === 'orders') {
          const result = await adminService.getOrders(params)
          setOrders(result.orders)
        }
        if (view === 'tickets') {
          const result = await adminService.getTickets(params)
          setTickets(result.tickets)
        }
        if (view === 'payments') {
          const result = await adminService.getPayments(params)
          setPayments(result.payments)
        }
        if (view === 'checkins') {
          const result = await adminService.getCheckins(params)
          setCheckins(result.checkins)
        }
      } catch (err) {
        setError(getApiErrorMessage(err, 'Nao foi possivel carregar os dados operacionais'))
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [view, submittedQuery])

  const copy = viewCopy[view]

  const toggleOrderTimeline = async (orderId: string) => {
    if (expandedOrderId === orderId) {
      setExpandedOrderId(null)
      return
    }

    setExpandedOrderId(orderId)

    if (orderTimeline[orderId]) return

    setTimelineLoading(orderId)
    try {
      const result = await adminService.getOrderEvents(orderId)
      setOrderTimeline((prev) => ({ ...prev, [orderId]: result.events }))
    } catch (err) {
      setOrderTimeline((prev) => ({ ...prev, [orderId]: [] }))
      setError(getApiErrorMessage(err, 'Nao foi possivel carregar a timeline do pedido'))
    } finally {
      setTimelineLoading(null)
    }
  }

  const renderOrderTimeline = (orderId: string) => {
    const events = orderTimeline[orderId]

    if (timelineLoading === orderId) {
      return (
        <div className="px-4 py-3 text-xs text-text-muted">Carregando timeline...</div>
      )
    }

    if (!events || events.length === 0) {
      return (
        <div className="px-4 py-3 text-xs text-text-muted">
          Nenhum evento registrado (aplique a migration order_events no Supabase).
        </div>
      )
    }

    return (
      <ol className="space-y-2 px-4 py-3">
        {events.map((event) => (
          <li key={event.id} className="rounded-lg border border-white/10 bg-black/20 px-3 py-2 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold text-text-primary">
                {ORDER_EVENT_LABELS[event.event_type] || event.event_type}
              </span>
              <span className="text-text-muted">{formatDate(event.created_at)}</span>
              <span className="rounded-full border border-white/10 px-2 py-0.5 text-text-muted">{event.source}</span>
            </div>
            {(event.status_before || event.status_after) && (
              <p className="mt-1 text-text-secondary">
                Status: {event.status_before || '-'} → {event.status_after || '-'}
              </p>
            )}
            {event.provider && (
              <p className="mt-1 text-text-muted">Provider: {event.provider}</p>
            )}
          </li>
        ))}
      </ol>
    )
  }

  const renderEmpty = () => (
    <div className="rounded-xl border border-dashed border-white/15 bg-black/15 p-10 text-center">
      <ShieldCheck className="mx-auto mb-3 h-9 w-9 text-text-muted" />
      <p className="text-sm font-semibold text-text-primary">Nenhum registro encontrado</p>
      <p className="mt-1 text-xs text-text-secondary">Ajuste a busca ou tente novamente mais tarde.</p>
    </div>
  )

  const renderOrders = () => {
    if (orders.length === 0) return renderEmpty()

    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[940px] text-left text-sm">
          <thead className="text-xs uppercase tracking-[0.18em] text-text-muted">
            <tr className="border-b border-white/10">
              <th className="py-3 pr-4 w-8" />
              <th className="py-3 pr-4">Pedido</th>
              <th className="py-3 pr-4">Comprador</th>
              <th className="py-3 pr-4">Evento</th>
              <th className="py-3 pr-4">Status</th>
              <th className="py-3 pr-4">Valor</th>
              <th className="py-3 pr-4">Tickets</th>
              <th className="py-3 pr-4">Provider</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <React.Fragment key={order.id}>
                <tr className="border-b border-white/5 text-text-secondary">
                  <td className="py-4 pr-2">
                    <button
                      type="button"
                      onClick={() => toggleOrderTimeline(order.id)}
                      className="rounded p-1 text-text-muted hover:bg-white/5 hover:text-text-primary"
                      aria-label="Ver timeline do pedido"
                    >
                      {expandedOrderId === order.id ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </button>
                  </td>
                  <td className="py-4 pr-4 text-text-primary">
                    <ShortCode value={order.id} />
                    <div className="text-xs text-text-muted">{formatDate(order.created_at)}</div>
                  </td>
                  <td className="py-4 pr-4">
                    <div className="text-text-primary">{order.user?.name || '-'}</div>
                    <div className="text-xs text-text-muted">{order.user?.email || '-'}</div>
                  </td>
                  <td className="py-4 pr-4">
                    <div className="text-text-primary">{order.event?.title || '-'}</div>
                    <div className="text-xs text-text-muted">{formatDate(order.event?.date)}</div>
                  </td>
                  <td className="py-4 pr-4">
                    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(order.status)}`}>
                      {statusLabel(orderStatusCopy, order.status)}
                    </span>
                  </td>
                  <td className="py-4 pr-4 text-text-primary">{formatCurrency(order.total_cents)}</td>
                  <td className="py-4 pr-4">{order.tickets?.length || 0}</td>
                  <td className="py-4 pr-4">
                    <div>{order.payment_provider || '-'}</div>
                    <div className="text-xs text-text-muted"><ShortCode value={order.payment_external_id} /></div>
                  </td>
                </tr>
                {expandedOrderId === order.id && (
                  <tr className="border-b border-white/5 bg-black/10">
                    <td colSpan={8}>{renderOrderTimeline(order.id)}</td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  const renderTickets = () => {
    if (tickets.length === 0) return renderEmpty()

    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="text-xs uppercase tracking-[0.18em] text-text-muted">
            <tr className="border-b border-white/10">
              <th className="py-3 pr-4">Codigo</th>
              <th className="py-3 pr-4">Comprador</th>
              <th className="py-3 pr-4">Evento</th>
              <th className="py-3 pr-4">Lote</th>
              <th className="py-3 pr-4">Status</th>
              <th className="py-3 pr-4">Pedido</th>
              <th className="py-3 pr-4">Check-in</th>
            </tr>
          </thead>
          <tbody>
            {tickets.map((ticket) => (
              <tr key={ticket.id} className="border-b border-white/5 text-text-secondary">
                <td className="py-4 pr-4 text-text-primary"><ShortCode value={ticket.code} /></td>
                <td className="py-4 pr-4">
                  <div className="text-text-primary">{ticket.owner?.name || '-'}</div>
                  <div className="text-xs text-text-muted">{ticket.owner?.email || '-'}</div>
                </td>
                <td className="py-4 pr-4">
                  <div className="text-text-primary">{ticket.event?.title || '-'}</div>
                  <div className="text-xs text-text-muted">{formatDate(ticket.event?.date)}</div>
                </td>
                <td className="py-4 pr-4">{ticket.ticket_type?.name || '-'}</td>
                <td className="py-4 pr-4">
                  <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(ticket.status)}`}>
                    {statusLabel(ticketStatusCopy, ticket.status)}
                  </span>
                </td>
                <td className="py-4 pr-4"><ShortCode value={ticket.order_id} /></td>
                <td className="py-4 pr-4">{formatDate(ticket.checked_in_at)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  const renderPayments = () => {
    if (payments.length === 0) return renderEmpty()

    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[920px] text-left text-sm">
          <thead className="text-xs uppercase tracking-[0.18em] text-text-muted">
            <tr className="border-b border-white/10">
              <th className="py-3 pr-4">Pedido</th>
              <th className="py-3 pr-4">Comprador</th>
              <th className="py-3 pr-4">Evento</th>
              <th className="py-3 pr-4">Status</th>
              <th className="py-3 pr-4">Valor</th>
              <th className="py-3 pr-4">Provider</th>
              <th className="py-3 pr-4">Webhook</th>
            </tr>
          </thead>
          <tbody>
            {payments.map((payment) => (
              <tr key={payment.id} className="border-b border-white/5 text-text-secondary">
                <td className="py-4 pr-4 text-text-primary">
                  <ShortCode value={payment.id} />
                  <div className="text-xs text-text-muted">{formatDate(payment.created_at)}</div>
                </td>
                <td className="py-4 pr-4">
                  <div className="text-text-primary">{payment.user?.name || '-'}</div>
                  <div className="text-xs text-text-muted">{payment.user?.email || '-'}</div>
                </td>
                <td className="py-4 pr-4">{payment.event?.title || '-'}</td>
                <td className="py-4 pr-4">
                  <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(payment.status)}`}>
                    {statusLabel(orderStatusCopy, payment.status)}
                  </span>
                </td>
                <td className="py-4 pr-4 text-text-primary">{formatCurrency(payment.total_cents)}</td>
                <td className="py-4 pr-4">
                  <div>{payment.payment_provider || '-'}</div>
                  <div className="text-xs text-text-muted"><ShortCode value={payment.payment_external_id} /></div>
                </td>
                <td className="py-4 pr-4">
                  {payment.webhook_event ? (
                    <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(payment.webhook_event.status)}`}>
                      {payment.webhook_event.status}
                    </span>
                  ) : (
                    <span className="text-text-muted">Sem webhook</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  const renderCheckins = () => {
    if (checkins.length === 0) return renderEmpty()

    return (
      <div className="overflow-x-auto">
        <table className="w-full min-w-[900px] text-left text-sm">
          <thead className="text-xs uppercase tracking-[0.18em] text-text-muted">
            <tr className="border-b border-white/10">
              <th className="py-3 pr-4">Horario</th>
              <th className="py-3 pr-4">Evento</th>
              <th className="py-3 pr-4">Ticket</th>
              <th className="py-3 pr-4">Comprador</th>
              <th className="py-3 pr-4">Operador</th>
              <th className="py-3 pr-4">Metodo</th>
            </tr>
          </thead>
          <tbody>
            {checkins.map((log) => (
              <tr key={log.id} className="border-b border-white/5 text-text-secondary">
                <td className="py-4 pr-4 text-text-primary">{formatDate(log.scanned_at)}</td>
                <td className="py-4 pr-4">{log.event?.title || '-'}</td>
                <td className="py-4 pr-4"><ShortCode value={log.ticket?.code} /></td>
                <td className="py-4 pr-4">
                  <div className="text-text-primary">{log.ticket?.owner?.name || '-'}</div>
                  <div className="text-xs text-text-muted">{log.ticket?.owner?.email || '-'}</div>
                </td>
                <td className="py-4 pr-4">
                  <div>{log.scanned_by?.name || '-'}</div>
                  <div className="text-xs text-text-muted">{log.scanned_by?.email || '-'}</div>
                </td>
                <td className="py-4 pr-4">{log.method === 'camera' ? 'Camera' : 'Manual'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  const renderBody = () => {
    if (loading) {
      return (
        <div className="space-y-3">
          <div className="h-12 rounded bg-white/5 animate-pulse" />
          <div className="h-12 rounded bg-white/5 animate-pulse" />
          <div className="h-12 rounded bg-white/5 animate-pulse" />
        </div>
      )
    }

    if (error) {
      return (
        <div className="rounded-xl border border-error/30 bg-error/10 p-6 text-center">
          <p className="text-sm font-semibold text-text-primary">Erro operacional</p>
          <p className="mt-1 text-xs text-text-secondary">{error}</p>
        </div>
      )
    }

    if (view === 'orders') return renderOrders()
    if (view === 'tickets') return renderTickets()
    if (view === 'payments') return renderPayments()
    return renderCheckins()
  }

  const Icon = view === 'orders' ? ReceiptText : view === 'tickets' ? Ticket : view === 'payments' ? CreditCard : QrCode

  return (
    <section className="rounded-2xl border border-white/10 bg-[#0E0B0D] p-5 shadow-lg">
      <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl border border-gold/30 bg-gold/10">
            <Icon className="h-5 w-5 text-gold" />
          </div>
          <h2 className="text-2xl font-bold text-text-primary">{copy.title}</h2>
          <p className="mt-1 max-w-2xl text-sm text-text-secondary">{copy.description}</p>
        </div>

        <form
          className="flex w-full max-w-xl gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            setSubmittedQuery(query.trim())
          }}
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={copy.placeholder}
              className="w-full rounded-sm border border-white/10 bg-white/5 py-2.5 pl-9 pr-3 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-primary focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="rounded-sm bg-brand-primary px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-primary/90"
          >
            Buscar
          </button>
        </form>
      </div>

      <div className="mt-6">{renderBody()}</div>
    </section>
  )
}

export default AdminOperationsPanel
