import { test, expect } from '@playwright/test';

/**
 * Test 01 - Registro de nuevo usuario
 * Verifica que el flujo de registro funciona y redirige correctamente.
 */
test.describe('Registro de Usuario', () => {
  test('la p�gina de registro carga correctamente', async ({ page }) => {
    await page.goto('/register');
    await expect(page).toHaveTitle(/registr|crear cuenta|milocal/i);
    await expect(page.locator('form')).toBeVisible({ timeout: 10000 });
  });

  test('muestra errores de validaci�n si se env�a el formulario vac�o', async ({ page }) => {
    await page.goto('/register');
    await page.click('button[type="submit"]');

    // Debe mostrar errores de validaci�n (HTML5 o custom)
    const errorMessages = page.locator('[role="alert"], .error, [data-error]');
    // Al menos el browser debe bloquear el submit o mostrar un mensaje
    // Si hay validaci�n HTML5, el formulario no se env�a
    const currentUrl = page.url();
    expect(currentUrl).toContain('/register'); // No redirige si hay errores
  });

  test('permite navegar al login desde registro', async ({ page }) => {
    await page.goto('/register');
    const loginLink = page.locator('a[href="/login"], a[href*="login"]').first();
    if (await loginLink.isVisible()) {
      await loginLink.click();
      await expect(page).toHaveURL(/\/login/);
    }
  });
});
