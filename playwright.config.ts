import { defineConfig, devices } from '@playwright/test'

// Testes de tela: rodam no app já compilado (npm run build), servido pelo vite preview.
export default defineConfig({
  testDir: 'e2e',
  timeout: 30_000, fullyParallel: true,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['list']] : 'list',
  use: { actionTimeout: 6_000, launchOptions: { executablePath: process.env.CHROMIUM || undefined }, baseURL: 'http://localhost:4173', trace: 'off', locale: 'pt-BR', timezoneId: 'America/Sao_Paulo' },
  projects: [
    { name: 'pc', use: { ...devices['Desktop Chrome'], viewport: { width: 1366, height: 800 } } },
    { name: 'celular', use: { ...devices['Pixel 7'] } },
  ],
  webServer: { command: 'npx vite preview --port 4173 --strictPort', url: 'http://localhost:4173', reuseExistingServer: !process.env.CI },
})
