import { supabaseAdmin } from '@/lib/supabase'
import { CreateReviewInput, UpdateReviewInput } from '@/schemas/review.schema'

export class ReviewService {
  async createReview(data: CreateReviewInput, userId: string, eventId: string) {
    const { data: review, error } = await supabaseAdmin.instance
      .from('reviews')
      .insert({
        rating: data.rating,
        content: data.content || null,
        user_id: userId,
        event_id: eventId
      })
      .select(`
        *,
        user:users(id, name),
        event:events(id, title)
      `)
      .single()

    if (error) throw error
    return review
  }

  async updateReview(id: string, data: UpdateReviewInput) {
    const { data: review, error } = await supabaseAdmin.instance
      .from('reviews')
      .update({
        ...data,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select(`
        *,
        user:users(id, name),
        event:events(id, title)
      `)
      .single()

    if (error) throw error
    return review
  }

  async deleteReview(id: string) {
    const { error } = await supabaseAdmin.instance
      .from('reviews')
      .delete()
      .eq('id', id)

    if (error) throw error
  }

  async findReviewById(id: string) {
    const { data: review, error } = await supabaseAdmin.instance
      .from('reviews')
      .select(`
        *,
        user:users(id, name),
        event:events(id, title)
      `)
      .eq('id', id)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return review
  }

  async findReviewByUserAndEvent(userId: string, eventId: string) {
    const { data: review, error } = await supabaseAdmin.instance
      .from('reviews')
      .select(`
        *,
        user:users(id, name),
        event:events(id, title)
      `)
      .eq('user_id', userId)
      .eq('event_id', eventId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return review
  }

  async listReviewsByEvent(eventId: string, page: number = 1, limit: number = 10) {
    const from = (page - 1) * limit
    const to = from + limit - 1

    const [reviewsResult, countResult] = await Promise.all([
      supabaseAdmin.instance
        .from('reviews')
        .select(`
          *,
          user:users(id, name),
          event:events(id, title)
        `, { count: 'exact' })
        .eq('event_id', eventId)
        .order('created_at', { ascending: false })
        .range(from, to),
      supabaseAdmin.instance
        .from('reviews')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', eventId)
    ])

    if (reviewsResult.error) throw reviewsResult.error
    if (countResult.error) throw countResult.error

    const total = countResult.count || 0

    return {
      reviews: reviewsResult.data || [],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  }

  async getReviewsAggregation(eventId: string) {
    const { data: reviews, error } = await supabaseAdmin.instance
      .from('reviews')
      .select('rating')
      .eq('event_id', eventId)

    if (error) throw error

    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 }
    let sum = 0
    const count = reviews?.length || 0

    if (count === 0) {
      return { avg: 0, count: 0, distribution }
    }

    for (const r of reviews || []) {
      const rating = r.rating as number
      if (rating >= 1 && rating <= 5) {
        distribution[rating as 1 | 2 | 3 | 4 | 5]++
        sum += rating
      }
    }

    return {
      avg: Math.round((sum / count) * 10) / 10,
      count,
      distribution
    }
  }

  async canUserDeleteReview(reviewId: string, userId: string, userRole: string) {
    if (userRole === 'ADMIN') return true

    const { data: review, error } = await supabaseAdmin.instance
      .from('reviews')
      .select('user_id')
      .eq('id', reviewId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return review?.user_id === userId
  }

  async hasConfirmedAttendance(userId: string, eventId: string): Promise<boolean> {
    try {
      const { TicketService } = await import('./ticket.service')
      const { tickets } = await new TicketService().listByUser(userId, 1, 100)
      if (tickets.some((t) => t.event_id === eventId && t.status === 'used')) {
        return true
      }
      if (tickets.some((t) => t.event_id === eventId && t.status === 'valid')) {
        return true
      }
    } catch {
      // fallback legado
    }

    const { data: attendance, error } = await supabaseAdmin.instance
      .from('attendances')
      .select('status')
      .eq('user_id', userId)
      .eq('event_id', eventId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return attendance?.status === 'CONFIRMED'
  }
}
