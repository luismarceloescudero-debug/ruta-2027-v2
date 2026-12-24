// @vitest-environment node
// Comportamiento de public/sw.js (docs/specs/fase-8.md): se corre el archivo real en una caja (node:vm) con
// `self`, `caches` y `fetch` falsos, y se le mandan los eventos que manda el navegador.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { beforeEach, describe, expect, it } from 'vitest';

const ORIGEN = 'https://app.test';
const codigo = readFileSync(join(process.cwd(), 'public/sw.js'), 'utf8');
const HTML =
  '<script type="module" src="/assets/index-abc.js"></script><link href="/assets/index-abc.css">';

type Resp = {
  ok: boolean;
  status: number;
  type: string;
  redirected: boolean;
  headers: Headers;
  cuerpo: string;
  clone: () => Resp;
  text: () => Promise<string>;
};
function resp(cuerpo: string, tipo: string, extra: Partial<Resp> = {}): Resp {
  const r: Resp = {
    ok: (extra.status ?? 200) < 400,
    status: 200,
    type: 'basic',
    redirected: false,
    headers: new Headers({ 'content-type': tipo }),
    cuerpo,
    clone: () => resp(cuerpo, tipo, extra),
    text: async () => cuerpo,
    ...extra,
  };
  return r;
}
const clave = (req: string | { url: string }) =>
  new URL(typeof req === 'string' ? req : req.url, ORIGEN).href;

let almacen: Map<string, Map<string, Resp>>;
let red: Record<string, Resp>;
let sinRed: boolean;
let oyentes: Record<string, (e: unknown) => void>;

function falsoFetch(req: string | { url: string }) {
  if (sinRed) return Promise.reject(new TypeError('Failed to fetch'));
  const p = new URL(clave(req)).pathname;
  return Promise.resolve(red[p] ?? resp('<html>index</html>', 'text/html')); // el reenvío a index.html
}
function abrir(nombre: string) {
  if (!almacen.has(nombre)) almacen.set(nombre, new Map());
  const m = almacen.get(nombre)!;
  return {
    match: async (req: string | { url: string }) => m.get(clave(req)),
    put: async (req: string | { url: string }, r: Resp) => void m.set(clave(req), r),
    addAll: async (urls: string[]) => {
      for (const u of urls) {
        const r = await falsoFetch(u);
        if (!r.ok) throw new TypeError('addAll: ' + u);
        m.set(clave(u), r);
      }
    },
  };
}
const caches = {
  open: async (n: string) => abrir(n),
  keys: async () => [...almacen.keys()],
  delete: async (n: string) => almacen.delete(n),
  match: async (req: string, o: { cacheName: string }) => almacen.get(o.cacheName)?.get(clave(req)),
};

async function evento(tipo: string, datos: Record<string, unknown> = {}) {
  const pendientes: Promise<unknown>[] = [];
  let respuesta: Promise<Resp> | undefined;
  oyentes[tipo]({
    ...datos,
    waitUntil: (p: Promise<unknown>) => pendientes.push(p),
    respondWith: (p: Promise<Resp>) => (respuesta = p),
  });
  const r = respuesta ? await respuesta : undefined;
  await Promise.all(pendientes);
  return r;
}
const pedir = (ruta: string, extra: Record<string, unknown> = {}) =>
  evento('fetch', {
    request: { url: new URL(ruta, ORIGEN).href, method: 'GET', mode: 'cors', ...extra },
  });
const navegar = (ruta: string) => pedir(ruta, { mode: 'navigate' });
const enCache = (nombre: string, ruta: string) => almacen.get(nombre)?.get(clave(ruta));
const APP = 'ruta2027v2-app-1';
const OCR = 'ruta2027v2-ocr';

beforeEach(async () => {
  almacen = new Map();
  red = { '/': resp(HTML, 'text/html; charset=utf-8') };
  for (const a of ['/assets/index-abc.js', '/assets/index-abc.css'])
    red[a] = resp('x', 'text/javascript');
  sinRed = false;
  oyentes = {};
  const self = {
    location: { origin: ORIGEN },
    addEventListener: (t: string, f: (e: unknown) => void) => (oyentes[t] = f),
    skipWaiting: async () => {},
    clients: { claim: async () => {} },
  };
  runInNewContext(codigo, {
    self,
    caches,
    fetch: falsoFetch,
    URL,
    Response: { error: () => 'ERROR' },
  });
  await evento('install');
});

describe('service worker', () => {
  it('install guarda el armazón, la portada y los assets que nombra', () => {
    expect(enCache(APP, '/')?.cuerpo).toBe(HTML);
    expect(enCache(APP, '/assets/index-abc.js')).toBeDefined();
    expect(enCache(APP, '/assets/index-abc.css')).toBeDefined();
    expect(enCache(APP, '/tema.js')).toBeDefined();
  });

  it('sin red, cualquier ruta interna abre la portada guardada', async () => {
    sinRed = true;
    expect((await navegar('/viajes'))?.cuerpo).toBe(HTML);
    expect((await pedir('/assets/index-abc.js'))?.cuerpo).toBe('x');
  });

  it('con red, la navegación trae la versión nueva y la guarda con sus assets', async () => {
    const nuevo = '<script src="/assets/index-nuevo.js"></script>';
    red['/'] = red['/planear'] = resp(nuevo, 'text/html');
    red['/assets/index-nuevo.js'] = resp('n', 'text/javascript');
    expect((await navegar('/planear'))?.cuerpo).toBe(nuevo);
    expect(enCache(APP, '/')?.cuerpo).toBe(nuevo);
    expect(enCache(APP, '/assets/index-nuevo.js')).toBeDefined();
  });

  it('abrir un archivo directo (no HTML) no pisa la portada', async () => {
    red['/ocr/tesseract.min.js'] = resp('js', 'text/javascript');
    await navegar('/ocr/tesseract.min.js');
    expect(enCache(APP, '/')?.cuerpo).toBe(HTML);
  });

  it('una redirección o un error de navegación se entregan tal cual y no se guardan', async () => {
    red['/x'] = resp('<html>otra</html>', 'text/html', { redirected: true });
    red['/y'] = resp('<html>falla</html>', 'text/html', { status: 500, ok: false });
    expect((await navegar('/x'))?.cuerpo).toBe('<html>otra</html>');
    expect((await navegar('/y'))?.status).toBe(500);
    expect(enCache(APP, '/')?.cuerpo).toBe(HTML);
  });

  it('si falta un asset de la portada nueva, queda la portada anterior', async () => {
    red['/'] = resp('<script src="/assets/falta.js"></script>', 'text/html');
    red['/assets/falta.js'] = resp('no', 'text/plain', { status: 404, ok: false });
    await navegar('/');
    expect(enCache(APP, '/')?.cuerpo).toBe(HTML);
  });

  it('un archivo que vuelve como index.html (reenvío de la SPA) no se guarda con nombre de archivo', async () => {
    const r = await pedir('/vendor/leaflet/viejo.js');
    expect(r?.cuerpo).toBe('<html>index</html>');
    expect(enCache(APP, '/vendor/leaflet/viejo.js')).toBeUndefined();
  });

  it('/api, /datos, POST y otros orígenes no pasan por el service worker', async () => {
    expect(await pedir('/api/datos')).toBeUndefined();
    expect(await pedir('/datos/lugares.json')).toBeUndefined();
    expect(await pedir('/api/ia', { method: 'POST' })).toBeUndefined();
    expect(await pedir('https://tile.openstreetmap.org/1/1/1.png')).toBeUndefined();
    expect(
      [...almacen.values()].some(m => [...m.keys()].some(k => /\/(api|datos)\//.test(k)))
    ).toBe(false);
  });

  it('el OCR va a su caché propio y lo que baja se guarda', async () => {
    red['/ocr/lang/spa.traineddata.gz'] = resp('datos', 'application/gzip');
    await pedir('/ocr/lang/spa.traineddata.gz');
    expect(enCache(OCR, '/ocr/lang/spa.traineddata.gz')).toBeDefined();
    expect(enCache(APP, '/ocr/lang/spa.traineddata.gz')).toBeUndefined();
  });

  it('activate borra los cachés viejos propios y deja el del OCR y los ajenos', async () => {
    almacen.set('ruta2027v2-app-0', new Map());
    almacen.set(OCR, new Map());
    almacen.set('otra-app', new Map());
    await evento('activate');
    expect([...almacen.keys()].sort()).toEqual([APP, 'otra-app', OCR].sort());
  });

  it('install falla (y deja el service worker anterior) si la portada no es HTML', async () => {
    red['/'] = resp('{}', 'application/json');
    await expect(evento('install')).rejects.toThrow('portada inválida');
  });
});
