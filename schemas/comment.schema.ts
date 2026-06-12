import { z } from 'zod'

export const createCommentSchema = z.object({
  content: z.string().min(1, 'Conteúdo do comentário é obrigatório').max(500, 'Comentário deve ter no máximo 500 caracteres')
})

export const commentResponseSchema = z.object({
  id: z.string(),
  content: z.string(),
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
    title: z.string()
  }).optional()
})

export const commentsListResponseSchema = z.object({
  comments: z.array(commentResponseSchema),
  pagination: z.object({
    page: z.number(),
    limit: z.number(),
    total: z.number(),
    totalPages: z.number()
  })
})

export type CreateCommentInput = z.infer<typeof createCommentSchema>
export type CommentResponse = z.infer<typeof commentResponseSchema>
export type CommentsListResponse = z.infer<typeof commentsListResponseSchema>
