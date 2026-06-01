import { defineConfig, devices } from '@playwright/test';

/**
 * Configuraci�n de Playwright E2E - MiLocal.ar
 * Fase 13: Testing Automatizado
 */
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  // En CI, falla si hay test.only accidentales
  forbidOnly: !!process.env.CI,
  // En CI, reintentar tests fallidos hasta 2 veces
  retries: process.env.CI ? 2 : 0,
  // En CI, 1 worker para evitar race conditions con DB; localmente, ilimitado
  workers: process.env.CI ? 1 : undefined,
  reporter: process.env.CI ? [['html'], ['github']] : 'html',
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:3000',
    // Capturar trace en el primer reintento (�til para debugging en CI)
    trace: 'on-first-retry',
    // Screenshot en cada test fallido
    screenshot: 'only-on-failure',
    // Video en primer reintento
    video: 'on-first-retry',
  },
  projects: [
    // Setup de autenticaci�n (se corre primero, genera storage states)
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
    },
    // Chrome desktop - dependiente del setup de auth
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
      dependencies: ['setup'],
    },
    // Mobile Chrome - dependiente del setup de auth
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
      dependencies: ['setup'],
    },
  ],
  // Levantar el servidor de desarrollo autom�ticamente si no est� corriendo
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 120000,
  },
});
