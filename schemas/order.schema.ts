import { z } from 'zod'

export const orderStatusSchema = z.enum(['pending', 'paid', 'refunded', 'cancelled'])

export const createOrderSchema = z.object({
  event_id: z.string().uuid(),
  items: z.array(z.object({
    ticket_type_id: z.string().uuid(),
    quantity: z.number().int().min(1).max(10),
  })).min(1),
  idempotency_key: z.string().uuid().optional(),
})

export type CreateOrderInput = z.infer<typeof createOrderSchema>
export type OrderStatus = z.infer<typeof orderStatusSchema>
