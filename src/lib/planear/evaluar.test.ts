// Oráculo: evaluar() de la v1 (ruta-2027/index.html c960582) para 3 planes de ejemplo ficticios.
// Los esperados salen de correr la v1 con tests/js/cargar.js (ver la cabecera del fixture). Criterio de la fase 6.
import { describe, expect, it } from 'vitest';
import dorado from './fixtures/evaluar-v1.json';
import { baseList, evaluar, oKey, paisDe } from './evaluar';

const sinDia = (E: ReturnType<typeof evaluar>) => {
  const x = JSON.parse(JSON.stringify(E));
  (x.viables || []).forEach((v: { confianza?: unknown; filas: { sem?: unknown }[] }) => {
    delete v.confianza;
    v.filas.forEach(f => delete f.sem);
  });
  return x;
};

describe('evaluar: mismo ranking y mismos totales que la v1', () => {
  it.each(dorado.casos.map(c => [c.nombre, c] as const))('%s', (_n, c) => {
    const E = evaluar(c.plan, dorado.places, c.geo as never, null);
    expect(sinDia(E)).toEqual(c.esperado);
    expect(E.viables!.map(v => v.nombre)).toEqual(c.esperado.viables.map(v => v.nombre));
  });
});

describe('evaluar: estados (evaluar.test.js y plan.test.js de la v1)', () => {
  const plan = { salida: 'Merlo, San Luis', desde: '2027-03-24', hasta: '2027-03-28', prm: {} };
  it('pide datos si faltan salida o fechas', () => {
    expect(evaluar({ salida: '', desde: '', hasta: '' }, [], {}, null).estado).toBe('faltan');
  });
  it('origen no ubicable [null,null,…,"x"] pide geo, no calcula desde (0,0)', () => {
    const E = evaluar(plan, [], { [oKey(plan.salida)]: [null, null, '', 'x'] }, null);
    expect(E).toMatchObject({ estado: 'geo', sinGeo: 1 });
  });
  it('origen con coordenadas reales, también en el formato viejo de 3 elementos', () => {
    expect(evaluar(plan, [], { [oKey(plan.salida)]: [-32.89, -68.83, 'Argentina', 'loc'] }, null).estado).toBe('ok');
    expect(evaluar(plan, [], { [oKey(plan.salida)]: [-32.89, -68.83, 'Argentina'] }, null).estado).toBe('ok');
  });
});

describe('zonas', () => {
  it('paisDe por región y baseList sin tips, fuera de zona ni excluidos', () => {
    expect(paisDe({ region: 'Cuyo' }, {})).toBe('Argentina');
    expect(paisDe({ region: 'Otro país' }, {})).toBe('Más lejos');
    expect(paisDe({ region: 'A confirmar' }, {})).toBe('A confirmar');
    const ps = dorado.places;
    const ids = (p: Record<string, unknown>) => baseList(ps, p, {}).map(x => x.id);
    expect(ids({ paises: ['Argentina'] })).toEqual(['a1', 'a2', 'a3', 'a4', 'a6', 'a7', 'a8']);
    expect(ids({ paises: ['Argentina'], zonas: ['Argentina|Noroeste'] })).toEqual(['a8']);
    expect(ids({ paises: ['Argentina'], excl: ['p:Mendoza', 'l:merlo', 'Patagonia'] })).toEqual(['a8']);
  });
});
