'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { Banknote, CheckCircle, Clock, ReceiptText, Search, Ticket, XCircle } from 'lucide-react'
import ProducerOperationsNav from './ProducerOperationsNav'
import ProducerPagination from './ProducerPagination'
import {
  ProducerLotSales,
  ProducerSaleOrder,
  ProducerSalesSummary,
  producerOperationsService,
} from '@/services/api'
import { getApiErrorMessage } from '@/lib/get-api-error-message'

const emptySummary: ProducerSalesSummary = {
  total_orders: 0,
  paid_orders: 0,
  pending_orders: 0,
  cancelled_orders: 0,
  total_revenue_cents: 0,
  tickets_issued: 0,
  checkins_count: 0,
}

const statusCopy: Record<string, string> = {
  pending: 'Pendente',
  paid: 'Pago',
  refunded: 'Reembolsado',
  cancelled: 'Cancelado',
}

function formatCurrency(cents?: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format((cents || 0) / 100)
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

function statusClass(status?: string | null) {
  if (status === 'paid') return 'border-success/30 bg-success/10 text-success'
  if (status === 'pending') return 'border-warning/30 bg-warning/10 text-warning'
  return 'border-error/30 bg-error/10 text-error'
}

function shortCode(value?: string | null) {
  return value ? value.slice(0, 8) : '-'
}

const StatCard = ({ label, value, icon: Icon }: { label: string; value: string | number; icon: React.ComponentType<{ className?: string }> }) => (
  <div className="rounded-card border border-border-subtle bg-bg-card p-4">
    <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-sm border border-gold/25 bg-gold/10">
      <Icon className="h-4 w-4 text-gold" />
    </div>
    <p className="text-2xl font-semibold text-text-primary">{value}</p>
    <p className="mt-1 text-xs uppercase tracking-[0.16em] text-text-muted">{label}</p>
  </div>
)

const ProducerSalesPage = () => {
  const [query, setQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [eventId, setEventId] = useState('')
  const [page, setPage] = useState(1)
  const [summary, setSummary] = useState<ProducerSalesSummary>(emptySummary)
  const [orders, setOrders] = useState<ProducerSaleOrder[]>([])
  const [lots, setLots] = useState<ProducerLotSales[]>([])
  const [events, setEvents] = useState<Array<{ id: string; title: string }>>([])
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const result = await producerOperationsService.getSales({
          q: submittedQuery || undefined,
          event_id: eventId || undefined,
          page,
          limit: 20,
        })
        setSummary(result.summary)
        setOrders(result.orders)
        setLots(result.lots)
        setEvents(result.events || [])
        setPagination(result.pagination)
      } catch (err) {
        setError(getApiErrorMessage(err, 'Nao foi possivel carregar vendas'))
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [submittedQuery, eventId, page])

  return (
    <div className="min-h-screen bg-bg-primary">
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <ProducerOperationsNav />

        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="mb-2 text-overline uppercase tracking-[0.24em] text-gold">Produtor</p>
            <h1 className="text-heading-xl font-bold text-text-primary">Vendas</h1>
            <p className="mt-2 max-w-2xl text-body-md text-text-secondary">
              Acompanhe pedidos, receita bruta, lotes vendidos e compradores dos seus eventos.
            </p>
          </div>

          <form
            className="flex w-full flex-col gap-2 lg:max-w-xl"
            onSubmit={(event) => {
              event.preventDefault()
              setPage(1)
              setSubmittedQuery(query.trim())
            }}
          >
            <select
              value={eventId}
              onChange={(e) => {
                setPage(1)
                setEventId(e.target.value)
              }}
              className="rounded-sm border border-border-subtle bg-bg-card px-3 py-2.5 text-sm text-text-primary"
            >
              <option value="">Todos os eventos</option>
              {events.map((event) => (
                <option key={event.id} value={event.id}>
                  {event.title}
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Buscar comprador, ticket, evento..."
                  className="w-full rounded-sm border border-border-subtle bg-bg-card py-2.5 pl-9 pr-3 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-primary focus:outline-none"
                />
              </div>
              <button type="submit" className="rounded-sm bg-brand-primary px-4 py-2.5 text-sm font-semibold text-white">
                Buscar
              </button>
            </div>
          </form>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-6">
          <StatCard label="Receita bruta" value={formatCurrency(summary.total_revenue_cents)} icon={Banknote} />
          <StatCard label="Pedidos pagos" value={summary.paid_orders} icon={CheckCircle} />
          <StatCard label="Pendentes" value={summary.pending_orders} icon={Clock} />
          <StatCard label="Cancelados" value={summary.cancelled_orders} icon={XCircle} />
          <StatCard label="Ingressos" value={summary.tickets_issued} icon={Ticket} />
          <StatCard label="Check-ins" value={summary.checkins_count} icon={ReceiptText} />
        </div>

        {error ? (
          <div className="rounded-card border border-error/30 bg-error/10 p-8 text-center text-text-secondary">
            {error}
          </div>
        ) : loading ? (
          <div className="space-y-3">
            <div className="h-28 rounded-card bg-bg-card animate-pulse" />
            <div className="h-28 rounded-card bg-bg-card animate-pulse" />
            <div className="h-28 rounded-card bg-bg-card animate-pulse" />
          </div>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[1fr_340px]">
            <section className="space-y-3">
              <h2 className="text-heading-sm font-semibold text-text-primary">Pedidos recentes</h2>
              {orders.length === 0 ? (
                <div className="rounded-card border border-border-subtle bg-bg-card p-10 text-center text-text-secondary">
                  Nenhuma venda encontrada.
                </div>
              ) : (
                orders.map((order) => (
                  <article key={order.id} className="rounded-card border border-border-subtle bg-bg-card p-4">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <div className="mb-2 flex flex-wrap items-center gap-2">
                          <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(order.status)}`}>
                            {statusCopy[order.status] || order.status || '-'}
                          </span>
                          <span className="font-mono text-xs text-text-muted">#{shortCode(order.id)}</span>
                        </div>
                        <h3 className="text-body-lg font-semibold text-text-primary">{order.event?.title || 'Evento'}</h3>
                        <p className="mt-1 text-body-sm text-text-secondary">
                          {order.user?.name || '-'} · {order.user?.email || '-'}
                        </p>
                        <p className="mt-1 text-body-sm text-text-muted">{formatDate(order.created_at)}</p>
                      </div>
                      <div className="sm:text-right">
                        <p className="text-heading-sm font-semibold text-text-primary">{formatCurrency(order.total_cents)}</p>
                        <p className="mt-1 text-body-sm text-text-muted">
                          {order.order_items?.reduce((sum, item) => sum + item.quantity, 0) || 0} ingressos
                        </p>
                        <p className="mt-1 text-body-sm text-text-muted">{order.payment_provider || '-'}</p>
                      </div>
                    </div>
                  </article>
                ))
              )}
              <ProducerPagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />
            </section>

            <aside className="space-y-3">
              <h2 className="text-heading-sm font-semibold text-text-primary">Por lote</h2>
              {lots.length === 0 ? (
                <div className="rounded-card border border-border-subtle bg-bg-card p-6 text-body-sm text-text-secondary">
                  Nenhum lote vendido ainda.
                </div>
              ) : (
                lots.map((lot) => (
                  <div key={lot.ticket_type_id} className="rounded-card border border-border-subtle bg-bg-card p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-semibold text-text-primary">{lot.name}</p>
                        <p className="mt-1 text-body-sm text-text-secondary">
                          {lot.tickets_issued} vendidos · {lot.tickets_used} check-ins
                        </p>
                      </div>
                      <p className="font-semibold text-gold">{formatCurrency(lot.revenue_cents)}</p>
                    </div>
                  </div>
                ))
              )}
              <Link
                href="/producer/participants"
                className="inline-flex w-full items-center justify-center rounded-sm border border-border-subtle px-4 py-3 text-sm font-semibold text-text-primary hover:bg-bg-elevated"
              >
                Ver participantes
              </Link>
            </aside>
          </div>
        )}
      </div>
    </div>
  )
}

export default ProducerSalesPage
