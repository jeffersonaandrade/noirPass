'use client'

import React, { useState } from 'react'
import { Ticket } from 'lucide-react'
import { ApiTicketType, orderService } from '@/services/api'
import { ShimmerButton } from '@/components/ui/shimmer-button'

interface EventCheckoutProps {
  eventId: string
  ticketTypes: ApiTicketType[]
  onSuccess: () => void
  addNotification: (n: { title: string; message: string; type: 'success' | 'error' | 'info' }) => void
}

const EventCheckout: React.FC<EventCheckoutProps> = ({
  eventId,
  ticketTypes,
  onSuccess,
  addNotification,
}) => {
  const [selectedTypeId, setSelectedTypeId] = useState(ticketTypes[0]?.id || '')
  const [quantity, setQuantity] = useState(1)
  const [loading, setLoading] = useState(false)

  const selectedType = ticketTypes.find((t) => t.id === selectedTypeId)

  const handlePurchase = async () => {
    if (!selectedTypeId || loading) return
    setLoading(true)
    try {
      const order = await orderService.create({
        event_id: eventId,
        items: [{ ticket_type_id: selectedTypeId, quantity }],
      })

      if (order.total_cents === 0) {
        await orderService.confirmFree(order.id)
        addNotification({
          title: 'Ingresso emitido!',
          message: 'Seu ingresso gratuito está na carteira.',
          type: 'success',
        })
      } else {
        const payment = await orderService.pay(order.id, 'pix')
        if (payment.payment_url) {
          if (payment.payment_url.startsWith('http') && !payment.payment_url.includes(window.location.host)) {
            window.location.href = payment.payment_url
          } else {
            window.location.href = payment.payment_url.startsWith('/')
              ? payment.payment_url
              : `/checkout/${order.id}`
          }
          return
        }
        addNotification({
          title: 'Pagamento iniciado',
          message: payment.pix_qr_code
            ? 'Complete o Pix para receber seus ingressos.'
            : 'Aguardando confirmação do pagamento.',
          type: 'info',
        })
      }
      onSuccess()
    } catch (err: unknown) {
      const e = err as { response?: { data?: { error?: string } } }
      addNotification({
        title: 'Erro na compra',
        message: e.response?.data?.error || 'Não foi possível concluir a compra',
        type: 'error',
      })
    } finally {
      setLoading(false)
    }
  }

  if (ticketTypes.length === 0) return null

  return (
    <div className="mb-8 p-5 rounded-xl border border-border-subtle bg-bg-elevated">
      <div className="flex items-center gap-2 mb-4">
        <Ticket className="h-5 w-5 text-brand-primary" />
        <h2 className="text-heading-md font-semibold text-text-primary">Ingressos</h2>
      </div>

      <div className="space-y-3 mb-4">
        {ticketTypes.map((type) => (
          <label
            key={type.id}
            className={`flex items-center justify-between p-4 rounded-xl border cursor-pointer transition-colors ${
              selectedTypeId === type.id
                ? 'border-brand-primary bg-brand-primary/10'
                : 'border-border-subtle hover:border-border-default'
            }`}
          >
            <div className="flex items-center gap-3">
              <input
                type="radio"
                name="ticket-type"
                value={type.id}
                checked={selectedTypeId === type.id}
                onChange={() => setSelectedTypeId(type.id)}
                className="accent-brand-primary"
              />
              <div>
                <p className="font-medium text-text-primary">{type.name}</p>
                <p className="text-body-sm text-text-secondary">
                  {type.quantity_total - type.quantity_sold} disponíveis
                </p>
              </div>
            </div>
            <span className="font-semibold text-text-primary">
              {type.price_cents === 0
                ? 'Grátis'
                : `R$ ${(type.price_cents / 100).toFixed(2)}`}
            </span>
          </label>
        ))}
      </div>

      <div className="flex items-center gap-4 mb-4">
        <label className="text-body-sm text-text-secondary">Quantidade</label>
        <select
          value={quantity}
          onChange={(e) => setQuantity(Number(e.target.value))}
          className="px-3 py-2 rounded-lg bg-bg-card border border-border-subtle text-text-primary"
        >
          {[1, 2, 3, 4, 5].map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </div>

      <ShimmerButton
        onClick={handlePurchase}
        disabled={loading || !selectedType}
        className="w-full rounded-xl py-3"
      >
        {loading
          ? 'Processando...'
          : selectedType?.price_cents === 0
          ? 'Obter ingresso gratuito'
          : 'Comprar ingresso'}
      </ShimmerButton>
    </div>
  )
}

export default EventCheckout
