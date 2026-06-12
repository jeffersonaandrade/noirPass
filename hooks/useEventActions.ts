'use client'

import { useState } from 'react'
import { favoriteService, attendanceService, commentService, reviewService } from '@/services/api'
import { useNotifications } from '@/contexts/NotificationContext'
import { Attendance, Review } from '@/types'

export const useEventActions = () => {
  const [loading, setLoading] = useState<string | null>(null)
  const { addNotification } = useNotifications()

  const toggleFavorite = async (eventId: string, isFavorited: boolean) => {
    setLoading(`favorite-${eventId}`)
    try {
      if (isFavorited) {
        await favoriteService.removeFavorite(eventId)
        addNotification({ title: 'Evento removido dos favoritos', message: 'O evento foi removido da sua lista de favoritos', type: 'success' })
      } else {
        await favoriteService.addFavorite(eventId)
        addNotification({ title: 'Evento adicionado aos favoritos', message: 'O evento foi adicionado aos seus favoritos', type: 'success' })
      }
      return !isFavorited
    } catch (error: unknown) {
      const e = error as Error
      addNotification({ title: 'Erro', message: e.message || 'Erro ao atualizar favoritos', type: 'error' })
      throw error
    } finally {
      setLoading(null)
    }
  }

  const checkUserAttendance = async (eventId: string, _userId: string, userRole: string): Promise<Attendance | null> => {
    try {
      const apiAttendance = await attendanceService.getUserAttendanceForEvent(eventId)
      if (!apiAttendance) return null
      return {
        id: apiAttendance.id,
        user_id: apiAttendance.user_id,
        user: { id: apiAttendance.user.id, name: apiAttendance.user.name, email: apiAttendance.user.email, role: userRole as 'CLIENT' | 'PRODUCER' | 'ADMIN', created_at: '', updated_at: '' },
        event_id: apiAttendance.event_id,
        status: apiAttendance.status,
        ticket_code: apiAttendance.ticket_code,
        checked_in: apiAttendance.checked_in,
        created_at: apiAttendance.created_at,
        updated_at: apiAttendance.updated_at,
      }
    } catch {
      return null
    }
  }

  const toggleAttendance = async (eventId: string, isAttending: boolean, userId: string, userRole: string, attendanceId?: string): Promise<{ isAttending: boolean; attendance?: Attendance }> => {
    setLoading(`attendance-${eventId}`)
    try {
      if (!attendanceId) {
        const existing = await checkUserAttendance(eventId, userId, userRole)
        if (existing) {
          await attendanceService.removeAttendance(existing.id)
          addNotification({ title: 'Interesse removido', message: 'Você não está mais na lista de interesse deste evento', type: 'success' })
          return { isAttending: false }
        }
      }
      if (isAttending && attendanceId) {
        await attendanceService.removeAttendance(attendanceId)
        addNotification({ title: 'Interesse removido', message: 'Você não está mais na lista de interesse deste evento', type: 'success' })
        return { isAttending: false }
      } else {
        const apiAttendance = await attendanceService.attendEvent(eventId)
        const attendance: Attendance = {
          id: apiAttendance.id,
          user_id: apiAttendance.user_id,
          user: { id: apiAttendance.user.id, name: apiAttendance.user.name, email: apiAttendance.user.email, role: 'CLIENT', created_at: '', updated_at: '' },
          event_id: apiAttendance.event_id,
          status: apiAttendance.status,
          ticket_code: apiAttendance.ticket_code,
          checked_in: apiAttendance.checked_in,
          created_at: apiAttendance.created_at,
          updated_at: apiAttendance.updated_at,
        }
        addNotification({ title: 'Interesse registrado', message: 'Você demonstrou interesse neste evento!', type: 'success' })
        return { isAttending: true, attendance }
      }
    } catch (error: unknown) {
      const e = error as { response?: { data?: { message?: string } }; message?: string }
      addNotification({ title: 'Erro ao gerenciar presença', message: e.response?.data?.message || e.message || 'Ocorreu um erro inesperado', type: 'error' })
      throw error
    } finally {
      setLoading(null)
    }
  }

  const addComment = async (eventId: string, content: string) => {
    setLoading(`comment-${eventId}`)
    try {
      const comment = await commentService.createComment(eventId, { content })
      addNotification({ title: 'Comentário adicionado', message: 'Seu comentário foi publicado com sucesso', type: 'success' })
      return comment
    } catch (error: unknown) {
      const e = error as Error
      addNotification({ title: 'Erro', message: e.message || 'Erro ao adicionar comentário', type: 'error' })
      throw error
    } finally {
      setLoading(null)
    }
  }

  const addReview = async (eventId: string, rating: number, content?: string) => {
    setLoading(`review-${eventId}`)
    try {
      const apiReview = await reviewService.createReview(eventId, { rating, content })
      addNotification({ title: 'Avaliação enviada', message: 'Sua avaliação foi publicada com sucesso', type: 'success' })
      const review: Review = {
        ...apiReview,
        user: { ...apiReview.user, role: 'CLIENT' as const, created_at: apiReview.created_at, updated_at: apiReview.updated_at },
      }
      return review
    } catch (error: unknown) {
      const e = error as { response?: { data?: { error?: string } }; message?: string }
      addNotification({ title: 'Erro', message: e.response?.data?.error || e.message || 'Erro ao enviar avaliação', type: 'error' })
      throw error
    } finally {
      setLoading(null)
    }
  }

  const deleteComment = async (commentId: string) => {
    setLoading(`delete-comment-${commentId}`)
    try {
      await commentService.deleteComment(commentId)
      addNotification({ title: 'Comentário excluído', message: 'O comentário foi removido com sucesso', type: 'success' })
    } catch (error: unknown) {
      const e = error as Error
      addNotification({ title: 'Erro', message: e.message || 'Erro ao excluir comentário', type: 'error' })
      throw error
    } finally {
      setLoading(null)
    }
  }

  return { loading, toggleFavorite, toggleAttendance, checkUserAttendance, addComment, deleteComment, addReview }
}
