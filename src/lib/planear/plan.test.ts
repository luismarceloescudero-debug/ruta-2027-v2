// Plan guardado, calendario y formulario de Planear: misma conducta que ruta-2027/index.html (c960582).
import { describe, expect, it } from 'vitest';
import {
  cargarPlan, celdasMes, diasDeViajes, guardarPlan, paisesDatos, perTxt, PLAN_DEF, PLAN_K, rangoTxt, tocarDia,
  tocarPais, tocarZona,
} from './plan';

const st = (ini: Record<string, string> = {}) => {
  const m = { ...ini };
  return { m, getItem: (k: string) => m[k] ?? null, setItem: (k: string, v: string) => (m[k] = v) } as unknown as Storage & {
    m: Record<string, string>;
  };
};

describe('cargarPlan y guardarPlan (ruta2027_plan)', () => {
  it('sin nada guardado da PLAN_DEF; un JSON roto también', () => {
    expect(cargarPlan(st())).toEqual({ ...PLAN_DEF, detLoading: false });
    expect(cargarPlan(st({ [PLAN_K]: '{roto' }))).toEqual(PLAN_DEF);
  });
  it('lo guardado pisa los valores, sin prop ni estados de carga, y ops con largo raro se descarta', () => {
    const P = cargarPlan(st({ [PLAN_K]: JSON.stringify({ salida: 'Mendoza', prop: { x: 1 }, loading: true, lv: [true], ops: [1, 2] }) }));
    expect(P).toMatchObject({ salida: 'Mendoza', loading: false, lv: [false, false, false], ops: null });
    expect('prop' in P).toBe(false);
  });
  it('migra el plan viejo: alcance a países y destino r: a zona', () => {
    expect(cargarPlan(st({ [PLAN_K]: JSON.stringify({ alcance: 'arcl' }) })).paises).toEqual(['Argentina', 'Chile']);
    const P = cargarPlan(st({ [PLAN_K]: JSON.stringify({ paises: null, zonas: null, destino: 'r:Cuyo' }) }));
    expect(P.zonas).toEqual(['Argentina|Cuyo']);
    expect(P.destino).toBe('');
  });
  it('guardarPlan no guarda loading y vuelve igual', () => {
    const s = st();
    guardarPlan(s, { ...PLAN_DEF, salida: 'X' });
    expect(JSON.parse(s.m[PLAN_K])).not.toHaveProperty('loading');
    expect(cargarPlan(s).salida).toBe('X');
  });
});

describe('fechas', () => {
  it('tocarDia: ida, vuelta y un día anterior mueve la ida', () => {
    expect(tocarDia({ desde: '', hasta: '' }, '2027-03-10')).toEqual({ desde: '2027-03-10', hasta: '' });
    expect(tocarDia({ desde: '2027-03-10', hasta: '' }, '2027-03-12')).toEqual({ desde: '2027-03-10', hasta: '2027-03-12' });
    expect(tocarDia({ desde: '2027-03-10', hasta: '' }, '2027-03-05')).toEqual({ desde: '2027-03-05', hasta: '' });
    expect(tocarDia({ desde: '2027-03-10', hasta: '2027-03-12' }, '2027-03-20')).toEqual({ desde: '2027-03-20', hasta: '' });
  });
  it('rangoTxt y perTxt', () => {
    expect(rangoTxt({ desde: '', hasta: '' })).toBe('Elegí un finde largo o tocá dos días en el calendario.');
    expect(rangoTxt({ desde: '2027-04-02', hasta: '' })).toBe('Desde vie 2/4. Tocá el día de vuelta.');
    expect(rangoTxt({ desde: '2027-04-02', hasta: '2027-04-04' })).toBe('vie 2/4 al dom 4/4: 2 noches');
    expect(perTxt({ monto: '800000', moneda: 'ARS', personas: 2, desde: '2027-04-02', hasta: '2027-04-04' })).toBe(
      `ARS ${(800000).toLocaleString('es-AR')}, ARS ${(400000).toLocaleString('es-AR')} por persona, ARS ${(400000).toLocaleString('es-AR')} por noche`
    );
    expect(perTxt({ monto: '', moneda: 'ARS', personas: 2, desde: '', hasta: '' })).toBe('');
  });
  it('celdasMes: marzo 2027 arranca lunes, feriados, no laborable, rango, bordes y viajes', () => {
    const viajes = diasDeViajes([{ desde: '2027-03-01', hasta: '2027-03-02' }, { nombre: 'sin fecha' }]);
    const { lead, dias } = celdasMes({ mes: 2, desde: '2027-03-23', hasta: '2027-03-26' }, viajes);
    expect(lead).toBe(0);
    expect(dias).toHaveLength(31);
    const d = (i: number) => dias[i - 1];
    expect(d(24).cls).toBe('day fer range');
    expect(d(25).cls).toBe('day nol range');
    expect(d(23).cls).toBe('day edge');
    expect(d(26).cls).toBe('day fer edge');
    expect(d(1).cls).toBe('day trip');
    expect(d(6).cls).toBe('day we');
    expect(d(24).label).toBe('24 de marzo, Día de la Memoria');
    expect(d(1).label).toBe('1 de marzo, tenés un viaje');
    expect(celdasMes({ mes: 10, desde: '', hasta: '' }, new Set()).dias[19].cls).toBe('day we fer conf');
  });
});

describe('países y zonas', () => {
  const ps = [
    { tipo: 'alojamiento', region: 'Cuyo', provincia: 'Mendoza' },
    { tipo: 'naturaleza', region: 'Cuyo', provincia: 'San Luis' },
    { tipo: 'naturaleza', region: 'Patagonia', provincia: 'Neuquén' },
    { tipo: 'alojamiento', region: 'Chile', provincia: 'Los Lagos', localidad: 'Puerto Varas' },
    { tipo: 'tip', region: 'Cuyo' },
  ];
  it('cuenta lugares por país y zona; muestra zonas solo si hay 2 o más', () => {
    const D = paisesDatos(ps, { paises: ['Argentina', 'Chile'], zonas: ['Argentina|Cuyo'] }, {});
    expect(D.paises.find(p => p.pa === 'Argentina')).toMatchObject({ n: 3, on: true });
    expect(D.paises.find(p => p.pa === 'Chile')).toMatchObject({ n: 1, on: true });
    expect(D.paises.map(p => p.pa)).toEqual(['Argentina', 'Chile', 'Uruguay', 'Brasil', 'Paraguay', 'Bolivia', 'Más lejos']);
    expect(D.grupos.map(g => [g.pa, g.zonas.map(z => [z.txt, z.n, z.on])])).toEqual([
      ['Argentina', [['Cuyo', 2, true], ['Patagonia', 1, false]]],
    ]);
    expect(D.subs[0].subs.map(s => s.txt)).toEqual(['Mendoza', 'San Luis']);
  });
  it('sin lugares en Argentina muestra sus 7 zonas en 0', () => {
    expect(paisesDatos([], { paises: ['Argentina'] }, {}).grupos[0].zonas).toHaveLength(7);
  });
  it('tocar: nunca queda sin país; sacar un país saca sus zonas; sacar una zona saca sus subzonas', () => {
    expect(tocarPais({ paises: ['Argentina'] }, 'Argentina').paises).toEqual(['Argentina']);
    expect(tocarPais({ paises: ['Argentina', 'Chile'], zonas: ['Chile|X', 'Argentina|Cuyo'] }, 'Chile')).toEqual({
      paises: ['Argentina'], zonas: ['Argentina|Cuyo'],
    });
    expect(tocarZona({ zonas: ['Argentina|Cuyo'], subzonas: ['Argentina|Cuyo|Mendoza', 'Chile|X|Y'] }, 'Argentina|Cuyo')).toEqual({
      zonas: [], subzonas: ['Chile|X|Y'],
    });
  });
});
