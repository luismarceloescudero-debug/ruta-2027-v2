// Fase 9 (docs/specs/fase-9.md, criterio 1): el ciclo de los datos entre pantallas, como en la v1.
// Lugares → copia en Cuentas → borrar el navegador → importar → el lugar vuelve. Modo local: nada va al Worker.
import { readFileSync } from 'node:fs';
import { expect, test } from './base';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', r => r.fulfill({ status: 401, json: { code: 'sin_clave' } }));
});

test('agregar, exportar la copia, borrar todo e importarla devuelve el lugar', async ({ page }) => {
  await page.goto('/lugares');
  await page.getByRole('button', { name: 'Agregar' }).click();
  const hoja = page.locator('#sheet');
  await hoja.getByLabel('Nombre').fill('Lago Escondido');
  await hoja.getByLabel('Localidad').fill('Ushuaia');
  await hoja.getByRole('button', { name: 'Agregar lugar' }).click();
  await expect(page.getByRole('button', { name: /Lago Escondido/ })).toBeVisible();

  await page
    .getByRole('navigation', { name: 'Secciones' })
    .getByRole('link', { name: 'Cuentas' })
    .click();
  const bajada = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Exportar' }).click();
  const archivo = await (await bajada).path();
  const copia = JSON.parse(readFileSync(archivo, 'utf8'));
  // mismo formato que la copia de la v1 (armarRespaldo): { app, v, fecha, docs }
  expect(copia).toMatchObject({
    app: 'ruta2027',
    v: 1,
    docs: [{ kind: 'place', nombre: 'Lago Escondido' }],
  });
  expect(typeof copia.fecha).toBe('string');
  await expect(page.getByText('Exportado: 1.')).toBeVisible();

  await page.evaluate(() => localStorage.clear());
  await page.goto('/lugares');
  await expect(page.getByText('Tu ruta está vacía')).toBeVisible();

  await page.goto('/cuentas');
  await page.getByLabel('Archivo de copia').setInputFiles(archivo);
  await expect(page.getByText('Importado: 1.')).toBeVisible();
  await page.goto('/lugares');
  const fila = page.getByRole('button', { name: /Lago Escondido/ });
  await expect(fila).toBeVisible();

  // al cerrar la ficha con Esc, el foco vuelve a la fila que la abrió (auditoría de accesibilidad)
  await fila.click();
  await expect(page.getByRole('dialog', { name: /Lago Escondido/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#sheet')).toBeHidden();
  await expect(fila).toBeFocused();
});
