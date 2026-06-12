import { Page } from '@playwright/test'

export interface ConsoleError {
  type: string
  text: string
  url: string
}

export interface NetworkError {
  url: string
  status: number
  method: string
}

/**
 * Registra listeners de erros de console e network para captura durante o teste.
 * Chamar ANTES de navegar para a página.
 */
export function collectPageErrors(page: Page): {
  consoleErrors: ConsoleError[]
  networkErrors: NetworkError[]
} {
  const consoleErrors: ConsoleError[] = []
  const networkErrors: NetworkError[] = []

  page.on('console', (msg) => {
    if (msg.type() === 'error') {
      consoleErrors.push({
        type: msg.type(),
        text: msg.text(),
        url: page.url(),
      })
    }
  })

  page.on('pageerror', (err) => {
    consoleErrors.push({
      type: 'pageerror',
      text: err.message,
      url: page.url(),
    })
  })

  page.on('response', (response) => {
    const url = response.url()
    const status = response.status()
    // Ignora assets estáticos e endpoints conhecidos como 404 por design
    if (
      status >= 400 &&
      !url.includes('/_next/') &&
      !url.includes('favicon') &&
      !url.includes('hot-update')
    ) {
      networkErrors.push({
        url,
        status,
        method: response.request().method(),
      })
    }
  })

  return { consoleErrors, networkErrors }
}

/**
 * Verifica se não há warnings de hydration (Next.js App Router).
 */
export async function assertNoHydrationWarnings(page: Page): Promise<void> {
  const errors: string[] = []
  page.on('console', (msg) => {
    const text = msg.text()
    if (
      msg.type() === 'error' &&
      (text.includes('Hydration') || text.includes('hydration') || text.includes('did not match'))
    ) {
      errors.push(text)
    }
  })
  // Aguarda um tick para capturar mensagens síncronas de hydration
  await page.waitForTimeout(500)
  if (errors.length > 0) {
    throw new Error(`Hydration warnings encontrados:\n${errors.join('\n')}`)
  }
}

/**
 * Verifica se o middleware redirecionou para login com o parâmetro de redirect correto.
 */
export async function assertRedirectedToLogin(page: Page, expectedRedirect?: string): Promise<void> {
  const url = new URL(page.url())
  if (url.pathname !== '/login') {
    throw new Error(`Esperava redirect para /login, mas está em: ${page.url()}`)
  }
  if (expectedRedirect) {
    const redirect = url.searchParams.get('redirect')
    if (redirect !== expectedRedirect) {
      throw new Error(`Esperava redirect=${expectedRedirect}, mas recebeu redirect=${redirect}`)
    }
  }
}
