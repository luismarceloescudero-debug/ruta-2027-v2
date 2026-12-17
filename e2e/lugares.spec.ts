// Flujos de Lugares y Tips como en la v1 (docs/specs/fase-5.md, criterio 3). Modo local: nada va al Worker.
import { expect, test } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', r => r.fulfill({ status: 401, json: { code: 'sin_clave' } }));
});

test('agregar a mano, buscar, abrir ficha, editar y eliminar', async ({ page }) => {
  await page.goto('/lugares');
  await expect(page.getByText('Tu ruta está vacía')).toBeVisible();

  await page.getByRole('button', { name: 'Agregar' }).click();
  const hoja = page.locator('#sheet');
  await hoja.getByLabel('Nombre').fill('Cabaña del Lago');
  await hoja.getByLabel('Localidad').fill('Villa Traful');
  await hoja.getByLabel('Región').selectOption('Patagonia');
  await hoja.getByRole('button', { name: 'Agregar lugar' }).click();
  await expect(hoja).toBeHidden();

  await expect(page.getByRole('heading', { level: 2, name: 'Patagonia' })).toBeVisible();
  await page.getByRole('searchbox').fill('traful');
  const fila = page.getByRole('button', { name: /Cabaña del Lago/ });
  await expect(fila).toBeVisible();

  await fila.click();
  await expect(hoja.getByRole('link', { name: 'Abrir en Google Maps' })).toHaveAttribute(
    'href',
    /^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Caba%C3%B1a%20del%20Lago%2C%20Villa%20Traful/
  );
  await hoja.getByRole('button', { name: 'Editar' }).click();
  await hoja.getByLabel('Nombre').fill('Cabaña del Lago Traful');
  await hoja.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByRole('button', { name: /Cabaña del Lago Traful/ })).toBeVisible();

  // los datos sobreviven a recargar (localStorage «ruta2027», como la v1)
  await page.reload();
  await page.getByRole('button', { name: /Cabaña del Lago Traful/ }).click();
  await hoja.getByRole('button', { name: 'Editar' }).click();
  await hoja.getByRole('button', { name: 'Eliminar' }).click();
  await hoja.getByRole('button', { name: 'Tocá de nuevo para eliminar' }).click();
  await expect(page.getByText('Tu ruta está vacía')).toBeVisible();
});

test('un tip va a Tips y no a Lugares', async ({ page }) => {
  await page.goto('/tips');
  await expect(page.getByText('Sin tips todavía')).toBeVisible();
  await page.getByRole('button', { name: 'Agregar' }).click();
  const hoja = page.locator('#sheet');
  await hoja.getByLabel('Nombre').fill('Truco de millas');
  await hoja.getByLabel('Tipo').selectOption('tip');
  await hoja.getByRole('button', { name: 'Agregar lugar' }).click();
  await expect(page.getByRole('button', { name: /Truco de millas/ })).toBeVisible();
  await page.getByRole('link', { name: 'Lugares' }).click();
  await expect(page.getByText('Tu ruta está vacía')).toBeVisible();
});
