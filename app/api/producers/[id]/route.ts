import { NextRequest } from 'next/server'
import { UserService } from '@/services/user.service'
import { ok, errorResponse, serverError } from '@/lib/api-helpers'

const userService = new UserService()

export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const producer = await userService.findProducerPublicProfile(id)
    if (!producer) return errorResponse('Produtor não encontrado', 404)
    return ok({ ...producer, links: producer.links || [] })
  } catch (err) {
    return serverError(err)
  }
}
