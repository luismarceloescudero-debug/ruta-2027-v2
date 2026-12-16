import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch, CLAVE_K } from './api';
import { abrirDatos } from './datos';
import { workerFalso } from '../test/workerFalso';

const CLAVE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const lugar = { id: 'p_1', kind: 'place', nombre: 'Uspallata', cuenta: 'viajera' };
const viaje = { id: 't_1', kind: 'trip', nombre: 'Finde largo' };
let w: ReturnType<typeof workerFalso>;

beforeEach(() => {
  localStorage.clear();
  w = workerFalso();
  vi.stubGlobal('fetch', vi.fn(w.fetch));
});
afterEach(() => vi.unstubAllGlobals());

describe('apiFetch contra el Worker (simulado)', () => {
  it('sin clave, /api/datos da 401 sin_clave', async () => {
    await expect(apiFetch('GET', '/api/datos')).rejects.toEqual({ code: 'sin_clave' });
  });

  it('con clave guarda, lee y borra', async () => {
    await apiFetch('PUT', '/api/datos/p_1', lugar, CLAVE);
    expect(await apiFetch('GET', '/api/datos', undefined, CLAVE)).toEqual({ docs: [lugar] });
    await apiFetch('DELETE', '/api/datos/p_1', undefined, CLAVE);
    expect(await apiFetch('GET', '/api/datos', undefined, CLAVE)).toEqual({ docs: [] });
  });

  it('un id que no coincide con el documento da invalido', async () => {
    await expect(apiFetch('PUT', '/api/datos/otro', lugar, CLAVE)).rejects.toEqual({
      code: 'invalido',
    });
  });

  it('manda el código solo en el header, con x-r27 y JSON', async () => {
    await apiFetch('PUT', '/api/datos/p_1', lugar, CLAVE);
    const p = w.pedidos[0];
    expect(p.headers.authorization).toBe('Clave ' + CLAVE);
    expect(p.headers['x-r27']).toBe('1');
    expect(p.headers['content-type']).toBe('application/json');
    expect(p.ruta).not.toContain(CLAVE);
  });

  it('sin red, el error es network (como la v1)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => {
        throw new TypeError('Failed to fetch');
      })
    );
    await expect(apiFetch('GET', '/api/datos', undefined, CLAVE)).rejects.toEqual({
      code: 'network',
    });
  });

  it('usa el código guardado en ruta2027_clave si no se pasa uno', async () => {
    localStorage.setItem(CLAVE_K, CLAVE);
    await apiFetch('PUT', '/api/datos/t_1', viaje);
    expect(await apiFetch('GET', '/api/datos')).toEqual({ docs: [viaje] });
  });
});

describe('abrirDatos: dónde se guarda (almacén de la v1)', () => {
  it('sin código, guarda en este navegador con la clave ruta2027 (lugares antes que viajes)', async () => {
    const vistos: unknown[][] = [];
    const d = abrirDatos(localStorage, docs => vistos.push(docs));
    expect(d.modo).toBe('local');
    await d.guardar(viaje);
    await d.guardar(lugar);
    expect(JSON.parse(localStorage.getItem('ruta2027')!)).toEqual([lugar, viaje]);
    await d.borrar(viaje);
    expect(JSON.parse(localStorage.getItem('ruta2027')!)).toEqual([lugar]);
    expect(vistos[vistos.length - 1]).toEqual([lugar]);
    expect(fetch).not.toHaveBeenCalled();
    d.cerrar();
  });

  it('con código, guarda en el Worker y vuelve a leer después de cada cambio', async () => {
    localStorage.setItem(CLAVE_K, CLAVE);
    const vistos: unknown[][] = [];
    const d = abrirDatos(localStorage, docs => vistos.push(docs));
    expect(d.modo).toBe('nube');
    await d.guardar(lugar);
    await vi.waitFor(() => expect(vistos[vistos.length - 1]).toEqual([lugar]));
    expect([...w.base.get(CLAVE)!.values()]).toEqual([lugar]);
    expect(localStorage.getItem('ruta2027')).toBeNull();
    await d.borrar(lugar);
    await vi.waitFor(() => expect(vistos[vistos.length - 1]).toEqual([]));
    d.cerrar();
  });

  it('un error del Worker llega como aviso de la v1', async () => {
    localStorage.setItem(CLAVE_K, CLAVE);
    const d = abrirDatos(localStorage, () => {});
    await expect(d.guardar({ ...lugar, id: 'a b' })).rejects.toEqual({ code: 'invalido' });
    expect(d.avisoDeError({ code: 'tope_escrituras' })).toMatch(/tope de guardados/);
    d.cerrar();
  });
});
