import { test, expect } from '@playwright/test';

test.describe('Smoke tests', () => {
  test('Home carga y muestra hero', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Ruta 2027');
    await expect(page.locator('text=Armá tu escapada')).toBeVisible();
  });

  test('Tabs navegan', async ({ page }) => {
    await page.goto('/');
    await page.click('nav >> text=Lugares');
    await expect(page).toHaveURL(/\/lugares/);
    await page.click('nav >> text=Viajes');
    await expect(page).toHaveURL(/\/viajes/);
    await page.click('nav >> text=Tips');
    await expect(page).toHaveURL(/\/tips/);
    await page.click('nav >> text=Cuentas');
    await expect(page).toHaveURL(/\/cuentas/);
  });

  test('Theme toggle cambia data-theme', async ({ page }) => {
    await page.goto('/');
    const html = page.locator('html');
    await expect(html).not.toHaveAttribute('data-theme', 'dark');
    await page.click("button[aria-label*='Tema']");
    await expect(html).toHaveAttribute('data-theme', 'dark');
  });
});
