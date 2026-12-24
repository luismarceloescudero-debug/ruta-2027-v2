// Service worker de Ruta 2027 v2 (docs/specs/fase-8.md). Mismo criterio que ruta-2027/sw.js:
// navegación red primero (siempre la última versión con red, la guardada sin red), estáticos caché primero,
// OCR en un caché aparte que sobrevive a las versiones, y los datos del usuario (/api, /datos) nunca se guardan.
const VERSION = 1;
const PREFIJO = 'ruta2027v2-';
const CACHE_APP = PREFIJO + 'app-' + VERSION;
const CACHE_OCR = PREFIJO + 'ocr';
const SHELL = [
  '/manifest.webmanifest',
  '/tema.js',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-192.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/fonts/archivo-latin.woff2',
  '/fonts/atkinson-hyperlegible-400.woff2',
  '/fonts/atkinson-hyperlegible-700.woff2',
];
const SIEMPRE_RED = /^\/(api|datos)(\/|$)/;
const esHtml = r => (r.headers.get('content-type') || '').includes('text/html');

// Los /assets/* (con hash de Vite) que nombra el index.html.
function assetsDe(html) {
  return [...new Set([...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map(m => m[1]))];
}

// Guarda el index.html como "/" y sus assets. Si falta un asset, no se pisa el "/" anterior (quedaría roto sin red).
async function guardarPortada(cache, resp) {
  const html = await resp.clone().text();
  await cache.addAll(assetsDe(html));
  await cache.put('/', resp);
}

self.addEventListener('install', e => {
  e.waitUntil(
    (async () => {
      const cache = await caches.open(CACHE_APP);
      await cache.addAll(SHELL);
      const r = await fetch('/', { cache: 'no-cache' });
      // Mismo filtro que la navegación: una redirección o algo que no es HTML no se guarda como portada.
      if (!r.ok || r.redirected || !esHtml(r)) throw new Error('portada inválida');
      await guardarPortada(cache, r);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    (async () => {
      const claves = await caches.keys();
      await Promise.all(
        claves
          .filter(k => k.startsWith(PREFIJO) && k !== CACHE_APP && k !== CACHE_OCR)
          .map(k => caches.delete(k))
      );
      await self.clients.claim();
    })()
  );
});

async function cachePrimero(e, nombre) {
  const req = e.request;
  let cache = null;
  try {
    cache = await caches.open(nombre);
    const guardado = await cache.match(req, { ignoreVary: true });
    if (guardado) return guardado;
  } catch {
    /* almacenamiento roto o sin lugar: se sigue por la red */
  }
  const r = await fetch(req);
  // Un archivo que falta puede volver como index.html con 200: eso no se guarda con nombre de archivo.
  if (cache && r.ok && r.type === 'basic' && !esHtml(r))
    e.waitUntil(cache.put(req, r.clone()).catch(() => {}));
  return r;
}

self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== self.location.origin) return;
  if (SIEMPRE_RED.test(u.pathname)) return;
  if (e.request.mode === 'navigate') {
    e.respondWith(
      (async () => {
        try {
          const r = await fetch(e.request);
          // Solo una página HTML buena se guarda como portada; un error, una redirección o un archivo abierto
          // directo (un .js, una imagen) se entrega tal cual.
          if (r.ok && r.type === 'basic' && !r.redirected && esHtml(r)) {
            const copia = r.clone();
            e.waitUntil(
              caches
                .open(CACHE_APP)
                .then(c => guardarPortada(c, copia))
                .catch(() => {})
            );
          }
          return r;
        } catch {
          const c = await caches.match('/', { cacheName: CACHE_APP, ignoreVary: true });
          return c || Response.error();
        }
      })()
    );
    return;
  }
  e.respondWith(cachePrimero(e, u.pathname.startsWith('/ocr/') ? CACHE_OCR : CACHE_APP));
});
