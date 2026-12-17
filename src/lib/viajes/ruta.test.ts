// Oráculo: fixtures/ruta-v1.json = elegirRuta de la v1 (c960582) sobre la misma opción, con OSRM y Nominatim simulados.
// Más los tests de ruta-2027/tests/js/rutaaplicada.test.js y ruta-ors.test.js portados.
import { describe, expect, it } from 'vitest';
import { ajusteViaje, PRM_DEF, variantesRuta } from '../nucleo/nucleo.js';
import { aplicarRuta, crearRutas, guardarIA, osrmRuta, restaurarIA, type Red } from './ruta';
import oraculo from './fixtures/ruta-v1.json';

const plano = <T>(x: T): T => JSON.parse(JSON.stringify(x));
type O = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const mk = (): O => plano(oraculo.op);
const osrmOk = (u: string) => {
  const m = u
      .match(/driving\/([^?]*)/)![1]
      .split(';')
      .map(s => s.split(',').map(Number)),
    km: number[] = [];
  let t = 0;
  for (let i = 1; i < m.length; i++) {
    const d = Math.hypot((m[i][0] - m[i - 1][0]) * 95, (m[i][1] - m[i - 1][1]) * 111) * 1.2;
    km.push(d);
    t += d;
  }
  return {
    routes: [
      {
        distance: t * 1000,
        duration: (t / 70) * 3600,
        legs: km.map(d => ({ distance: d * 1000, duration: (d / 70) * 3600 })),
        geometry: { coordinates: m },
      },
    ],
  };
};
function entorno(o: { osrmFalla?: boolean | string[]; nomFalla?: boolean; sesion?: boolean } = {}) {
  const calls: { u: string; init?: RequestInit }[] = [];
  let nNom = 0;
  const red: Red = {
    haySesion: () => !!o.sesion,
    apiFetch: async () => {
      throw new Error('sin worker');
    },
    storage: null,
    dormir: async () => {},
    fetch: (async (u: string, init?: RequestInit) => {
      calls.push({ u, init });
      if (/osrm/.test(u)) {
        if (
          o.osrmFalla === true ||
          (Array.isArray(o.osrmFalla) && o.osrmFalla.some(k => u.includes(k)))
        )
          throw new Error('x');
        return { ok: true, json: async () => osrmOk(u) };
      }
      if (o.nomFalla) return { ok: false, json: async () => ({}) };
      nNom++;
      return { ok: true, json: async () => ({ address: { city: 'Ciudad' + nNom, state: 'X' } }) };
    }) as unknown as typeof fetch,
  };
  return { R: crearRutas(red), calls, plan: { ...oraculo.plan } as O };
}
const pasos = { sal: 'Pehuenche', ent: 'Mamuil Malal' };

describe('elegirRuta: mismos km, noches y costo que la v1 (oráculo)', () => {
  for (const c of oraculo.casos) {
    it(c.nombre, async () => {
      const { R, plan } = entorno({ osrmFalla: c.osrmFalla });
      const o = mk();
      for (const [dir, id, ps] of c.pasos as [
        string,
        string,
        { sal: string; ent: string } | null,
      ][])
        await R.elegirRuta(o, plan, dir, id, ps, () => {});
      expect(plano(o)).toEqual(c.resultado);
    });
  }
});

describe('rutaaplicada (v1)', () => {
  it('osrmRuta valida números y coordenadas; si no, falla', () => {
    expect(osrmRuta(osrmOk('driving/-68,-32;-71,-40?x')).km).toBeGreaterThan(0);
    const malos = [
      null,
      {},
      { routes: [] },
      { routes: [{ distance: '1', duration: 1, legs: [], geometry: { coordinates: [] } }] },
      {
        routes: [
          {
            distance: 1,
            duration: NaN,
            legs: [{ distance: 1, duration: 1 }],
            geometry: { coordinates: [[1, 1]] },
          },
        ],
      },
      {
        routes: [
          {
            distance: 1,
            duration: 1,
            legs: [{ distance: 1, duration: 'x' }],
            geometry: { coordinates: [[1, 1]] },
          },
        ],
      },
      {
        routes: [
          {
            distance: 1,
            duration: 1,
            legs: [{ distance: 1, duration: 1 }],
            geometry: { coordinates: 'no' },
          },
        ],
      },
    ];
    malos.forEach(j => expect(() => osrmRuta(j)).toThrow());
  });
  it('guardarIA / restaurarIA devuelven el objeto exacto (borra claves que no existían)', () => {
    const o = mk();
    delete o.alojamientos;
    delete o.entra;
    const orig = plano(o);
    guardarIA(o);
    Object.assign(o, {
      costos: [],
      total: 1,
      alojamientos: [{ x: 1 }],
      entra: false,
      notaRuta: 'n',
      rutaSel: { ida: 'chile' },
      rutaInfo: { calc: '' },
    });
    restaurarIA(o);
    expect(plano(o)).toEqual(orig);
    expect('alojamientos' in o || '_ia' in o || 'rutaSel' in o || 'notaRuta' in o).toBe(false);
    const p = mk(),
      po = plano(p);
    restaurarIA(p);
    expect(plano(p)).toEqual(po);
  });
  it('ajusteViaje acota las horas de manejo a 4..12', () => {
    const o = mk(),
      vs = variantesRuta(o.ruta.ida.map((p: O) => [p.lat, p.lng])),
      ch = vs.find((v: O) => v.id === 'chile');
    const n = (h: number) =>
      ajusteViaje(o, ch, vs[0], { transporte: 'auto', horas: h, personas: 2 }, PRM_DEF, null).hmax;
    expect([n(1), n(99), n(8)]).toEqual([4, 12, 8]);
    expect(
      ajusteViaje(o, ch, vs[0], { transporte: 'micro', horas: 5, personas: 2 }, PRM_DEF, null).hmax
    ).toBe(12);
  });
  it('una fila por noche de paso, base con noches nuevas, nota, sin referrer y restauración exacta', async () => {
    const { R, plan, calls } = entorno();
    const o = mk(),
      orig = plano(o);
    await R.elegirRuta(o, plan, 'ida', 'chile', pasos, () => {});
    const a = o.alojamientos,
      nIda = o.rutaInfo.ida.noches,
      nVue = o.rutaInfo.vuelta.noches;
    expect(a.filter((x: O) => x.rol === 'paso').length).toBe(nIda + nVue);
    expect(a[nIda].rol).toBe('Base');
    expect(a[nIda].noches).toBe(Math.max(0, 3 + 1 - nIda - nVue));
    a.filter((x: O) => x.rol === 'paso').forEach((x: O) =>
      expect([x.noches, x.precio_noche, !!x.localidad]).toEqual([1, 70000, true])
    );
    expect(o.notaRuta).toMatch(
      /^Ruta elegida: ida por Chile \(cruce Pehuenche, regreso Mamuil Malal\) y vuelta por la ruta principal\. El resumen/
    );
    expect(o.rutaInfo.calc).toBe('');
    expect(calls.every(c => c.init?.referrerPolicy === 'no-referrer')).toBe(true);
    expect(Math.abs(o.total - o.costos.reduce((s: number, c: O) => s + c.monto, 0))).toBeLessThan(
      1e-6
    );
    await R.elegirRuta(o, plan, 'ida', 'principal', null, () => {});
    expect(plano(o)).toEqual(orig);
  });
  it('sin nombre de Nominatim: km aproximado desde la salida', async () => {
    const { R, plan } = entorno({ nomFalla: true });
    const o = mk();
    await R.elegirRuta(o, plan, 'ida', 'chile', pasos, () => {});
    const noches = o.ruta.ida.filter((p: O) => p.tipo === 'paso');
    expect(noches.length).toBeGreaterThan(0);
    noches.forEach((p: O) =>
      expect(p.lugar).toMatch(/^Noche de paso, km [1-9]\d* desde (Mendoza|Villa Traful)$/)
    );
    expect(o.rutaInfo.nombresAprox).toBe(true);
    expect(
      o.costos.some((c: O) => /Noche de paso \(ida\) en km \d+ desde Mendoza/.test(c.concepto))
    ).toBe(true);
  });
  it('si OSRM falla en parte, cachea las que llegaron; calc nunca queda colgado', async () => {
    const { R, plan } = entorno({ osrmFalla: ['-35.98'] });
    const o = mk();
    await R.elegirRuta(o, plan, 'ida', 'chile', pasos, () => {});
    expect(o.rutaInfo.calc).toBe('');
    expect(o.rutaInfo.real).toBe(false);
    expect(R.mapas[Object.keys(R.mapas)[0]].osrm.principal).toBeTruthy();
  });
  it('lista blanca de sentido, ruta y pasos', async () => {
    const malos: [string, string, { sal: string; ent: string } | null][] = [
      ['adentro', 'chile', pasos],
      ['ida', 'inventada', null],
      ['ida', 'chile', { sal: 'Nada', ent: 'Mamuil Malal' }],
      ['ida', 'directa', pasos],
    ];
    for (const [d, id, ps] of malos) {
      const { R, plan, calls } = entorno();
      const o = mk();
      await R.elegirRuta(o, plan, d, id, ps, () => {});
      expect(calls.length).toBe(0);
      expect(!o.rutaSel && !o._ia).toBe(true);
    }
  });
  it('una sola línea «Noches de paso (ida y vuelta)» se reparte (no se cobra doble)', async () => {
    const { R, plan } = entorno();
    const o = mk();
    o.costos = [
      { concepto: 'Alojamiento base', monto: 300000 },
      { concepto: 'Noches de paso (ida y vuelta)', monto: 140000 },
    ];
    o.alojamientos = [
      { rol: 'Noche de paso ida', localidad: 'Neuquén', noches: 1, precio_noche: 70000 },
      { rol: 'Base', localidad: 'Villa Traful', noches: 3, precio_noche: 100000 },
      { rol: 'Noche de paso vuelta', localidad: 'Neuquén', noches: 1, precio_noche: 70000 },
    ];
    await R.elegirRuta(o, plan, 'ida', 'directa', null, () => {});
    const pasoC = o.costos.filter((c: O) => /^Noche de paso/.test(c.concepto));
    expect(pasoC.length).toBeGreaterThan(0);
    pasoC.forEach((c: O) => expect(c.monto).toBe(70000));
  });
  it('entra se decide con el total que se muestra (redondeado por fila)', () => {
    const o: O = { rutaSel: { ida: 'chile' }, alojamientos: [] };
    const a = {
      costos: [
        { concepto: 'Alojamiento', monto: 60000 },
        { concepto: 'Combustible y peajes (+1 km)', monto: 208.4 },
        { concepto: 'Comidas', monto: 39791.7 },
      ],
      total: 60000 + 208.4 + 39791.7,
      ida: { paradas: [], km: 1, horas: 1, noches: 0 },
      vuelta: { paradas: [], km: 1, horas: 1, noches: 0 },
      noEntra: false,
      real: true,
      pPaso: 0,
    };
    aplicarRuta(o, a, { monto: 100000, modo: 'max' }, false, 'nota', false);
    expect([o.total, o.entra]).toEqual([100000, true]);
  });
});

describe('nombreLugar (Nominatim)', () => {
  it('no cachea errores, espera entre pedidos y persiste (máx. 300)', async () => {
    const guardado: Record<string, string> = {};
    const esperas: number[] = [];
    let n = 0;
    const R = crearRutas({
      haySesion: () => false,
      apiFetch: async () => ({}),
      storage: { getItem: k => guardado[k] || null, setItem: (k, v) => void (guardado[k] = v) },
      dormir: async ms => void esperas.push(ms),
      fetch: (async () =>
        ++n === 1
          ? { ok: false, json: async () => ({}) }
          : {
              ok: true,
              json: async () => ({ address: { city: 'Zapala', state: 'Neuquén' } }),
            }) as unknown as typeof fetch,
    });
    expect(await R.nombreLugar(-39, -70)).toBe('');
    expect(Object.keys(R.NOMBRES)).toEqual([]);
    expect(await R.nombreLugar(-39, -70)).toBe('Zapala, Neuquén');
    expect(esperas.some(ms => ms > 0 && ms <= 1100)).toBe(true);
    expect(JSON.parse(guardado.ruta2027_nombres2)).toEqual({ '-39.00,-70.00': 'Zapala, Neuquén' });
    await R.nombreLugar(-39, -70);
    expect(n).toBe(2);
    for (let i = 0; i < 320; i++) R.NOMBRES['k' + i] = 'n';
    R.guardarNombres();
    expect(Object.keys(JSON.parse(guardado.ruta2027_nombres2)).length).toBe(300);
  });
});

describe('ruta-ors (v1): respaldo por el Worker', () => {
  const orsJson = {
    routes: [
      {
        distance: 5000,
        duration: 300,
        legs: [{ distance: 5000, duration: 300 }],
        geometry: {
          coordinates: [
            [-68.8, -32.9],
            [-68.7, -32.8],
          ],
        },
      },
    ],
  };
  const armar = (sesion: boolean, osrmOk2: boolean) => {
    const calls: unknown[] = [];
    const R = crearRutas({
      haySesion: () => sesion,
      apiFetch: async (m, r, b) => {
        calls.push([m, r, b]);
        return orsJson;
      },
      fetch: (async () => {
        if (!osrmOk2) throw new Error('osrm caido');
        return {
          ok: true,
          json: async () => ({
            routes: [
              {
                distance: 1000,
                duration: 60,
                legs: [{ distance: 1000, duration: 60 }],
                geometry: {
                  coordinates: [
                    [1, 2],
                    [3, 4],
                  ],
                },
              },
            ],
          }),
        };
      }) as unknown as typeof fetch,
    });
    return { R, calls };
  };
  const pts = [
    [-32.9, -68.8],
    [-32.8, -68.7],
  ];
  it('OSRM responde: no se llama al Worker', async () => {
    const { R, calls } = armar(true, true);
    expect((await R.rutaCaminos(pts)).km).toBe(1);
    expect(calls.length).toBe(0);
  });
  it('OSRM cae y hay sesión: usa /api/ruta con las coordenadas', async () => {
    const { R, calls } = armar(true, false);
    const r = await R.rutaCaminos(pts);
    expect([r.km, r.legs.length, r.geom[0]]).toEqual([5, 1, [-32.9, -68.8]]);
    expect(calls[0]).toEqual(['POST', '/api/ruta', { coords: pts }]);
  });
  it('OSRM cae y no hay sesión: sigue fallando', async () => {
    const { R, calls } = armar(false, false);
    await expect(R.rutaCaminos(pts)).rejects.toThrow();
    expect(calls.length).toBe(0);
  });
});
