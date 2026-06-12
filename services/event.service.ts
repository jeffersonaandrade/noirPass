import { supabaseAdmin } from '@/lib/supabase'
import { CreateEventInput, UpdateEventInput, EventQuery } from '@/schemas/event.schema'
import { ReviewService } from './review.service'

export class EventService {
  private reviewService = new ReviewService()

  async createEvent(data: CreateEventInput, createdById: string) {
    const { data: event, error } = await supabaseAdmin.instance
      .from('events')
      .insert({
        title: data.title,
        description: data.description,
        category: data.category,
        date: data.date,
        location: data.location,
        address: data.address,
        vip_list: data.vipList || [],
        tags: data.tags || [],
        image_url: data.imageUrl,
        valor: data.valor ?? 0,
        created_by_id: createdById
      })
      .select(`
        *,
        created_by:users(id, name, email)
      `)
      .single()

    if (error) throw error

    const [attendancesCount, checkedInCount, favoritesCount, commentsCount, reviewsAgg] = await Promise.all([
      this.getAttendancesCount(event.id),
      this.getCheckedInCount(event.id),
      this.getFavoritesCount(event.id),
      this.getCommentsCount(event.id),
      this.reviewService.getReviewsAggregation(event.id)
    ])

    return {
      ...event,
      attendances_count: attendancesCount,
      checked_in_count: checkedInCount,
      favorites_count: favoritesCount,
      comments_count: commentsCount,
      reviews_avg: reviewsAgg.avg,
      reviews_count: reviewsAgg.count,
      reviews_distribution: reviewsAgg.distribution
    }
  }

  async findEventById(id: string) {
    const { data: event, error } = await supabaseAdmin.instance
      .from('events')
      .select(`
        *,
        created_by:users(id, name, email)
      `)
      .eq('id', id)
      .single()

    if (error && error.code !== 'PGRST116') throw error

    if (event) {
      const [attendancesCount, checkedInCount, favoritesCount, commentsCount, reviewsAgg] = await Promise.all([
        this.getAttendancesCount(event.id),
        this.getCheckedInCount(event.id),
        this.getFavoritesCount(event.id),
        this.getCommentsCount(event.id),
        this.reviewService.getReviewsAggregation(event.id)
      ])

      return {
        ...event,
        attendances_count: attendancesCount,
        checked_in_count: checkedInCount,
        favorites_count: favoritesCount,
        comments_count: commentsCount,
        reviews_avg: reviewsAgg.avg,
        reviews_count: reviewsAgg.count,
        reviews_distribution: reviewsAgg.distribution
      }
    }

    return null
  }

  async updateEvent(id: string, data: UpdateEventInput) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const updateData: any = { ...data }
    if (data.imageUrl !== undefined) {
      updateData.image_url = data.imageUrl
    }
    if (data.vipList !== undefined) {
      updateData.vip_list = data.vipList
    }
    if (data.tags !== undefined) {
      updateData.tags = data.tags
    }
    delete updateData.imageUrl
    delete updateData.vipList

    const { data: event, error } = await supabaseAdmin.instance
      .from('events')
      .update(updateData)
      .eq('id', id)
      .select(`
        *,
        created_by:users(id, name, email)
      `)
      .single()

    if (error) throw error

    const [attendancesCount, checkedInCount, favoritesCount, commentsCount, reviewsAgg] = await Promise.all([
      this.getAttendancesCount(event.id),
      this.getCheckedInCount(event.id),
      this.getFavoritesCount(event.id),
      this.getCommentsCount(event.id),
      this.reviewService.getReviewsAggregation(event.id)
    ])

    return {
      ...event,
      attendances_count: attendancesCount,
      checked_in_count: checkedInCount,
      favorites_count: favoritesCount,
      comments_count: commentsCount,
      reviews_avg: reviewsAgg.avg,
      reviews_count: reviewsAgg.count,
      reviews_distribution: reviewsAgg.distribution
    }
  }

  async getDistinctTags(): Promise<string[]> {
    const { data: events, error } = await supabaseAdmin.instance
      .from('events')
      .select('tags')
      .eq('approved', true)

    if (error) throw error

    const allTags = (events || [])
      .flatMap((e) => (Array.isArray(e.tags) ? e.tags : []))
      .filter((t): t is string => typeof t === 'string' && t.trim().length > 0)

    return [...new Set(allTags)].sort()
  }

  async deleteEvent(id: string) {
    const { error } = await supabaseAdmin.instance
      .from('events')
      .delete()
      .eq('id', id)

    if (error) throw error
  }

  async listEvents(query: EventQuery) {
    const { category, tags, date, approved, created_by, page = 1, limit = 20 } = query
    const from = (page - 1) * limit
    const to = from + limit - 1

    let queryBuilder = supabaseAdmin.instance
      .from('events')
      .select(`
        *,
        created_by:users(id, name, email)
      `, { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to)

    if (category) queryBuilder = queryBuilder.eq('category', category)
    if (tags && tags.length > 0) queryBuilder = queryBuilder.overlaps('tags', tags)
    if (date) queryBuilder = queryBuilder.gte('date', date)
    if (approved !== undefined) queryBuilder = queryBuilder.eq('approved', approved)
    if (created_by) queryBuilder = queryBuilder.eq('created_by_id', created_by)

    const { data: events, error, count } = await queryBuilder

    if (error) throw error

    const eventsWithCounts = await Promise.all(
      (events || []).map(async (event) => {
        const [attendancesCount, checkedInCount, favoritesCount, commentsCount, reviewsAgg] = await Promise.all([
          this.getAttendancesCount(event.id),
          this.getCheckedInCount(event.id),
          this.getFavoritesCount(event.id),
          this.getCommentsCount(event.id),
          this.reviewService.getReviewsAggregation(event.id)
        ])

        return {
          ...event,
          attendances_count: attendancesCount,
          checked_in_count: checkedInCount,
          favorites_count: favoritesCount,
          comments_count: commentsCount,
          reviews_avg: reviewsAgg.avg,
          reviews_count: reviewsAgg.count,
          reviews_distribution: reviewsAgg.distribution
        }
      })
    )

    return {
      events: eventsWithCounts,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit)
      }
    }
  }

  async approveEvent(id: string) {
    return this._updateApproval(id, true)
  }

  async rejectEvent(id: string) {
    return this._updateApproval(id, false)
  }

  private async _updateApproval(id: string, approved: boolean) {
    const { data: event, error } = await supabaseAdmin.instance
      .from('events')
      .update({ approved })
      .eq('id', id)
      .select(`
        *,
        created_by:users(id, name, email)
      `)
      .single()

    if (error) throw error

    const [attendancesCount, checkedInCount, favoritesCount, commentsCount, reviewsAgg] = await Promise.all([
      this.getAttendancesCount(event.id),
      this.getCheckedInCount(event.id),
      this.getFavoritesCount(event.id),
      this.getCommentsCount(event.id),
      this.reviewService.getReviewsAggregation(event.id)
    ])

    return {
      ...event,
      attendances_count: attendancesCount,
      checked_in_count: checkedInCount,
      favorites_count: favoritesCount,
      comments_count: commentsCount,
      reviews_avg: reviewsAgg.avg,
      reviews_count: reviewsAgg.count,
      reviews_distribution: reviewsAgg.distribution
    }
  }

  async canUserModifyEvent(eventId: string, userId: string, userRole: string) {
    if (userRole === 'ADMIN') return true

    const { data: event, error } = await supabaseAdmin.instance
      .from('events')
      .select('created_by_id')
      .eq('id', eventId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return event?.created_by_id === userId
  }

  private async getAttendancesCount(eventId: string): Promise<number> {
    try {
      const { TicketService } = await import('./ticket.service')
      const ticketCount = await new TicketService().countByEvent(eventId)
      if (ticketCount > 0) return ticketCount
    } catch {
      // tabela tickets pode não existir ainda
    }

    const { count, error } = await supabaseAdmin.instance
      .from('attendances')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', eventId)
      .eq('status', 'CONFIRMED')

    if (error) throw error
    return count || 0
  }

  private async getCheckedInCount(eventId: string): Promise<number> {
    try {
      const { TicketService } = await import('./ticket.service')
      const ticketCount = await new TicketService().countCheckedInByEvent(eventId)
      if (ticketCount > 0) return ticketCount
    } catch {
      // fallback legado
    }

    const { count, error } = await supabaseAdmin.instance
      .from('attendances')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', eventId)
      .eq('checked_in', true)

    if (error) throw error
    return count || 0
  }

  private async getFavoritesCount(eventId: string): Promise<number> {
    const { count, error } = await supabaseAdmin.instance
      .from('favorites')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', eventId)

    if (error) throw error
    return count || 0
  }

  private async getCommentsCount(eventId: string): Promise<number> {
    const { count, error } = await supabaseAdmin.instance
      .from('comments')
      .select('*', { count: 'exact', head: true })
      .eq('event_id', eventId)

    if (error) throw error
    return count || 0
  }
}
