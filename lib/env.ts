import { z } from 'zod'
import { logger } from './logger'

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  SUPABASE_URL: z.string().url('SUPABASE_URL must be a valid URL'),
  SUPABASE_ANON_KEY: z.string().min(1, 'SUPABASE_ANON_KEY is required'),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, 'SUPABASE_SERVICE_ROLE_KEY is required'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET deve ter ao menos 16 caracteres').default('change-me-in-production-please'),
})

let _env: z.infer<typeof envSchema> | null = null

export function getEnv() {
  if (_env) return _env

  const result = envSchema.safeParse(process.env)

  if (!result.success) {
    logger.error('invalid environment configuration', result.error, {
      module: 'env',
      operation: 'getEnv',
    })
    throw new Error('Variáveis de ambiente inválidas')
  }

  if (
    result.data.NODE_ENV === 'production' &&
    (!process.env.JWT_SECRET || result.data.JWT_SECRET === 'change-me-in-production-please')
  ) {
    throw new Error('JWT_SECRET deve ser definido com valor seguro em produção')
  }

  _env = result.data
  return _env
}

export type Env = z.infer<typeof envSchema>
