import { test, expect } from '@playwright/test'
import { loginViaAPI } from './helpers/auth'
import { skipUnlessSupabase } from './helpers/env'

test.describe('Admin — Dashboard', () => {
  test.beforeEach(async ({ page, context }) => {
    await skipUnlessSupabase(page.request)
    await page.goto('/')
    await loginViaAPI(page, context, 'admin')
  })

  async function gotoAdminDashboard(page: Parameters<typeof loginViaAPI>[0]) {
    await page.goto('/admin', { waitUntil: 'domcontentloaded' })
    await page.waitForURL(/\/admin/, { timeout: 15_000 })
    await expect(page).not.toHaveURL(/\/login/)
    await expect(
      page.getByRole('heading', { name: /dashboard administrativo/i })
    ).toBeVisible({ timeout: 15_000 })
  }

  test('dashboard carrega com heading e 3 abas', async ({ page }) => {
    await gotoAdminDashboard(page)

    await expect(page.getByRole('button', { name: /eventos/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /usu[aá]rios/i })).toBeVisible()
    await expect(page.getByRole('button', { name: /vis[aã]o geral|analytics/i })).toBeVisible()
  })

  test('aba Eventos exibe lista (ou estado vazio)', async ({ page }) => {
    await gotoAdminDashboard(page)

    await page.getByRole('button', { name: /eventos/i }).click()

    await expect(
      page.getByRole('heading', { name: /gerenciar eventos/i })
    ).toBeVisible({ timeout: 8_000 })
  })

  test('aba Usuários lista usuários', async ({ page }) => {
    await gotoAdminDashboard(page)

    await page.getByRole('button', { name: /usu[aá]rios/i }).click()

    await expect(
      page.getByRole('heading', { name: /gerenciar usu[aá]rios/i })
    ).toBeVisible({ timeout: 8_000 })
  })

  test('aba Analytics carrega', async ({ page }) => {
    await gotoAdminDashboard(page)

    const analyticsBtn = page.getByRole('button', { name: /vis[aã]o geral|analytics/i })
    await analyticsBtn.scrollIntoViewIfNeeded()
    await analyticsBtn.click({ force: true })

    await expect(
      page.getByRole('heading', { name: /estatísticas/i }).first()
    ).toBeVisible({ timeout: 8_000 })
  })

  test('aprovar evento pendente muda status — skip se não houver pendentes', async ({
    page,
    request,
  }) => {
    // Verifica se há eventos pendentes via API antes de tentar na UI
    const resp = await request.get('/api/events')
    const body = await resp.json()
    const events = body.events ?? body.data ?? body ?? []
    const pending = Array.isArray(events) ? events.filter((e: { status?: string }) => e.status === 'PENDING') : []

    if (pending.length === 0) {
      test.skip(true, 'Sem eventos pendentes no banco')
      return
    }

    const targetId = pending[0].id

    await page.goto('/admin', { waitUntil: 'domcontentloaded' })
    await expect(
      page.getByRole('heading', { name: /gerenciar eventos/i })
    ).toBeVisible({ timeout: 8_000 })

    // Usa data-testid adicionado ao AdminDashboard
    const approveBtn = page.locator(`[data-testid="approve-event-${targetId}"]`)
    await approveBtn.scrollIntoViewIfNeeded()
    await expect(approveBtn).toBeVisible({ timeout: 5_000 })
    await approveBtn.click()

    // Após aprovação, o botão Aprovar deve desaparecer daquele card
    await expect(approveBtn).not.toBeVisible({ timeout: 8_000 })
  })

  test('rejeitar evento pendente muda status — skip se não houver pendentes', async ({
    page,
    request,
  }) => {
    const resp = await request.get('/api/events')
    const body = await resp.json()
    const events = body.events ?? body.data ?? body ?? []
    // Filtra apenas pendentes não aprovados (usa o segundo se existir, para não conflitar com o teste de aprovar)
    const pending = Array.isArray(events) ? events.filter((e: { status?: string }) => e.status === 'PENDING') : []

    if (pending.length === 0) {
      test.skip(true, 'Sem eventos pendentes no banco')
      return
    }

    // Usa o último pendente para não conflitar com o teste de aprovação
    const targetId = pending[pending.length - 1].id

    await page.goto('/admin', { waitUntil: 'domcontentloaded' })
    await expect(
      page.getByRole('heading', { name: /gerenciar eventos/i })
    ).toBeVisible({ timeout: 8_000 })

    const rejectBtn = page.locator(`[data-testid="reject-event-${targetId}"]`)
    await rejectBtn.scrollIntoViewIfNeeded()
    await expect(rejectBtn).toBeVisible({ timeout: 5_000 })
    await rejectBtn.click()

    await expect(rejectBtn).not.toBeVisible({ timeout: 8_000 })
  })
})
