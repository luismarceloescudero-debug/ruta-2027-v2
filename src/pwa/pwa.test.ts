// Fase 8 (docs/specs/fase-8.md): manifest, service worker y cabeceras de seguridad como la v1.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const raiz = process.cwd();
const leer = (p: string) => readFileSync(join(raiz, p), 'utf8');

type Cabecera = { key: string; value: string };
type Vercel = { headers: { source: string; headers: Cabecera[] }[] };
const vercel = JSON.parse(leer('vercel.json')) as Vercel;
const cabeceras = (source: string) =>
  Object.fromEntries(
    (vercel.headers.find(h => h.source === source)?.headers ?? []).map(h => [
      h.key.toLowerCase(),
      h.value,
    ])
  );
const directivas = (csp: string) =>
  Object.fromEntries(
    csp
      .split(';')
      .map(d => d.trim().split(/\s+/))
      .filter(d => d[0])
      .map(([n, ...v]) => [n, v])
  );

describe('manifest (instalable)', () => {
  const m = JSON.parse(leer('public/manifest.webmanifest'));
  it('tiene lo que pide el navegador para instalar', () => {
    expect(m.name).toBe('Ruta 2027');
    expect(m.start_url).toBe('/');
    expect(m.scope).toBe('/');
    expect(m.display).toBe('standalone');
  });
  it('íconos 192 y 512, normales y maskable, y existen', () => {
    for (const tam of ['192x192', '512x512'])
      for (const purpose of ['any', 'maskable'])
        expect(
          m.icons.some(
            (i: { sizes: string; purpose: string }) => i.sizes === tam && i.purpose === purpose
          )
        ).toBe(true);
    for (const i of m.icons) expect(existsSync(join(raiz, 'public', i.src))).toBe(true);
  });
  it('index.html enlaza el manifest y el ícono de Apple', () => {
    const html = leer('index.html');
    expect(html).toContain('rel="manifest" href="/manifest.webmanifest"');
    expect(html).toContain('/icons/apple-touch-icon.png');
    expect(existsSync(join(raiz, 'public/icons/apple-touch-icon.png'))).toBe(true);
  });
});

describe('service worker', () => {
  const sw = leer('public/sw.js');
  it('cada archivo de SHELL existe en public/ y tiene contenido (si falta uno, no hay modo sin red)', () => {
    const lista = sw.match(/const SHELL = \[([\s\S]*?)\]/)?.[1] ?? '';
    const archivos = [...lista.matchAll(/'([^']+)'/g)].map(x => x[1]);
    expect(archivos.length).toBeGreaterThan(5);
    // y no está vacío: las fuentes llegaron al repo con 0 bytes y el navegador no las podía leer
    for (const a of archivos) expect(statSync(join(raiz, 'public', a)).size, a).toBeGreaterThan(0);
  });
  it('/api y /datos nunca pasan por el service worker', () => {
    expect(sw).toMatch(/SIEMPRE_RED = \/\^\\\/\(api\|datos\)\(\\\/\|\$\)\//);
  });
  it('solo guarda HTML como portada y nunca HTML con nombre de archivo (revisión de seguridad M1 y M2)', () => {
    expect(sw).toContain(
      "const esHtml = (r) => (r.headers.get('content-type') || '').includes('text/html');"
    );
    expect(sw).toMatch(/if \(r\.ok && r\.type === 'basic' && !esHtml\(r\)\)/);
    expect(sw).toMatch(/!r\.redirected && esHtml\(r\)/);
  });
  it('navegación red primero', () => {
    expect(sw).toContain("e.request.mode === 'navigate'");
  });
  it('se registra solo en el build', () => {
    const main = leer('src/main.tsx');
    expect(main).toContain('import.meta.env.PROD');
    expect(main).toContain("register('/sw.js')");
  });
});

describe('cabeceras de seguridad (vercel.json)', () => {
  const todo = cabeceras('/(.*)');
  const csp = directivas(todo['content-security-policy'] ?? '');
  it('CSP sin unsafe-inline ni unsafe-eval en scripts', () => {
    expect(csp['script-src']).toEqual(["'self'", "'wasm-unsafe-eval'"]);
  });
  it('CSP como la de la v1', () => {
    expect(csp['default-src']).toEqual(["'self'"]);
    expect(csp['object-src']).toEqual(["'none'"]);
    expect(csp['base-uri']).toEqual(["'none'"]);
    expect(csp['frame-ancestors']).toEqual(["'self'"]);
    expect(csp['form-action']).toEqual(["'self'"]);
    expect(csp['worker-src']).toEqual(["'self'"]);
    expect(csp['connect-src']).toEqual([
      "'self'",
      'https://router.project-osrm.org',
      'https://nominatim.openstreetmap.org',
    ]);
    expect(csp['frame-src']).toEqual(['https://maps.google.com', 'https://www.google.com']);
  });
  it('Permissions-Policy cierra cámara, micrófono y ubicación (la app no los usa por API)', () => {
    expect(todo['permissions-policy']).toBe(
      'camera=(), microphone=(), geolocation=(), payment=(), usb=()'
    );
  });
  it('los estáticos no caen en el reenvío a index.html (un archivo que falta da 404, no HTML)', () => {
    const r = (
      JSON.parse(leer('vercel.json')) as { rewrites: { source: string; destination: string }[] }
    ).rewrites;
    expect(r.find(x => x.destination === '/index.html')?.source).toBe(
      '/((?!assets/|vendor/|icons/|fonts/|ocr/|api/|datos/).*)'
    );
  });
  it('nosniff y referrer-policy', () => {
    expect(todo['x-content-type-options']).toBe('nosniff');
    expect(todo['referrer-policy']).toBe('strict-origin-when-cross-origin');
  });
  it('sw.js sin caché del navegador; /assets inmutable', () => {
    expect(cabeceras('/sw.js')['cache-control']).toBe('no-cache');
    expect(cabeceras('/assets/(.*)')['cache-control']).toContain('immutable');
  });
  it('index.html sin scripts inline', () => {
    const html = leer('index.html');
    const inline = [...html.matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/gi)].filter(
      m => m[1].trim()
    );
    expect(inline).toEqual([]);
  });
});
