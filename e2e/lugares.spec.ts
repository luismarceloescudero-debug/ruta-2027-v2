import { test, expect } from '@playwright/test';

test.describe('Lugares CRUD', () => {
  test('Abrir ficha nuevo lugar', async ({ page }) => {
    await page.goto('/lugares');
    await page.click("button:has-text('Agregar')");
    await expect(page.locator('text=Agregar a tu ruta')).toBeVisible();
    await page.click("button:has-text('✍️ A mano')");
    await expect(page.locator("input[placeholder='Nombre del lugar']")).toBeVisible();
  });

  test('Crear lugar a mano', async ({ page }) => {
    await page.goto('/lugares');
    await page.click("button:has-text('Agregar')");
    await page.click("button:has-text('✍️ A mano')");
    await page.fill('input[placeholder="Nombre del lugar"]', 'Test E2E');
    await page.fill('input[placeholder="Localidad"]', 'Test City');
    await page.fill('input[placeholder="Provincia"]', 'Test Prov');
    await page.click('button:has-text("Guardar")');
    await expect(page.locator('text=Test E2E')).toBeVisible();
  });
});
