import { test as setup, expect } from '@playwright/test';
import path from 'path';

/**
 * Auth Setup - Playwright Fase 13
 * Genera 3 storage states de sesi�n para los tests E2E.
 * Usa credenciales del seed de demo (demo123 como contrase�a).
 * El setup se corre UNA VEZ antes de todos los tests de cada proyecto.
 */

import { ADMIN_FILE, MAYORISTA_FILE, MINORISTA_FILE } from './constants';

setup('autenticar como admin', async ({ page }) => {
  await page.goto('/logindemo');
  
  const demoBtn = page.locator('text=Administrador de Plataforma').or(page.locator('[data-role="ADMIN"]')).first();
  if (await demoBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
    // Registrar la interceptaci�n antes del click
    await page.route('**/api/auth/callback/credentials', async route => {
      const request = route.request();
      console.log('[Playwright Debug Admin Request] PostData:', request.postData());
      await route.continue();
    });

    // Esperar la respuesta HTTP del inicio de sesi�n antes de que se complete el click
    const [response] = await Promise.all([
      page.waitForResponse(resp => resp.url().includes('/api/auth/callback/credentials'), { timeout: 20000 }),
      demoBtn.click({ force: true })
    ]);
    console.log('[Playwright Debug Admin] Status:', response.status());
    try {
      console.log('[Playwright Debug Admin] Body:', await response.text());
    } catch (e) {
      console.log('[Playwright Debug Admin] Body could not be read:', e);
    }
    
    // Dar un breve margen para que el navegador asiente las cookies de sesi�n
    await page.waitForTimeout(1500);
    await page.goto('/admin');
  } else {
    // Fallback login manual
    await page.goto('/login');
    await expect(page.locator('form')).toBeVisible({ timeout: 15000 });
    await page.fill('[name="email"], input[type="email"]', 'demo-admin-0001@milocal.ar');
    await page.fill('[name="password"], input[type="password"]', 'demo123');
    await page.click('button[type="submit"]');
  }

  // Esperar redirecci�n post-login a admin
  await page.waitForURL(/\/admin/, { timeout: 20000 });
  await page.context().storageState({ path: ADMIN_FILE });
  console.log('? Admin auth storage state guardado');
});

setup('autenticar como mayorista', async ({ page }) => {
  await page.goto('/logindemo');
  
  // La app tiene un /logindemo con acceso r�pido por roles
  const mayoristaBtn = page.locator('text=Distribuidor Mayorista').first();
  if (await mayoristaBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
    // Registrar la interceptaci�n antes del click
    await page.route('**/api/auth/callback/credentials', async route => {
      const request = route.request();
      console.log('[Playwright Debug Mayorista Request] PostData:', request.postData());
      await route.continue();
    });

    const [response] = await Promise.all([
      page.waitForResponse(resp => resp.url().includes('/api/auth/callback/credentials'), { timeout: 20000 }),
      mayoristaBtn.click({ force: true })
    ]);
    console.log('[Playwright Debug Mayorista] Status:', response.status());
    try {
      console.log('[Playwright Debug Mayorista] Body:', await response.text());
    } catch (e) {
      console.log('[Playwright Debug Mayorista] Body could not be read:', e);
    }
    
    await page.waitForTimeout(1500);
    await page.goto('/mayorista');
  } else {
    // Fallback: login manual con credenciales del seed
    await page.goto('/login');
    await page.fill('[name="email"], input[type="email"]', 'may_001@milocal.ar');
    await page.fill('[name="password"], input[type="password"]', 'demo123');
    await page.click('button[type="submit"]');
  }

  await page.waitForURL(/\/mayorista/, { timeout: 20000 });
  await page.context().storageState({ path: MAYORISTA_FILE });
  console.log('? Mayorista auth storage state guardado');
});

setup('autenticar como minorista', async ({ page }) => {
  await page.goto('/logindemo');

  const minoristaBtn = page.locator('text=Comercio Minorista').first();
  if (await minoristaBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
    // Registrar la interceptaci�n antes del click
    await page.route('**/api/auth/callback/credentials', async route => {
      const request = route.request();
      console.log('[Playwright Debug Minorista Request] PostData:', request.postData());
      await route.continue();
    });

    const [response] = await Promise.all([
      page.waitForResponse(resp => resp.url().includes('/api/auth/callback/credentials'), { timeout: 20000 }),
      minoristaBtn.click({ force: true })
    ]);
    console.log('[Playwright Debug Minorista] Status:', response.status());
    try {
      console.log('[Playwright Debug Minorista] Body:', await response.text());
    } catch (e) {
      console.log('[Playwright Debug Minorista] Body could not be read:', e);
    }
    
    await page.waitForTimeout(1500);
    await page.goto('/minorista');
  } else {
    await page.goto('/login');
    await page.fill('[name="email"], input[type="email"]', 'min_001@milocal.ar');
    await page.fill('[name="password"], input[type="password"]', 'demo123');
    await page.click('button[type="submit"]');
  }

  await page.waitForURL(/\/minorista/, { timeout: 20000 });
  await page.context().storageState({ path: MINORISTA_FILE });
  console.log('? Minorista auth storage state guardado');
});
