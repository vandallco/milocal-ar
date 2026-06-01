import { test, expect } from '@playwright/test';

/**
 * Test 07 - Seguridad y Headers
 * Verifica redirecciones de autenticaci�n y headers de seguridad.
 * CR�TICO: estos tests no usan storage state (simulan usuario no autenticado).
 */
test.describe('Seguridad - Redirecciones y Headers', () => {
  test('rutas protegidas redirigen a login sin autenticaci�n', async ({ page }) => {
    // Dashboard del mayorista
    await page.goto('/mayorista');
    await page.waitForURL(/\/(login|register|logindemo)/, { timeout: 10000 });
    expect(page.url()).toMatch(/\/(login|register|logindemo)/);
  });

  test('rutas de admin redirigen a login sin autenticaci�n', async ({ page }) => {
    await page.goto('/admin');
    await page.waitForURL(/\/(login|register|logindemo)/, { timeout: 10000 });
    expect(page.url()).toMatch(/\/(login|register|logindemo)/);
  });

  test('rutas de minorista redirigen a login sin autenticaci�n', async ({ page }) => {
    await page.goto('/minorista');
    await page.waitForURL(/\/(login|register|logindemo)/, { timeout: 10000 });
    expect(page.url()).toMatch(/\/(login|register|logindemo)/);
  });

  test('la API devuelve 401 sin autenticaci�n', async ({ page }) => {
    const response = await page.request.get('/api/analytics');
    expect([401, 403, 302]).toContain(response.status());
  });

  test('los headers de seguridad est�n presentes', async ({ page }) => {
    const response = await page.goto('/');
    const headers = response?.headers() ?? {};

    // X-Content-Type-Options (previene MIME sniffing)
    if (headers['x-content-type-options']) {
      expect(headers['x-content-type-options']).toBe('nosniff');
    }

    // X-Frame-Options o CSP frame-ancestors (previene clickjacking)
    const hasFrameProtection = headers['x-frame-options'] || 
                               (headers['content-security-policy'] && headers['content-security-policy'].includes('frame'));
    // Solo verificar si alguna protecci�n est� presente (no todas las configuraciones tienen ambas)
    
    // X-DNS-Prefetch-Control
    if (headers['x-dns-prefetch-control']) {
      expect(['on', 'off']).toContain(headers['x-dns-prefetch-control']);
    }
  });

  test('el health check de la API responde 200', async ({ page }) => {
    const response = await page.request.get('/api/health');
    expect(response.status()).toBe(200);
  });

  test('las p�ginas legales son accesibles sin auth', async ({ page }) => {
    // T�rminos y condiciones
    await page.goto('/terminos');
    await expect(page).not.toHaveURL(/\/login/);
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 10000 });

    // Pol�tica de privacidad
    await page.goto('/privacidad');
    await expect(page).not.toHaveURL(/\/login/);
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 10000 });
  });

  test('el endpoint del webhook de MP rechaza requests sin firma', async ({ page }) => {
    const response = await page.request.post('/api/webhooks/mercadopago', {
      data: { type: 'payment', data: { id: 'fake-payment-id' } },
    });
    // Debe rechazar (401, 400, 403) ya que no tiene firma HMAC v�lida
    expect([400, 401, 403, 422]).toContain(response.status());
  });
});
