// Oráculo: recomendar() de la v1 (c960582) para los 3 planes de ejemplo, con un reservado, un visitado,
// una actividad con precio y un precio «en vivo» (fixture generado corriendo la v1 con tests/js/cargar.js).
import { describe, expect, it } from 'vitest';
import dorado from './fixtures/recomendar-v1.json';
import { recomendar } from './recomendar';

describe('recomendar: mismo resultado que la v1', () => {
  it.each(dorado.casos.map(c => [c.nombre, c] as const))('%s', (_n, c) => {
    const R = recomendar(dorado.places, c.plan, c.geo as never, dorado.hoy, dorado.vivos as never, null);
    expect(JSON.parse(JSON.stringify(R))).toEqual(c.esperado);
  });
});

describe('recomendar: estados', () => {
  const hoy = dorado.hoy;
  it('sin fechas, fechas inválidas y fechas pasadas', () => {
    expect(recomendar([], { desde: '', hasta: '' }, {}, hoy, {}, null).estado).toBe('sin_fechas');
    expect(recomendar([], { desde: '2027-04-04', hasta: '2027-04-02' }, {}, hoy, {}, null).estado).toBe('fechas_invalidas');
    expect(recomendar([], { desde: '2026-01-01', hasta: '2026-01-03' }, {}, hoy, {}, null).estado).toBe('pasadas');
  });
  it('sin lugares lo explica y sin salida avisa', () => {
    const R = recomendar([], { desde: '2027-04-02', hasta: '2027-04-04', paises: ['Argentina'] }, {}, hoy, {}, null);
    expect(R).toMatchObject({ estado: 'ok', porQue: 'Todavía no guardaste lugares. Sumá algunos en Lugares y volvé.', sinOrigen: true });
    expect(R.avisos).toEqual(['Sin punto de salida no puedo medir distancias: completá «Salen desde».']);
  });
});
