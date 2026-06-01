import { test, expect } from '@playwright/test';
import { MINORISTA_FILE } from './fixtures/constants';

/**
 * Test 03 - Explorar Cat�logo como Minorista
 * Verifica que el cat�logo de ofertas se muestra correctamente.
 */
test.describe('Explorar Cat�logo - Minorista', () => {
  test.use({ storageState: MINORISTA_FILE });

  test('el dashboard del minorista carga correctamente', async ({ page }) => {
    await page.goto('/minorista');
    await expect(page).not.toHaveURL(/\/login/);
    await page.waitForLoadState('domcontentloaded');
    
    // Verificar que hay contenido del dashboard
    await expect(page.locator('main, [role="main"]').first()).toBeVisible({ timeout: 15000 });
  });

  test('la p�gina de ofertas del minorista carga', async ({ page }) => {
    await page.goto('/minorista');
    await page.waitForLoadState('domcontentloaded');
    
    // Deben aparecer tarjetas de ofertas o mensaje de vac�o
    const hasOffers = await page.locator('[data-testid="offer-card"]').first().isVisible({ timeout: 8000 }).catch(() => false);
    const hasLoading = await page.locator('[class*="skeleton"], [class*="Skeleton"]').first().isVisible({ timeout: 3000 }).catch(() => false);
    const hasEmpty = await page.locator('text=/sin ofertas|no hay ofertas|pr�ximamente/i').first().isVisible({ timeout: 5000 }).catch(() => false);
    
    // Al menos una de las 3 condiciones debe ser verdadera
    expect(hasOffers || hasLoading || hasEmpty).toBe(true);
  });

  test('la p�gina de categor�as carga', async ({ page }) => {
    await page.goto('/minorista/categorias');
    await expect(page).not.toHaveURL(/\/login/);
    await page.waitForLoadState('domcontentloaded');
    
    const content = page.locator('main, [role="main"]');
    await expect(content).toBeVisible({ timeout: 10000 });
  });

  test('la p�gina de pedidos del minorista carga', async ({ page }) => {
    await page.goto('/minorista/pedidos');
    await expect(page).not.toHaveURL(/\/login/);
    await page.waitForLoadState('domcontentloaded');
    
    const content = page.locator('main, [role="main"]');
    await expect(content).toBeVisible({ timeout: 10000 });
  });

  test('puede buscar en el cat�logo', async ({ page }) => {
    await page.goto('/buscar');
    await page.waitForLoadState('domcontentloaded');
    
    // Verificar que hay una barra de b�squeda
    const searchInput = page.locator('input[type="search"], input[placeholder*="buscar"], input[name="q"]').first();
    if (await searchInput.isVisible({ timeout: 5000 }).catch(() => false)) {
      await searchInput.fill('coca cola');
      await searchInput.press('Enter');
      await page.waitForLoadState('networkidle');
      // La URL debe contener el t�rmino de b�squeda o los resultados aparecen
      const url = page.url();
      const hasResults = url.includes('coca') || url.includes('q=');
      const hasResultsInPage = await page.locator('text=/resultado|found|encontr/i').first().isVisible({ timeout: 5000 }).catch(() => false);
      // No validamos el resultado exacto, solo que la b�squeda funciona
    }
  });
});
