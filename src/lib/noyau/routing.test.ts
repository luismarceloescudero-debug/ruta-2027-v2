import { describe, it, expect } from 'vitest';
import { hav, ruta, pasosEnRuta, variantesRuta, ajusteViaje } from './index';

describe('Núcleo - Rutas y Distancias', () => {
  const mendoza = [-32.89, -68.83];
  const bariloche = [-41.13, -71.31];
  const santiago = [-33.45, -70.66];

  it('hav calcula distancia aproximada', () => {
    const d = hav(mendoza, bariloche);
    expect(d).toBeGreaterThan(900);
    expect(d).toBeLessThan(1100);
  });

  it('ruta sin cruce a Chile usa línea recta * 1.25', () => {
    const r = ruta(mendoza, bariloche, false);
    expect(r.paso).toBe('');
    expect(r.km).toBeCloseTo(hav(mendoza, bariloche) * 1.25, 0);
  });

  it('ruta a Chile elige paso más corto', () => {
    const r = ruta(mendoza, santiago, true);
    expect(r.paso).not.toBe('');
    expect(r.km).toBeGreaterThan(hav(mendoza, santiago) * 1.25);
  });

  it('pasosEnRuta detecta pasos cercanos', () => {
    const pts = [mendoza, [-35.98, -70.39], santiago]; // cerca de Pehuenche
    const pasos = pasosEnRuta(pts);
    expect(pasos).toContain('Pehuenche');
  });

  it('variantesRuta genera principal + directa + chile', () => {
    const vars = variantesRuta([mendoza, santiago]);
    expect(vars.length).toBe(3);
    expect(vars.map(v => v.id)).toEqual(['principal', 'directa', 'chile']);
  });
});
