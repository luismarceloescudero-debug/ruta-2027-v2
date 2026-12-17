// Flujo de Viajes como en la v1 (docs/specs/fase-7.md, criterio 5): crear un viaje, marcar una reserva, cargar un gasto
// y bajar GPX e ICS. Sin red real: el Worker se simula y OSRM, Nominatim y los mosaicos de OpenStreetMap se cortan.
// CAPTURAS=1 guarda capturas en test-results/capturas.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const R = JSON.parse(readFileSync(new URL('../src/lib/viajes/fixtures/ruta-v1.json', import.meta.url), 'utf8'));
const ej = R.casos[0].resultado;
const LUGARES = [
  { id: 'a', kind: 'place', nombre: 'Lago Traful', tipo: 'naturaleza', region: 'Patagonia', provincia: 'Neuquén' },
  { id: 'b', kind: 'place', nombre: 'Bodega del valle', tipo: 'experiencia', region: 'Cuyo', provincia: 'Mendoza' },
];
const VIAJE = {
  id: 't_1', kind: 'trip', nombre: 'Traful por Chile', desde: '2027-02-12', hasta: '2027-02-16', salida: 'Mendoza', ruta: ej.ruta, rutaInfo: ej.rutaInfo,
  alojamientos: ej.alojamientos, total: 'ARS 1.084.415', checklist: [{ t: 'Reservar cabaña', ok: false }, { t: 'Seguro del auto para Chile', ok: true }], lugares: ['a'],
  precios: [{ f: '2027-01-02', total: 1084415, cur: 'ARS', nota: 'estimado al guardar' }], notaRuta: ej.notaRuta,
};
const captura = async (page: Page, nombre: string, info: { project: { name: string } }) => {
  if (process.env.CAPTURAS) await page.screenshot({ path: `test-results/capturas/${info.project.name}-${nombre}.png`, fullPage: true });
};
async function preparar(page: Page, docs: unknown[]) {
  await page.route('**/api/**', r => r.fulfill({ status: 401, json: { code: 'sin_clave' } }));
  await page.route('**/datos/**', r => r.fulfill({ json: { e: [] } }));
  await page.route(/(openstreetmap\.org|project-osrm\.org|maps\.google\.com)/, r => r.abort());
  await page.addInitScript(docs => {
    if (sessionStorage.getItem('e2e')) return;
    sessionStorage.setItem('e2e', '1');
    localStorage.setItem('ruta2027', JSON.stringify(docs));
  }, docs);
}

test('crear un viaje desde cero', async ({ page }, info) => {
  await preparar(page, LUGARES);
  await page.goto('/viajes');
  await expect(page.getByText('Ningún viaje armado')).toBeVisible();
  await page.getByRole('button', { name: 'Nuevo viaje' }).click();
  await page.getByLabel('Nombre del viaje').fill('Semana Santa');
  await page.getByLabel('Desde', { exact: true }).fill('2027-03-24');
  await page.getByLabel('Hasta', { exact: true }).fill('2027-03-28');
  await page.getByRole('checkbox', { name: /Lago Traful/ }).check();
  await page.getByRole('button', { name: 'Crear viaje' }).click();
  await expect(page.getByRole('heading', { level: 2, name: 'Semana Santa' })).toBeVisible();
  await page.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.getByRole('button', { name: /Semana Santa/ })).toContainText('24/3/2027 al 28/3/2027');
  await captura(page, 'viajes-lista', info);
});

test('ficha: reserva, gasto, mapa, GPX e ICS', async ({ page }, info) => {
  await preparar(page, [...LUGARES, VIAJE]);
  await page.goto('/viajes');
  await page.getByRole('button', { name: /Traful por Chile/ }).click();
  const hoja = page.getByRole('dialog');
  await expect(hoja.getByText('Dónde dormir')).toBeVisible();
  await expect(hoja.getByRole('region', { name: 'Mapa de la ruta de ida y vuelta' })).toBeVisible(); // Leaflet de /vendor/
  await expect(hoja.getByRole('link', { name: 'Iniciar viaje' })).toHaveAttribute('href', /^https:\/\/www\.google\.com\/maps\/dir\//);
  await captura(page, 'viajes-ficha', info);
  await hoja.getByRole('checkbox', { name: 'Reservar cabaña' }).check();
  await hoja.getByLabel('Monto').fill('52.000');
  await hoja.getByLabel('Litros').fill('24,3');
  await hoja.getByRole('button', { name: 'Agregar gasto' }).click();
  await expect(hoja.getByText(/Total gastado: ARS 52\.000/)).toBeVisible();
  const [gpx] = await Promise.all([page.waitForEvent('download'), hoja.getByRole('button', { name: 'Descargar GPX' }).click()]);
  expect(gpx.suggestedFilename()).toBe('traful-por-chile.gpx');
  const [ics] = await Promise.all([page.waitForEvent('download'), hoja.getByRole('button', { name: 'Descargar .ics' }).click()]);
  expect(ics.suggestedFilename()).toBe('traful-por-chile.ics');
  const txt = readFileSync(await ics.path(), 'utf8');
  expect(txt).toMatch(/^BEGIN:VCALENDAR\r\n[\s\S]*DTSTART;VALUE=DATE:20270212[\s\S]*END:VCALENDAR\r\n$/);
  expect(readFileSync(await gpx.path(), 'utf8')).toMatch(/<gpx[\s\S]*<\/gpx>/);
  await captura(page, 'viajes-gastos', info);
  await hoja.getByRole('button', { name: 'Cerrar' }).click();
  await expect(page.getByRole('button', { name: /Traful por Chile/ })).toContainText('Reservas: 2 de 2 hechas');
});
