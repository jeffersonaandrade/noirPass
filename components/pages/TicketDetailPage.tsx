'use client'

import React, { useEffect, useState } from 'react'
import Link from 'next/link'
import { useParams, useRouter } from 'next/navigation'
import { ArrowLeft, Calendar, Copy, MapPin, QrCode, Ticket } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { ticketService, ApiTicket } from '@/services/api'
import { formatEventDate } from '@/utils/formatDate'
import { getApiErrorMessage } from '@/lib/get-api-error-message'

const statusCopy: Record<string, { label: string; className: string }> = {
  valid: {
    label: 'Valido',
    className: 'border-success/30 bg-success/10 text-success',
  },
  used: {
    label: 'Usado',
    className: 'border-brand-primary/30 bg-brand-primary/10 text-brand-primary',
  },
  cancelled: {
    label: 'Cancelado',
    className: 'border-error/30 bg-error/10 text-error',
  },
}

function formatTicketDateTime(dateStr?: string) {
  if (!dateStr) return 'Data a confirmar'
  const datePart = dateStr.split('T')[0]
  const timePart = dateStr.split('T')[1]?.split('+')[0]?.slice(0, 5) || '19:00'
  return formatEventDate(datePart, timePart)
}

const TicketDetailPage: React.FC = () => {
  const { code } = useParams<{ code: string }>()
  const router = useRouter()
  const [ticket, setTicket] = useState<ApiTicket | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [qrSize, setQrSize] = useState(256)

  useEffect(() => {
    const updateQrSize = () => {
      setQrSize(Math.min(280, Math.max(200, Math.floor(window.innerWidth - 80))))
    }
    updateQrSize()
    window.addEventListener('resize', updateQrSize)
    return () => window.removeEventListener('resize', updateQrSize)
  }, [])

  useEffect(() => {
    if (!code) return

    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const data = await ticketService.getByCode(code)
        setTicket(data)
      } catch (err: unknown) {
        const axiosErr = err as { response?: { status?: number; data?: { error?: string } } }
        const status = axiosErr.response?.status
        if (status === 404) {
          setError('Ingresso nao encontrado')
        } else if (status === 403) {
          setError('Voce nao tem permissao para ver este ingresso')
        } else {
          setError(getApiErrorMessage(err, 'Nao foi possivel carregar o ingresso'))
        }
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [code])

  const handleCopy = async () => {
    if (!ticket?.code) return
    try {
      await navigator.clipboard.writeText(ticket.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-bg-primary flex items-center justify-center">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-brand-primary border-t-transparent" />
      </div>
    )
  }

  if (error || !ticket) {
    return (
      <div className="min-h-screen bg-bg-primary">
        <div className="max-w-content mx-auto px-4 py-8">
          <button
            type="button"
            onClick={() => router.push('/wallet')}
            className="mb-6 inline-flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para carteira
          </button>
          <div className="rounded-card border border-error/30 bg-error/10 p-10 text-center">
            <QrCode className="mx-auto mb-4 h-10 w-10 text-error" />
            <p className="text-body-lg font-semibold text-text-primary">{error || 'Ingresso nao encontrado'}</p>
          </div>
        </div>
      </div>
    )
  }

  const status = statusCopy[ticket.status] || {
    label: ticket.status || 'Desconhecido',
    className: 'border-border-subtle bg-bg-elevated text-text-secondary',
  }
  const event = ticket.event
  const location = event?.address || event?.location || 'Local a confirmar'

  return (
    <div className="min-h-screen bg-bg-primary pb-10 pb-[max(2.5rem,env(safe-area-inset-bottom))]">
      <div className="max-w-content mx-auto px-4 sm:px-6 py-6">
        <button
          type="button"
          onClick={() => router.push('/wallet')}
          className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar para carteira
        </button>

        <div className="mb-4 flex flex-wrap items-center gap-2">
          <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${status.className}`}>
            {status.label}
          </span>
          <span className="inline-flex items-center gap-1 text-xs text-text-muted">
            <Ticket className="h-3.5 w-3.5" />
            {ticket.ticket_type?.name || 'Ingresso'}
          </span>
        </div>

        <h1 className="text-heading-lg font-bold text-text-primary mb-2">{event?.title || 'Evento'}</h1>

        <div className="mb-6 space-y-2 text-body-sm text-text-secondary">
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-gold" />
            <span>{formatTicketDateTime(event?.date)}</span>
          </div>
          <div className="flex items-start gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-gold mt-0.5" />
            <span>{location}</span>
          </div>
        </div>

        <div className="rounded-card border border-border-subtle bg-bg-card p-4 sm:p-6 mb-6">
          <p className="mb-4 text-center text-body-sm text-text-secondary">
            Apresente este QR Code na entrada do evento
          </p>
          <div className="mx-auto flex w-full max-w-[min(100%,320px)] justify-center rounded-xl bg-white p-4 sm:p-5">
            <QRCodeSVG value={ticket.code} size={qrSize} level="M" className="h-auto max-w-full" />
          </div>

          <div className="mt-6">
            <p className="mb-2 text-xs uppercase tracking-wider text-text-muted">Codigo do ingresso</p>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <p className="flex-1 break-all font-mono text-sm text-text-primary">{ticket.code}</p>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center justify-center gap-2 rounded-sm border border-border-subtle px-4 py-2 text-sm font-semibold text-text-primary hover:bg-bg-elevated"
              >
                <Copy className="h-4 w-4" />
                {copied ? 'Copiado!' : 'Copiar'}
              </button>
            </div>
          </div>
        </div>

        {ticket.status === 'used' && ticket.checked_in_at && (
          <p className="mb-4 text-center text-body-sm text-text-muted">
            Check-in realizado em{' '}
            {new Intl.DateTimeFormat('pt-BR', {
              day: '2-digit',
              month: 'short',
              year: 'numeric',
              hour: '2-digit',
              minute: '2-digit',
            }).format(new Date(ticket.checked_in_at))}
          </p>
        )}

        {event?.id && (
          <Link
            href={`/events/${event.id}`}
            className="block w-full rounded-sm border border-border-subtle py-3 text-center text-sm font-semibold text-text-primary hover:bg-bg-elevated"
          >
            Ver pagina do evento
          </Link>
        )}
      </div>
    </div>
  )
}

export default TicketDetailPage
