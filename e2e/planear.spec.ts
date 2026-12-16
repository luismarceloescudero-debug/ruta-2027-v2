import { test, expect } from '@playwright/test';

test.describe('Planear', () => {
  test('Completar formulario básico habilita botón', async ({ page }) => {
    await page.goto('/');
    await page.fill('input[placeholder="Ej: 800000"]', '500000');
    await page.fill('input[placeholder="Ej: Mendoza"]', 'Mendoza');
    await page.click('button:has-text("Ver 3 presupuestos")');
    // botón debería estar habilitado (no disabled)
    await expect(page.locator('button:has-text("Ver 3 presupuestos")')).not.toBeDisabled();
  });

  test('Calendar selecciona rango', async ({ page }) => {
    await page.goto('/');
    // click día 10 y día 15 del mes actual
    await page.click('button[aria-label*="10 de"]');
    await page.click('button[aria-label*="15 de"]');
    await expect(page.locator('text=10 de')).toBeVisible();
  });
});
