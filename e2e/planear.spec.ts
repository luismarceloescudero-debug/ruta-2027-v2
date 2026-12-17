// Flujo de Planear como en la v1 (docs/specs/fase-6.md, criterio 3): finde largo → presupuesto → ranking → 3 opciones.
// El Worker y la IA están simulados: nada sale de la máquina. CAPTURAS=1 guarda capturas en test-results/capturas.
import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

const R = JSON.parse(readFileSync(new URL('../src/lib/planear/fixtures/recomendar-v1.json', import.meta.url), 'utf8'));
const caso = R.casos[0];
const captura = async (page: Page, nombre: string, info: { project: { name: string } }) => {
  if (process.env.CAPTURAS) await page.screenshot({ path: `test-results/capturas/${info.project.name}-${nombre}.png`, fullPage: true });
};

test('sin código: finde largo, presupuesto y ranking con los lugares guardados', async ({ page }, info) => {
  await page.route('**/api/**', r => r.fulfill({ status: 401, json: { code: 'sin_clave' } }));
  await page.addInitScript(
    ([places, geo]) => {
      if (sessionStorage.getItem('e2e')) return;
      sessionStorage.setItem('e2e', '1');
      localStorage.setItem('ruta2027', JSON.stringify(places));
      localStorage.setItem('ruta2027_geo', JSON.stringify(geo));
    },
    [R.places, caso.geo]
  );
  await page.goto('/planear');
  await page.getByRole('button', { name: /Malvinas/ }).click();
  await expect(page.getByText('vie 2/4 al dom 4/4: 2 noches')).toBeVisible();
  await page.getByRole('textbox', { name: 'Presupuesto' }).fill('1500000');
  await page.getByLabel('Salen desde').fill('Mendoza');
  await expect(page.getByRole('heading', { level: 3, name: /^1\. / })).toBeVisible();
  await expect(page.getByText('Para armar presupuestos creá tu código en Cuentas y activá la IA para ese código.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Ver 3 presupuestos' })).toBeDisabled();
  await captura(page, 'planear-ranking', info);
});

test('con IA (simulada): arma las 3 opciones, muestra Para tus fechas y guarda como viaje', async ({ page }, info) => {
  const bases = ['Uspallata, Mendoza', 'San Rafael, Mendoza', 'Merlo, San Luis', 'Potrerillos, Mendoza'];
  let n = 0;
  const guardados: string[] = [];
  await page.route('**/api/**', async r => {
    const u = new URL(r.request().url());
    if (u.pathname === '/api/estado') return r.fulfill({ json: { ia: true } });
    if (u.pathname === '/api/datos') return r.fulfill({ json: { docs: R.places } });
    if (u.pathname === '/api/web') return r.fulfill({ json: { resultados: [] } });
    if (u.pathname === '/api/ia') {
      const d = bases[n++ % bases.length];
      return r.fulfill({
        json: {
          result: {
            titulo: 'Escapada a ' + d, destino: d, fechas: 'Malvinas', resumen: 'Base tranquila y excursiones de día.', lugares: [R.places[0].id],
            costos: [{ concepto: 'Nafta', monto: 120000 }, { concepto: 'Alojamiento', monto: 260000 }, { concepto: 'Comidas', monto: 150000 }],
            total: 530000, moneda: 'ARS', entra: true, itinerario: 'Día 1: llegada.\nDía 2: excursión.',
            alojamientos: [{ rol: 'Base', nombre: 'Cabaña', localidad: d, noches: 2, precio_noche: 130000 }], reservas: ['Reservar la cabaña'],
            ahorro: 'Cocinar una noche.',
          },
        },
      });
    }
    if (r.request().method() === 'PUT') guardados.push(u.pathname);
    return r.fulfill({ json: { ok: true } });
  });
  await page.addInitScript(
    ([plan, geo]) => {
      if (sessionStorage.getItem('e2e')) return;
      sessionStorage.setItem('e2e', '1');
      localStorage.setItem('ruta2027_clave', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ');
      localStorage.setItem('ruta2027_geo', JSON.stringify(geo));
      localStorage.setItem('ruta2027_plan', JSON.stringify(plan));
    },
    [caso.plan, caso.geo]
  );
  await page.goto('/planear');
  const go = page.getByRole('button', { name: 'Ver 3 presupuestos' });
  await expect(go).toBeEnabled();
  await go.click();
  await expect(page.locator('.cmpsel b')).toHaveCount(3);
  await expect(page.getByRole('heading', { level: 2, name: /^Escapada a / })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Para tus fechas' })).toBeVisible();
  await captura(page, 'planear-opciones', info);
  await page.getByRole('tab', { name: /Confort/ }).click();
  await expect(page.getByRole('button', { name: 'Otra opción de confort' })).toBeVisible();
  await page.getByRole('button', { name: 'Guardar como viaje' }).click();
  await expect.poll(() => guardados.some(p => /^\/api\/datos\/t_/.test(p))).toBe(true);
});
