import { test, expect } from '@playwright/test'
import { loginViaAPI } from './helpers/auth'
import { skipUnlessSupabase } from './helpers/env'
import { assertRedirectedToLogin } from './helpers/assertions'

const PROTECTED_ROUTES = [
  { path: '/profile', roles: ['CLIENT', 'PRODUCER', 'ADMIN'] },
  { path: '/wallet', roles: ['CLIENT'] },
  { path: '/producer', roles: ['PRODUCER', 'ADMIN'] },
  { path: '/admin', roles: ['ADMIN'] },
]

test.describe('Rotas protegidas — sem autenticação', () => {
  for (const route of PROTECTED_ROUTES) {
    test(`${route.path} redireciona para /login sem token`, async ({ page }) => {
      // Limpa estado de auth antes de navegar
      await page.context().clearCookies()

      // Abre a home primeiro para poder limpar localStorage
      await page.goto('/', { waitUntil: 'domcontentloaded' })
      await page.evaluate(() => {
        localStorage.removeItem('token')
        localStorage.removeItem('user')
      })

      // Navega para a rota protegida — o middleware redireciona ANTES de renderizar
      await page.goto(route.path, { waitUntil: 'domcontentloaded' })

      // Aguarda o redirect para /login aparecer na URL
      await page.waitForURL('**/login**', { timeout: 10_000 })

      await assertRedirectedToLogin(page, route.path)

      // Verifica parâmetro redirect correto
      const url = new URL(page.url())
      expect(url.searchParams.get('redirect')).toBe(route.path)
    })
  }
})

test.describe('Rotas protegidas — com autenticação de cliente', () => {
  test.beforeEach(async ({ page, context }) => {
    await skipUnlessSupabase(page.request)
    await page.goto('/')
    await loginViaAPI(page, context, 'client')
  })

  test('/profile carrega para usuário autenticado', async ({ page }) => {
    await page.goto('/profile', { waitUntil: 'domcontentloaded' })
    // Deve estar na página de profile (não redirecionado para /login)
    expect(page.url()).toContain('/profile')
    // Deve ter conteúdo de perfil
    await expect(page.getByRole('heading').first()).toBeVisible()
  })

  test('/wallet carrega para usuário autenticado', async ({ page }) => {
    await page.goto('/wallet', { waitUntil: 'domcontentloaded' })
    expect(page.url()).toContain('/wallet')
    await expect(page.locator('body')).not.toBeEmpty()
  })
})

test.describe('Rotas protegidas — acesso de role incorreto', () => {
  test('/admin redireciona cliente sem permissão', async ({ page, context }) => {
    await skipUnlessSupabase(page.request)
    await page.goto('/')
    await loginViaAPI(page, context, 'client')

    await page.goto('/admin', { waitUntil: 'domcontentloaded' })

    // ProtectedRoute redireciona para '/' (home) quando o role não tem permissão
    await page.waitForURL((url) => !url.pathname.startsWith('/admin'), { timeout: 8_000 })

    const pathname = new URL(page.url()).pathname
    expect(pathname, `Cliente conseguiu acessar /admin`).not.toBe('/admin')
  })

  test('/producer redireciona cliente sem permissão', async ({ page, context }) => {
    await skipUnlessSupabase(page.request)
    await page.goto('/')
    await loginViaAPI(page, context, 'client')

    await page.goto('/producer', { waitUntil: 'domcontentloaded' })

    await page.waitForURL((url) => !url.pathname.startsWith('/producer'), { timeout: 8_000 })

    const pathname = new URL(page.url()).pathname
    expect(pathname, `Cliente conseguiu acessar /producer`).not.toBe('/producer')
  })
})
