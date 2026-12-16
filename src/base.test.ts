// @vitest-environment node
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const raiz = join(__dirname, '..');
const leerJson = (f: string) => JSON.parse(readFileSync(join(raiz, f), 'utf8'));
const WORKER = 'https://ruta-2027.mescudero.workers.dev';

describe('sin restos de Next.js', () => {
  it('no hay archivos de Next', () => {
    for (const f of ['next.config.mjs', 'next.config.js', 'next-env.d.ts', 'src/app']) {
      expect(existsSync(join(raiz, f)), f).toBe(false);
    }
  });

  it('package.json no depende de next', () => {
    const pkg = leerJson('package.json');
    const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    expect(deps.filter(d => d === 'next' || d.startsWith('next-') || d.startsWith('@next/'))).toEqual(
      []
    );
    expect(pkg.scripts.prepare).toBeUndefined();
  });

  it('las páginas viven en src/pages y no hay plantillas', () => {
    const paginas = readdirSync(join(raiz, 'src/pages')).sort();
    expect(paginas).not.toContain('Home.tsx');
    expect(paginas).not.toContain('About.tsx');
    expect(paginas).not.toContain('Contact.tsx');
  });
});

describe('vercel.json', () => {
  const v = leerJson('vercel.json');

  it('publica con Vite desde dist', () => {
    expect(v.framework).toBe('vite');
    expect(v.outputDirectory).toBe('dist');
    expect(v.functions).toBeUndefined();
  });

  it('reenvía /api, /datos y /ocr al Worker de la v1 antes del fallback SPA', () => {
    const r: { source: string; destination: string }[] = v.rewrites;
    for (const p of ['api', 'datos', 'ocr']) {
      expect(r).toContainEqual({ source: `/${p}/:path*`, destination: `${WORKER}/${p}/:path*` });
    }
    const spa = r.findIndex(x => x.destination === '/index.html');
    expect(spa).toBe(r.length - 1);
  });
});
