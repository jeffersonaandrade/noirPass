import { test, type APIRequestContext } from '@playwright/test'

export const SUPABASE_DEP_MSG =
  'AMBIENTE INCOMPLETO: Supabase indisponível (/api/health retorna supabase != "connected"). ' +
  'Dependências: (1) SUPABASE_URL/SUPABASE_ANON_KEY/SUPABASE_SERVICE_ROLE_KEY válidos em .env.local; ' +
  '(2) migrations de supabase/migrations aplicadas; ' +
  '(3) usuários demo seeded (client@eventapp.com, producer@eventapp.com, admin@eventapp.com).'

/**
 * Garante que o BASE_URL aponta para o VelvetPass (e não para outro app na mesma porta).
 * Falha alto em vez de skippar: base URL errada é erro de configuração, não dependência.
 */
export async function assertAppIsVelvetPass(request: APIRequestContext): Promise<void> {
  const resp = await request.get('/api/health')
  if (resp.status() === 404) {
    throw new Error(
      'BASE_URL não parece ser o VelvetPass: /api/health retornou 404. ' +
        'Verifique se outro app está ocupando a porta (defina E2E_BASE_URL).'
    )
  }
  if (!resp.ok()) {
    throw new Error(`/api/health retornou ${resp.status()} — servidor em estado inesperado.`)
  }
}

export async function getSupabaseStatus(
  request: APIRequestContext
): Promise<'connected' | 'error' | 'unknown'> {
  const resp = await request.get('/api/health')
  if (!resp.ok()) return 'unknown'
  const body = (await resp.json()) as { supabase?: string }
  return (body.supabase as 'connected' | 'error' | 'unknown') ?? 'unknown'
}

/**
 * Skippa o teste com dependência documentada quando o banco não está disponível.
 * Uso exclusivo para testes que realmente exigem dados — nunca para esconder bug de UI.
 */
export async function skipUnlessSupabase(request: APIRequestContext): Promise<boolean> {
  const status = await getSupabaseStatus(request)
  if (status !== 'connected') {
    test.skip(true, SUPABASE_DEP_MSG)
    return false
  }
  return true
}
