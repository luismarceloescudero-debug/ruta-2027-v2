// Oráculo: fixtures/opciones-v1.json = salida de levelPrompt, cleanOp, entraOp y exportarOpciones de la v1
// (ruta-2027/index.html c960582, corrido con su tests/js/cargar.js; rankPrompt fijo en «RANK\n»; datos ficticios).
import { describe, expect, it } from 'vitest';
import v1 from './fixtures/opciones-v1.json';
import type { Doc } from '../respaldo';
import { baseList, type Plan } from './evaluar';
import {
  baseLoc, cleanOp, coordsAloj, destTexto, fechasAloj, entraOp, exportarOpciones, levelPrompt, motivoRehacer, opAViaje, opcionesAfectadas, type Op,
} from './opciones';

const places = v1.places as unknown as Doc[];
const geo = v1.geo as Record<string, unknown[]>;
const copia = <T>(x: T): T => JSON.parse(JSON.stringify(x));

describe('levelPrompt igual a la v1', () => {
  v1.casos.forEach((c, k) =>
    it(`plan ${k}: catálogo, destino y los 3 prompts`, () => {
      const P = copia(c.plan) as unknown as Plan;
      expect(baseList(places, P, geo).map(p => p.id)).toEqual(c.baseList);
      expect(destTexto(P)).toBe(c.destTexto);
      [0, 1, 2].forEach(i => expect(levelPrompt(i, P, places, geo, 'RANK\n')).toBe(c.prompts[i]));
    })
  );
});

describe('cleanOp, entraOp y exportar iguales a la v1', () => {
  it('cleanOp limpia ids, ruta, reservas y total', () => {
    expect(copia(cleanOp(copia(v1.crudo), 1, places))).toEqual(v1.limpia);
  });
  it('entraOp compara en la moneda del plan', () => {
    v1.entra.forEach(e => expect(entraOp(e.op as Partial<Op>, e.plan as unknown as Plan)).toBe(e.entra));
  });
  it('exportarOpciones: mismo JSON y mismo texto, sin links peligrosos', () => {
    const web = { 'rev|x': { items: [{ url: 'https://a.com/x', title: 'A', desc: 'd' }, { url: 'javascript:alert(1)', title: 'B' }] } };
    const x = exportarOpciones(v1.exportar.plan as unknown as Plan, places, web, '2027-01-02T03:04:05.000Z')!;
    expect(x.json).toEqual(v1.exportar.json);
    expect(x.md).toBe(v1.exportar.md);
    expect(x.md).not.toContain('javascript:');
    expect(exportarOpciones({ ops: [null, null, null] } as unknown as Plan, places, null, 'f')).toBeNull();
  });
});

describe('rehacer, descartar y guardar como viaje', () => {
  const op = (destino: string, total: number) => cleanOp({ destino, total, costos: [], alojamientos: [{ rol: 'Base', localidad: destino }] }, 0, places);
  it('pide rehacer si se pasa del tope, repite base o cae en zona descartada', () => {
    const P = { modo: 'max', monto: 500000, ops: [null, op('Merlo, San Luis', 1), null], excl: ['p:Neuquén'] } as unknown as Plan;
    expect(motivoRehacer(op('Uspallata, Mendoza', 400000), 0, P)).toBe('');
    expect(motivoRehacer(op('Uspallata, Mendoza', 600000), 0, P)).toContain('supera el tope de 500000');
    expect(motivoRehacer(op('Merlo, San Luis', 1), 0, P)).toContain('repite la base de otra opción');
    expect(motivoRehacer(op('Merlo, San Luis', 1), 0, { ...P, foco: 'Merlo' } as Plan)).toBe('');
    expect(motivoRehacer(op('Villa La Angostura, Neuquén', 1), 0, P)).toContain('cae en una zona descartada');
  });
  it('descartar una localidad rehace solo las opciones con esa base', () => {
    const P = { ops: [op('Merlo, San Luis', 1), op('Uspallata, Mendoza', 1), null], excl: ['l:Merlo'] } as unknown as Plan;
    expect(opcionesAfectadas('l:Merlo', P, places)).toEqual([0]);
    expect(baseLoc((P.ops as Op[])[1])).toBe('Uspallata');
  });
  it('guardar como viaje arma el documento trip con checklist y precio', () => {
    const o = cleanOp(copia(v1.crudo), 1, places);
    const P = { ...v1.casos[0].plan, nivel: 1, ops: [null, o, null] } as unknown as Plan;
    const t = opAViaje(P, 't_1', 5, '2027-01-02')!;
    expect(t).toMatchObject({ id: 't_1', kind: 'trip', nombre: o.titulo, nivel: 'Equilibrado', lugares: o.lugares, desde: '2027-04-02' });
    expect(t.checklist).toEqual(o.reservas.map(x => ({ t: x, ok: false })));
    expect(t.precios).toEqual([{ f: '2027-01-02', total: o.total, cur: 'ARS', nota: 'estimado al guardar' }]);
    expect(String(t.itinerario)).toContain('Total: ARS');
    expect(opAViaje({ ...P, nivel: 0 } as Plan, 'x', 1, 'h')).toBeNull();
  });
});

describe('alojamientos: fechas y coordenadas', () => {
  it('ordena paso de ida, base y paso de vuelta aunque la IA los liste mezclados', () => {
    const A = [{ rol: 'Base', noches: 2 }, { rol: 'Noche de paso vuelta', noches: 1 }, { rol: 'Noche de paso ida', noches: 1 }];
    expect(fechasAloj(A, '2027-04-01')).toEqual([
      { ci: '2027-04-02', co: '2027-04-04' }, { ci: '2027-04-04', co: '2027-04-05' }, { ci: '2027-04-01', co: '2027-04-02' },
    ]);
    expect(fechasAloj(A, '')).toEqual([{ ci: '', co: '' }, { ci: '', co: '' }, { ci: '', co: '' }]);
  });
  it('usa las coordenadas de la IA, si no las de la localidad ubicada', () => {
    expect(coordsAloj({ lat: -33, lng: -69 }, places, geo)).toEqual([-33, -69]);
    expect(coordsAloj({ lat: 0, lng: 0, localidad: 'Noche de paso, X' }, places, geo)).toBeNull();
    const [k, v] = Object.entries(geo).find(([, x]) => x && x[3] === 'loc')!;
    const [loc, prov] = k.split('|');
    expect(coordsAloj({ localidad: `${loc}, ${prov}` }, places, { [k]: v })).toEqual([+v[0]!, +v[1]!]);
  });
});
