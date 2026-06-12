'use client'

import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { Ticket } from 'lucide-react'
import ProducerOperationsNav from './ProducerOperationsNav'
import EventCheckinSection from '@/components/Events/EventCheckinSection'
import { useNotifications } from '@/contexts/NotificationContext'
import { useEvents } from '@/hooks/useEvents'
import { eventService } from '@/services/api'

const ProducerCheckinPage = () => {
  const searchParams = useSearchParams()
  const eventIdFromQuery = searchParams.get('event_id') || ''
  const { addNotification } = useNotifications()
  const { events, loading } = useEvents()
  const [selectedEventId, setSelectedEventId] = useState(eventIdFromQuery)
  const [stats, setStats] = useState({ tickets_issued: 0, checkins_count: 0 })

  const approvedEvents = useMemo(
    () => events.filter((event) => event.status === 'APPROVED'),
    [events]
  )

  useEffect(() => {
    if (eventIdFromQuery) {
      setSelectedEventId(eventIdFromQuery)
      return
    }
    if (!selectedEventId && approvedEvents.length > 0) {
      setSelectedEventId(approvedEvents[0].id)
    }
  }, [approvedEvents, selectedEventId, eventIdFromQuery])

  useEffect(() => {
    if (!selectedEventId) return

    eventService
      .getEventSales(selectedEventId)
      .then((data) => {
        setStats({
          tickets_issued: data.summary.tickets_issued,
          checkins_count: data.summary.checkins_count,
        })
      })
      .catch(() => {
        setStats({ tickets_issued: 0, checkins_count: 0 })
      })
  }, [selectedEventId])

  const selectedEvent = approvedEvents.find((event) => event.id === selectedEventId)

  return (
    <div className="min-h-screen bg-bg-primary pb-[max(2rem,env(safe-area-inset-bottom))]">
      <div className="max-w-content mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <ProducerOperationsNav />

        <div className="mb-6">
          <p className="mb-2 text-overline uppercase tracking-[0.24em] text-gold">Produtor</p>
          <h1 className="text-heading-xl font-bold text-text-primary">Check-in</h1>
          <p className="mt-2 max-w-2xl text-body-md text-text-secondary">
            Selecione o evento e valide ingressos por QR Code ou codigo manual.
          </p>
        </div>

        {loading ? (
          <div className="h-40 rounded-card bg-bg-card animate-pulse" />
        ) : approvedEvents.length === 0 ? (
          <div className="rounded-card border border-border-subtle bg-bg-card p-10 text-center text-text-secondary">
            Nenhum evento aprovado disponivel para check-in.
          </div>
        ) : (
          <>
            <div className="mb-6 grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
              <div>
                <label htmlFor="checkin-event" className="mb-2 block text-sm font-medium text-text-secondary">
                  Evento
                </label>
                <select
                  id="checkin-event"
                  value={selectedEventId}
                  onChange={(e) => setSelectedEventId(e.target.value)}
                  className="w-full rounded-sm border border-border-subtle bg-bg-card px-3 py-2.5 text-sm text-text-primary"
                >
                  {approvedEvents.map((event) => (
                    <option key={event.id} value={event.id}>
                      {event.title}
                    </option>
                  ))}
                </select>
              </div>
              {selectedEvent && (
                <Link
                  href={`/events/${selectedEvent.id}#checkin`}
                  className="inline-flex w-full items-center justify-center rounded-sm border border-border-subtle px-4 py-3 text-sm font-semibold text-text-primary hover:bg-bg-elevated lg:w-auto lg:py-2.5"
                >
                  Abrir na pagina do evento
                </Link>
              )}
            </div>

            <div className="mb-6 grid grid-cols-2 gap-3 max-w-md">
              <div className="rounded-card border border-border-subtle bg-bg-card p-4">
                <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-sm border border-gold/25 bg-gold/10">
                  <Ticket className="h-4 w-4 text-gold" />
                </div>
                <p className="text-2xl font-semibold text-text-primary">{stats.tickets_issued}</p>
                <p className="mt-1 text-xs uppercase tracking-[0.16em] text-text-muted">Ingressos vendidos</p>
              </div>
              <div className="rounded-card border border-border-subtle bg-bg-card p-4">
                <div className="mb-2 inline-flex h-9 w-9 items-center justify-center rounded-sm border border-gold/25 bg-gold/10">
                  <Ticket className="h-4 w-4 text-gold" />
                </div>
                <p className="text-2xl font-semibold text-text-primary">{stats.checkins_count}</p>
                <p className="mt-1 text-xs uppercase tracking-[0.16em] text-text-muted">Check-ins</p>
              </div>
            </div>

            {selectedEventId && (
              <EventCheckinSection
                eventId={selectedEventId}
                addNotification={addNotification}
                onCheckinSuccess={() => {
                  eventService.getEventSales(selectedEventId).then((data) => {
                    setStats({
                      tickets_issued: data.summary.tickets_issued,
                      checkins_count: data.summary.checkins_count,
                    })
                  })
                }}
              />
            )}
          </>
        )}
      </div>
    </div>
  )
}

export default ProducerCheckinPage
