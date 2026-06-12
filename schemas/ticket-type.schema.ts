import { z } from 'zod'

export const createTicketTypeSchema = z.object({
  name: z.string().min(1, 'Nome é obrigatório'),
  price_cents: z.number().int().min(0),
  quantity_total: z.number().int().min(1),
  sales_start: z.string().datetime().optional(),
  sales_end: z.string().datetime().optional(),
  is_active: z.boolean().default(true),
})

export const updateTicketTypeSchema = createTicketTypeSchema.partial()

export type CreateTicketTypeInput = z.infer<typeof createTicketTypeSchema>
export type UpdateTicketTypeInput = z.infer<typeof updateTicketTypeSchema>
