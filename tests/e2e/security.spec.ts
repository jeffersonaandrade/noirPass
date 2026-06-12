import { test, expect } from '@playwright/test'
import { apiLogin } from './helpers/marketplace'
import { DEMO_CREDENTIALS } from './helpers/auth'
import { skipUnlessSupabase } from './helpers/env'

test.describe('Segurança — Sprint 1', () => {
  test.beforeEach(async ({ request }) => {
    await skipUnlessSupabase(request)
  })

  test('registro não aceita role PRODUCER no body', async ({ page }) => {
    const email = `escalation-${Date.now()}@test.com`
    const response = await page.request.post('/api/auth/register', {
      data: {
        name: 'Escalation Test',
        email,
        password: 'test123456',
        role: 'PRODUCER',
      },
    })

    expect(response.ok()).toBeTruthy()
    const body = await response.json()
    expect(body.user?.role).toBe('CLIENT')
  })

  test('sync-payment retorna 403 para produtor', async ({ page }) => {
    const { token } = await apiLogin(page, 'producer')

    const response = await page.request.post('/api/orders/00000000-0000-0000-0000-000000000099/sync-payment', {
      headers: { Authorization: `Bearer ${token}` },
    })
    expect(response.status()).toBe(403)
  })

  test('GET users/[id] cross-user retorna 403 para cliente', async ({ page }) => {
    const { token } = await apiLogin(page, 'client')

    const adminLogin = await page.request.post('/api/auth/login', {
      data: { email: DEMO_CREDENTIALS.admin.email, password: DEMO_CREDENTIALS.admin.password },
    })
    const adminBody = await adminLogin.json()
    const adminId = adminBody.user?.id

    if (!adminId) {
      test.skip()
      return
    }

    const response = await page.request.get(`/api/users/${adminId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    expect(response.status()).toBe(403)
  })
})
