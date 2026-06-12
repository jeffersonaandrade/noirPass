import { test, expect } from '@playwright/test'
import { expectHomeDiscoverable } from './helpers/events'

// Viewport mobile equivalente ao Pixel 5
const MOBILE_VIEWPORT = { width: 393, height: 851 }
const DESKTOP_VIEWPORT = { width: 1280, height: 800 }

// Rotas públicas que devem funcionar em qualquer viewport
const PUBLIC_ROUTES = ['/', '/login', '/register', '/about']

test.describe('Responsividade — Overflow horizontal', () => {
  for (const route of PUBLIC_ROUTES) {
    test(`${route} não tem overflow horizontal`, async ({ page }) => {
      await page.goto(route, { waitUntil: 'domcontentloaded' })
      await page.waitForTimeout(500)

      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth
      )
      expect(hasOverflow, `${route} tem overflow horizontal`).toBe(false)
    })
  }
})

test.describe('Responsividade — Mobile (Pixel 5)', () => {
  test.use({ viewport: MOBILE_VIEWPORT })

  test('home carrega e exibe conteúdo principal no mobile', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' })

    await expectHomeDiscoverable(page)

    const hasEvents = (await page.locator('a[href*="/events/"]').count()) > 0
    const hasHeading = (await page.locator('h1, h2').count()) > 0
    expect(hasEvents || hasHeading, 'Home deve exibir conteúdo principal').toBe(true)
  })

  test('login carrega corretamente no mobile', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('#email')).toBeVisible()
    await expect(page.locator('#password')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Entrar' })).toBeVisible()
  })

  test('home não tem overflow horizontal no mobile', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(500)

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    )
    expect(hasOverflow, 'Home mobile tem overflow horizontal').toBe(false)
  })

  test('/about carrega no mobile sem overflow', async ({ page }) => {
    await page.goto('/about', { waitUntil: 'domcontentloaded' })

    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible()

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    )
    expect(hasOverflow).toBe(false)
  })
})

test.describe('Responsividade — Desktop (1280px)', () => {
  test.use({ viewport: DESKTOP_VIEWPORT })

  test('home carrega corretamente em desktop wide', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await expectHomeDiscoverable(page)
  })

  test('login carrega corretamente em desktop wide', async ({ page }) => {
    await page.goto('/login', { waitUntil: 'domcontentloaded' })
    await expect(page.locator('#email')).toBeVisible()
    await expect(page.locator('#password')).toBeVisible()
  })

  test('/about não tem overflow em desktop wide', async ({ page }) => {
    await page.goto('/about', { waitUntil: 'domcontentloaded' })
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    )
    expect(hasOverflow).toBe(false)
  })
})

test.describe('Responsividade — Navegação mobile (hambúrguer)', () => {
  test.use({ viewport: MOBILE_VIEWPORT })

  test('menu hambúrguer abre e fecha no mobile', async ({ page }) => {
    await page.goto('/profile', { waitUntil: 'domcontentloaded' })
    await page.waitForTimeout(500)

    // O Header.tsx só é renderizado em páginas que o incluem explicitamente (ProfilePage,
    // WalletPage, etc.) — a HomePage e outras não montam o Header.
    const hamburger = page.getByRole('button', { name: /abrir menu|fechar menu/i })
    const hasHeader = await hamburger.isVisible()

    test.skip(!hasHeader, 'Header não é renderizado nesta página')

    if (!hasHeader) return

    // Abre
    await hamburger.click()
    const menuOpened = await page.getByRole('button', { name: /fechar menu/i }).isVisible()
    expect(menuOpened).toBe(true)

    // Fecha
    await hamburger.click()
    const menuClosed = await page.getByRole('button', { name: /abrir menu/i }).isVisible()
    expect(menuClosed).toBe(true)
  })
})
