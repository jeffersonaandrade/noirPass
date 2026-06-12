'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { CheckCircle, Clock, QrCode, Search, Ticket, XCircle } from 'lucide-react'
import ProducerOperationsNav from './ProducerOperationsNav'
import ProducerPagination from './ProducerPagination'
import {
  ProducerParticipant,
  ProducerParticipantsSummary,
  producerOperationsService,
} from '@/services/api'
import { getApiErrorMessage } from '@/lib/get-api-error-message'

const emptySummary: ProducerParticipantsSummary = {
  total_tickets: 0,
  valid_tickets: 0,
  checked_in: 0,
  pending_checkin: 0,
  cancelled_tickets: 0,
}

const statusCopy: Record<string, string> = {
  valid: 'Pendente',
  used: 'Check-in feito',
  cancelled: 'Cancelado',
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
  if (status === 'used') return 'border-success/30 bg-success/10 text-success'
  if (status === 'valid') return 'border-warning/30 bg-warning/10 text-warning'
  return 'border-error/30 bg-error/10 text-error'
}

function shortCode(value?: string | null) {
  return value ? value.slice(0, 8) : '-'
}

const StatCard = ({ label, value, icon: Icon }: { label: string; value: number; icon: React.ComponentType<{ className?: string }> }) => (
  <div className="rounded-card border border-border-subtle bg-bg-card p-4">
    <div className="mb-3 inline-flex h-9 w-9 items-center justify-center rounded-sm border border-gold/25 bg-gold/10">
      <Icon className="h-4 w-4 text-gold" />
    </div>
    <p className="text-2xl font-semibold text-text-primary">{value}</p>
    <p className="mt-1 text-xs uppercase tracking-[0.16em] text-text-muted">{label}</p>
  </div>
)

const ProducerParticipantsPage = () => {
  const [query, setQuery] = useState('')
  const [submittedQuery, setSubmittedQuery] = useState('')
  const [eventId, setEventId] = useState('')
  const [page, setPage] = useState(1)
  const [summary, setSummary] = useState<ProducerParticipantsSummary>(emptySummary)
  const [participants, setParticipants] = useState<ProducerParticipant[]>([])
  const [events, setEvents] = useState<Array<{ id: string; title: string }>>([])
  const [pagination, setPagination] = useState({ page: 1, limit: 20, total: 0, totalPages: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const result = await producerOperationsService.getParticipants({
          q: submittedQuery || undefined,
          event_id: eventId || undefined,
          page,
          limit: 20,
        })
        setSummary(result.summary)
        setParticipants(result.participants)
        setEvents(result.events || [])
        setPagination(result.pagination)
      } catch (err) {
        setError(getApiErrorMessage(err, 'Nao foi possivel carregar participantes'))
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
            <h1 className="text-heading-xl font-bold text-text-primary">Participantes</h1>
            <p className="mt-2 max-w-2xl text-body-md text-text-secondary">
              Lista operacional baseada em tickets emitidos. RSVP/interesse nao aparece aqui.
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
                  placeholder="Buscar nome, email, codigo..."
                  className="w-full rounded-sm border border-border-subtle bg-bg-card py-2.5 pl-9 pr-3 text-sm text-text-primary placeholder:text-text-muted focus:border-brand-primary focus:outline-none"
                />
              </div>
              <button type="submit" className="rounded-sm bg-brand-primary px-4 py-2.5 text-sm font-semibold text-white">
                Buscar
              </button>
            </div>
          </form>
        </div>

        <div className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <StatCard label="Tickets" value={summary.total_tickets} icon={Ticket} />
          <StatCard label="Pendentes" value={summary.pending_checkin} icon={Clock} />
          <StatCard label="Check-ins" value={summary.checked_in} icon={CheckCircle} />
          <StatCard label="Validos" value={summary.valid_tickets} icon={QrCode} />
          <StatCard label="Cancelados" value={summary.cancelled_tickets} icon={XCircle} />
        </div>

        {error ? (
          <div className="rounded-card border border-error/30 bg-error/10 p-8 text-center text-text-secondary">
            {error}
          </div>
        ) : loading ? (
          <div className="space-y-3">
            <div className="h-28 rounded-card bg-bg-card animate-pulse" />
            <div className="h-28 rounded-card bg-bg-card animate-pulse" />
          </div>
        ) : participants.length === 0 ? (
          <div className="rounded-card border border-border-subtle bg-bg-card p-10 text-center text-text-secondary">
            Nenhum participante encontrado.
          </div>
        ) : (
          <section className="space-y-3">
            {participants.map((ticket) => (
              <article key={ticket.id} className="rounded-card border border-border-subtle bg-bg-card p-4">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                  <div className="min-w-0">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                      <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${statusClass(ticket.status)}`}>
                        {statusCopy[ticket.status] || ticket.status || '-'}
                      </span>
                      <span className="font-mono text-xs text-text-muted">#{shortCode(ticket.code)}</span>
                    </div>
                    <h3 className="text-body-lg font-semibold text-text-primary">{ticket.owner?.name || '-'}</h3>
                    <p className="mt-1 text-body-sm text-text-secondary">{ticket.owner?.email || '-'}</p>
                    <p className="mt-2 text-body-sm text-text-muted">
                      {ticket.event?.title || 'Evento'} · {ticket.ticket_type?.name || 'Ingresso'}
                    </p>
                  </div>
                  <div className="lg:text-right">
                    <p className="text-body-sm text-text-secondary">Evento: {formatDate(ticket.event?.date)}</p>
                    <p className="mt-1 text-body-sm text-text-secondary">Check-in: {formatDate(ticket.checked_in_at)}</p>
                    <p className="mt-1 font-mono text-xs text-text-muted">Pedido #{shortCode(ticket.order_id)}</p>
                  </div>
                </div>
              </article>
            ))}
            <ProducerPagination page={pagination.page} totalPages={pagination.totalPages} onPageChange={setPage} />
          </section>
        )}

        <div className="mt-6 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/producer/sales"
            className="inline-flex items-center justify-center rounded-sm border border-border-subtle px-4 py-3 text-sm font-semibold text-text-primary hover:bg-bg-elevated"
          >
            Ver vendas
          </Link>
          <Link
            href="/producer/checkin"
            className="inline-flex items-center justify-center rounded-sm border border-border-subtle px-4 py-3 text-sm font-semibold text-text-primary hover:bg-bg-elevated"
          >
            Check-in
          </Link>
        </div>
      </div>
    </div>
  )
}

export default ProducerParticipantsPage
