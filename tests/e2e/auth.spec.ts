import { test, expect } from '@playwright/test'
import { skipUnlessSupabase } from './helpers/env'
import { DEMO_CREDENTIALS } from './helpers/auth'

test.describe('Autenticação — UI', () => {
  test('formulário vazio foca no campo email (validação nativa HTML5)', async ({ page }) => {
    await page.goto('/login')
    await page.click('button:has-text("Entrar")')
    // Com validação nativa, o foco vai para o campo inválido
    const emailFocused = await page.evaluate(() => document.activeElement?.id === 'email')
    expect(emailFocused).toBe(true)
    // Permanece na página de login
    expect(page.url()).toContain('/login')
  })

  test('credenciais inválidas exibem erro e não redirecionam', async ({ page }) => {
    await page.goto('/login')
    await page.fill('#email', 'invalido@test.com')
    await page.fill('#password', 'senhaerrada')
    await page.click('button:has-text("Entrar")')

    // Aguarda loading terminar
    await page.waitForSelector('button:has-text("Entrar"):not([disabled])', { timeout: 10_000 })

    // Deve permanecer no login
    expect(page.url()).toContain('/login')

    // Deve mostrar mensagem de erro (texto qualquer no DOM indicando falha)
    const pageText = await page.textContent('body')
    const hasError =
      pageText?.toLowerCase().includes('inválid') ||
      pageText?.toLowerCase().includes('incorrect') ||
      pageText?.toLowerCase().includes('credenciais') ||
      pageText?.toLowerCase().includes('erro') ||
      pageText?.toLowerCase().includes('error')
    expect(hasError, 'Mensagem de erro não encontrada após login inválido').toBe(true)
  })

  test('login com credenciais de cliente válidas redireciona para home', async ({
    page,
    context,
  }) => {
    await skipUnlessSupabase(page.request)
    const creds = DEMO_CREDENTIALS.client

    await page.goto('/login')
    await page.fill('#email', creds.email)
    await page.fill('#password', creds.password)
    await page.click('button:has-text("Entrar")')

    await page.waitForURL('/', { timeout: 10_000 })
    expect(new URL(page.url()).pathname).toBe('/')

    // Cookie token setado
    const cookies = await context.cookies()
    const tokenCookie = cookies.find((c) => c.name === 'token')
    expect(tokenCookie, 'Cookie token não encontrado após login').toBeDefined()
    expect(tokenCookie?.value).toBeTruthy()

    // localStorage token setado
    const lsToken = await page.evaluate(() => localStorage.getItem('token'))
    expect(lsToken, 'localStorage token não encontrado').toBeTruthy()
  })

  test('sessão persiste após reload (F5)', async ({ page }) => {
    await skipUnlessSupabase(page.request)
    // Login via UI
    await page.goto('/login')
    await page.fill('#email', DEMO_CREDENTIALS.client.email)
    await page.fill('#password', DEMO_CREDENTIALS.client.password)
    await page.click('button:has-text("Entrar")')
    await page.waitForURL('/', { timeout: 10_000 })

    // Reload
    await page.reload({ waitUntil: 'domcontentloaded' })

    // Deve continuar na home (não redirecionar para login)
    expect(page.url()).not.toContain('/login')

    // Token ainda presente
    const lsToken = await page.evaluate(() => localStorage.getItem('token'))
    expect(lsToken).toBeTruthy()
  })

  test('logout limpa cookie e localStorage', async ({ page, context }) => {
    await skipUnlessSupabase(page.request)
    // Login via UI
    await page.goto('/login')
    await page.fill('#email', DEMO_CREDENTIALS.client.email)
    await page.fill('#password', DEMO_CREDENTIALS.client.password)
    await page.click('button:has-text("Entrar")')
    await page.waitForURL('/', { timeout: 10_000 })

    // Navega para /profile onde o botão "Sair da Conta" existe (ProfilePage.tsx)
    await page.goto('/profile', { waitUntil: 'domcontentloaded' })

    // O botão de logout está na aba "Configurações" da ProfilePage
    const configTab = page.getByRole('button', { name: 'Configurações' })
    await configTab.waitFor({ state: 'visible', timeout: 8_000 })
    await configTab.click()

    // Clica no botão de logout
    const sairBtn = page.getByRole('button', { name: 'Sair da Conta' })
    await sairBtn.waitFor({ state: 'visible', timeout: 3_000 })
    await sairBtn.click()

    // Aguarda o localStorage ser limpo pelo handler de logout
    await page.waitForFunction(() => localStorage.getItem('token') === null, { timeout: 5_000 })

    // Verifica limpeza do token no localStorage
    const lsToken = await page.evaluate(() => localStorage.getItem('token'))
    expect(lsToken).toBeNull()

    // Verifica que cookie foi removido
    const tokenCookies = (await context.cookies()).filter((c) => c.name === 'token')
    expect(tokenCookies).toHaveLength(0)
  })
})
