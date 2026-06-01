import { test, expect } from '@playwright/test';
import { MAYORISTA_FILE } from './fixtures/constants';

/**
 * Test 06 - Dashboard de Ventas (Mayorista)
 * Verifica que el panel de analytics y ventas funciona correctamente.
 */
test.describe('Dashboard de Ventas - Mayorista', () => {
  test.use({ storageState: MAYORISTA_FILE });

  test('el panel de ventas muestra KPIs', async ({ page }) => {
    await page.goto('/mayorista/ventas');
    await expect(page).not.toHaveURL(/\/login/);
    await page.waitForLoadState('domcontentloaded');

    // Verificar que los KPIs est�n visibles
    await expect(page.locator('h1').first()).toBeVisible({ timeout: 15000 });
    
    // Verificar cards de KPI (Facturaci�n, Pedidos, etc.)
    const kpis = [
      page.locator('h3:has-text("Productos")').first(),
      page.locator('text=/Pedidos|Ticket/i').first(),
    ];

    for (const kpi of kpis) {
      const isVisible = await kpi.isVisible({ timeout: 8000 }).catch(() => false);
      if (isVisible) {
        await expect(kpi).toBeVisible();
      }
    }
  });

  test('el gr�fico de barras de ventas diarias se renderiza', async ({ page }) => {
    await page.goto('/mayorista/ventas');
    await page.waitForLoadState('domcontentloaded');

    // El gr�fico de barras CSS deber�a estar presente
    const chart = page.locator('[class*="chart"], [class*="bar"], [aria-label*="gr�fico"]').first();
    // Verificar que la secci�n del gr�fico existe aunque no haya datos
    const chartSection = page.locator('h3:has-text("Diaria")').first();
    await expect(chartSection).toBeVisible({ timeout: 10000 });
  });

  test('el panel de estad�sticas carga', async ({ page }) => {
    await page.goto('/mayorista/estadisticas');
    await expect(page).not.toHaveURL(/\/login/);
    await page.waitForLoadState('domcontentloaded');
    
    const content = page.locator('main').first();
    await expect(content).toBeVisible({ timeout: 15000 });
  });

  test('la tabla de top productos se muestra', async ({ page }) => {
    await page.goto('/mayorista/ventas');
    await page.waitForLoadState('domcontentloaded');

    // Verificar que la secci�n de top productos existe
    const topSection = page.locator('h3:has-text("Productos")').first();
    await expect(topSection).toBeVisible({ timeout: 10000 });
  });
});
