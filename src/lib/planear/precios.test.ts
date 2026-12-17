// Precios en vivo de «Para tus fechas» (recExtraer, recIAExtraer, recEtiqueta, tope diario y recPeaje de la v1, c960582).
import { describe, expect, it } from 'vitest';
import {
  peajeNuevo, recCargar, recEtiqueta, recExtraer, recGastar, recGuardar, recIAValida, recUso, REC_TOPE, type RecEstado,
} from './precios';

const PRM = { usd: 1570, clp: 1.6, brl: 280, uyu: 38 };
const mem = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v),
  } as unknown as Storage;
};

describe('recExtraer', () => {
  it('toma el precio por noche más bajo, prefiere sitios oficiales y lee «por persona»', () => {
    const items = [
      { url: 'https://hotel.com/a', title: 'Hotel A', desc: 'desde $ 45.000 por noche' },
      { url: 'https://otro.com/b', title: 'Cabañas', desc: 'Tarifa $ 30.000 la noche por persona' },
      { url: 'https://turismo.gob.ar/x', title: 'Oficial', desc: 'hospedaje $ 60.000 por noche' },
    ];
    const r = recExtraer(items, 'Argentina', PRM)!;
    expect(r.dom).toBe('turismo.gob.ar');
    expect(r.ars).toBe(60000);
    const sinOf = recExtraer(items.slice(0, 2), 'Argentina', PRM)!;
    expect(sinOf).toMatchObject({ ars: 30000, persona: true, dom: 'otro.com' });
  });
  it('convierte monedas, descarta montos fuera de rango y sin «noche»', () => {
    expect(recExtraer([{ url: 'https://x.cl', title: '', desc: 'CLP 50.000 por noche' }], 'Chile', PRM)!.ars).toBe(80000);
    expect(recExtraer([{ url: 'https://x.com', title: '', desc: '$ 500 por noche' }], 'Argentina', PRM)).toBeNull();
    expect(recExtraer([{ url: 'https://x.com', title: '', desc: '$ 50.000 la excursión' }], 'Argentina', PRM)).toBeNull();
    expect(recExtraer([{ url: 'https://x.com', title: '', desc: 'BRL 300 por noche' }], 'Argentina', PRM)).toBeNull();
    expect(recExtraer([], 'Paraguay', PRM)).toBeNull();
  });
});

describe('recIAValida', () => {
  const items = [{ url: 'https://www.hostal.com/p', title: 'Hostal', desc: 'noche $ 52.000' }];
  it('acepta solo un monto escrito en la página del dominio que nombra la IA', () => {
    expect(recIAValida({ monto: 52000, moneda: 'ARS', dominio: 'hostal.com' }, items, 'Argentina', PRM)).toMatchObject({
      ars: 52000, dom: 'hostal.com', ia: true,
    });
    expect(recIAValida({ monto: 40000, moneda: 'ARS', dominio: 'hostal.com' }, items, 'Argentina', PRM)).toBeNull();
    expect(recIAValida({ monto: 52000, moneda: 'ARS', dominio: 'otro.com' }, items, 'Argentina', PRM)).toBeNull();
    expect(recIAValida({ monto: 52000, moneda: 'EUR', dominio: 'hostal.com' }, items, 'Argentina', PRM)).toBeNull();
    expect(recIAValida(null, items, 'Argentina', PRM)).toBeNull();
  });
});

describe('tope diario y guardado (ruta2027_rec)', () => {
  it('cuenta por día y se renueva al cambiar la fecha', () => {
    const st = mem();
    const E: RecEstado = recCargar(st);
    expect(recUso(E, '2027-02-13')).toBe(0);
    for (let i = 0; i < REC_TOPE; i++) recGastar(E, '2027-02-13', st);
    expect(recUso(E, '2027-02-13')).toBe(12);
    expect(recUso(E, '2027-02-14')).toBe(0);
    E.vivos['a|b'] = { ars: 50000, ts: 1 };
    recGuardar(E, st);
    expect(recCargar(st).vivos['a|b']).toEqual({ ars: 50000, ts: 1 });
  });
  it('un guardado roto no rompe', () => {
    const st = mem();
    st.setItem('ruta2027_rec', '{roto');
    expect(recCargar(st).vivos).toEqual({});
  });
});

describe('recEtiqueta', () => {
  const ahora = new Date(2027, 1, 13, 18, 0).getTime();
  it('dice de dónde y de cuándo es el precio', () => {
    expect(recEtiqueta(null, ahora)).toBe('sin precio cargado');
    expect(recEtiqueta({ tipo: 'guardado', ts: new Date(2027, 0, 5).getTime() }, ahora)).toBe('guardado el 5/1');
    expect(recEtiqueta({ tipo: 'cotizacion', ts: 0 }, ahora)).toBe('cotización, sin fecha');
    expect(recEtiqueta({ tipo: 'vivo', ts: new Date(2027, 1, 13, 9, 5).getTime(), dom: 'x.com' }, ahora)).toBe('de hoy 09:05 · visto en x.com');
    expect(recEtiqueta({ tipo: 'ia', ts: new Date(2027, 1, 12, 20, 0).getTime(), dom: 'y.com' }, ahora)).toBe(
      'leído por IA de y.com, a confirmar · hace 22 h'
    );
    expect(recEtiqueta({ tipo: 'vivo', ts: new Date(2027, 1, 1).getTime() }, ahora)).toBe('visto el 1/2');
  });
});

describe('peajeNuevo', () => {
  it('guarda, borra y descarta valores malos o claves peligrosas', () => {
    expect(peajeNuevo({}, 'bariloche', '6.500', '2027-02-13')).toEqual({ bariloche: { valor: 6500, fecha: '2027-02-13' } });
    expect(peajeNuevo({ bariloche: { valor: 1 } }, 'bariloche', '', '2027-02-13')).toEqual({});
    expect(peajeNuevo({}, 'bariloche', '-3', 'x')).toBeNull();
    expect(peajeNuevo({}, '__proto__', '10', 'x')).toBeNull();
  });
});
