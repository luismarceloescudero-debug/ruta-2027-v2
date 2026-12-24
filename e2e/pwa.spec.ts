// Fase 8 (docs/specs/fase-8.md): instalable, abre sin red y ninguna pantalla choca con la CSP.
import { expect, test, type Page } from '@playwright/test';

test.use({ serviceWorkers: 'allow' });

// Junta las violaciones de CSP que reporta la página (evento del navegador y aviso de consola).
async function vigilarCsp(page: Page) {
  const violaciones: string[] = [];
  page.on('console', m => {
    if (/Content Security Policy/i.test(m.text())) violaciones.push(m.text());
  });
  await page.addInitScript(() => {
    document.addEventListener('securitypolicyviolation', e =>
      console.error('Content Security Policy: ' + e.violatedDirective + ' ' + e.blockedURI)
    );
  });
  return violaciones;
}

test('se sirve con la CSP y ninguna pantalla la viola', async ({ page }) => {
  const violaciones = await vigilarCsp(page);
  await page.route('**/api/**', r => r.fulfill({ status: 401, json: { code: 'sin_clave' } }));
  const r = await page.goto('/lugares');
  const csp = r?.headers()['content-security-policy'] ?? '';
  expect(csp).toContain("script-src 'self' 'wasm-unsafe-eval'");
  expect(csp.split(';').find(d => d.trim().startsWith('script-src'))).not.toContain(
    'unsafe-inline'
  );
  expect(r?.headers()['x-content-type-options']).toBe('nosniff');
  for (const s of ['Planear', 'Viajes', 'Tips', 'Cuentas', 'Lugares']) {
    await page
      .getByRole('navigation', { name: 'Secciones' })
      .getByRole('link', { name: s })
      .click();
    await expect(page).toHaveURL(new RegExp('/' + s.toLowerCase()));
  }
  expect(violaciones).toEqual([]);
});

test('instalable: manifest e íconos responden', async ({ request }) => {
  const m = await request.get('/manifest.webmanifest');
  expect(m.ok()).toBe(true);
  const j = await m.json();
  for (const i of j.icons) expect((await request.get(i.src)).ok(), i.src).toBe(true);
  expect((await request.get('/sw.js')).ok()).toBe(true);
});

test('abre sin red después de la primera visita', async ({ page, context }) => {
  await page.goto('/lugares');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // Espera a que el service worker controle la página (clients.claim) y termine de guardar la portada.
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await expect
    .poll(() => page.evaluate(async () => !!(await caches.match('/'))), { timeout: 15000 })
    .toBe(true);

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('navigation', { name: 'Secciones' })).toBeVisible();
  await page.goto('/viajes');
  await expect(page.getByRole('navigation', { name: 'Secciones' })).toBeVisible();
  await expect(page).toHaveURL(/\/viajes/);
  await context.setOffline(false);
});
