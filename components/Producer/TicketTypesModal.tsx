'use client'

import React, { useState } from 'react'
import { X } from 'lucide-react'
import { ticketTypeService } from '@/services/api'
import { useNotifications } from '@/contexts/NotificationContext'

interface TicketTypesModalProps {
  eventId: string
  eventTitle: string
  isOpen: boolean
  onClose: () => void
  onCreated?: () => void
}

const TicketTypesModal: React.FC<TicketTypesModalProps> = ({
  eventId,
  eventTitle,
  isOpen,
  onClose,
  onCreated,
}) => {
  const { addNotification } = useNotifications()
  const [loading, setLoading] = useState(false)
  const [form, setForm] = useState({ name: '', price: '', quantity: '' })

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await ticketTypeService.create(eventId, {
        name: form.name,
        price_cents: Math.round(parseFloat(form.price || '0') * 100),
        quantity_total: parseInt(form.quantity || '100', 10),
      })
      addNotification({
        title: 'Lote criado',
        message: `Lote "${form.name}" adicionado ao evento.`,
        type: 'success',
      })
      setForm({ name: '', price: '', quantity: '' })
      onCreated?.()
      onClose()
    } catch {
      addNotification({
        title: 'Erro',
        message: 'Não foi possível criar o lote.',
        type: 'error',
      })
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60">
      <div className="w-full max-w-md rounded-xl bg-bg-card border border-border-subtle p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-heading-md font-semibold text-text-primary">Novo lote</h2>
          <button type="button" onClick={onClose} className="p-1 text-text-secondary hover:text-text-primary">
            <X className="h-5 w-5" />
          </button>
        </div>
        <p className="text-body-sm text-text-secondary mb-6">{eventTitle}</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-body-sm text-text-secondary mb-1">Nome do lote</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ex: VIP, Casal, Pista"
              className="w-full px-3 py-2 rounded-lg bg-bg-elevated border border-border-subtle text-text-primary"
            />
          </div>
          <div>
            <label className="block text-body-sm text-text-secondary mb-1">Preço (R$)</label>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-bg-elevated border border-border-subtle text-text-primary"
            />
          </div>
          <div>
            <label className="block text-body-sm text-text-secondary mb-1">Quantidade</label>
            <input
              type="number"
              min="1"
              required
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              className="w-full px-3 py-2 rounded-lg bg-bg-elevated border border-border-subtle text-text-primary"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-brand-primary text-white font-semibold disabled:opacity-50"
          >
            {loading ? 'Salvando...' : 'Criar lote'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default TicketTypesModal
