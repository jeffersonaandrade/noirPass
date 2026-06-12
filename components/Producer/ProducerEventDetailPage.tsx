'use client'

import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import {
  ArrowLeft,
  Banknote,
  CalendarDays,
  CheckCircle,
  ChevronRight,
  Edit,
  MapPin,
  Ticket,
  Users,
  XCircle,
} from 'lucide-react'
import EditEventModal from './EditEventModal'
import ProducerOperationsNav from './ProducerOperationsNav'
import {
  ApiEvent,
  ApiTicketType,
  ProducerParticipant,
  eventService,
  producerOperationsService,
  ticketTypeService,
} from '@/services/api'
import { getApiErrorMessage } from '@/lib/get-api-error-message'
import { formatEventDate } from '@/utils/formatDate'
import { Event } from '@/types'

function formatCurrency(cents?: number) {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format((cents || 0) / 100)
}

function statusBadge(status?: string) {
  if (status === 'APPROVED') {
    return { label: 'Aprovado', className: 'border-success/30 bg-success/10 text-success' }
  }
  if (status === 'PENDING') {
    return { label: 'Pendente', className: 'border-warning/30 bg-warning/10 text-warning' }
  }
  if (status === 'REJECTED') {
    return { label: 'Rejeitado', className: 'border-error/30 bg-error/10 text-error' }
  }
  return { label: status || 'Desconhecido', className: 'border-border-subtle bg-bg-elevated text-text-secondary' }
}

const StatCard = ({
  label,
  value,
  icon: Icon,
}: {
  label: string
  value: string | number
  icon: React.ComponentType<{ className?: string }>
}) => (
  <div className="rounded-card border border-border-subtle bg-bg-card p-4">
    <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-sm border border-gold/25 bg-gold/10">
      <Icon className="h-4 w-4 text-gold" />
    </div>
    <p className="text-2xl font-semibold text-text-primary">{value}</p>
    <p className="mt-1 text-xs uppercase tracking-[0.16em] text-text-muted">{label}</p>
  </div>
)

const ProducerEventDetailPage = () => {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [event, setEvent] = useState<ApiEvent | null>(null)
  const [lots, setLots] = useState<ApiTicketType[]>([])
  const [participants, setParticipants] = useState<ProducerParticipant[]>([])
  const [summary, setSummary] = useState({
    paid_orders_count: 0,
    total_revenue_cents: 0,
    tickets_issued: 0,
    checkins_count: 0,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isEditOpen, setIsEditOpen] = useState(false)

  const reload = useCallback(async () => {
    if (!id) return
    setLoading(true)
    setError(null)
    try {
      const [eventData, salesData, lotsData, participantsData] = await Promise.all([
        eventService.getEvent(id),
        eventService.getEventSales(id),
        ticketTypeService.getByEvent(id, { all: true }),
        producerOperationsService.getParticipants({ event_id: id, limit: 5 }),
      ])
      setEvent(eventData)
      setSummary(salesData.summary)
      setLots(lotsData)
      setParticipants(participantsData.participants)
    } catch (err: unknown) {
      const axiosErr = err as { response?: { status?: number } }
      if (axiosErr.response?.status === 403) {
        setError('Voce nao tem permissao para ver este evento')
      } else if (axiosErr.response?.status === 404) {
        setError('Evento nao encontrado')
      } else {
        setError(getApiErrorMessage(err, 'Nao foi possivel carregar o evento'))
      }
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    reload()
  }, [reload])

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-primary border-t-transparent" />
      </div>
    )
  }

  if (error || !event) {
    return (
      <div className="min-h-screen bg-bg-primary">
        <div className="max-w-content mx-auto px-4 py-8">
          <button
            type="button"
            onClick={() => router.push('/producer')}
            className="mb-6 inline-flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar ao painel
          </button>
          <div className="rounded-card border border-error/30 bg-error/10 p-10 text-center">
            <XCircle className="mx-auto mb-4 h-10 w-10 text-error" />
            <p className="text-body-lg font-semibold text-text-primary">{error || 'Evento nao encontrado'}</p>
          </div>
        </div>
      </div>
    )
  }

  const producerEvent = event as ApiEvent & { status?: 'PENDING' | 'APPROVED' | 'REJECTED'; time?: string }
  const badge = statusBadge(producerEvent.status ?? (event.approved ? 'APPROVED' : 'PENDING'))

  return (
    <div className="min-h-screen bg-bg-primary pb-10">
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <ProducerOperationsNav />

        <button
          type="button"
          onClick={() => router.push('/producer')}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar ao painel
        </button>

        <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <span className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${badge.className}`}>
              {badge.label}
            </span>
            <h1 className="mt-3 text-heading-xl font-bold text-text-primary">{event.title}</h1>
            <div className="mt-3 space-y-2 text-body-sm text-text-secondary">
              <div className="flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-gold" />
                <span>{formatEventDate(event.date, producerEvent.time ?? '')}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-gold" />
                <span>{event.location || 'Local a confirmar'}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsEditOpen(true)}
            className="inline-flex items-center gap-2 rounded-sm border border-border-subtle bg-bg-card px-4 py-2.5 text-sm font-semibold text-text-primary hover:bg-bg-elevated"
          >
            <Edit className="h-4 w-4" />
            Editar evento
          </button>
        </div>

        <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Pedidos pagos" value={summary.paid_orders_count} icon={Banknote} />
          <StatCard label="Receita bruta" value={formatCurrency(summary.total_revenue_cents)} icon={Ticket} />
          <StatCard label="Tickets emitidos" value={summary.tickets_issued} icon={Users} />
          <StatCard label="Check-ins" value={summary.checkins_count} icon={CheckCircle} />
        </div>

        <section className="mb-8 rounded-card border border-border-subtle bg-bg-card p-5">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-heading-sm font-semibold text-text-primary">Lotes</h2>
            <Link
              href={`/producer/events/${id}/lots`}
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-primary hover:underline"
            >
              Gerenciar lotes
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          {lots.length === 0 ? (
            <p className="text-body-sm text-text-secondary">Nenhum lote configurado.</p>
          ) : (
            <ul className="space-y-3">
              {lots.map((lot) => {
                const remaining = Math.max(0, lot.quantity_total - (lot.quantity_sold || 0))
                return (
                  <li
                    key={lot.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-sm border border-border-subtle px-4 py-3"
                  >
                    <div>
                      <p className="text-body-sm font-medium text-text-primary">{lot.name}</p>
                      <p className="text-xs text-text-muted">
                        {lot.quantity_sold || 0} vendidos · {remaining} restantes
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-body-sm text-text-secondary">{formatCurrency(lot.price_cents)}</span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${
                          lot.is_active
                            ? 'border-success/30 bg-success/10 text-success'
                            : 'border-border-subtle bg-bg-elevated text-text-muted'
                        }`}
                      >
                        {lot.is_active ? 'Ativo' : 'Pausado'}
                      </span>
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <section className="mb-8 rounded-card border border-border-subtle bg-bg-card p-5">
          <div className="mb-4 flex items-center justify-between gap-4">
            <h2 className="text-heading-sm font-semibold text-text-primary">Ultimos compradores</h2>
            <Link
              href={`/producer/participants?event_id=${id}`}
              className="inline-flex items-center gap-1 text-sm font-semibold text-brand-primary hover:underline"
            >
              Ver todos
              <ChevronRight className="h-4 w-4" />
            </Link>
          </div>
          {participants.length === 0 ? (
            <p className="text-body-sm text-text-secondary">Nenhuma venda registrada ainda.</p>
          ) : (
            <ul className="space-y-2">
              {participants.map((participant) => (
                <li
                  key={participant.id}
                  className="flex items-center justify-between rounded-sm border border-border-subtle px-4 py-3 text-body-sm"
                >
                  <span className="text-text-primary">{participant.owner?.name || 'Comprador'}</span>
                  <span className="text-text-muted">{participant.ticket_type?.name || 'Ingresso'}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="grid gap-3 sm:grid-cols-2">
          <Link
            href={`/producer/events/${id}/lots`}
            className="flex items-center justify-between rounded-card border border-border-subtle bg-bg-card px-5 py-4 hover:bg-bg-elevated"
          >
            <span className="font-semibold text-text-primary">Lotes e estoque</span>
            <ChevronRight className="h-4 w-4 text-text-muted" />
          </Link>
          <Link
            href={`/producer/checkin?event_id=${id}`}
            className="flex items-center justify-between rounded-card border border-border-subtle bg-bg-card px-5 py-4 hover:bg-bg-elevated"
          >
            <span className="font-semibold text-text-primary">Check-in</span>
            <ChevronRight className="h-4 w-4 text-text-muted" />
          </Link>
          <Link
            href={`/producer/participants?event_id=${id}`}
            className="flex items-center justify-between rounded-card border border-border-subtle bg-bg-card px-5 py-4 hover:bg-bg-elevated"
          >
            <span className="font-semibold text-text-primary">Participantes</span>
            <ChevronRight className="h-4 w-4 text-text-muted" />
          </Link>
          <Link
            href={`/events/${id}`}
            className="flex items-center justify-between rounded-card border border-border-subtle bg-bg-card px-5 py-4 hover:bg-bg-elevated"
          >
            <span className="font-semibold text-text-primary">Pagina publica</span>
            <ChevronRight className="h-4 w-4 text-text-muted" />
          </Link>
        </section>
      </div>

      {isEditOpen && (
        <EditEventModal
          event={event as unknown as Event}
          isOpen={isEditOpen}
          onClose={() => {
            setIsEditOpen(false)
            reload()
          }}
        />
      )}
    </div>
  )
}

export default ProducerEventDetailPage
