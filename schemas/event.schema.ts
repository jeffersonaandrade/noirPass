import { z } from 'zod'

export const createEventSchema = z.object({
  title: z.string().min(3, 'Título deve ter pelo menos 3 caracteres'),
  description: z.string().min(10, 'Descrição deve ter pelo menos 10 caracteres'),
  category: z.string().min(2, 'Categoria é obrigatória'),
  date: z.string().datetime('Data inválida'),
  location: z.string().min(3, 'Local deve ter pelo menos 3 caracteres'),
  address: z.string().min(10, 'Endereço deve ter pelo menos 10 caracteres'),
  vipList: z.array(z.string().email('Email inválido na lista VIP')).optional().default([]),
  tags: z.array(z.string().min(1).max(50)).optional().default([]),
  imageUrl: z.string().url('URL da imagem inválida').optional(),
  valor: z.number().min(0, 'Valor deve ser maior ou igual a zero').optional().default(0)
})

export const updateEventSchema = z.object({
  title: z.string().min(3, 'Título deve ter pelo menos 3 caracteres').optional(),
  description: z.string().min(10, 'Descrição deve ter pelo menos 10 caracteres').optional(),
  category: z.string().min(2, 'Categoria é obrigatória').optional(),
  date: z.string().datetime('Data inválida').optional(),
  location: z.string().min(3, 'Local deve ter pelo menos 3 caracteres').optional(),
  address: z.string().min(10, 'Endereço deve ter pelo menos 10 caracteres').optional(),
  vipList: z.array(z.string().email('Email inválido na lista VIP')).optional(),
  tags: z.array(z.string().min(1).max(50)).optional(),
  imageUrl: z.string().url('URL da imagem inválida').optional(),
  valor: z.number().min(0, 'Valor deve ser maior ou igual a zero').optional()
})

export const eventQuerySchema = z.object({
  category: z.string().optional(),
  tags: z.union([
    z.string().transform(s => s.split(',').map(t => t.trim()).filter(Boolean)),
    z.array(z.string())
  ]).optional(),
  date: z.string().datetime().optional(),
  approved: z.union([z.string(), z.boolean()]).transform(val => val === true || val === 'true').optional(),
  created_by: z.string().uuid().optional(),
  page: z.union([z.string().transform(val => parseInt(val) || 1), z.number()])
    .transform(val => Math.max(1, val))
    .optional(),
  limit: z.union([z.string().transform(val => parseInt(val) || 20), z.number()])
    .transform(val => Math.min(100, Math.max(1, val)))
    .optional()
})

export const eventResponseSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  category: z.string(),
  date: z.string(),
  location: z.string(),
  address: z.string(),
  vip_list: z.array(z.string()),
  tags: z.array(z.string()).optional().default([]),
  image_url: z.string().nullable(),
  valor: z.number().optional(),
  approved: z.boolean(),
  created_at: z.string(),
  updated_at: z.string(),
  created_by_id: z.string(),
  created_by: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string()
  }).optional(),
  attendances_count: z.number().optional(),
  favorites_count: z.number().optional(),
  comments_count: z.number().optional(),
  reviews_avg: z.number().optional(),
  reviews_count: z.number().optional(),
  reviews_distribution: z.object({
    1: z.number(),
    2: z.number(),
    3: z.number(),
    4: z.number(),
    5: z.number()
  }).optional()
})

export const eventsListResponseSchema = z.object({
  events: z.array(eventResponseSchema),
  pagination: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    totalPages: z.number()
  })
})

export type CreateEventInput = z.infer<typeof createEventSchema>
export type UpdateEventInput = z.infer<typeof updateEventSchema>
export type EventQuery = z.infer<typeof eventQuerySchema>
export type EventResponse = z.infer<typeof eventResponseSchema>
export type EventsListResponse = z.infer<typeof eventsListResponseSchema>
