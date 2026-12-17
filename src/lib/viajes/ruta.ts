// Ruta, mapa y ruta elegida de ruta-2027/index.html (c960582): gmDir, urlEmbed, mapaKey, osrmRuta, rutaOSRM, rutaCaminos,
// guardarIA/restaurarIA, alojDeRuta, aplicarRuta, nombreLugar (Nominatim) y elegirRuta. Las cuentas son las del núcleo.
import {
  aMoneda,
  ajusteViaje,
  esPasoAl,
  idxBase,
  lugarQ,
  norm,
  okPt,
  PAIS_RE,
  PASOS,
  prmDe,
  totFilas,
  varianteChile,
  variantesRuta,
} from '../nucleo/nucleo.js';

type P = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export type LL = [number, number];
export type Variante = {
  id: string;
  key?: string;
  nombre: string;
  coords: LL[];
  sal?: string;
  ent?: string;
};
export type Osrm = { km: number; h: number; legs: { km: number; h: number }[]; geom: LL[] };
export type Mapa = {
  vs: Variante[];
  nombres: string[];
  osrm: Record<string, Osrm>;
  lfG?: Record<string, Osrm>;
  lfPed?: Record<string, Promise<void>>;
};
export type Sel = {
  ida: string;
  vuelta: string;
  idaPasos?: { sal: string; ent: string };
  vueltaPasos?: { sal: string; ent: string };
};

const enc = encodeURIComponent;
export const gmSearch = (q: string) => `https://www.google.com/maps/search/?api=1&query=${enc(q)}`;
export const paisDe_ = (t: string) => {
  const m = PAIS_RE.exec(norm(t));
  if (!m) return 'Argentina';
  const p = m[1];
  return p === 'brazil' || p === 'brasil'
    ? 'Brasil'
    : p === 'peru'
      ? 'Perú'
      : p[0].toUpperCase() + p.slice(1);
};
export const COL_RUTA = ['#FFC857', '#5EEAD4', '#B8A9FF'];
export const llTxt = (p: number[]) => (+p[0]).toFixed(5) + ',' + (+p[1]).toFixed(5);
export const llOk = (p: unknown): p is LL =>
  Array.isArray(p) &&
  typeof p[0] === 'number' &&
  typeof p[1] === 'number' &&
  isFinite(p[0]) &&
  isFinite(p[1]) &&
  Math.abs(p[0]) <= 90 &&
  Math.abs(p[1]) <= 180;
export function urlEmbed(c: unknown) {
  if (!Array.isArray(c) || c.length < 2 || !c.every(llOk)) return null;
  return (
    'https://maps.google.com/maps?saddr=' +
    enc(llTxt(c[0])) +
    '&daddr=' +
    c
      .slice(1)
      .map(p => enc(llTxt(p)))
      .join('%20to:') +
    '&hl=es&output=embed'
  );
}
export const gmDirLL = (c: number[][]) =>
  `https://www.google.com/maps/dir/?api=1&origin=${llTxt(c[0])}&destination=${llTxt(c[c.length - 1])}${c.length > 2 ? '&waypoints=' + enc(c.slice(1, -1).map(llTxt).join('|')) : ''}&travelmode=driving`;
export function gmDir(pts: P[]) {
  if (pts.length < 2) return '';
  // Con coordenadas no hay ambigüedad (y «Noche de paso, km N» no es un lugar que Google conozca)
  if (pts.every(okPt)) return gmDirLL(pts.map(p => [+p.lat, +p.lng]));
  const o = lugarQ(pts[0].lugar),
    d = lugarQ(pts[pts.length - 1].lugar),
    w = pts
      .slice(1, -1)
      .map(x => lugarQ(x.lugar))
      .join('|');
  return `https://www.google.com/maps/dir/?api=1&origin=${enc(o)}&destination=${enc(d)}${w ? '&waypoints=' + enc(w) : ''}&travelmode=driving`;
}

// ---- lo de la IA y la ruta elegida ----
export const RUTA_IA = ['costos', 'total', 'ruta', 'detalle', 'alojamientos', 'entra'];
const clon = <T>(x: T): T => JSON.parse(JSON.stringify(x));
export const iaDe = (o: P): P => (o._ia ? o._ia.v || o._ia : o);
export const baseIA = (o: P): P => {
  if (!o._ia) return o;
  const b = { ...o };
  RUTA_IA.forEach(k => delete b[k]);
  return Object.assign(b, clon(iaDe(o)));
};
export const guardarIA = (o: P) => {
  if (!o._ia)
    o._ia = {
      v: clon(Object.fromEntries(RUTA_IA.filter(k => k in o).map(k => [k, o[k]]))),
      no: RUTA_IA.filter(k => !(k in o)),
    };
};
// Vuelve exactamente a lo de la IA: borra lo que no existía y lo que agregó la ruta elegida
export const restaurarIA = (o: P) => {
  if (o._ia) {
    RUTA_IA.forEach(k => delete o[k]);
    Object.assign(o, clon(iaDe(o)));
  }
  delete o._ia;
  delete o.rutaInfo;
  delete o.rutaSel;
  delete o.notaRuta;
  delete o.rutaAplic;
};
// Al cargar: chips (rutaSel) y costos tienen que ser la misma ruta; si un cálculo quedó a medias, vuelve a lo de la IA
export function coherenciaRuta(o: unknown) {
  if (!o || typeof o !== 'object') return;
  const x = o as P;
  if (
    x.rutaSel &&
    (x.rutaAplic !== undefined ? x.rutaAplic !== JSON.stringify(x.rutaSel) : !x.notaRuta)
  )
    restaurarIA(x);
}
const nombreSent = (v: Variante | null, dir: string) =>
  !v || v.id === 'principal'
    ? 'la ruta principal'
    : v.id === 'directa'
      ? 'la ruta directa'
      : v.id === 'chile'
        ? 'Chile' +
          (v.sal && v.ent
            ? ` (cruce ${dir === 'ida' ? v.sal : v.ent}, regreso ${dir === 'ida' ? v.ent : v.sal})`
            : '')
        : String(v.nombre || v.id);
export const notaRutaTxt = (vI: Variante, vV: Variante) =>
  `Ruta elegida: ida por ${nombreSent(vI, 'ida')} y vuelta por ${nombreSent(vV, 'vuelta')}. El resumen y el itinerario día a día los escribió la IA para su ruta original: ajustalos.`;
// Nombre de una noche de paso: el de la ciudad, o el km aproximado (nada inventado)
export const lugarNoche = (t: P, n: string, desde: string) =>
  n ||
  `Noche de paso, km ${Math.round(+t.kmAcum || 0)} desde ${String(desde || 'la salida').split(',')[0]}`;
// Una fila por noche de paso (ida, base con sus noches nuevas, vuelta); las filas de paso de la IA se reemplazan
export function alojDeRuta(al: P[], a: P) {
  if (!Array.isArray(al) || !al.length) return al;
  const resto = clon(al.filter(x => !esPasoAl(x)));
  if (!resto.length) return clon(al);
  const ib = idxBase(resto),
    nb = a.nochesBase;
  if (nb) resto[ib].noches = Math.max(0, nb.ahora);
  const fila = (sent: string, s: P) =>
    s.paradas
      .filter((p: P) => p.tipo === 'paso')
      .map((p: P) => ({
        rol: 'paso',
        nombre: `Noche de paso (${sent})`,
        localidad: p.lugar,
        noches: 1,
        precio_noche: a.pPaso,
        ...(okPt(p) ? { lat: +p.lat, lng: +p.lng } : {}),
      }));
  return [...fila('ida', a.ida), ...resto, ...fila('vuelta', a.vuelta)];
}
// Escribe sobre la opción lo calculado (a ya trae los nombres de las noches)
export function aplicarRuta(o: P, a: P, Pl: P, error: boolean, nota: string, aprox: boolean) {
  const cola: Record<string, P[]> = {
    ida: a.ida.paradas.filter((p: P) => p.tipo === 'paso'),
    vuelta: a.vuelta.paradas.filter((p: P) => p.tipo === 'paso'),
  };
  a.costos.forEach((c: P) => {
    const m = /^Noche de paso \((ida|vuelta)\) en /.exec(c.concepto);
    if (m) {
      const t = cola[m[1]].shift();
      if (t)
        c.concepto = `Noche de paso (${m[1]}) en ${/^Noche de paso, /.test(t.lugar) ? t.lugar.slice(15) : t.lugar.split(',')[0]}`;
    }
  });
  o.costos = a.costos;
  o.total = totFilas(a.costos, a.total);
  o.ruta = { ida: a.ida.paradas, vuelta: a.vuelta.paradas };
  o.detalle = null;
  o.alojamientos = alojDeRuta(o.alojamientos, a);
  o.rutaAplic = JSON.stringify(o.rutaSel);
  const monto = +Pl.monto || 0,
    tot =
      Pl.moneda && o.moneda && o.moneda !== Pl.moneda
        ? aMoneda(o.total, o.moneda, Pl.moneda, prmDe(Pl))
        : o.total;
  o.entra = !a.noEntra && (!monto || (Pl.modo === 'max' ? tot <= monto : tot <= monto * 1.15));
  o.notaRuta = nota;
  o.rutaInfo = {
    calc: '',
    real: a.real && !error,
    noEntra: !!a.noEntra,
    nochesBase: a.nochesBase,
    hmax: a.hmax,
    nombresAprox: !!aprox,
    ida: { km: a.ida.km, horas: a.ida.horas, noches: a.ida.noches },
    vuelta: { km: a.vuelta.km, horas: a.vuelta.horas, noches: a.vuelta.noches },
  };
}

// ---- red: OSRM (público, sin clave), respaldo por el Worker y nombres de Nominatim ----
const fin = Number.isFinite;
export function osrmRuta(j: unknown): Osrm {
  const t = (j as P)?.routes?.[0],
    co = t?.geometry?.coordinates;
  if (
    !t ||
    !fin(t.distance) ||
    !fin(t.duration) ||
    !Array.isArray(t.legs) ||
    !t.legs.length ||
    !t.legs.every((l: P) => l && fin(l.distance) && fin(l.duration)) ||
    !Array.isArray(co) ||
    !co.every((x: unknown) => Array.isArray(x) && fin(x[0]) && fin(x[1]))
  )
    throw new Error('osrm');
  return {
    km: t.distance / 1000,
    h: t.duration / 3600,
    legs: t.legs.map((l: P) => ({ km: l.distance / 1000, h: l.duration / 3600 })),
    geom: co.map((x: number[]) => [x[1], x[0]]),
  };
}

export type Red = {
  fetch: typeof fetch;
  haySesion: () => boolean;
  apiFetch: (m: string, r: string, b?: unknown) => Promise<unknown>;
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  dormir?: (ms: number) => Promise<void>;
};
const timeout = (ms: number) =>
  typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal
    ? AbortSignal.timeout(ms)
    : undefined;

export function nombreNominatim(j: unknown) {
  const a = ((j as P)?.address || {}) as P,
    pa = String(a.country || '').trim();
  return [
    String(a.city || a.town || a.village || (j as P)?.name || a.county || '').replace(
      /^(municipio|comuna|departamento|partido) de /i,
      ''
    ),
    a.state,
    pa && norm(pa) !== 'argentina' ? pa : '',
  ]
    .filter(Boolean)
    .join(', ');
}

// Todo lo que vive entre pantallas (S.mapa y la cola de Nominatim de la v1). Uno por app; los tests crean el suyo.
export function crearRutas(red: Red) {
  const dormir = red.dormir || ((ms: number) => new Promise<void>(r => setTimeout(r, ms)));
  const mapas: Record<string, Mapa> = {};
  const NOMBRES: Record<string, string> = (() => {
    try {
      const x = JSON.parse(red.storage?.getItem('ruta2027_nombres2') || '{}');
      return x && typeof x === 'object' && !Array.isArray(x) ? x : {};
    } catch {
      return {};
    }
  })();
  const nom = { cola: Promise.resolve() as Promise<unknown>, ult: 0 };
  const guardarNombres = () => {
    try {
      const k = Object.keys(NOMBRES);
      k.slice(0, Math.max(0, k.length - 300)).forEach(x => delete NOMBRES[x]);
      red.storage?.setItem('ruta2027_nombres2', JSON.stringify(NOMBRES));
    } catch {
      /* sin almacenamiento: queda en memoria */
    }
  };
  // Una consulta por vez, con ≥ 1,1 s entre pedidos; solo se guardan nombres no vacíos
  function nombreLugar(lat: number, lng: number): Promise<string> {
    const k = (+lat).toFixed(2) + ',' + (+lng).toFixed(2);
    if (NOMBRES[k]) return Promise.resolve(NOMBRES[k]);
    const p = nom.cola.then(async () => {
      if (NOMBRES[k]) return NOMBRES[k];
      const e = nom.ult + 1100 - Date.now();
      if (e > 0) await dormir(e);
      nom.ult = Date.now();
      try {
        const r = await red.fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${(+lat).toFixed(5)}&lon=${(+lng).toFixed(5)}&zoom=10&accept-language=es`,
          { signal: timeout(8000), referrerPolicy: 'no-referrer' }
        );
        if (!r.ok) return '';
        const n = nombreNominatim(await r.json());
        if (n) {
          NOMBRES[k] = n;
          guardarNombres();
        }
        return n;
      } catch {
        return '';
      }
    });
    nom.cola = p.catch(() => {});
    return p;
  }
  async function rutaOSRM(c: number[][]) {
    const r = await red.fetch(
      'https://router.project-osrm.org/route/v1/driving/' +
        c.map(p => (+p[1]).toFixed(5) + ',' + (+p[0]).toFixed(5)).join(';') +
        '?overview=simplified&geometries=geojson',
      { signal: timeout(12000), referrerPolicy: 'no-referrer' }
    );
    if (!r.ok) throw new Error('osrm');
    return osrmRuta(await r.json());
  }
  // Respaldo (F8): si OSRM no responde y hay sesión, el Worker consulta OpenRouteService y devuelve la misma forma que OSRM.
  async function rutaCaminos(c: number[][]) {
    try {
      return await rutaOSRM(c);
    } catch (e) {
      if (!red.haySesion()) throw e;
      return osrmRuta(await red.apiFetch('POST', '/api/ruta', { coords: c }));
    }
  }
  function mapaKey(o: P) {
    const ida = ((iaDe(o).ruta || {}).ida || []).filter(okPt);
    if (ida.length < 2) return '';
    const pts = ida.map((p: P) => [+p.lat, +p.lng]);
    const key =
      'm' +
      pts
        .map((p: number[]) => p.join(','))
        .join(';')
        .split('')
        .reduce((h: number, c: string) => ((h << 5) + h + c.charCodeAt(0)) >>> 0, 5381)
        .toString(36);
    if (!mapas[key])
      mapas[key] = {
        vs: variantesRuta(pts),
        nombres: ida.map((p: P) => String(p.lugar || '').split(',')[0]),
        osrm: {},
      };
    return key;
  }
  function varSentido(M: Mapa, sel: Sel, dir: 'ida' | 'vuelta'): Variante {
    const id = sel[dir],
      ps = sel[(dir + 'Pasos') as 'idaPasos'],
      c = M.vs[0].coords;
    if (id === 'chile' && ps) {
      const v = varianteChile(c[0], c[c.length - 1], ps.sal, ps.ent);
      if (v) return v;
    }
    return M.vs.find(v => v.id === id) || M.vs[0];
  }
  // La ruta elegida en el mapa cambia paradas, km, horas, noches y costos de la opción `o` (se modifica en el lugar,
  // como en la v1). `avisar` redibuja; si mientras calcula se eligió otra ruta, este cálculo no escribe nada.
  async function elegirRuta(
    o: P,
    Pl: P,
    dir: string,
    id: string,
    pasos: { sal: string; ent: string } | null,
    avisar: () => void
  ) {
    const key = mapaKey(o),
      M = key && mapas[key];
    if (!M) return;
    // lista blanca: sentido, ruta y pasos conocidos
    if ((dir !== 'ida' && dir !== 'vuelta') || !M.vs.some(v => v.id === id)) return;
    if (
      pasos &&
      (id !== 'chile' ||
        !PASOS.some((p: unknown[]) => p[0] === pasos.sal) ||
        !PASOS.some((p: unknown[]) => p[0] === pasos.ent))
    )
      return;
    const sel: Sel = { ida: 'principal', vuelta: 'principal', ...(o.rutaSel || {}), [dir]: id };
    if (pasos) sel[(dir + 'Pasos') as 'idaPasos'] = pasos;
    o.rutaSel = sel;
    const vI = varSentido(M, sel, 'ida'),
      vV = varSentido(M, sel, 'vuelta');
    if (vI.id === 'principal' && vV.id === 'principal') {
      restaurarIA(o);
      avisar();
      return;
    }
    guardarIA(o);
    o.rutaInfo = { ...(o.rutaInfo || {}), calc: 'cargando', error: '' };
    avisar();
    try {
      const porClave: Record<string, Variante> = {
        principal: M.vs[0],
        [vI.key || vI.id]: vI,
        [vV.key || vV.id]: vV,
      };
      const faltan = Object.keys(porClave).filter(x => !M.osrm[x]);
      let error = false;
      const rs = await Promise.allSettled(faltan.map(x => rutaCaminos(porClave[x].coords)));
      rs.forEach((x, j) => {
        if (x.status === 'fulfilled') M.osrm[faltan[j]] = x.value;
        else error = true;
      });
      const a = ajusteViaje(baseIA(o), vI, vV, Pl, prmDe(Pl), M.osrm.principal ? M.osrm : null);
      if (o.rutaSel !== sel) return;
      if (!a) {
        o.rutaInfo = { calc: '', error: 'No pude calcular esa ruta.' };
        return;
      }
      // ciudad de cada noche de paso; si no hay nombre queda el km aproximado
      let aprox = false;
      for (const s of [a.ida, a.vuelta])
        for (const t of s.paradas.filter(
          (p: P) => p.tipo === 'paso' && p.lugar === 'Noche de paso'
        )) {
          const n = await nombreLugar(t.lat, t.lng);
          if (!n) aprox = true;
          t.lugar = lugarNoche(t, n, s.paradas[0].lugar);
        }
      if (o.rutaSel !== sel) return;
      aplicarRuta(o, a, Pl, error, notaRutaTxt(vI, vV), aprox);
    } catch {
      if (o.rutaSel === sel)
        o.rutaInfo = { calc: '', error: 'No pude aplicar la ruta elegida. Probá de nuevo.' };
    } finally {
      if (o.rutaSel === sel && o.rutaInfo && o.rutaInfo.calc === 'cargando')
        o.rutaInfo = { ...o.rutaInfo, calc: '' };
      avisar();
    }
  }
  return {
    mapas,
    NOMBRES,
    guardarNombres,
    nombreLugar,
    rutaOSRM,
    rutaCaminos,
    mapaKey,
    varSentido,
    elegirRuta,
  };
}
export type Rutas = ReturnType<typeof crearRutas>;
