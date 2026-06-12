import { supabaseAdmin } from '@/lib/supabase'
import { CreateAttendanceInput, UpdateAttendanceInput } from '@/schemas/attendance.schema'

export type AttendanceStatus = 'CONFIRMED' | 'INTERESTED'

export class AttendanceService {

  /** RSVP only — ingressos são emitidos via orders/tickets (Sprint 2+) */
  async createAttendance(data: CreateAttendanceInput, userId: string, eventId: string) {
    const status = 'INTERESTED'

    const { data: existingAttendance } = await supabaseAdmin.instance
      .from('attendances')
      .select('*')
      .eq('user_id', userId)
      .eq('event_id', eventId)
      .single()

    let attendance

    if (existingAttendance) {
      const { data: updatedAttendance, error } = await supabaseAdmin.instance
        .from('attendances')
        .update({ status })
        .eq('id', existingAttendance.id)
        .select(`
          id, status, ticket_code, checked_in, created_at, user_id, event_id,
          user:users(id, name),
          event:events(id, title, date)
        `)
        .single()

      if (error) throw error
      attendance = updatedAttendance
    } else {
      const { data: newAttendance, error } = await supabaseAdmin.instance
        .from('attendances')
        .insert({
          status,
          user_id: userId,
          event_id: eventId
        })
        .select(`
          id, status, ticket_code, checked_in, created_at, user_id, event_id,
          user:users(id, name),
          event:events(id, title, date)
        `)
        .single()

      if (error) throw error
      attendance = newAttendance
    }

    return attendance
  }

  async updateAttendance(id: string, data: UpdateAttendanceInput) {
    const { data: attendance, error } = await supabaseAdmin.instance
      .from('attendances')
      .update(data)
      .eq('id', id)
      .select(`
        *,
        user:users(id, name, email),
        event:events(id, title, date)
      `)
      .single()

    if (error) throw error
    return attendance
  }

  async deleteAttendance(id: string) {
    const { error } = await supabaseAdmin.instance
      .from('attendances')
      .delete()
      .eq('id', id)

    if (error) throw error
  }

  async findAttendanceByUserAndEvent(userId: string, eventId: string) {
    const { data: attendance, error } = await supabaseAdmin.instance
      .from('attendances')
      .select(`
        *,
        user:users(id, name, email),
        event:events(id, title, date)
      `)
      .eq('user_id', userId)
      .eq('event_id', eventId)
      .single()

    if (error && error.code !== 'PGRST116') throw error
    return attendance
  }

  async listAttendancesByEvent(eventId: string, page: number = 1, limit: number = 10) {
    const from = (page - 1) * limit
    const to = from + limit - 1

    const [attendancesResult, countResult] = await Promise.all([
      supabaseAdmin.instance
        .from('attendances')
        .select(`
          *,
          user:users(id, name),
          event:events(id, title, date)
        `, { count: 'exact' })
        .eq('event_id', eventId)
        .order('created_at', { ascending: false })
        .range(from, to),
      supabaseAdmin.instance
        .from('attendances')
        .select('*', { count: 'exact', head: true })
        .eq('event_id', eventId)
    ])

    if (attendancesResult.error) throw attendancesResult.error
    if (countResult.error) throw countResult.error

    const total = countResult.count || 0

    return {
      attendances: attendancesResult.data || [],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  }

  async checkinByTicketCode(eventId: string, ticketCode: string) {
    const { data: attendance, error } = await supabaseAdmin.instance
      .from('attendances')
      .update({ checked_in: true })
      .eq('event_id', eventId)
      .eq('ticket_code', ticketCode)
      .eq('status', 'CONFIRMED')
      .select(`
        *,
        user:users(id, name, email),
        event:events(id, title, date)
      `)
      .single()

    if (error) throw error
    return attendance
  }

  async listAttendancesByUser(userId: string, page: number = 1, limit: number = 10) {
    const from = (page - 1) * limit
    const to = from + limit - 1

    const [attendancesResult, countResult] = await Promise.all([
      supabaseAdmin.instance
        .from('attendances')
        .select(`
          *,
          user:users(id, name),
          event:events(id, title, date, image_url, location, address)
        `, { count: 'exact' })
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .range(from, to),
      supabaseAdmin.instance
        .from('attendances')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', userId)
    ])

    if (attendancesResult.error) throw attendancesResult.error
    if (countResult.error) throw countResult.error

    const total = countResult.count || 0

    return {
      attendances: attendancesResult.data || [],
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }
  }
}
