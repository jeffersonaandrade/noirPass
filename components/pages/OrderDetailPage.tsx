'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft,
  CalendarDays,
  ChevronRight,
  Clock,
  CreditCard,
  HelpCircle,
  MapPin,
  ReceiptText,
  Ticket,
} from 'lucide-react'
import { ApiOrder, ApiTicket, orderService } from '@/services/api'
import { getApiErrorMessage } from '@/lib/get-api-error-message'

const statusCopy: Record<string, { label: string; className: string }> = {
  pending: {
    label: 'Pendente',
    className: 'bg-warning/15 text-warning border-warning/30',
  },
  paid: {
    label: 'Pago',
    className: 'bg-success/15 text-success border-success/30',
  },
  refunded: {
    label: 'Reembolsado',
    className: 'bg-text-muted/15 text-text-secondary border-border-subtle',
  },
  cancelled: {
    label: 'Cancelado',
    className: 'bg-error/15 text-error border-error/30',
  },
}

const formatCurrency = (cents: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100)

const formatDate = (date?: string) => {
  if (!date) return 'Data a confirmar'
  return new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(date))
}

function shortCode(value?: string | null) {
  return value ? value.slice(0, 8) : '-'
}

const OrderDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [order, setOrder] = useState<(ApiOrder & { tickets?: ApiTicket[] }) | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!id) return

    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const data = await orderService.get(id)
        setOrder(data)
      } catch (err: unknown) {
        const axiosErr = err as { response?: { status?: number } }
        if (axiosErr.response?.status === 404) {
          setError('Pedido nao encontrado')
        } else if (axiosErr.response?.status === 403) {
          setError('Voce nao tem permissao para ver este pedido')
        } else {
          setError(getApiErrorMessage(err, 'Nao foi possivel carregar o pedido'))
        }
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [id])

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-primary border-t-transparent" />
      </div>
    )
  }

  if (error || !order) {
    return (
      <div className="min-h-screen bg-bg-primary">
        <div className="max-w-content mx-auto px-4 py-8">
          <button
            type="button"
            onClick={() => router.push('/orders')}
            className="mb-6 inline-flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para pedidos
          </button>
          <div className="rounded-card border border-error/30 bg-error/10 p-10 text-center">
            <ReceiptText className="mx-auto mb-4 h-10 w-10 text-error" />
            <p className="text-body-lg font-semibold text-text-primary">{error || 'Pedido nao encontrado'}</p>
          </div>
        </div>
      </div>
    )
  }

  const status = statusCopy[order.status] || {
    label: order.status || 'Desconhecido',
    className: 'bg-bg-elevated text-text-secondary border-border-subtle',
  }
  const tickets = order.tickets || []
  const itemCount = order.order_items?.reduce((sum, item) => sum + item.quantity, 0) || 0

  return (
    <div className="min-h-screen bg-bg-primary pb-10">
      <div className="max-w-content mx-auto px-4 sm:px-6 py-6">
        <button
          type="button"
          onClick={() => router.push('/orders')}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para pedidos
        </button>

        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${status.className}`}>
              {status.label}
            </span>
            <h1 className="mt-3 text-heading-xl font-bold text-text-primary">Pedido #{shortCode(order.id)}</h1>
            <p className="mt-1 text-body-sm text-text-muted">{formatDate(order.created_at)}</p>
          </div>
          <p className="text-heading-lg font-bold text-text-primary">{formatCurrency(order.total_cents)}</p>
        </div>

        <section className="mb-6 rounded-card border border-border-subtle bg-bg-card p-5">
          <h2 className="mb-4 text-heading-sm font-semibold text-text-primary">{order.event?.title || 'Evento'}</h2>
          <div className="space-y-2 text-body-sm text-text-secondary">
            <div className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-gold" />
              <span>{formatDate(order.event?.date)}</span>
            </div>
            <div className="flex items-center gap-2">
              <MapPin className="h-4 w-4 text-gold" />
              <span>{order.event?.address || order.event?.location || 'Local a confirmar'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-gold" />
              <span>
                {itemCount} {itemCount === 1 ? 'ingresso' : 'ingressos'}
              </span>
            </div>
          </div>
        </section>

        {order.order_items && order.order_items.length > 0 && (
          <section className="mb-6 rounded-card border border-border-subtle bg-bg-card p-5">
            <h2 className="mb-4 text-heading-sm font-semibold text-text-primary">Itens do pedido</h2>
            <ul className="space-y-3">
              {order.order_items.map((item) => (
                <li key={item.id || `${item.ticket_type_id}-${item.quantity}`} className="flex justify-between gap-4 text-body-sm">
                  <span className="text-text-primary">
                    {item.ticket_type?.name || 'Ingresso'} x {item.quantity}
                  </span>
                  <span className="text-text-secondary">
                    {formatCurrency((item.unit_price_cents || 0) * item.quantity)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {(order.payment_provider || order.payment_external_id) && (
          <section className="mb-6 rounded-card border border-border-subtle bg-bg-card p-5">
            <h2 className="mb-4 text-heading-sm font-semibold text-text-primary">Pagamento</h2>
            <div className="space-y-2 text-body-sm text-text-secondary">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-gold" />
                <span>{order.payment_provider || 'Nao informado'}</span>
              </div>
              {order.payment_external_id && (
                <p className="font-mono text-xs text-text-muted">Ref: {shortCode(order.payment_external_id)}</p>
              )}
            </div>
          </section>
        )}

        {tickets.length > 0 && (
          <section className="mb-6 rounded-card border border-border-subtle bg-bg-card p-5">
            <h2 className="mb-4 text-heading-sm font-semibold text-text-primary">Ingressos emitidos</h2>
            <ul className="space-y-2">
              {tickets.map((ticket) => (
                <li key={ticket.id}>
                  <Link
                    href={`/tickets/${ticket.code}`}
                    className="flex items-center justify-between rounded-sm border border-border-subtle px-4 py-3 hover:bg-bg-elevated"
                  >
                    <div>
                      <p className="text-body-sm font-medium text-text-primary">
                        {ticket.ticket_type?.name || 'Ingresso'}
                      </p>
                      <p className="font-mono text-xs text-text-muted">#{shortCode(ticket.code)}</p>
                    </div>
                    <ChevronRight className="h-4 w-4 text-text-muted" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="mb-6 flex flex-col gap-3 sm:flex-row">
          {order.status === 'pending' && (
            <Link
              href={`/checkout/${order.id}`}
              className="inline-flex flex-1 items-center justify-center rounded-sm bg-brand-primary px-4 py-3 text-sm font-semibold text-white hover:bg-brand-primary/90"
            >
              Continuar pagamento
            </Link>
          )}
          {order.status === 'paid' && (
            <Link
              href={tickets.length > 0 ? `/tickets/${tickets[0].code}` : '/wallet'}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-sm bg-brand-primary px-4 py-3 text-sm font-semibold text-white hover:bg-brand-primary/90"
            >
              <Ticket className="h-4 w-4" />
              Ver ingressos
            </Link>
          )}
        </div>

        <section className="rounded-card border border-border-subtle bg-bg-card p-5">
          <div className="flex items-start gap-3">
            <HelpCircle className="mt-0.5 h-5 w-5 shrink-0 text-gold" />
            <div>
              <h2 className="text-body-lg font-semibold text-text-primary">Precisa de ajuda?</h2>
              <p className="mt-1 text-body-sm text-text-secondary">
                Consulte respostas rapidas sobre pagamento, ingressos e check-in.
              </p>
              <Link href="/help" className="mt-3 inline-flex text-sm font-semibold text-brand-primary hover:underline">
                Central de ajuda
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export default OrderDetailPage
