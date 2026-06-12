import { supabaseAdmin } from '@/lib/supabase'
import { CreateCommentInput } from '@/schemas/comment.schema'

export class CommentService {

  async createComment(data: CreateCommentInput, userId: string, eventId: string) {
    const { data: comment, error } = await supabaseAdmin.instance
      .from('comments')
      .insert({
        content: data.content,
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
    return comment
  }

  async deleteComment(id: string) {
    const { error } = await supabaseAdmin.instance
      .from('comments')
      .delete()
      .eq('id', id)

    if (error) throw error
  }

  async findCommentById(id: string) {
    const { data: comment, error } = await supabaseAdmin.instance
      .from('comments')
      .select(`
        *,
        user:users(id, name),
        event:events(id, title)
      `)
      .eq('id', id)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return comment
  }

  async listCommentsByEvent(eventId: string, page: number = 1, limit: number = 10) {
    const from = (page - 1) * limit
    const to = from + limit - 1

    const [commentsResult, countResult] = await Promise.all([
      supabaseAdmin.instance
        .from('comments')
        .select(`
          *,
          user:users(id, name),
          event:events(id, title)
        `, { count: 'exact' })
        .eq('event_id', eventId)
        .order('created_at', { ascending: false })
        .range(from, to),
      supabaseAdmin.instance
        .from('comments')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', eventId)
    ])

    if (commentsResult.error) throw commentsResult.error
    if (countResult.error) throw countResult.error

    const total = countResult.count || 0

    return {
      comments: commentsResult.data || [],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  }

  async listCommentsByUser(userId: string, page: number = 1, limit: number = 10) {
    const from = (page - 1) * limit
    const to = from + limit - 1

    const [commentsResult, countResult] = await Promise.all([
      supabaseAdmin.instance
        .from('comments')
        .select(`
          *,
          user:users(id, name),
          event:events(id, title)
        `, { count: 'exact' })
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .range(from, to),
      supabaseAdmin.instance
        .from('comments')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
    ])

    if (commentsResult.error) throw commentsResult.error
    if (countResult.error) throw countResult.error

    const total = countResult.count || 0

    return {
      comments: commentsResult.data || [],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  }

  async canUserDeleteComment(commentId: string, userId: string, userRole: string) {
    if (userRole === 'ADMIN') return true

    const { data: comment, error } = await supabaseAdmin.instance
      .from('comments')
      .select('user_id')
      .eq('id', commentId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return comment?.user_id === userId
  }
}
