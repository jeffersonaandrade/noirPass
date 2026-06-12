import { z } from 'zod'

export const favoriteResponseSchema = z.object({
  id: z.string(),
  created_at: z.string(),
  user_id: z.string(),
  event_id: z.string(),
  user: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string()
  }).optional(),
  event: z.object({
    id: z.string(),
    title: z.string(),
    date: z.string(),
    location: z.string()
  }).optional()
})

export type FavoriteResponse = z.infer<typeof favoriteResponseSchema>
