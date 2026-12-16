// Portado de ruta-2027/tests/js/nucleo.test.js y apifetch.test.js (v1 c960582): oráculo, mismos asserts.
import assert from 'node:assert/strict';
import { afterEach, test, vi } from 'vitest';
import { safeUrl } from '../seguridad';
import { respaldoIgnorados, respaldoValidar } from '../respaldo';
import { apiFetch, nuevaClave } from '../api';

afterEach(() => vi.unstubAllGlobals());

test('safeUrl acepta https y completa el esquema', () => {
  assert.equal(safeUrl('https://www.instagram.com/reel/abc/'), 'https://www.instagram.com/reel/abc/');
  assert.equal(safeUrl('instagram.com/reel/abc'), 'https://instagram.com/reel/abc');
  assert.equal(safeUrl('  https://maps.google.com/?q=Uspallata '), 'https://maps.google.com/?q=Uspallata');
});

test('safeUrl bloquea esquemas peligrosos y basura', () => {
  for (const v of ['javascript:alert(1)', 'JavaScript:alert(1)', ' javascript:alert(1)', 'data:text/html,<b>x</b>',
    'http://inseguro.com', 'vbscript:x', 'file:///etc/passwd', '', null, undefined, 'nada', 'https://localhost/x']) {
    assert.equal(safeUrl(v), '', String(v));
  }
});

test('respaldoValidar acepta el formato exportado y limpia links', () => {
  const out = respaldoValidar({ app: 'ruta2027', v: 1, docs: [
    { kind: 'place', id: 'p_1', nombre: 'Uspallata', link: 'javascript:alert(1)' },
    { kind: 'trip', id: 't_1', nombre: 'Finde largo' },
    { kind: 'geo', id: 'geo_cache', map: {} },
    { kind: 'place', id: '../x', nombre: 'Ruta rara' },
    { kind: 'place', nombre: 'Sin id' },
    null,
  ] });
  assert.equal(out.length, 2);
  assert.equal(out[0].link, '');
  assert.equal(out[1].kind, 'trip');
});

test('respaldoValidar acepta un arreglo suelto y rechaza otra cosa', () => {
  assert.equal(respaldoValidar([{ kind: 'place', id: 'p_2', link: 'instagram.com/reel/z' }])[0].link, 'https://instagram.com/reel/z');
  assert.throws(() => respaldoValidar({ hola: 1 }));
  assert.throws(() => respaldoValidar(null));
});

test('nuevaClave da 26 caracteres base32 distintos cada vez', () => {
  const a = nuevaClave(), b = nuevaClave();
  assert.match(a, /^[A-Z2-7]{26}$/);
  assert.notEqual(a, b);
});

test('respaldoIgnorados cuenta lo descartado sin contar el geo', () => {
  const o = { docs: [{ kind: 'place', id: 'p_1' }, { kind: 'place', id: 'a/b' }, { kind: 'geo', id: 'geo_cache' }, null] };
  assert.equal(respaldoIgnorados(o, respaldoValidar(o)), 2);
  assert.equal(respaldoIgnorados([{ kind: 'trip', id: 't_1' }], respaldoValidar([{ kind: 'trip', id: 't_1' }])), 0);
});

test('apiFetch anda en navegadores sin AbortSignal.timeout (iOS 15, WebView viejo)', async () => {
  vi.stubGlobal('AbortSignal', {});
  vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => ({ docs: [] }) }));
  assert.deepEqual(await apiFetch('GET', '/api/datos', undefined, 'AAAAAAAAAAAAAAAAAAAAAAAAAA'), { docs: [] });
});

test('apiFetch: un 200 que no es JSON (portal cautivo) es error de red, no un guardado exitoso', async () => {
  vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => { throw new SyntaxError('html'); } }));
  await assert.rejects(apiFetch('PUT', '/api/datos/x', { id: 'x' }, 'AAAAAAAAAAAAAAAAAAAAAAAAAA'), (e: { code: string }) => e.code === 'network');
});
