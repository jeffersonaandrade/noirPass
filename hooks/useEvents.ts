'use client'

import { useState, useEffect, useCallback } from 'react'
import { Event, FilterOptions } from '@/types'
import { eventService } from '@/services/api'
import { getApiErrorMessage } from '@/lib/get-api-error-message'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function formatApiEvent(event: any): Event {
  return {
    id: event.id,
    title: event.title,
    description: event.description,
    image: event.image_url || undefined,
    date: event.date.split('T')[0],
    time: event.date.split('T')[1]?.split('+')[0] || '19:00',
    location: event.location,
    address: event.address || event.location,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    category: event.category.toLowerCase() as any,
    price: event.valor ?? event.price ?? undefined,
    capacity: undefined,
    producer_id: event.created_by_id,
    producer: event.created_by
      ? {
          id: event.created_by.id,
          name: event.created_by.name,
          email: event.created_by.email,
          role: 'PRODUCER' as const,
          created_at: event.created_at,
          updated_at: event.updated_at,
        }
      : undefined,
    status: event.approved ? 'APPROVED' : 'PENDING',
    created_at: event.created_at,
    updated_at: event.updated_at,
    attendees: [],
    attendees_count: event.attendances_count ?? 0,
    checked_in_count: event.checked_in_count,
    favorites: [],
    favorites_count: event.favorites_count ?? 0,
    comments: [],
    comments_count: event.comments_count ?? 0,
    vip_list: event.vip_list || [],
    tags: Array.isArray(event.tags) ? event.tags : [],
    reviews_avg: event.reviews_avg,
    reviews_count: event.reviews_count,
    reviews_distribution: event.reviews_distribution,
  }
}

export const useEvents = (filters?: FilterOptions) => {
  const [events, setEvents] = useState<Event[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, totalPages: 0 })

  const loadEvents = useCallback(async (page?: number) => {
    setLoading(true)
    setError(null)
    try {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const params: any = {
        ...(filters?.category && { category: filters.category }),
        ...(filters?.tags && { tags: filters.tags }),
        ...(filters?.search && { search: filters.search }),
        ...(filters?.location && { location: filters.location }),
      }
      if (page) {
        params.page = page
        params.limit = 10
      }
      const response = await eventService.getEvents(params)
      if (!response?.events) {
        setError('Resposta inválida da API')
        setEvents([])
        return
      }
      const formattedEvents = response.events.map(formatApiEvent)
      const filteredByLocation = filters?.location
        ? formattedEvents.filter((e) =>
            e.location?.toLowerCase().includes(filters.location!.toLowerCase())
          )
        : formattedEvents
      setEvents(filteredByLocation)
      setPagination(response.pagination || { page: 1, limit: 10, total: formattedEvents.length, totalPages: 1 })
    } catch (err: unknown) {
      setError(getApiErrorMessage(err, 'Erro ao carregar eventos'))
      setEvents([])
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    loadEvents()
  }, [loadEvents])

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const createEvent = async (eventData: any) => {
    const newEvent = await eventService.createEvent(eventData)
    const formatted = formatApiEvent(newEvent)
    setEvents((prev) => [formatted, ...prev])
    return formatted
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const updateEvent = async (id: string, eventData: any) => {
    const updated = await eventService.updateEvent(id, eventData)
    const formatted = formatApiEvent(updated)
    setEvents((prev) => prev.map((e) => (e.id === id ? formatted : e)))
    return formatted
  }

  const deleteEvent = async (id: string) => {
    await eventService.deleteEvent(id)
    setEvents((prev) => prev.filter((e) => e.id !== id))
  }

  const approveEvent = async (id: string) => {
    const approved = await eventService.approveEvent(id)
    const formatted = formatApiEvent(approved)
    setEvents((prev) => prev.map((e) => (e.id === id ? formatted : e)))
    return formatted
  }

  const rejectEvent = async (id: string) => {
    const rejected = await eventService.rejectEvent(id)
    const formatted = formatApiEvent(rejected)
    setEvents((prev) => prev.map((e) => (e.id === id ? formatted : e)))
    return formatted
  }

  return { events, loading, error, pagination, loadEvents, createEvent, updateEvent, deleteEvent, approveEvent, rejectEvent }
}
