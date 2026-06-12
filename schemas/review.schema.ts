import { z } from 'zod'

export const createReviewSchema = z.object({
  rating: z.number().int().min(1, 'Avaliação deve ser entre 1 e 5').max(5, 'Avaliação deve ser entre 1 e 5'),
  content: z.string().max(1000, 'O texto da avaliação deve ter no máximo 1000 caracteres').optional()
})

export const updateReviewSchema = z.object({
  rating: z.number().int().min(1).max(5).optional(),
  content: z.string().max(1000).optional()
})

export const reviewResponseSchema = z.object({
  id: z.string(),
  rating: z.number(),
  content: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
  user_id: z.string(),
  event_id: z.string(),
  user: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string()
  }).optional(),
  event: z.object({
    id: z.string(),
    title: z.string()
  }).optional()
})

export const reviewsAggregationSchema = z.object({
  avg: z.number(),
  count: z.number(),
  distribution: z.object({
    1: z.number(),
    2: z.number(),
    3: z.number(),
    4: z.number(),
    5: z.number()
  })
})

export const reviewsListResponseSchema = z.object({
  reviews: z.array(reviewResponseSchema),
  pagination: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    totalPages: z.number()
  })
})

export type CreateReviewInput = z.infer<typeof createReviewSchema>
export type UpdateReviewInput = z.infer<typeof updateReviewSchema>
export type ReviewResponse = z.infer<typeof reviewResponseSchema>
export type ReviewsAggregation = z.infer<typeof reviewsAggregationSchema>
export type ReviewsListResponse = z.infer<typeof reviewsListResponseSchema>
