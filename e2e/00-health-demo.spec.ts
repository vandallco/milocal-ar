import { test, expect } from '@playwright/test';

/**
 * Test de Salud y P�gina de Demo
 * Migrado desde la suite de pruebas obsoleta para mantener cobertura en CI.
 */
test.describe('Salud del Sistema y Demo de Acceso', () => {
  
  test('el endpoint de salud de la API responde con 200 y estado correcto', async ({ request }) => {
    const res = await request.get('/api/health');
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(['ok', 'UP']).toContain(body.status);
  });

  test('la p�gina de login demo carga y muestra los roles correspondientes', async ({ page }) => {
    await page.goto('/logindemo');
    await expect(page.locator('h1')).toContainText('Portal de Acceso');
    await expect(page.locator('text=Plataforma').first()).toBeVisible();
    await expect(page.locator('text=Industrial').first()).toBeVisible();
    await expect(page.locator('text=Mayorista').first()).toBeVisible();
    await expect(page.locator('text=Minorista').first()).toBeVisible();
  });
  
});
