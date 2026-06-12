import { z } from 'zod'

export const userRoleSchema = z.enum(['CLIENT', 'PRODUCER', 'ADMIN'])

export const createUserSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.string().email('Email inválido'),
  password: z.string().min(6, 'Senha deve ter pelo menos 6 caracteres'),
  telefone: z.string().optional(),
  dataNascimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato YYYY-MM-DD').optional(),
  cidade: z.string().optional()
})

export const loginSchema = z.object({
  email: z.string().email('Email inválido'),
  password: z.string().min(1, 'Senha é obrigatória')
})

export const updateUserRoleSchema = z.object({
  role: z.enum(['CLIENT', 'PRODUCER']),
})

export const updateUserSchema = z.object({
  name: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres').optional(),
  email: z.string().email('Email inválido').optional(),
  telefone: z.string().optional().nullable(),
  dataNascimento: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar no formato YYYY-MM-DD').optional().nullable(),
  cidade: z.string().optional().nullable(),
  bio: z.string().max(2000).optional().nullable(),
  avatar_url: z.string().url('URL inválida').optional().nullable(),
  links: z.array(z.object({ label: z.string(), url: z.string().url() })).optional().nullable()
})

export const userResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: userRoleSchema,
  telefone: z.string().nullable().optional(),
  data_nascimento: z.string().nullable().optional(),
  cidade: z.string().nullable().optional(),
  bio: z.string().nullable().optional(),
  avatar_url: z.string().nullable().optional(),
  links: z.array(z.object({ label: z.string(), url: z.string() })).nullable().optional(),
  created_at: z.string(),
  updated_at: z.string()
})

export const authResponseSchema = z.object({
  user: userResponseSchema,
  token: z.string()
})

export type CreateUserInput = z.infer<typeof createUserSchema>
export type LoginInput = z.infer<typeof loginSchema>
export type UpdateUserInput = z.infer<typeof updateUserSchema>
export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>
export type UserResponse = z.infer<typeof userResponseSchema>
export type AuthResponse = z.infer<typeof authResponseSchema>
