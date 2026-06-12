import type { Page } from '@playwright/test'

type ApiEvent = { id: string; title?: string; approved?: boolean; status?: string }

function parseEvents(body: unknown): ApiEvent[] {
  if (!body || typeof body !== 'object') return []
  const record = body as { events?: ApiEvent[]; data?: ApiEvent[] }
  const events = record.events ?? record.data ?? body
  return Array.isArray(events) ? events : []
}

export async function getApprovedEventId(page: Page): Promise<string | null> {
  const resp = await page.request.get('/api/events?approved=true&limit=20')
  if (!resp.ok()) return null

  const events = parseEvents(await resp.json())
  const approved = events.find(
    (e) => e.approved === true || e.status === 'APPROVED' || e.status === undefined
  )
  if (approved?.id) return approved.id

  const fallback = await page.request.get('/api/events?limit=20')
  if (!fallback.ok()) return null

  const all = parseEvents(await fallback.json())
  const anyApproved = all.find((e) => e.approved === true || e.status === 'APPROVED')
  return anyApproved?.id ?? all[0]?.id ?? null
}

/** Aguarda a página de detalhe do evento sair do skeleton de loading. */
export async function waitForEventDetailReady(page: Page): Promise<void> {
  await page
    .locator('.animate-pulse')
    .first()
    .waitFor({ state: 'hidden', timeout: 15_000 })
    .catch(() => {})
  await page.getByRole('heading', { level: 1 }).first().waitFor({ state: 'visible', timeout: 15_000 })
}

/** Home com eventos usa spotlight + filtros; sem eventos usa BrandHero com busca. */
export async function expectHomeDiscoverable(page: Page): Promise<void> {
  const searchInput = page.getByPlaceholder('Buscar eventos, artistas, locais...')
  const headerSearch = page.getByRole('link', { name: 'Buscar eventos' })
  const filterTodos = page.getByRole('main').getByRole('button', { name: 'Todos' }).first()

  const hasSearch = await searchInput.first().isVisible().catch(() => false)
  const hasHeaderSearch = await headerSearch.isVisible().catch(() => false)
  const hasFilters = await filterTodos.isVisible().catch(() => false)

  if (!hasSearch && !hasHeaderSearch && !hasFilters) {
    await page.waitForFunction(
      () => {
        const body = document.body.textContent ?? ''
        return (
          document.querySelectorAll('a[href*="/events/"]').length > 0 ||
          /nenhum evento|sem eventos|descubra o que/i.test(body)
        )
      },
      { timeout: 8_000 }
    )
  }

  const visible =
    (await searchInput.first().isVisible().catch(() => false)) ||
    (await headerSearch.isVisible().catch(() => false)) ||
    (await filterTodos.isVisible().catch(() => false)) ||
    (await page.locator('a[href*="/events/"]').count()) > 0

  if (!visible) {
    throw new Error('Home não exibiu busca, filtros ou cards de eventos')
  }
}
