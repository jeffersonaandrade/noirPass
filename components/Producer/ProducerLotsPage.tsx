'use client'

import React, { useCallback, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Pause, Play, Save, XCircle } from 'lucide-react'
import ProducerOperationsNav from './ProducerOperationsNav'
import { ApiTicketType, eventService, ticketTypeService } from '@/services/api'
import { getApiErrorMessage } from '@/lib/get-api-error-message'
import { useNotifications } from '@/contexts/NotificationContext'

function formatCurrency(cents?: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format((cents || 0) / 100)
}

type EditForm = {
  name: string
  quantity_total: string
  price: string
}

const ProducerLotsPage = () => {
  const { id: eventId } = useParams<{ id: string }>()
  const router = useRouter()
  const { addNotification } = useNotifications()
  const [eventTitle, setEventTitle] = useState('')
  const [lots, setLots] = useState<ApiTicketType[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [savingId, setSavingId] = useState<string | null>(null)
  const [createForm, setCreateForm] = useState({ name: '', price: '', quantity: '' })
  const [createLoading, setCreateLoading] = useState(false)
  const [editForms, setEditForms] = useState<Record<string, EditForm>>({})

  const load = useCallback(async () => {
    if (!eventId) return
    setLoading(true)
    setError(null)
    try {
      const [event, types] = await Promise.all([
        eventService.getEvent(eventId),
        ticketTypeService.getByEvent(eventId, { all: true }),
      ])
      setEventTitle(event.title)
      setLots(types)
      setEditForms(
        Object.fromEntries(
          types.map((lot) => [
            lot.id,
            {
              name: lot.name,
              quantity_total: String(lot.quantity_total),
              price: ((lot.price_cents || 0) / 100).toFixed(2),
            },
          ])
        )
      )
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number } }
      if (axiosErr.response?.status === 403) {
        setError('Voce nao tem permissao para gerenciar lotes deste evento')
      } else {
        setError(getApiErrorMessage(err, 'Nao foi possivel carregar os lotes'))
      }
    } finally {
      setLoading(false)
    }
  }, [eventId])

  useEffect(() => {
    load()
  }, [load])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!eventId) return
    setCreateLoading(true)
    try {
      await ticketTypeService.create(eventId, {
        name: createForm.name,
        price_cents: Math.round(parseFloat(createForm.price || '0') * 100),
        quantity_total: parseInt(createForm.quantity || '100', 10),
      })
      addNotification({ title: 'Lote criado', message: 'Novo lote adicionado ao evento.', type: 'success' })
      setCreateForm({ name: '', price: '', quantity: '' })
      await load()
    } catch {
      addNotification({ title: 'Erro', message: 'Nao foi possivel criar o lote.', type: 'error' })
    } finally {
      setCreateLoading(false)
    }
  }

  const handleSave = async (lot: ApiTicketType) => {
    const form = editForms[lot.id]
    if (!form) return
    setSavingId(lot.id)
    try {
      const payload: Partial<{ name: string; quantity_total: number; price_cents: number }> = {
        name: form.name,
        quantity_total: parseInt(form.quantity_total, 10),
      }
      if ((lot.quantity_sold || 0) === 0) {
        payload.price_cents = Math.round(parseFloat(form.price || '0') * 100)
      }
      await ticketTypeService.update(lot.id, payload)
      addNotification({ title: 'Lote atualizado', message: `"${form.name}" salvo com sucesso.`, type: 'success' })
      await load()
    } catch (err) {
      addNotification({
        title: 'Erro',
        message: getApiErrorMessage(err, 'Nao foi possivel atualizar o lote'),
        type: 'error',
      })
    } finally {
      setSavingId(null)
    }
  }

  const handleToggleActive = async (lot: ApiTicketType) => {
    setSavingId(lot.id)
    try {
      await ticketTypeService.update(lot.id, { is_active: !lot.is_active })
      addNotification({
        title: lot.is_active ? 'Lote pausado' : 'Lote reativado',
        message: `"${lot.name}" ${lot.is_active ? 'nao aparece mais no checkout' : 'voltou ao checkout'}.`,
        type: 'success',
      })
      await load()
    } catch (err) {
      addNotification({
        title: 'Erro',
        message: getApiErrorMessage(err, 'Nao foi possivel alterar o status do lote'),
        type: 'error',
      })
    } finally {
      setSavingId(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-primary border-t-transparent" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-bg-primary">
        <div className="max-w-content mx-auto px-4 py-8">
          <button
            type="button"
            onClick={() => router.push(`/producer/events/${eventId}`)}
            className="mb-6 inline-flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao evento
          </button>
          <div className="rounded-card border border-error/30 bg-error/10 p-10 text-center">
            <XCircle className="mx-auto mb-4 h-10 w-10 text-error" />
            <p className="text-body-lg font-semibold text-text-primary">{error}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-bg-primary pb-10">
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <ProducerOperationsNav />

        <button
          type="button"
          onClick={() => router.push(`/producer/events/${eventId}`)}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar ao evento
        </button>

        <div className="mb-8">
          <p className="mb-2 text-overline uppercase tracking-[0.24em] text-gold">Produtor</p>
          <h1 className="text-heading-xl font-bold text-text-primary">Lotes</h1>
          <p className="mt-2 text-body-md text-text-secondary">{eventTitle}</p>
        </div>

        <section className="mb-8 rounded-card border border-border-subtle bg-bg-card p-5">
          <h2 className="mb-4 text-heading-sm font-semibold text-text-primary">Novo lote</h2>
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <input
              required
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              placeholder="Nome do lote"
              className="rounded-sm border border-border-subtle bg-bg-elevated px-3 py-2.5 text-sm text-text-primary"
            />
            <input
              required
              type="number"
              min="0"
              step="0.01"
              value={createForm.price}
              onChange={(e) => setCreateForm({ ...createForm, price: e.target.value })}
              placeholder="Preco (R$)"
              className="rounded-sm border border-border-subtle bg-bg-elevated px-3 py-2.5 text-sm text-text-primary"
            />
            <input
              required
              type="number"
              min="1"
              value={createForm.quantity}
              onChange={(e) => setCreateForm({ ...createForm, quantity: e.target.value })}
              placeholder="Quantidade total"
              className="rounded-sm border border-border-subtle bg-bg-elevated px-3 py-2.5 text-sm text-text-primary"
            />
            <button
              type="submit"
              disabled={createLoading}
              className="rounded-sm bg-brand-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-primary/90 disabled:opacity-60"
            >
              {createLoading ? 'Criando...' : 'Criar lote'}
            </button>
          </form>
        </section>

        <section className="space-y-4">
          {lots.length === 0 ? (
            <div className="rounded-card border border-border-subtle bg-bg-card p-10 text-center text-text-secondary">
              Nenhum lote cadastrado.
            </div>
          ) : (
            lots.map((lot) => {
              const form = editForms[lot.id]
              const remaining = Math.max(0, lot.quantity_total - (lot.quantity_sold || 0))
              const priceLocked = (lot.quantity_sold || 0) > 0

              return (
                <article key={lot.id} className="rounded-card border border-border-subtle bg-bg-card p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-1 text-xs font-semibold ${
                          lot.is_active
                            ? 'border-success/30 bg-success/10 text-success'
                            : 'border-border-subtle bg-bg-elevated text-text-muted'
                        }`}
                      >
                        {lot.is_active ? 'Ativo' : 'Pausado'}
                      </span>
                      <p className="mt-2 text-body-sm text-text-muted">
                        {lot.quantity_sold || 0} vendidos · {remaining} restantes
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={savingId === lot.id}
                      onClick={() => handleToggleActive(lot)}
                      className="inline-flex items-center gap-2 rounded-sm border border-border-subtle px-3 py-2 text-sm font-medium text-text-primary hover:bg-bg-elevated disabled:opacity-60"
                    >
                      {lot.is_active ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                      {lot.is_active ? 'Pausar' : 'Reativar'}
                    </button>
                  </div>

                  {form && (
                    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <label className="mb-1 block text-xs text-text-muted">Nome</label>
                        <input
                          value={form.name}
                          onChange={(e) =>
                            setEditForms({ ...editForms, [lot.id]: { ...form, name: e.target.value } })
                          }
                          className="w-full rounded-sm border border-border-subtle bg-bg-elevated px-3 py-2.5 text-sm text-text-primary"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-text-muted">Preco (R$)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          disabled={priceLocked}
                          value={form.price}
                          onChange={(e) =>
                            setEditForms({ ...editForms, [lot.id]: { ...form, price: e.target.value } })
                          }
                          className="w-full rounded-sm border border-border-subtle bg-bg-elevated px-3 py-2.5 text-sm text-text-primary disabled:opacity-60"
                        />
                        {priceLocked && (
                          <p className="mt-1 text-xs text-warning">Preco bloqueado apos vendas.</p>
                        )}
                      </div>
                      <div>
                        <label className="mb-1 block text-xs text-text-muted">Quantidade total</label>
                        <input
                          type="number"
                          min={lot.quantity_sold || 0}
                          value={form.quantity_total}
                          onChange={(e) =>
                            setEditForms({
                              ...editForms,
                              [lot.id]: { ...form, quantity_total: e.target.value },
                            })
                          }
                          className="w-full rounded-sm border border-border-subtle bg-bg-elevated px-3 py-2.5 text-sm text-text-primary"
                        />
                      </div>
                      <div className="flex items-end">
                        <button
                          type="button"
                          disabled={savingId === lot.id}
                          onClick={() => handleSave(lot)}
                          className="inline-flex w-full items-center justify-center gap-2 rounded-sm bg-brand-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-primary/90 disabled:opacity-60"
                        >
                          <Save className="h-4 w-4" />
                          {savingId === lot.id ? 'Salvando...' : 'Salvar'}
                        </button>
                      </div>
                    </div>
                  )}

                  <p className="mt-3 text-xs text-text-muted">Preco atual: {formatCurrency(lot.price_cents)}</p>
                </article>
              )
            })
          )}
        </section>

        <p className="mt-6 text-body-sm text-text-muted">
          Lotes pausados nao aparecem no checkout. Para encerrar vendas, pause o lote.
        </p>
      </div>
    </div>
  )
}

export default ProducerLotsPage
