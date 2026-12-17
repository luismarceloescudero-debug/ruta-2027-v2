// Oráculo: tests/js/ficha.test.js y tests/js/lugares.test.js (M1a, busquedaAloj) de ruta-2027 (c960582).
// La v1 devuelve HTML; la v2 devuelve datos (Item[]) que React dibuja. Mismas entradas, mismos links y avisos.
// Diferencia a propósito: Booking/Airbnb van directo, sin /ir?u= (ver docs/specs/fase-5.md).
import { describe, expect, it } from 'vitest';
import { armarConsulta, contactoValido, puedeConsultar, anotarConsulta } from './nucleo/nucleo.js';
import {
  busquedaAloj,
  candidatoALugar,
  CONSULTAS_CLAVE,
  consultaAnotar,
  consultasLeer,
  contactoAviso,
  fichaDatos,
  filtrar,
  agrupar,
  leerLugar,
  msgIA,
  reelEtq,
  reelUrl,
  type Item,
  type CamposLugar,
} from './lugares';

const PLAN = { salida: 'Mendoza, Mendoza', desde: '2027-03-24', hasta: '2027-03-28', personas: 2 };
const ALOJ = {
  id: 'ig_Zz9', kind: 'place', nombre: 'Cabana del Lago', tipo: 'alojamiento', localidad: 'Merlo',
  provincia: 'San Luis', estado: 'quiero', contacto: { wa: '+54 9 2611 234567', mail: 'hola@cabana.com' },
};
const HOY = '2026-12-04';
const ficha = (p: Record<string, unknown>, plan: Record<string, unknown> = PLAN, cs: unknown[] = [], ll?: number[]) =>
  fichaDatos({ kind: 'place', ...p } as never, plan, { cs, hoy: HOY, ll });
const todos = (f: ReturnType<typeof fichaDatos>): Item[] => [...f.ver, ...f.reservar, ...f.consultar];
const accion = (f: ReturnType<typeof fichaDatos>, a: string) => {
  const it = todos(f).find(i => i.t === 'link' && i.acc === a);
  return it && it.t === 'link' ? it.href : null;
};
const avisos = (f: ReturnType<typeof fichaDatos>) =>
  todos(f).filter(i => i.t === 'aviso').map(i => (i as { txt: string }).txt).join('\n');

describe('reelUrl y reelEtq (M1a)', () => {
  it('usa el link por safeUrl y reconstruye ig_<codigo> si falta', () => {
    expect(reelUrl({ id: 'p1', link: 'https://www.instagram.com/reel/AbC_1-x/' })).toBe('https://www.instagram.com/reel/AbC_1-x/');
    expect(reelUrl({ id: 'ig_AbC_1-x', link: '' })).toBe('https://www.instagram.com/reel/AbC_1-x/');
    expect(reelUrl({ id: 'ig_AbC', link: 'http://instagram.com/reel/AbC/' })).toBe('https://www.instagram.com/reel/AbC/');
    expect(reelUrl({ id: 'p1', link: '' })).toBe('');
    expect(reelUrl({ id: 'p1', link: 'javascript:alert(1)' })).toBe('');
    expect(reelUrl({ id: 'ig_a"><script>', link: '' })).toBe('');
  });
  it('no inventa /reel/ cuando el link era una publicación /p/', () => {
    expect(reelUrl({ id: 'ig_AbC', link: 'http://instagram.com/p/AbC/' })).toBe('https://www.instagram.com/p/AbC/');
    expect(reelUrl({ id: 'ig_AbC', link: 'texto raro' })).toBe('');
    expect(reelUrl({ id: 'ig_AbC', link: '' })).toBe('https://www.instagram.com/reel/AbC/');
  });
  it('etiqueta: Ver reel o Ver publicación', () => {
    expect(reelEtq('https://www.instagram.com/reel/AbC/')).toBe('Ver reel');
    expect(reelEtq('https://www.instagram.com/p/AbC/')).toBe('Ver publicación');
  });
});

describe('busquedaAloj (lugares.test.js)', () => {
  it('con coordenadas, Booking por latitud/longitud y Airbnb por caja del mapa', () => {
    const r = busquedaAloj({ loc: 'Santa Rosa, La Pampa', ll: [-36.6203, -64.2906], pers: 2, nivel: 1 });
    expect(r.booking).toMatch(/ss=Santa%20Rosa%2C%20La%20Pampa%2C%20Argentina/);
    expect(r.booking).toMatch(/&latitude=-36\.6203&longitude=-64\.2906&dest_type=latlong/);
    expect(r.airbnb).toMatch(/ne_lat=-36\.5203&ne_lng=-64\.1906&sw_lat=-36\.7203&sw_lng=-64\.3906&search_by_map=true/);
  });
  it('sin coordenadas no inventa ninguna y un lugar de Chile no recibe «, Argentina»', () => {
    const r = busquedaAloj({ loc: 'Temuco, Araucanía, Chile', pers: 2, nivel: 0 });
    expect(r.booking).not.toMatch(/latitude|Argentina/);
    expect(r.airbnb).not.toMatch(/ne_lat/);
    expect(r.booking).toMatch(/ss=Temuco%2C%20Araucan%C3%ADa%2C%20Chile/);
    expect(busquedaAloj({ loc: 'Santa Rosa', ll: [0, 0], pers: 2 }).booking).not.toMatch(/latitude/);
  });
});

describe('fichaDatos (ficha.test.js)', () => {
  it('el reel sale de reelUrl y no aparece sin ninguno', () => {
    expect(accion(ficha(ALOJ), 'reel')).toBe('https://www.instagram.com/reel/Zz9/');
    expect(accion(ficha({ ...ALOJ, id: 'p1', link: 'https://www.instagram.com/p/AbC/' }), 'reel')).toBe('https://www.instagram.com/p/AbC/');
    expect(accion(ficha({ ...ALOJ, id: 'p1' }), 'reel')).toBeNull();
  });
  it('Google Maps y Cómo llegar (solo con salida en el plan)', () => {
    const f = ficha(ALOJ);
    expect(accion(f, 'maps')).toMatch(/^https:\/\/www\.google\.com\/maps\/search\/\?api=1&query=Cabana%20del%20Lago%2C%20Merlo%2C%20San%20Luis%2C%20Argentina$/);
    expect(accion(f, 'llegar')).toMatch(/^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&origin=Mendoza%2C%20Mendoza%2C%20Argentina&destination=Cabana/);
    const sin = ficha(ALOJ, { ...PLAN, salida: '' });
    expect(accion(sin, 'llegar')).toBeNull();
    expect(avisos(sin)).toMatch(/cargá tu salida en Planear/);
  });
  it('Booking y Airbnb solo si es alojamiento y con las fechas del plan', () => {
    const f = ficha(ALOJ);
    expect(accion(f, 'booking')).toMatch(/^https:\/\/www\.booking\.com\/searchresults.*checkin=2027-03-24&checkout=2027-03-28/);
    expect(accion(f, 'airbnb')).toMatch(/airbnb\.com\.ar.*checkin=2027-03-24/);
    const sf = ficha(ALOJ, { ...PLAN, desde: '', hasta: '' });
    expect(accion(sf, 'booking')).toBeNull();
    expect(accion(sf, 'airbnb')).toBeNull();
    expect(avisos(sf)).toMatch(/Elegí fechas en Planear/);
    const comida = ficha({ ...ALOJ, tipo: 'comida' });
    expect(accion(comida, 'booking')).toBeNull();
    expect(avisos(comida)).not.toMatch(/Elegí fechas en Planear para reservar/);
  });
  it('wa.me y mailto son exactamente los de armarConsulta', () => {
    const c = armarConsulta(ALOJ, PLAN, '');
    const f = ficha(ALOJ);
    expect(accion(f, 'wa')).toBe(c.wa);
    expect(accion(f, 'mail')).toBe(c.mail);
    expect(c.wa).toMatch(/^https:\/\/wa\.me\/5492611234567\?text=/);
    expect(c.mail).toMatch(/^mailto:hola@cabana\.com\?subject=/);
  });
  it('Gmail web con encodeURIComponent y Copiar mensaje con el texto de armarConsulta', () => {
    const c = armarConsulta(ALOJ, PLAN, '');
    const f = ficha(ALOJ);
    expect(accion(f, 'gmail')).toBe(
      `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent('hola@cabana.com')}&su=${encodeURIComponent(c.asunto)}&body=${encodeURIComponent(c.texto)}`
    );
    const cp = f.consultar.find(i => i.t === 'copiar');
    expect(cp && cp.t === 'copiar' && cp.txt).toBe(c.texto);
  });
  it('sin contacto no hay wa.me ni mailto, y dice que falta', () => {
    const f = ficha({ ...ALOJ, contacto: undefined });
    expect(accion(f, 'wa')).toBeNull();
    expect(accion(f, 'mail')).toBeNull();
    expect(accion(f, 'gmail')).toBeNull();
    expect(avisos(f)).toMatch(/Falta el WhatsApp|Falta el mail/);
    const solo = ficha({ ...ALOJ, contacto: { mail: 'hola@cabana.com' } });
    expect(accion(solo, 'wa')).toBeNull();
    expect(accion(solo, 'mail')).toBeTruthy();
  });
  it('sin fechas no hay consulta y se avisa', () => {
    const f = ficha(ALOJ, { ...PLAN, desde: '' });
    expect(accion(f, 'wa')).toBeNull();
    expect(accion(f, 'mail')).toBeNull();
    expect(avisos(f)).toMatch(/Elegí fechas en Planear/);
  });
  it('tope diario y una consulta por negocio ocultan el botón y lo explican', () => {
    const diez = Array.from({ length: 10 }, (_, i) => ({ lugar: 'otro' + i, fecha: HOY, estado: 'enviada' }));
    const t = ficha(ALOJ, PLAN, diez);
    expect(accion(t, 'wa')).toBeNull();
    expect(avisos(t)).toMatch(/10 consultas por día/);
    const y = ficha(ALOJ, PLAN, [{ lugar: 'ig_Zz9', fecha: HOY, estado: 'enviada' }]);
    expect(accion(y, 'mail')).toBeNull();
    expect(avisos(y)).toMatch(/Ya consultaste/);
  });
  it('javascript: no genera enlace y todos los links son https o mailto', () => {
    const mal = { id: 'p1', nombre: '<img src=x onerror=alert(1)>"', tipo: 'alojamiento', link: 'javascript:alert(1)',
      contacto: { wa: 'javascript:alert(1)', mail: 'x@y.com"><script>' } };
    const f = ficha(mal);
    expect(JSON.stringify(todos(f))).not.toMatch(/javascript:/i);
    expect(accion(f, 'reel')).toBeNull();
    const hrefs = todos(ficha(ALOJ)).flatMap(i => (i.t === 'link' ? [i.href] : []));
    expect(hrefs.length).toBeGreaterThan(4);
    expect(hrefs.every(u => /^(https:\/\/|mailto:)/.test(u))).toBe(true);
  });
  it('nivel y coordenadas del plan llegan a Booking y Airbnb', () => {
    const f = ficha(ALOJ, { ...PLAN, nivel: 2 }, [], [-34.6, -58.4]);
    const b = decodeURIComponent(accion(f, 'booking')!);
    expect(b).toMatch(/order=bayesian_review_score/);
    expect(b).toMatch(/latitude=-34\.6&longitude=-58\.4&dest_type=latlong/);
    expect(decodeURIComponent(accion(f, 'airbnb')!)).toMatch(/superhost=true.*ne_lat=/);
    expect(decodeURIComponent(accion(ficha(ALOJ, { ...PLAN, nivel: 2 }), 'booking')!)).not.toMatch(/latitude=/);
    expect(decodeURIComponent(accion(ficha(ALOJ, { ...PLAN, nivel: 1 }), 'booking')!)).toMatch(/order=review_score_and_price/);
  });
  it('un tip sin ubicación no ofrece Google Maps ni Cómo llegar; con ubicación sí', () => {
    const tip = { id: 't1', nombre: 'Truco de millas', tipo: 'tip', link: 'https://www.instagram.com/reel/T1/' };
    const f = ficha(tip);
    expect(accion(f, 'maps')).toBeNull();
    expect(accion(f, 'llegar')).toBeNull();
    expect(accion(f, 'reel')).toBeTruthy();
    expect(accion(ficha({ ...tip, localidad: 'Merlo' }), 'maps')).toBeTruthy();
  });
  it('no muestra el precio', () => {
    expect(JSON.stringify(ficha({ ...ALOJ, precio: '$150.000 la noche' }))).not.toMatch(/150\.000/);
  });
  it('un % en el mail o el WhatsApp no cuela otro destinatario', () => {
    for (const mal of ['a%2Cb@x.com', 'a%0Ab@x.com', 'a%0D%0ABcc:z@x.com@x.com']) {
      expect(contactoValido(mal, '').mail).toBeUndefined();
      expect(JSON.stringify(ficha({ ...ALOJ, contacto: { mail: mal } }))).not.toMatch(/mailto:|mail\.google\.com/);
      expect(puedeConsultar([], { ...ALOJ, contacto: { mail: mal } }, 'mail', HOY).motivo).toBe('sin_contacto');
    }
    expect(JSON.stringify(ficha({ ...ALOJ, contacto: { wa: '54911%0A1234567' } }))).not.toMatch(/wa\.me/);
  });
});

const campos = (x: Partial<CamposLugar> = {}): CamposLugar => ({
  nombre: ' Casa ', localidad: 'Merlo', provincia: 'San Luis', region: 'Cuyo', tipo: 'alojamiento', estado: 'quiero',
  precio: '', link: '', nota: '', confirmar: false, mail: '', wa: '', ...x,
});

describe('leerLugar (readPlace) y contactoAviso', () => {
  it('guarda mail y WhatsApp válidos y descarta los inválidos', () => {
    expect(leerLugar({ id: 'p1' }, campos({ mail: ' hola@cabana.com ', wa: '+54 (9) 2611-234567' }), HOY).contacto)
      .toEqual({ mail: 'hola@cabana.com', wa: '5492611234567' });
    expect(leerLugar({ id: 'p1', contacto: { mail: 'viejo@x.com' } }, campos({ mail: 'no es mail', wa: '123' }), HOY).contacto).toBeUndefined();
    expect(leerLugar({ id: 'p1' }, campos({ mail: 'hola@cabana.com', wa: 'abc' }), HOY).contacto).toEqual({ mail: 'hola@cabana.com' });
  });
  it('conserva las claves de contacto que no son mail/wa', () => {
    expect(leerLugar({ id: 'p1', contacto: { mail: 'a@b.com', wa: '5491100000000', web: 'https://x.com' } }, campos(), HOY).contacto)
      .toEqual({ web: 'https://x.com' });
    expect(leerLugar({ id: 'p1', contacto: { wa: '5491100000000', web: 'https://x.com' } }, campos({ mail: 'nuevo@b.com' }), HOY).contacto)
      .toEqual({ web: 'https://x.com', mail: 'nuevo@b.com' });
  });
  it('recorta, pasa el link por safeUrl y pone kind y fecha del precio', () => {
    const p = leerLugar({ id: 'p1' }, campos({ link: 'javascript:alert(1)', precio: ' $40.000 ' }), HOY);
    expect(p).toMatchObject({ id: 'p1', kind: 'place', nombre: 'Casa', link: '', precio: '$40.000', precioFecha: HOY });
    expect(leerLugar({ id: 'p1' }, campos(), HOY).precioFecha).toBeUndefined();
  });
  it('contactoAviso', () => {
    expect(contactoAviso('no es mail', '')).toBe('El mail no parece válido.');
    expect(contactoAviso('', '123')).toMatch(/entre 8 y 15 dígitos/);
    expect(contactoAviso('hola@cabana.com', '+54 9 2611 234567')).toBe('');
    expect(contactoAviso('', '')).toBe('');
  });
});

const storageFalso = (ini: Record<string, string> = {}, falla = false) => {
  const m: Record<string, string> = { ...ini };
  return {
    m,
    getItem: (k: string) => (k in m ? m[k] : null),
    setItem: (k: string, v: string) => {
      if (falla) throw new Error('cuota');
      m[k] = String(v);
    },
  } as unknown as Storage & { m: Record<string, string> };
};

describe('consultas guardadas', () => {
  it('la segunda toma (pasados 5 días) es recordatorio y a la tercera no', () => {
    let cs = anotarConsulta([], ALOJ, 'wa', '2026-12-01');
    expect(cs[0].estado).toBe('enviada');
    expect(puedeConsultar(cs, ALOJ, 'wa', '2026-12-03').ok).toBe(false);
    expect(puedeConsultar(cs, ALOJ, 'wa', '2026-12-07').ok).toBe(true);
    cs = anotarConsulta(cs, ALOJ, 'wa', '2026-12-07');
    expect(cs[1].estado).toBe('recordatorio');
  });
  it('consultasLeer: un JSON roto no se pisa sin aviso', () => {
    const st = storageFalso({ [CONSULTAS_CLAVE]: '[{"lugar":"x"' });
    expect(consultasLeer(st)).toEqual([]);
    expect(st.m[CONSULTAS_CLAVE + '_roto']).toBe('[{"lugar":"x"');
    const st2 = storageFalso({ [CONSULTAS_CLAVE]: '{"no":"lista"}' });
    expect(consultasLeer(st2)).toEqual([]);
    expect(st2.m[CONSULTAS_CLAVE + '_roto']).toBe('{"no":"lista"}');
  });
  it('consultaAnotar: guarda una vez por lugar y día, y si falla devuelve el aviso', () => {
    const st = storageFalso();
    const av = (e: unknown) => 'AVISO:' + (e as Error).message;
    expect(consultaAnotar(st, ALOJ, 'wa', HOY, av)).toBe('');
    expect(consultaAnotar(st, ALOJ, 'mail', HOY, av)).toBe('');
    expect(JSON.parse(st.m[CONSULTAS_CLAVE]).length).toBe(1);
    expect(consultaAnotar(storageFalso({}, true), ALOJ, 'wa', HOY, av)).toMatch(/^AVISO:/);
  });
});

describe('lista: filtrar y agrupar (filtered / viewLugares)', () => {
  const L = [
    { id: 'a', kind: 'place', nombre: 'Zeta', region: 'Cuyo', tipo: 'naturaleza', localidad: 'Merlo' },
    { id: 'b', kind: 'place', nombre: 'Alfa', region: 'Cuyo', tipo: 'alojamiento', estado: 'visitado', cuenta: 'viajera' },
    { id: 'c', kind: 'place', nombre: 'Beta', region: 'Patagonia', tipo: 'gastronomia' },
    { id: 'd', kind: 'place', nombre: 'Sin región', tipo: 'experiencia' },
  ];
  const F0 = { region: '', tipo: '', estado: '' };
  it('busca en nombre, localidad, provincia, nota y cuenta (sin mayúsculas)', () => {
    expect(filtrar(L, 'MERLO', F0).map(p => p.id)).toEqual(['a']);
    expect(filtrar(L, 'viajera', F0).map(p => p.id)).toEqual(['b']);
  });
  it('filtra por región (sin región = A confirmar), tipo y estado (sin estado = quiero)', () => {
    expect(filtrar(L, '', { ...F0, region: 'A confirmar' }).map(p => p.id)).toEqual(['d']);
    expect(filtrar(L, '', { ...F0, tipo: 'gastronomia' }).map(p => p.id)).toEqual(['c']);
    expect(filtrar(L, '', { ...F0, estado: 'quiero' }).map(p => p.id)).toEqual(['a', 'c', 'd']);
  });
  it('agrupa en el orden de REGIONES y ordena por nombre', () => {
    expect(agrupar(L).map(([r, ps]) => [r, ps.map(p => p.nombre)])).toEqual([
      ['Patagonia', ['Beta']],
      ['Cuyo', ['Alfa', 'Zeta']],
      ['A confirmar', ['Sin región']],
    ]);
  });
});

describe('candidatos de la IA (showCands)', () => {
  it('normaliza región, tipo, link y recorta el nombre', () => {
    const p = candidatoALugar({ nombre: 'x'.repeat(200), region: 'Marte', tipo: 'raro', link: 'javascript:1', confirmar: 1 }, 'p_1', 5);
    expect(p).toEqual({
      id: 'p_1', kind: 'place', createdAt: 5, fuente: 'Claude', estado: 'quiero', nombre: 'x'.repeat(120),
      localidad: '', provincia: '', region: 'A confirmar', tipo: 'experiencia', precio: '', nota: '', link: '', confirmar: true,
    });
    expect(candidatoALugar({ nombre: 'Y', region: 'Cuyo', tipo: 'tip' }, 'p_2', 1)).toMatchObject({ region: 'Cuyo', tipo: 'tip' });
    // un tipo que es clave heredada de Object no cuenta como válido
    expect(candidatoALugar({ nombre: 'Z', tipo: 'constructor' }, 'p_3', 1).tipo).toBe('experiencia');
    expect(candidatoALugar({ nombre: 'Z', tipo: '__proto__' }, 'p_4', 1).tipo).toBe('experiencia');
  });
});

describe('msgIA', () => {
  it('mismos textos que la v1', () => {
    expect(msgIA('rate_limited', 'x')).toBe('La IA está ocupada. Esperá un minuto y probá de nuevo.');
    expect(msgIA('ia_no_autorizada', 'x')).toBe('La IA no está activa para tu código. Mirá Cuentas.');
    expect(msgIA('timeout', 'x')).toMatch(/tardó demasiado/);
    expect(msgIA('tope_diario', 'x', '', { tope: 'ia', limite: 50, renueva: '2026-12-18T00:00:00Z' })).toBe(
      'Llegaste al tope de consultas a la IA de hoy (50 por día). Se renueva a las 21:00 (hora de Argentina).'
    );
    expect(msgIA('otro', 'x', 'Por defecto')).toBe('Por defecto');
  });
});
