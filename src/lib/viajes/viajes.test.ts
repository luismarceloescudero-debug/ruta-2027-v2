import { describe, expect, it } from 'vitest';
import { gpxViaje, nombreArchivoGpx } from '../nucleo/nucleo.js';
import oraculo from './fixtures/ruta-v1.json';
import { nombreArchivoIcs, viajeIcs } from './ics';
import { leerTicket } from './ticket';
import {
  conCheck,
  conPendiente,
  conPrecio,
  leerViaje,
  camposViaje,
  opcionesLugares,
  precioCambio,
  promptItinerario,
  tarjetaViaje,
  textoIA,
  tramosViaje,
} from './viajes';

type O = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
// El viaje de ejemplo: la opción del oráculo con la ruta por Chile aplicada, guardada como viaje
const viaje = (): O => {
  const o = JSON.parse(JSON.stringify(oraculo.casos[0].resultado));
  return {
    id: 't_ej',
    kind: 'trip',
    nombre: 'Traful por Chile',
    desde: '2027-02-12',
    hasta: '2027-02-16',
    ruta: o.ruta,
    alojamientos: o.alojamientos,
    total: 'ARS ' + o.total,
    checklist: [
      { t: 'Cabaña', ok: true },
      { t: 'Seguro', ok: false },
    ],
    lugares: ['a', 'b'],
  };
};

describe('lista y ficha', () => {
  it('tarjeta: fechas, lugares, total y reservas como viewViajes', () => {
    const c = tarjetaViaje(viaje());
    expect(c.linea1).toBe('12/2/2027 al 16/2/2027');
    expect(c.linea2).toBe('2 lugares, total estimado ARS 1084415');
    expect(c.reservas).toBe('Reservas: 1 de 2 hechas');
    expect(tarjetaViaje({ nombre: 'x' }).linea1).toBe('Sin fechas');
  });
  it('precioCambio: badge solo con 3 % o más', () => {
    expect(precioCambio({ precios: [{ total: 100 }] })).toBeNull();
    expect(precioCambio({ precios: [{ total: 100, cur: 'ARS' }, { total: 90 }] })).toEqual({
      pct: -10,
      dif: -10,
      cur: 'ARS',
    });
    expect(tarjetaViaje({ precios: [{ total: 100 }, { total: 102 }] }).precio).toBeNull();
    expect(tarjetaViaje({ precios: [{ total: 100 }, { total: 110 }] }).precio).toEqual({
      baja: false,
      txt: 'Subió 10%',
    });
  });
  it('leerViaje como readTrip: nombre por defecto y recorta', () => {
    const t = leerViaje(
      { id: 't1', createdAt: 1, gastos: [1] },
      { ...camposViaje({}), nombre: '  ', presupuesto: ' USD 10 ', lugares: ['p1'] }
    );
    expect(t).toMatchObject({
      id: 't1',
      kind: 'trip',
      nombre: 'Viaje sin nombre',
      presupuesto: 'USD 10',
      lugares: ['p1'],
      gastos: [1],
    });
  });
  it('opcionesLugares: elegidos primero, sin tips', () => {
    const ps = [
      { id: 'a', nombre: 'Z', region: 'Cuyo', tipo: 'naturaleza' },
      { id: 'b', nombre: 'A', region: 'Cuyo', tipo: 'naturaleza' },
      { id: 'c', nombre: 'T', tipo: 'tip' },
    ] as O[];
    expect(opcionesLugares(ps as never, ['a']).map(p => p.id)).toEqual(['a', 'b']);
  });
  it('checklist, pendientes y precio sin tocar el original', () => {
    const t = viaje();
    expect(conCheck(t, 1, true).checklist[1].ok).toBe(true);
    expect(t.checklist[1].ok).toBe(false);
    expect(conPendiente(t, 'Nafta').checklist.slice(-1)[0]).toEqual({ t: 'Nafta', ok: false });
    expect(conPrecio(t, '$ 1.000.000', '2027-01-01')!.precios).toEqual([
      { f: '2027-01-01', total: 1000000, cur: 'ARS', nota: 'cotizado' },
    ]);
    expect(conPrecio(t, 'abc', '2027-01-01')).toBeNull();
  });
  it('iniciar viaje: tramos de Google Maps solo https', () => {
    const tr = tramosViaje(viaje());
    expect(tr.length).toBeGreaterThan(0);
    tr.forEach(u => expect(u).toMatch(/^https:\/\/www\.google\.com\/maps\/dir\//));
    expect(tramosViaje({})).toEqual([]);
  });
  it('itinerario: sin lugares no hay prompt; con lugares suma comidas de la provincia', () => {
    const ps = [
      { id: 'a', nombre: 'Lago', provincia: 'Neuquén', tipo: 'naturaleza' },
      { id: 'g', nombre: 'Parrilla', provincia: 'Neuquén', tipo: 'gastronomia' },
    ] as O[];
    expect(promptItinerario({ lugares: [] }, ps as never)).toBeNull();
    expect(promptItinerario({ nombre: 'X', lugares: ['a'] }, ps as never)).toMatch(/Parrilla/);
    expect([textoIA('hola'), textoIA({ itinerario: 'día 1' }), textoIA(null)]).toEqual([
      'hola',
      'día 1',
      '',
    ]);
  });
});

describe('GPX e ICS válidos del viaje de ejemplo', () => {
  it('GPX parsea como XML con ruta y puntos', () => {
    const x = gpxViaje(viaje());
    const doc = new DOMParser().parseFromString(x, 'application/xml');
    expect(doc.getElementsByTagName('parsererror').length).toBe(0);
    expect(doc.documentElement.nodeName).toBe('gpx');
    expect(
      doc.getElementsByTagName('rtept').length +
        doc.getElementsByTagName('trkpt').length +
        doc.getElementsByTagName('wpt').length
    ).toBeGreaterThan(2);
    expect(nombreArchivoGpx('Traful por Chile')).toBe('traful-por-chile');
  });
  it('ICS: un VEVENT de día completo, CRLF y líneas de 75 como máximo', () => {
    const ics = viajeIcs(viaje(), new Date('2027-01-01T10:00:00Z'))!;
    expect(ics.startsWith('BEGIN:VCALENDAR\r\n')).toBe(true);
    expect(ics).toContain('DTSTART;VALUE=DATE:20270212\r\n');
    expect(ics).toContain('DTEND;VALUE=DATE:20270217\r\n');
    expect(ics).toContain('DTSTAMP:20270101T100000Z');
    expect(ics.split('\r\n').every(l => l.length <= 75)).toBe(true);
    expect(
      ics
        .replace(/\r\n$/, '')
        .split('\r\n')
        .filter(l => !l.startsWith(' '))
        .map(l => l.split(/[:;]/)[0])
    ).toEqual([
      'BEGIN',
      'VERSION',
      'PRODID',
      'BEGIN',
      'UID',
      'DTSTAMP',
      'DTSTART',
      'DTEND',
      'SUMMARY',
      'DESCRIPTION',
      'LOCATION',
      'END',
      'END',
    ]);
    expect(nombreArchivoIcs('Traful por Chile')).toBe('traful-por-chile.ics');
  });
});

describe('leerTicket (gastos.test.js de la v1, con OCR e IA simulados)', () => {
  it('si el OCR falla o vence, se corta el worker antes de probar la IA (revisión)', async () => {
    let cortado = 0;
    await leerTicket({ type: 'image/jpeg', size: 10 } as File, {
      ocr: async () => {
        throw new Error('tiempo');
      },
      cortar: async () => void cortado++,
      ia: null,
    });
    expect(cortado).toBe(1);
  });
  const f = { type: 'image/jpeg', size: 1000 } as File;
  const sinOcr = async () => {
    throw new Error('sin_ocr');
  };
  it('OCR primero; IA si el OCR no lee; mensajes claros', async () => {
    const ocr = await leerTicket(f, {
      ocr: async () => 'YPF\nTOTAL $ 52.000\n03/01/2027 10:22',
      ia: null,
      ahora: () => Date.parse('2026-11-28T12:00:00'),
    });
    expect(ocr).toMatchObject({
      via: 'ocr',
      ticket: { monto: 52000, comercio: 'YPF', rubro: 'nafta' },
    });
    const ok = await leerTicket(f, {
      ocr: sinOcr,
      ia: async () => ({
        comercio: 'YPF',
        monto: 52000,
        moneda: 'ARS',
        rubro: 'nafta',
        litros: 24.3,
        precioLitro: 2140,
        fecha: '2027-01-03',
      }),
    });
    expect(ok).toMatchObject({ via: 'ia', ticket: { monto: 52000 } });
    const sinImg = await leerTicket(f, {
      ocr: sinOcr,
      ia: async () => {
        throw { code: 'sin_imagenes' };
      },
    });
    expect('error' in sinImg && sinImg.error).toMatch(/a mano/i);
    const nada = await leerTicket(f, { ocr: sinOcr, ia: async () => ({ monto: null }) });
    expect('error' in nada && nada.error).toMatch(/no pude leer/i);
    const sinIa = await leerTicket(f, { ocr: sinOcr, ia: null });
    expect('error' in sinIa && sinIa.error).toMatch(/a mano/i);
    const pdf = await leerTicket({ type: 'application/pdf', size: 10 } as File, {
      ocr: sinOcr,
      ia: null,
    });
    expect('error' in pdf && pdf.error).toMatch(/imagen/i);
    const grande = await leerTicket({ type: 'image/jpeg', size: 50 * 1024 * 1024 } as File, {
      ocr: sinOcr,
      ia: null,
    });
    expect('error' in grande && grande.error).toMatch(/pesa/i);
  });
});
