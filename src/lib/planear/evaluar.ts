// «¿Qué rinde más con tu plata?»: evaluar() y las zonas de ruta-2027/index.html (c960582), sin estado global.
// La v1 lee S.plan, S.places, S.geo.map y S.ref; acá llegan por parámetro. Spec: docs/specs/fase-6.md
import {
  costoViaje,
  hav,
  nights,
  norm,
  peajeDe,
  peorSem,
  precioCotizado,
  precioGuardado,
  prmDe,
  rangoDeFilas,
  ruta,
  semaforo,
  topeDe,
  veredictoDe,
} from '../nucleo/nucleo.js';

type P = Record<string, unknown>;
export type GeoMap = Record<string, unknown[]>;
export type Plan = P & {
  salida?: string; desde?: string; hasta?: string; personas?: unknown; transporte?: string; horas?: unknown;
  nivel?: unknown; monto?: unknown; moneda?: string; paises?: string[]; zonas?: string[]; subzonas?: string[]; excl?: string[];
};

export const VEL_AUTO = 75;
export const PAISES = ['Argentina', 'Chile', 'Uruguay', 'Brasil', 'Paraguay', 'Bolivia'];
export const AR_REG = ['Patagonia', 'Cuyo', 'Noroeste', 'Centro', 'Litoral', 'Costa Atlántica', 'Buenos Aires'];

const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const geoK = (a: unknown, b: unknown, c: unknown) => norm([a, b, c].join('|'));
export const oKey = (salida: unknown) => 'o|' + norm(salida);
export const geoGet = (p: P, geo: GeoMap) => geo[geoK(p.localidad, p.provincia, p.region)] || null;

export function paisDe(p: P, geo: GeoMap): string {
  const region = p.region as string;
  if (AR_REG.includes(region)) return 'Argentina';
  if (region === 'Chile') return 'Chile';
  if (region === 'Brasil') return 'Brasil';
  const g = geoGet(p, geo);
  const pa = (p.pais as string) || (g && (g[2] as string)) || '';
  if (PAISES.includes(pa)) return pa;
  if (region === 'Otro país' || pa) return 'Más lejos';
  return 'A confirmar';
}
const zonaDe = (p: P) => [p.provincia, p.region].filter(Boolean);
export const zonaKey = (p: P, geo: GeoMap) => {
  const pa = paisDe(p, geo);
  return pa + '|' + (pa === 'Argentina' ? p.region : p.provincia || 'Sin zona');
};
export const subDe = (p: P, geo: GeoMap) =>
  paisDe(p, geo) === 'Argentina' ? p.provincia || 'Sin provincia' : p.localidad || 'Sin localidad';
export function enZonas(p: P, plan: Plan, geo: GeoMap) {
  const pa = paisDe(p, geo);
  if (!(plan.paises || []).includes(pa)) return false;
  const zk = zonaKey(p, geo);
  const zs = (plan.zonas || []).filter(z => z.startsWith(pa + '|'));
  if (zs.length && !zs.includes(zk)) return false;
  const subs = (plan.subzonas || []).filter(x => x.startsWith(zk + '|'));
  return !subs.length || subs.includes(zk + '|' + subDe(p, geo));
}
export function excluido(p: P, plan: Plan) {
  const E = plan.excl || [];
  if (!E.length) return false;
  return E.some(z =>
    z.startsWith('l:')
      ? norm(p.localidad).includes(norm(z.slice(2)))
      : z.startsWith('p:')
        ? norm(p.provincia) === norm(z.slice(2))
        : zonaDe(p).includes(z)
  );
}
export const baseList = <T extends P>(places: T[], plan: Plan, geo: GeoMap) =>
  places.filter(p => p.tipo !== 'tip' && enZonas(p, plan, geo) && !excluido(p, plan));

type Cot = { v: number; cot?: boolean; ts?: number; aj?: unknown };
type Fila = P & { origen: unknown; fecha: unknown; rubro: string; sem?: unknown };
export type Base = {
  c: number[]; nombre: string; pais: string; km: number; horas: number; paso: string; inv: boolean; diasDest: number;
  nochesDest: number; nochesPaso: number; trasl: number; front: number; alojT: number; pNoche: number; fuente: string;
  com: number; total: number; filas: Fila[]; rango: unknown; veredicto: string | null; confianza: unknown; cerca: number;
  ok: boolean; entra: boolean; porDia: number; valor: number; D: number;
};
export type Evaluacion =
  | { estado: 'faltan'; viables?: undefined }
  | { estado: 'geo'; sinGeo: number; viables?: undefined }
  | { estado: 'ok'; viables: Base[]; descartados: number; sinGeo: number; total: number };

export function evaluar<T extends P>(plan: Plan, places: T[], geo: GeoMap, ref: unknown, hoyMs = Date.now()): Evaluacion {
  const P = plan;
  const r = prmDe(P);
  const n = nights(P.desde, P.hasta);
  const og = geo[oKey(P.salida)] as [number | null, number | null, string?, string?] | undefined;
  if (!P.salida || !n) return { estado: 'faltan' };
  const ubicado = (p: P) => {
    const g = geoGet(p, geo);
    return !!g && isFinite(g[0] as number) && g[3] === 'loc';
  };
  const list = baseList(places, P, geo);
  const conGeo = list.filter(ubicado);
  // El origen cuenta como ubicado solo con coordenadas reales: uno no ubicado se guarda como [null,null,...,"x"].
  const ogOk = !!og && og[0] != null && og[1] != null && isFinite(og[0]) && isFinite(og[1]);
  const sinGeo = list.filter(p => p.localidad && !geoGet(p, geo)).length + (ogOk ? 0 : 1);
  if (!ogOk) return { estado: 'geo', sinGeo };
  const orig = [og![0] as number, og![1] as number];
  const paisO = og![2] || 'Argentina';
  // agrupar en bases de 20 km (los alojamientos primero)
  const grupos: { c: number[]; ps: T[]; pais: string }[] = [];
  [...conGeo]
    .sort((a, b) => Number(b.tipo === 'alojamiento') - Number(a.tipo === 'alojamiento'))
    .forEach(p => {
      const g = geoGet(p, geo)!;
      const pt = [g[0] as number, g[1] as number];
      let G = grupos.find(x => hav(x.c, pt) < 20);
      if (!G) {
        G = { c: pt, ps: [], pais: paisDe(p, geo) };
        grupos.push(G);
      }
      G.ps.push(p);
    });
  const pers = Math.max(1, +(P.personas as number) || 1);
  const rooms = Math.max(1, Math.ceil(pers / 2));
  const D = n + 1;
  const out: Base[] = [];
  grupos.forEach(G => {
    const aloj = G.ps.filter(p => p.tipo === 'alojamiento');
    const dOrig = hav(orig, G.c);
    if (!aloj.length && dOrig < 60) return;
    const locs: Record<string, number> = Object.create(null); // una localidad «constructor» no rompe el conteo
    G.ps.forEach(p => {
      const k = [p.localidad, p.provincia].filter(Boolean).join(', ');
      locs[k] = (locs[k] || 0) + 1;
    });
    const nombre = Object.keys(locs).sort((a, b) => locs[b] - locs[a])[0];
    const cruza = G.pais !== paisO && G.pais !== 'A confirmar';
    const cl = (G.pais === 'Chile') !== (paisO === 'Chile');
    const rt = ruta(orig, G.c, cl) as { km: number; paso: string; inv?: number };
    let horas: number;
    if (P.transporte === 'auto') horas = rt.km / VEL_AUTO;
    else if (P.transporte === 'micro') horas = rt.km / 65;
    else horas = 2.5 + rt.km / 600;
    const hmax = P.transporte === 'auto' ? +(P.horas as number) || 7 : 12;
    const legDias = horas <= 3 ? 0.25 : horas <= hmax ? 0.5 : Math.ceil(horas / hmax);
    const nochesPaso = horas > hmax ? Math.ceil(horas / hmax) - 1 : 0;
    const diasDest = D - 2 * legDias;
    const nochesDest = n - 2 * nochesPaso;
    const cots = (aloj.map(p => precioCotizado(p, r, pers, { desde: P.desde, hasta: P.hasta })).filter(x => x) as Cot[]).sort(
      (a, b) => a.v - b.v
    );
    const gs = cots.length
      ? cots
      : (aloj.map(p => precioGuardado(p, r, pers, ref)).filter(x => x) as Cot[]).sort((a, b) => a.v - b.v);
    const precios = gs.map(x => x.v);
    const def = [r.aloj0, r.aloj1, r.aloj2][(P.nivel as number) || 0] * rooms;
    const pNoche = gs.length ? gs[0].v : def;
    const C = costoViaje(
      { transporte: P.transporte === 'auto' ? 'auto' : P.transporte === 'micro' ? 'micro' : 'avion', pers, noches: n },
      {
        km: rt.km, pais: G.pais, cruza, nochesDest: Math.max(0, nochesDest), nochesPaso, precioNoche: pNoche,
        peajes: peajeDe(P, norm(nombre)),
        origenAloj: gs.length ? (gs[0].cot ? 'cotizacion' : 'guardado') : 'supuesto',
        fechaAloj: gs.length ? (gs[0].ts ? iso(new Date(gs[0].ts)) : '') : undefined,
      },
      r
    );
    const filas: Fila[] = C.filas.map((f: Fila) => ({
      ...f,
      sem: semaforo(f.origen, f.fecha, hoyMs, f.rubro === 'alojamiento' && gs.length && gs[0].aj),
    }));
    const por = C.por as Record<string, number>;
    const trasl = por.traslado || 0;
    const front = por.frontera || 0;
    const alojT = por.alojamiento || 0;
    const com = por.comida || 0;
    const total = C.total;
    const cerca = list.filter(p => {
      const g = geoGet(p, geo);
      return g && isFinite(g[0] as number) && hav([g[0], g[1]], G.c) <= 60;
    }).length;
    const ok = diasDest >= Math.max(1, D * 0.4) && nochesDest >= 1;
    const rg = rangoDeFilas(filas);
    const monto = (+(P.monto as number) || 0) * (P.moneda === 'USD' ? r.usd : 1);
    const veredicto = monto ? veredictoDe(rg, topeDe(P, monto)) : null;
    const entra = monto ? veredicto === 'entra' : true;
    const porDia = ok ? total / diasDest : Infinity;
    const valor = porDia / (1 + 0.08 * Math.min(cerca, 6));
    const mes = P.desde ? +P.desde.slice(5, 7) : 0;
    const inv = !!(cl && rt.inv && mes >= 6 && mes <= 9);
    out.push({
      c: G.c, nombre, pais: G.pais, km: rt.km, horas, paso: rt.paso, inv, diasDest, nochesDest, nochesPaso, trasl, front,
      alojT, pNoche, fuente: precios.length ? 'reel' : 'defecto', com, total, filas, rango: rg, veredicto,
      confianza: peorSem(filas.map(f => f.sem)), cerca, ok, entra, porDia, valor, D,
    });
  });
  const ordV = (x: Base) => (x.veredicto === 'tal_vez' ? 1 : x.entra ? 2 : 0);
  const viables = out.filter(x => x.ok).sort((a, b) => ordV(b) - ordV(a) || a.valor - b.valor);
  return { estado: 'ok', viables, descartados: out.filter(x => !x.ok).length, sinGeo, total: out.length };
}
