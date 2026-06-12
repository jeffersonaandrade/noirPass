import { test, expect } from '@playwright/test'
import { collectPageErrors } from './helpers/assertions'
import { expectHomeDiscoverable } from './helpers/events'

test.describe('Smoke — Home', () => {
  test('home carrega sem erros críticos de console', async ({ page }) => {
    const { consoleErrors } = collectPageErrors(page)

    await page.goto('/', { waitUntil: 'domcontentloaded' })

    // Título da aplicação
    await expect(page).toHaveTitle(/VelvetPass/i)

    // Elementos essenciais da home
    await expect(page.locator('h1, h2').first()).toBeVisible({ timeout: 8_000 })
    await expectHomeDiscoverable(page)

    // Nenhum erro crítico de console
    const critical = consoleErrors.filter(
      (e) =>
        !e.text.includes('Warning:') &&
        !e.text.includes('DevTools') &&
        !e.text.includes('gtag') &&
        !e.text.includes('google-analytics')
    )
    expect(critical, `Erros de console: ${JSON.stringify(critical)}`).toHaveLength(0)
  })

  test('home não tem overflow horizontal', async ({ page }) => {
    await page.goto('/')
    const hasHorizontalScroll = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    )
    expect(hasHorizontalScroll, 'Página tem overflow horizontal').toBe(false)
  })

  test('página de login carrega', async ({ page }) => {
    await page.goto('/login')
    await expect(page.locator('#email')).toBeVisible()
    await expect(page.locator('#password')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible()
  })

  test('página de registro carrega', async ({ page }) => {
    await page.goto('/register')
    await expect(page.locator('input[type="email"]')).toBeVisible()
  })
})
