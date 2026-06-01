import { test, expect } from '@playwright/test';
import { MAYORISTA_FILE } from './fixtures/constants';

/**
 * Test 02 - Gesti�n de Ofertas como Mayorista
 * Verifica dashboard, inventario y gesti�n de ofertas.
 */
test.describe('Gesti�n de Ofertas - Mayorista', () => {
  test.use({ storageState: MAYORISTA_FILE });

  test('el dashboard del mayorista carga correctamente', async ({ page }) => {
    await page.goto('/mayorista');
    // Verificar que se carg� el dashboard (no redirigi� a login)
    await expect(page).not.toHaveURL(/\/login/);
    await expect(page.locator('h1, [data-testid="dashboard-title"]').first()).toBeVisible({ timeout: 15000 });
  });

  test('el inventario del mayorista se muestra', async ({ page }) => {
    await page.goto('/mayorista/inventario');
    await expect(page).not.toHaveURL(/\/login/);
    
    // Esperar a que carguen los items (skeleton ? contenido real)
    await page.waitForLoadState('domcontentloaded');
    
    // La p�gina debe tener alg�n elemento de inventario o un mensaje de vac�o
    const hasItems = await page.locator('[id^="product-card-"], table tbody tr').first().isVisible({ timeout: 10000 }).catch(() => false);
    const hasEmpty = await page.locator('text=/sin coincidencias|vac�o|no hay/i').first().isVisible({ timeout: 3000 }).catch(() => false);
    
    expect(hasItems || hasEmpty).toBe(true);
  });

  test('la p�gina de ofertas del mayorista carga', async ({ page }) => {
    await page.goto('/mayorista/ofertas');
    await expect(page).not.toHaveURL(/\/login/);
    await page.waitForLoadState('domcontentloaded');
    
    // Debe mostrar ofertas o estado vac�o
    const content = page.locator('main, [role="main"]');
    await expect(content).toBeVisible({ timeout: 10000 });
  });

  test('el panel de ventas del mayorista muestra KPIs', async ({ page }) => {
    await page.goto('/mayorista/ventas');
    await expect(page).not.toHaveURL(/\/login/);
    await page.waitForLoadState('domcontentloaded');

    // Los KPIs deben estar visibles (evitamos palabras con tildes sensibles a codificaci�n)
    const kpiSection = page.locator('text=/Pedidos|Ticket/i').first();
    await expect(kpiSection).toBeVisible({ timeout: 15000 });
  });

  test('la p�gina de pedidos del mayorista carga', async ({ page }) => {
    await page.goto('/mayorista/pedidos');
    await expect(page).not.toHaveURL(/\/login/);
    await page.waitForLoadState('domcontentloaded');
    
    const content = page.locator('main, [role="main"]');
    await expect(content).toBeVisible({ timeout: 10000 });
  });
});
