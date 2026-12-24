// Fase 9 (docs/specs/fase-9.md): invariantes del repo y del verificador en vivo.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, it } from 'vitest';

const raiz = process.cwd();
const TEXTO = /\.(ts|tsx|js|css|json|webmanifest|html|md)$/;
function archivos(dir: string): string[] {
  return readdirSync(join(raiz, dir)).flatMap(n => {
    const p = join(dir, n);
    if (p.replace(/\\/g, '/').startsWith('src/_por-migrar')) return [];
    return statSync(join(raiz, p)).isDirectory() ? archivos(p) : TEXTO.test(n) ? [p] : [];
  });
}

describe('repo', () => {
  it('ningún archivo de texto empieza con BOM (el manifest con BOM no parseaba)', () => {
    const conBom = [...archivos('public'), ...archivos('src'), 'index.html', 'vercel.json']
      .filter(p => readFileSync(join(raiz, p))[0] === 0xef)
      .map(p => relative(raiz, join(raiz, p)));
    expect(conBom).toEqual([]);
  });
});

describe('verificar.json', () => {
  const v = JSON.parse(readFileSync(join(raiz, 'verificar.json'), 'utf8'));
  it('apunta a la producción de Vercel', () => {
    expect(v.base).toBe('https://ruta-2027-v2.vercel.app');
  });
  it('cada chequeo tiene nombre y ruta, sin nombres repetidos', () => {
    for (const c of v.chequeos) {
      expect(typeof c.nombre).toBe('string');
      expect(c.ruta).toMatch(/^\//);
    }
    expect(new Set(v.chequeos.map((c: { nombre: string }) => c.nombre)).size).toBe(
      v.chequeos.length
    );
  });
  it('cubre la CSP, el service worker y el reenvío al Worker', () => {
    const rutas = v.chequeos.map((c: { ruta: string }) => c.ruta);
    for (const r of ['/', '/sw.js', '/manifest.webmanifest', '/api/datos', '/api/estado'])
      expect(rutas).toContain(r);
  });
});
