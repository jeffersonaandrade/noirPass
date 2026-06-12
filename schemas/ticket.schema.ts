import { z } from 'zod'

export const ticketStatusSchema = z.enum(['valid', 'used', 'cancelled'])

export type TicketStatus = z.infer<typeof ticketStatusSchema>
