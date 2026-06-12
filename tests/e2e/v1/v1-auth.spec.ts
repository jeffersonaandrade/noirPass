import { test, expect } from '@playwright/test'
import { DEMO_CREDENTIALS, loginViaUI, type DemoRole } from '../helpers/auth'
import { assertAppIsVelvetPass, skipUnlessSupabase } from '../helpers/env'
import { jwtSecretAvailable, signTestToken, JWT_DEP_MSG } from '../helpers/tokens'

test.beforeAll(async ({ request }) => {
  await assertAppIsVelvetPass(request)
})

// ─── Proteção de rotas (não depende de banco) ────────────────────────────────

const PROTECTED_ROUTES = ['/wallet', '/orders', '/profile', '/notifications', '/producer', '/admin']

test.describe('V1 Auth — rotas protegidas sem token', () => {
  for (const route of PROTECTED_ROUTES) {
    test(`${route} redireciona para /login com redirect de volta`, async ({ page }) => {
      await page.goto(route)
      await expect(page).toHaveURL(new RegExp(`/login\\?redirect=${encodeURIComponent(route).replace(/\//g, '%2F')}`))
      await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible()
    })
  }
})

// ─── Enforcement de role nas páginas (não depende de banco) ──────────────────

test.describe('V1 Auth — enforcement de role no middleware', () => {
  test.skip(!jwtSecretAvailable(), JWT_DEP_MSG)

  async function gotoWithRole(
    page: import('@playwright/test').Page,
    baseURL: string | undefined,
    role: 'CLIENT' | 'PRODUCER' | 'ADMIN',
    path: string
  ) {
    const token = await signTestToken(role)
    await page.context().addCookies([
      { name: 'token', value: token, url: baseURL ?? 'http://localhost:3000' },
    ])
    const response = await page.goto(path)
    return response
  }

  test('CLIENT é redirecionado de /admin para a home', async ({ page, baseURL }) => {
    await gotoWithRole(page, baseURL, 'CLIENT', '/admin')
    await expect(page).toHaveURL(/\/$/)
  })

  test('CLIENT é redirecionado de /producer para a home', async ({ page, baseURL }) => {
    await gotoWithRole(page, baseURL, 'CLIENT', '/producer')
    await expect(page).toHaveURL(/\/$/)
  })

  test('PRODUCER acessa /producer mas não /admin', async ({ page, baseURL }) => {
    const resp = await gotoWithRole(page, baseURL, 'PRODUCER', '/producer')
    expect(resp?.status()).toBe(200)
    await expect(page).toHaveURL(/\/producer$/)

    await page.goto('/admin')
    await expect(page).toHaveURL(/\/$/)
  })

  test('ADMIN acessa /admin', async ({ page, baseURL }) => {
    const resp = await gotoWithRole(page, baseURL, 'ADMIN', '/admin')
    expect(resp?.status()).toBe(200)
    await expect(page).toHaveURL(/\/admin$/)
  })
})

// ─── Login real por role (requer Supabase + seeds) ───────────────────────────

test.describe('V1 Auth — login real por role', () => {
  test.beforeEach(async ({ request }) => {
    await skipUnlessSupabase(request)
  })

  const roles: DemoRole[] = ['client', 'producer', 'admin']

  for (const role of roles) {
    test(`login ${role.toUpperCase()} via UI redireciona e grava sessão`, async ({ page }) => {
      const creds = DEMO_CREDENTIALS[role]
      await loginViaUI(page, creds.email, creds.password)

      const stored = await page.evaluate(() => ({
        token: localStorage.getItem('token'),
        user: JSON.parse(localStorage.getItem('user') || 'null'),
      }))
      expect(stored.token, 'token deve estar no localStorage').toBeTruthy()
      expect(stored.user?.role).toBe(creds.role)
    })
  }

  test('credenciais inválidas exibem erro e não autenticam', async ({ page }) => {
    await page.goto('/login')
    await page.fill('#email', 'naoexiste@test.local')
    await page.fill('#password', 'senha-errada')
    await page.click('button[type="submit"]')

    await expect(page.getByText(/credenciais inválidas/i)).toBeVisible({ timeout: 10_000 })
    await expect(page).toHaveURL(/\/login/)
    const token = await page.evaluate(() => localStorage.getItem('token'))
    expect(token).toBeNull()
  })
})
