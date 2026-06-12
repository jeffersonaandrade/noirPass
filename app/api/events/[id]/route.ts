import { NextRequest } from 'next/server'
import { EventService } from '@/services/event.service'
import { updateEventSchema } from '@/schemas/event.schema'
import { withAuth, ok, noContent, errorResponse, serverError } from '@/lib/api-helpers'

const eventService = new EventService()

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const event = await eventService.findEventById(id)
    if (!event) return errorResponse('Evento não encontrado', 404)
    return ok(event)
  } catch (err) {
    return serverError(err)
  }
}

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withAuth(request, async (user) => {
    try {
      const { id } = await params
      const canModify = await eventService.canUserModifyEvent(id, user.id, user.role)
      if (!canModify) {
        return errorResponse('Acesso negado. Você só pode editar seus próprios eventos.', 403)
      }

      const body = await request.json()
      const result = updateEventSchema.safeParse(body)
      if (!result.success) {
        return errorResponse('Dados inválidos', 400, result.error.flatten())
      }

      const event = await eventService.updateEvent(id, result.data)
      if (!event) return errorResponse('Evento não encontrado', 404)
      return ok(event)
    } catch (err) {
      return serverError(err)
    }
  })
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return withAuth(request, async (user) => {
    try {
      const { id } = await params
      const canModify = await eventService.canUserModifyEvent(id, user.id, user.role)
      if (!canModify) {
        return errorResponse('Acesso negado. Você só pode excluir seus próprios eventos.', 403)
      }

      const event = await eventService.findEventById(id)
      if (!event) return errorResponse('Evento não encontrado', 404)

      await eventService.deleteEvent(id)
      return noContent()
    } catch (err) {
      return serverError(err)
    }
  })
}
