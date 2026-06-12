'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { CalendarDays, ChevronRight, Clock, MapPin, ReceiptText, Ticket } from 'lucide-react'
import { ApiOrder, orderService } from '@/services/api'
import { getApiErrorMessage } from '@/lib/get-api-error-message'

const statusCopy: Record<ApiOrder['status'], { label: string; className: string }> = {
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
  new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(cents / 100)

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

const OrderSkeleton = () => (
  <div className="rounded-card border border-border-subtle bg-bg-card p-5 animate-pulse">
    <div className="h-4 w-28 bg-bg-elevated rounded mb-5" />
    <div className="h-5 w-3/4 bg-bg-elevated rounded mb-3" />
    <div className="h-4 w-1/2 bg-bg-elevated rounded mb-6" />
    <div className="h-10 w-full bg-bg-elevated rounded" />
  </div>
)

const OrdersPage: React.FC = () => {
  const [orders, setOrders] = useState<ApiOrder[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const loadOrders = async () => {
      setLoading(true)
      setError(null)

      try {
        const result = await orderService.list(1, 50)
        setOrders(result.orders)
      } catch (err) {
        setError(getApiErrorMessage(err, 'Nao foi possivel carregar seus pedidos'))
      } finally {
        setLoading(false)
      }
    }

    loadOrders()
  }, [])

  const orderedList = useMemo(
    () =>
      [...orders].sort((a, b) => {
        const left = a.created_at ? new Date(a.created_at).getTime() : 0
        const right = b.created_at ? new Date(b.created_at).getTime() : 0
        return right - left
      }),
    [orders]
  )

  return (
    <div className="min-h-screen bg-bg-primary">
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-8">
          <div>
            <p className="text-overline text-gold uppercase tracking-[0.24em] mb-2">Comprador</p>
            <h1 className="text-heading-xl font-bold text-text-primary">Pedidos</h1>
            <p className="text-body-md text-text-secondary mt-2 max-w-2xl">
              Acompanhe o status das suas compras e acesse seus ingressos emitidos.
            </p>
          </div>
          <Link
            href="/wallet"
            className="inline-flex items-center justify-center gap-2 rounded-sm border border-border-subtle px-4 py-2.5 text-body-md font-semibold text-text-primary hover:bg-bg-elevated transition-colors"
          >
            <Ticket className="h-4 w-4" />
            Meus ingressos
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <OrderSkeleton />
            <OrderSkeleton />
            <OrderSkeleton />
          </div>
        ) : error ? (
          <div className="rounded-card border border-error/30 bg-error/10 p-8 text-center">
            <ReceiptText className="h-10 w-10 text-error mx-auto mb-4" />
            <p className="text-body-lg font-semibold text-text-primary">Erro ao carregar pedidos</p>
            <p className="text-body-sm text-text-secondary mt-2">{error}</p>
          </div>
        ) : orderedList.length === 0 ? (
          <div className="rounded-card border border-border-subtle bg-bg-card p-12 text-center">
            <ReceiptText className="h-11 w-11 text-text-secondary mx-auto mb-4" />
            <p className="text-body-lg font-semibold text-text-primary">Nenhum pedido encontrado</p>
            <p className="text-body-sm text-text-secondary mt-2">
              Quando voce comprar um ingresso, o pedido aparecera aqui.
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center justify-center rounded-sm bg-brand-primary px-5 py-2.5 text-body-md font-semibold text-white hover:bg-brand-primary/90 transition-colors"
            >
              Explorar eventos
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {orderedList.map((order) => {
              const status = statusCopy[order.status]
              const itemCount = order.order_items?.reduce((sum, item) => sum + item.quantity, 0) || 0
              const detailHref = `/orders/${order.id}`
              const actionHref = order.status === 'pending' ? `/checkout/${order.id}` : detailHref
              const actionLabel = order.status === 'pending' ? 'Continuar pagamento' : 'Ver pedido'

              return (
                <article
                  key={order.id}
                  className="rounded-card border border-border-subtle bg-bg-card overflow-hidden"
                >
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-4 mb-5">
                      <div>
                        <span className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${status.className}`}>
                          {status.label}
                        </span>
                        <p className="text-body-sm text-text-muted mt-3">Pedido #{order.id.slice(0, 8)}</p>
                      </div>
                      <p className="text-heading-md font-semibold text-text-primary">
                        {formatCurrency(order.total_cents)}
                      </p>
                    </div>

                    <h2 className="text-heading-sm font-semibold text-text-primary mb-3">
                      {order.event?.title || 'Evento'}
                    </h2>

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
                        <span>{itemCount} {itemCount === 1 ? 'ingresso' : 'ingressos'}</span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-border-subtle bg-bg-elevated/50 px-5 py-3 flex items-center justify-between gap-3">
                    <span className="text-body-sm text-text-muted">
                      Criado em {formatDate(order.created_at)}
                    </span>
                    <Link
                      href={actionHref}
                      className="inline-flex items-center gap-1.5 text-body-sm font-semibold text-brand-primary hover:text-brand-secondary transition-colors"
                    >
                      {actionLabel}
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}

export default OrdersPage
