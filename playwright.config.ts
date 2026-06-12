import { defineConfig, devices } from '@playwright/test'
import dotenv from 'dotenv'
import path from 'path'

// Carrega .env.test se existir (não obrigatório — copie .env.test.example para criar)
dotenv.config({ path: path.resolve(__dirname, '.env.test'), override: false })

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 1,
  workers: process.env.CI ? 1 : 3,
  reporter: [['html', { outputFolder: 'playwright-report', open: 'never' }], ['list']],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 5'] },
    },
  ],
  // Iniciar servidor local automaticamente se não estiver rodando.
  // Respeita a porta de E2E_BASE_URL (útil quando a 3000 está ocupada por outro app).
  webServer: {
    command: `npx next start -p ${new URL(process.env.E2E_BASE_URL ?? 'http://localhost:3000').port || '3000'}`,
    url: process.env.E2E_BASE_URL ?? 'http://localhost:3000',
    reuseExistingServer: true,
    timeout: 120_000,
  },
})
