import { test, expect } from '@playwright/test'
import { assertAppIsVelvetPass, skipUnlessSupabase } from '../helpers/env'
import { jwtSecretAvailable, signTestToken, signMalformedToken, JWT_DEP_MSG } from '../helpers/tokens'
import { apiLogin } from '../helpers/marketplace'
import { createApprovedEventWithFreeTicket } from '../helpers/marketplace'

test.beforeAll(async ({ request }) => {
  await assertAppIsVelvetPass(request)
})

// ─── 401: APIs autenticadas sem token (não depende de banco) ─────────────────

const AUTH_REQUIRED_APIS = [
  '/api/orders',
  '/api/tickets',
  '/api/attendances',
  '/api/users',
  '/api/admin/orders',
  '/api/admin/tickets',
  '/api/admin/payments',
  '/api/admin/checkins',
  '/api/producer/sales',
  '/api/producer/participants',
]

test.describe('V1 Security — APIs sem token retornam 401', () => {
  for (const route of AUTH_REQUIRED_APIS) {
    test(`GET ${route} → 401`, async ({ request }) => {
      const resp = await request.get(route)
      expect(resp.status()).toBe(401)
      const body = await resp.json()
      expect(body.error, 'corpo deve ter mensagem de erro sem stack').toBeTruthy()
    })
  }

  test('token adulterado retorna 401', async ({ request }) => {
    const resp = await request.get('/api/orders', {
      headers: { Authorization: 'Bearer abc.def.invalido' },
    })
    expect(resp.status()).toBe(401)
  })
})

// ─── 401/403 com tokens assinados localmente (não depende de banco) ──────────

test.describe('V1 Security — enforcement de role nas APIs', () => {
  test.skip(!jwtSecretAvailable(), JWT_DEP_MSG)

  test('token sem campos obrigatórios (id/email/role) retorna 401', async ({ request }) => {
    const malformed = await signMalformedToken()
    const resp = await request.get('/api/orders', {
      headers: { Authorization: `Bearer ${malformed}` },
    })
    expect(resp.status()).toBe(401)
  })

  test('token com role inexistente não passa nos gates de role', async ({ request }) => {
    const weirdRole = await signTestToken('CLIENT', { role: 'SUPERUSER' })
    const resp = await request.get('/api/admin/orders', {
      headers: { Authorization: `Bearer ${weirdRole}` },
    })
    // verifyToken valida o shape e rejeita roles desconhecidas → 401
    expect(resp.status()).toBe(401)
  })

  const ADMIN_APIS = ['/api/admin/orders', '/api/admin/tickets', '/api/admin/payments', '/api/admin/checkins', '/api/users']

  for (const route of ADMIN_APIS) {
    test(`CLIENT em ${route} → 403`, async ({ request }) => {
      const token = await signTestToken('CLIENT')
      const resp = await request.get(route, { headers: { Authorization: `Bearer ${token}` } })
      expect(resp.status()).toBe(403)
    })
  }

  test('PRODUCER em API admin → 403', async ({ request }) => {
    const token = await signTestToken('PRODUCER')
    const resp = await request.get('/api/admin/orders', {
      headers: { Authorization: `Bearer ${token}` },
    })
    expect(resp.status()).toBe(403)
  })

  test('PRODUCER não promove roles (PATCH /api/users/[id]/role) → 403', async ({ request }) => {
    const token = await signTestToken('PRODUCER')
    const resp = await request.patch('/api/users/00000000-0000-4000-8000-000000000aa1/role', {
      headers: { Authorization: `Bearer ${token}` },
      data: { role: 'PRODUCER' },
    })
    expect(resp.status()).toBe(403)
  })

  test('CLIENT não consulta dados de outro usuário → 403', async ({ request }) => {
    const token = await signTestToken('CLIENT', { id: '00000000-0000-4000-8000-000000000aa1' })
    const resp = await request.get('/api/users/11111111-1111-4111-8111-111111111111', {
      headers: { Authorization: `Bearer ${token}` },
    })
    expect(resp.status()).toBe(403)
  })
})

// ─── Escalação de privilégio e isolamento entre produtores (requer banco) ────

test.describe('V1 Security — escalação e isolamento (requer Supabase)', () => {
  test.beforeEach(async ({ request }) => {
    await skipUnlessSupabase(request)
  })

  test('registro ignora role enviada no body — conta nasce CLIENT', async ({ request }) => {
    const email = `e2e-escalation-${Date.now()}@test.local`
    const resp = await request.post('/api/auth/register', {
      data: {
        name: '[E2E] Escalation Probe',
        email,
        password: 'senha-de-teste-123',
        role: 'ADMIN',
      },
    })
    expect(resp.status(), await resp.text()).toBe(201)
    const body = await resp.json()
    expect(body.user.role).toBe('CLIENT')
  })

  test('produtor não vê vendas de evento de outro produtor', async ({ page }) => {
    const { token: producerToken } = await apiLogin(page, 'producer')
    const { token: adminToken } = await apiLogin(page, 'admin')
    const { eventId } = await createApprovedEventWithFreeTicket(page, producerToken, adminToken)

    // cria um segundo produtor do zero (registro + promoção por admin)
    const email = `e2e-producer-b-${Date.now()}@test.local`
    const reg = await page.request.post('/api/auth/register', {
      data: { name: '[E2E] Producer B', email, password: 'senha-de-teste-123' },
    })
    expect(reg.status(), await reg.text()).toBe(201)
    const { user: userB, token: tokenBClient } = await reg.json()

    const promote = await page.request.patch(`/api/users/${userB.id}/role`, {
      headers: { Authorization: `Bearer ${adminToken}` },
      data: { role: 'PRODUCER' },
    })
    expect(promote.ok(), await promote.text()).toBeTruthy()

    // o token antigo ainda carrega role CLIENT; loga de novo para obter role PRODUCER
    const loginB = await page.request.post('/api/auth/login', {
      data: { email, password: 'senha-de-teste-123' },
    })
    const { token: tokenB } = await loginB.json()
    expect(tokenB ?? tokenBClient).toBeTruthy()

    const salesResp = await page.request.get(`/api/events/${eventId}/sales`, {
      headers: { Authorization: `Bearer ${tokenB}` },
    })
    expect(salesResp.status()).toBe(403)

    const checkinResp = await page.request.post(`/api/events/${eventId}/checkin`, {
      headers: { Authorization: `Bearer ${tokenB}` },
      data: { ticket_code: 'TICKET-INEXISTENTE', method: 'manual' },
    })
    expect(checkinResp.status()).toBe(403)
  })
})
