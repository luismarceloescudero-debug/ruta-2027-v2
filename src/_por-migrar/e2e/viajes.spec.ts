import { test, expect } from '@playwright/test';

test.describe('Viajes CRUD', () => {
  test('Crear viaje nuevo', async ({ page }) => {
    await page.goto('/viajes');
    await page.click("button:has-text('Nuevo viaje')");
    await expect(page.locator('text=Nuevo viaje')).toBeVisible();
    await page.fill('input[placeholder="Nombre del viaje"]', 'Viaje E2E');
    await page.fill('input[type="date"]:first-of-type', '2027-03-15');
    await page.fill('input[type="date"]:last-of-type', '2027-03-20');
    await page.fill('input[placeholder="Salen desde"]', 'Mendoza');
    await page.click('button:has-text("Guardar")');
    await expect(page.locator('text=Viaje E2E')).toBeVisible();
  });
});
