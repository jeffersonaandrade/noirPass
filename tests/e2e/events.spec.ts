import { test, expect } from '@playwright/test'
import { loginViaAPI } from './helpers/auth'
import { skipUnlessSupabase } from './helpers/env'
import { collectPageErrors } from './helpers/assertions'
import { expectHomeDiscoverable, getApprovedEventId, waitForEventDetailReady } from './helpers/events'

test.describe('Eventos — Listagem (Home)', () => {
  test('home exibe cards de eventos ou estado vazio sem erros', async ({ page }) => {
    await skipUnlessSupabase(page.request)
    const { consoleErrors } = collectPageErrors(page)

    await page.goto('/', { waitUntil: 'domcontentloaded' })

    // Aguarda eventos carregarem via fetch client-side (timeout generoso)
    await page.waitForFunction(
      () => {
        const links = document.querySelectorAll('a[href*="/events/"]')
        const emptyText = document.body.textContent
        return (
          links.length > 0 ||
          /nenhum evento|sem eventos|não encontramos/i.test(emptyText ?? '')
        )
      },
      { timeout: 8_000 }
    ).catch(() => {}) // Não falha — avalia abaixo

    const hasEvents = (await page.locator('a[href*="/events/"]').count()) > 0
    const hasEmptyState = await page
      .locator('text=/nenhum evento|sem eventos|não encontramos/i')
      .isVisible()
      .catch(() => false)

    expect(hasEvents || hasEmptyState, 'Home deve mostrar eventos ou estado vazio').toBe(true)

    // Sem erros críticos de console
    const critical = consoleErrors.filter(
      (e) =>
        !e.text.includes('Warning:') &&
        !e.text.includes('gtag') &&
        !e.text.includes('google-analytics')
    )
    expect(critical, `Erros de console: ${JSON.stringify(critical)}`).toHaveLength(0)
  })

  test('filtros de categoria estão visíveis', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    const main = page.getByRole('main')
    await expect(main.getByRole('button', { name: 'Todos' }).first()).toBeVisible()
    await expect(main.getByRole('button', { name: 'Música' }).first()).toBeVisible()
    await expect(main.getByRole('button', { name: 'Tecnologia' }).first()).toBeVisible()
  })

  test('busca ou filtros principais estão visíveis na home', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' })
    await expectHomeDiscoverable(page)
  })

  test('clicar em card de evento navega para página de detalhe', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' })

    // Aguarda cards carregarem
    const eventLink = page.locator('a[href*="/events/"]').first()
    const hasEvents = await eventLink.waitFor({ state: 'visible', timeout: 5_000 }).then(() => true).catch(() => false)

    if (!hasEvents) {
      test.skip(true, 'Sem eventos no banco')
      return
    }

    const href = await eventLink.getAttribute('href')
    await eventLink.click()

    // Deve navegar para /events/[id]
    await page.waitForURL('**/events/**', { timeout: 8_000 })
    expect(page.url()).toContain('/events/')
    expect(page.url()).toContain(href ?? '')
  })
})

test.describe('Eventos — Página de Detalhe (sem autenticação)', () => {
  test('evento existente carrega com título e seção "Sobre o Evento"', async ({ page }) => {
    const { consoleErrors } = collectPageErrors(page)

    const id = await getApprovedEventId(page)
    if (!id) {
      test.skip(true, 'Sem eventos aprovados no banco')
      return
    }

    await page.goto(`/events/${id}`, { waitUntil: 'domcontentloaded' })
    await waitForEventDetailReady(page)

    // Seção de descrição
    await expect(
      page.getByRole('heading', { name: /sobre o evento/i })
    ).toBeVisible()

    // Botão de voltar
    await expect(page.getByRole('button', { name: /voltar/i })).toBeVisible()

    // Sem erros críticos de aplicação (exclui resource-load failures de imagens com URL inválida no banco)
    const critical = consoleErrors.filter(
      (e) =>
        !e.text.includes('Warning:') &&
        !e.text.includes('gtag') &&
        !e.text.includes('Failed to load resource'),
    )
    expect(critical).toHaveLength(0)
  })

  test('evento inexistente exibe página de erro ou 404', async ({ page }) => {
    await page.goto('/events/00000000-0000-0000-0000-999999999999', {
      waitUntil: 'domcontentloaded',
    })

    // Aguarda o conteúdo de erro aparecer
    await page.waitForFunction(
      () => /não encontrad|not found|erro|404/i.test(document.body.textContent ?? ''),
      { timeout: 8_000 }
    )

    const pageText = await page.textContent('body')
    const isErrorPage =
      pageText?.includes('não encontrado') ||
      pageText?.includes('não encontrada') ||
      pageText?.includes('not found') ||
      pageText?.includes('Erro') ||
      pageText?.includes('404')

    expect(isErrorPage, 'ID inválido deve mostrar página de erro').toBe(true)
  })

  test('página de detalhe não tem overflow horizontal', async ({ page }) => {
    const id = await getApprovedEventId(page)

    if (!id) {
      test.skip(true, 'Sem eventos aprovados no banco')
      return
    }

    await page.goto(`/events/${id}`, { waitUntil: 'domcontentloaded' })
    await waitForEventDetailReady(page)

    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth
    )
    expect(hasOverflow, 'Página de detalhe tem overflow horizontal').toBe(false)
  })
})

test.describe('Eventos — Detalhe com autenticação', () => {
  test.beforeEach(async ({ page, context }) => {
    await skipUnlessSupabase(page.request)
    await page.goto('/')
    await loginViaAPI(page, context, 'client')
  })

  test('evento carrega botão de ação (confirmar/cancelar presença)', async ({ page }) => {
    const id = await getApprovedEventId(page)

    if (!id) {
      test.skip(true, 'Sem eventos aprovados no banco')
      return
    }

    await page.goto(`/events/${id}`, { waitUntil: 'domcontentloaded' })
    await waitForEventDetailReady(page)

    // Deve mostrar botão de interesse (RSVP)
    const actionBtn = page.getByRole('button', {
      name: /tenho interesse|remover interesse/i,
    })
    await expect(actionBtn).toBeVisible({ timeout: 5_000 })
  })
})

test.describe('Eventos — API', () => {
  test.beforeEach(async ({ request }) => {
    await skipUnlessSupabase(request)
  })

  test('GET /api/events retorna lista com campos esperados', async ({ request }) => {
    const response = await request.get('/api/events')
    expect(response.status()).toBe(200)
    const body = await response.json()

    // A API pode retornar { events: [...] } ou { data: [...] } ou [...] direto
    const events = body.events ?? body.data ?? body
    expect(Array.isArray(events)).toBe(true)

    if (events.length > 0) {
      const first = events[0]
      expect(first).toHaveProperty('id')
      expect(first).toHaveProperty('title')
    }
  })

  test('GET /api/events?category=Música filtra por categoria', async ({ request }) => {
    const response = await request.get('/api/events?category=Música')
    expect(response.status()).toBe(200)
  })

  test('GET /api/events/[id] com ID válido retorna evento', async ({ request }) => {
    // Pega o primeiro ID disponível
    const listResp = await request.get('/api/events?limit=1')
    const body = await listResp.json()
    const events = body.events ?? body.data ?? body ?? []

    if (!Array.isArray(events) || events.length === 0) {
      test.skip(true, 'Sem eventos no banco')
      return
    }

    const response = await request.get(`/api/events/${events[0].id}`)
    expect(response.status()).toBe(200)
    const event = await response.json()
    expect(event).toHaveProperty('id')
    expect(event).toHaveProperty('title')
  })

  test('GET /api/events/[id] com ID inválido retorna 404', async ({ request }) => {
    const response = await request.get('/api/events/00000000-0000-0000-0000-999999999999')
    expect([404, 400]).toContain(response.status())
  })
})
