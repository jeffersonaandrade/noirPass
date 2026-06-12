import { Page, BrowserContext } from '@playwright/test'

// Credenciais demo para E2E — alinhadas a lib/demo.ts (login UI só com NEXT_PUBLIC_ENABLE_DEMO_LOGIN=true)
export const DEMO_CREDENTIALS = {
  client: { email: 'client@eventapp.com', password: 'client123', role: 'CLIENT' },
  producer: { email: 'producer@eventapp.com', password: 'producer123', role: 'PRODUCER' },
  admin: { email: 'admin@eventapp.com', password: 'admin123', role: 'ADMIN' },
} as const

export type DemoRole = keyof typeof DEMO_CREDENTIALS

/**
 * Login via UI — usar apenas em auth.spec.ts para testar o fluxo de login.
 * Para outros testes, use loginViaAPI.
 */
export async function loginViaUI(
  page: Page,
  email: string,
  password: string
): Promise<void> {
  await page.goto('/login')
  await page.fill('#email', email)
  await page.fill('#password', password)
  await page.click('button:has-text("Entrar")')
  // Aguarda redirect para a home
  await page.waitForURL('/', { timeout: 10_000 })
}

/**
 * Login via API — rápido e robusto, injeta token no cookie e localStorage.
 * Usar em todos os testes que precisam de sessão mas não testam o fluxo de login.
 */
export async function loginViaAPI(
  page: Page,
  context: BrowserContext,
  role: DemoRole = 'client'
): Promise<string> {
  const creds = DEMO_CREDENTIALS[role]

  // Primeiro garante que o page está em alguma URL da aplicação para poder set cookie
  if (!page.url().includes('localhost')) {
    await page.goto('/')
  }

  // Tenta até 2x para lidar com erros transientes de ECONNRESET
  let response
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      response = await page.request.post('/api/auth/login', {
        data: { email: creds.email, password: creds.password },
      })
      break
    } catch (err) {
      if (attempt === 2) throw err
      await new Promise((r) => setTimeout(r, 1000))
    }
  }

  if (!response!.ok()) {
    throw new Error(`loginViaAPI falhou: ${response!.status()} ${await response!.text()}`)
  }

  const body = await response!.json()
  const token: string = body.token

  // Seta cookie via context (lido pelo middleware Next.js)
  await context.addCookies([
    {
      name: 'token',
      value: token,
      domain: 'localhost',
      path: '/',
      httpOnly: false,
      secure: false,
      sameSite: 'Lax',
      expires: Math.floor(Date.now() / 1000) + 86400,
    },
  ])

  // Seta localStorage para o AuthContext do client
  await page.evaluate(
    ({ token, user }) => {
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))
    },
    { token, user: body.user }
  )

  return token
}

/**
 * Faz logout limpando cookie e localStorage.
 */
export async function logout(page: Page, context: BrowserContext): Promise<void> {
  await page.evaluate(() => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
  })
  await context.clearCookies()
}
