import { test, expect } from '@playwright/test'
import { DEMO_CREDENTIALS } from './helpers/auth'
import { skipUnlessSupabase } from './helpers/env'

test.describe('API Smoke', () => {
  test('GET /api/health retorna status ok', async ({ request }) => {
    const response = await request.get('/api/health')
    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(body.status).toBe('ok')
    expect(body).toHaveProperty('timestamp')
  })

  test('GET /api/health indica supabase conectado', async ({ request }) => {
    await skipUnlessSupabase(request)
    const response = await request.get('/api/health')
    const body = await response.json()
    expect(body.supabase).toBe('connected')
  })

  test('GET /api/events retorna 200', async ({ request }) => {
    await skipUnlessSupabase(request)
    const response = await request.get('/api/events')
    expect(response.status()).toBe(200)
  })

  test('POST /api/auth/login com credenciais inválidas retorna 401', async ({ request }) => {
    await skipUnlessSupabase(request)
    const response = await request.post('/api/auth/login', {
      data: { email: 'invalido@test.com', password: 'senhaerrada' },
    })
    expect(response.status()).toBe(401)
  })

  test('POST /api/auth/login com credenciais válidas retorna token', async ({ request }) => {
    await skipUnlessSupabase(request)
    const { email, password } = DEMO_CREDENTIALS.client
    const response = await request.post('/api/auth/login', {
      data: { email, password },
    })
    expect(response.status()).toBe(200)
    const body = await response.json()
    expect(body).toHaveProperty('token')
    expect(body).toHaveProperty('user')
    expect(body.user.email).toBe(email)
  })

  test('rota de API protegida sem token retorna 401', async ({ request }) => {
    const response = await request.get('/api/users/me')
    // Aceita 401 ou 403 — ambos indicam proteção correta
    expect([401, 403]).toContain(response.status())
  })
})
