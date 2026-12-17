// «Para tus fechas»: recomendar() de ruta-2027/index.html (c960582). Pura: no toca el DOM, la red ni el estado.
// En la v1 excluido/enZonas/paisDe leen S.plan y S.geo; acá reciben el mismo plan y la misma caché que recomendar.
import {
  aARS, alertas, costoViaje, leerMonto, nights, norm, peajeDe, peorSem, precioCotizado, precioGuardado, prmDe, rangoDeFilas, ruta,
  semaforo, topeDe, veredictoDe,
} from '../nucleo/nucleo.js';
import { safeUrl } from '../seguridad';
import { enZonas, excluido, geoK, paisDe, VEL_AUTO, type GeoMap, type Plan } from './evaluar';

type P = Record<string, unknown>;
const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const recTxt = (v: unknown) => (v == null || typeof v === 'object' ? '' : String(v));
const recCmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

// precio de una actividad para todo el grupo (misma lectura de monto y moneda que precioNoche)
export function recPrecioLugar(p: P, r: Record<string, number>, pers: number) {
  const s = recTxt(p.precio);
  let v = leerMonto(s);
  if (!v) return null;
  const cur = /USD|US\$|u\$s/i.test(s) ? 'USD' : /CLP/i.test(s) || p.region === 'Chile' ? 'CLP'
    : /R\$|BRL/i.test(s) || p.region === 'Brasil' ? 'BRL' : /UYU/i.test(s) ? 'UYU' : 'ARS';
  v = aARS(v, cur, r);
  if (!/total|grupo/i.test(s)) v *= pers;
  return v > 0 && v <= 3000000 ? v : null;
}

type Vivo = { ars?: unknown; persona?: unknown; ts?: unknown; ia?: unknown; dom?: unknown; url?: unknown };
type Cot = { v: number; ts?: number; p: P; aj?: unknown; orig?: unknown; fp?: string };

export function recomendar(places: unknown, plan0: Plan | null, geo0: GeoMap | null, hoy: number, vivos0: Record<string, Vivo> | null, ref: unknown) {
  const plan = (plan0 || {}) as Plan;
  const geo = geo0 || {};
  const vivos = vivos0 || {};
  const vacio = (e: string) => ({ estado: e, destinos: [], reservados: [], avisos: [], sinOrigen: false });
  const d0 = recTxt(plan.desde);
  const h0 = recTxt(plan.hasta);
  if (!d0 || !h0) return vacio('sin_fechas');
  if (!(nights(d0, h0) > 0)) return vacio('fechas_invalidas');
  if (h0 < iso(new Date(hoy))) return vacio('pasadas');
  const n = nights(d0, h0);
  const r = prmDe(plan);
  const pers = Math.max(1, +(plan.personas as number) || 1);
  const rooms = Math.max(1, Math.ceil(pers / 2));
  const og = geo['o|' + norm(plan.salida)] as [number, number, string?] | undefined;
  const ogOk = !!recTxt(plan.salida).trim() && !!og && og[0] != null && og[1] != null && isFinite(og[0]) && isFinite(og[1]);
  const paisO = ogOk ? String(og![2] || 'Argentina') : 'Argentina';
  const auto = !plan.transporte || plan.transporte === 'auto';
  const horas = +(plan.horas as number) || 7;
  const maxKm = horas * VEL_AUTO;
  const avisos: string[] = [];
  if (!ogOk) avisos.push('Sin punto de salida no puedo medir distancias: completá «Salen desde».');
  const monto = +(plan.monto as number) || 0;
  const montoARS = monto * (plan.moneda === 'USD' ? r.usd : 1);
  type G = { clave: string; loc: string; prov: string; pais: string; nombre: string; ps: P[]; coord: number[] | null };
  const grupos = new Map<string, G>();
  const reservados: P[] = [];
  let candidatos = 0;
  (Array.isArray(places) ? (places as P[]) : []).forEach(p => {
    if (!p || typeof p !== 'object' || p.tipo === 'tip' || p.estado === 'visitado') return;
    let sale = true;
    try {
      sale = excluido(p, plan) || !enZonas(p, plan, geo);
    } catch {
      /* un lugar raro queda afuera, como la v1 */
    }
    if (sale) return;
    if (p.estado === 'reservado') {
      reservados.push(p);
      return;
    }
    candidatos++;
    const loc = recTxt(p.localidad).trim();
    const prov = recTxt(p.provincia).trim();
    const pais = paisDe(p, geo);
    const clave = [loc, prov, loc || prov ? '' : p.region, pais].map(norm).join('|');
    let g = grupos.get(clave);
    if (!g) {
      g = { clave, loc, prov, pais, nombre: [loc, prov].filter(Boolean).join(', ') || recTxt(p.region) || 'Sin destino', ps: [], coord: null };
      grupos.set(clave, g);
    }
    g.ps.push(p);
    const c = geo[geoK(p.localidad, p.provincia, p.region)] as number[] | undefined;
    if (!g.coord && c && c[0] != null && c[1] != null && isFinite(c[0]) && isFinite(c[1])) g.coord = [+c[0], +c[1]];
  });
  const lista: P[] = [];
  [...grupos.values()].forEach(G => {
    let km: number | null = null;
    let paso = '';
    if (ogOk && G.coord) {
      const cl = (G.pais === 'Chile') !== /chile/i.test(paisO);
      const rt = ruta([+og![0], +og![1]], G.coord, cl);
      km = rt.km;
      paso = rt.paso || '';
    }
    if (auto && km != null && km > maxKm) return;
    const al = alertas({
      lat: G.coord ? G.coord[0] : undefined, lng: G.coord ? G.coord[1] : undefined, pais: G.pais, nombre: G.nombre.split(',')[0],
      desde: d0, hasta: h0, pasos: paso ? [paso] : [], horasIda: 0,
    });
    if (al.some(a => a[0] === 'alto' && /^Paso /.test(a[1]))) return;
    const ps = G.ps
      .slice()
      .sort((a, b) => Number(b.tipo === 'alojamiento') - Number(a.tipo === 'alojamiento') || recCmp(recTxt(a.nombre), recTxt(b.nombre)) || recCmp(recTxt(a.id), recTxt(b.id)));
    const sh = ps.slice(0, 3);
    // precio del alojamiento por noche: manda la cotización, después el de la web (con fecha), si no el más barato guardado
    let precio: P | null = null;
    let noche: number | null = null;
    const vv = vivos[G.clave];
    const alojs = G.ps.filter(p => p.tipo === 'alojamiento');
    const cots = (alojs.map(p => precioCotizado(p, r, pers, { desde: plan.desde, hasta: plan.hasta })).filter(x => x) as Cot[]).sort(
      (a, b) => a.v - b.v || recCmp(recTxt(a.p.id), recTxt(b.p.id))
    );
    if (cots.length) {
      const g = cots[0];
      noche = g.v;
      precio = { ars: noche / rooms, noche, ts: g.ts, tipo: 'cotizacion', dom: '', url: '' };
    } else if (vv && +(vv.ars as number) > 0) {
      noche = +(vv.ars as number) * (vv.persona ? pers : rooms);
      precio = { ars: +(vv.ars as number), persona: !!vv.persona, noche, ts: +(vv.ts as number) || 0, tipo: vv.ia ? 'ia' : 'vivo', dom: recTxt(vv.dom), url: safeUrl(vv.url) };
    } else {
      const gs = (alojs.map(p => precioGuardado(p, r, pers, ref)).filter(x => x) as Cot[]).sort(
        (a, b) => a.v - b.v || recCmp(recTxt(a.p.id), recTxt(b.p.id))
      );
      if (gs.length) {
        const g = gs[0];
        noche = g.v;
        precio = { ars: noche / rooms, noche, ts: g.ts, tipo: 'guardado', dom: '', url: '', ajustado: g.aj, original: g.orig, fechaOriginal: g.aj ? g.fp : '' };
      }
    }
    // Las actividades llevan la fecha de sus lugares (la más vieja); si alguna no tiene fecha, queda sin fecha ("" = rojo).
    let acts = 0;
    let hayAct = false;
    let fechaActs: string | undefined;
    sh.filter(p => p.tipo !== 'alojamiento').forEach(p => {
      const v = recPrecioLugar(p, r, pers);
      if (v) {
        acts += v;
        hayAct = true;
        const fp = /^\d{4}-\d{2}-\d{2}$/.test(String(p.precioFecha || '')) ? String(p.precioFecha) : +(p.createdAt as number) ? iso(new Date(+(p.createdAt as number))) : '';
        fechaActs = fechaActs === '' || fp === '' ? '' : fechaActs === undefined || fp < fechaActs ? fp : fechaActs;
      }
    });
    // Traslado, frontera y comida cuentan. Sin punto de salida no hay traslado: queda parcial.
    const cruza = G.pais !== paisO && G.pais !== 'A confirmar';
    const C = costoViaje(
      { transporte: auto ? 'auto' : plan.transporte, pers, noches: n },
      {
        km, pais: G.pais, cruza, nochesDest: n, precioNoche: noche, acts: hayAct ? acts : 0, fechaActs, peajes: peajeDe(plan, norm(G.nombre)),
        origenAloj: precio ? (precio.tipo === 'vivo' ? 'web' : precio.tipo) : undefined,
        fechaAloj: precio ? (precio.ts ? iso(new Date(precio.ts as number)) : '') : undefined,
      },
      r
    );
    const por = C.por as Record<string, number>;
    const trasl = por.traslado || 0;
    const com = por.comida || 0;
    const filas = C.filas.map((f: P) => {
      const al2 = f.rubro === 'alojamiento' && precio;
      return {
        ...f,
        sem: semaforo(f.origen, f.fecha, hoy, al2 && precio!.ajustado),
        ...(al2 ? { url: precio!.url || '', dom: precio!.dom || '', ajustado: !!precio!.ajustado, original: precio!.original, fechaOriginal: precio!.fechaOriginal || '' } : {}),
      };
    });
    const parcial = noche == null;
    const sinTrasl = km == null;
    const costo = noche == null && !hayAct ? null : C.total;
    const rg = rangoDeFilas(filas);
    let entra: boolean | null = null;
    let pasa = 0;
    let veredicto: string | null = null;
    if (costo != null && monto) {
      const v = veredictoDe(rg, topeDe(plan, montoARS));
      if (v === 'se_pasa') {
        entra = false;
        pasa = costo - montoARS;
        veredicto = v;
      } else if (!parcial && !sinTrasl) {
        veredicto = v;
        entra = v === 'entra' ? true : null;
      }
    }
    const nQuiero = G.ps.length;
    const chips = al.filter(a => a[0] !== 'info').slice(0, 3).map(a => a[1]);
    const motivos = [`${nQuiero} ${nQuiero === 1 ? 'lugar guardado' : 'lugares guardados'}`];
    if (km != null) motivos.unshift(`a ${Math.round(km)} km`);
    if (!G.coord) motivos.push('ubicación a confirmar');
    if (costo == null) motivos.push('sin precio cargado');
    else if (parcial) motivos.push('sin precio de alojamiento');
    else if (sinTrasl) motivos.push('sin traslado: falta tu salida');
    else if (entra === true) motivos.push('entra en tu presupuesto');
    else if (veredicto === 'tal_vez') motivos.push('tal vez entre en tu presupuesto');
    lista.push({
      clave: G.clave, nombre: G.nombre, loc: G.loc, prov: G.prov, pais: G.pais, km, coord: G.coord, nQuiero, costo, rango: costo == null ? null : rg,
      veredicto, trasl, com, filas, litros: C.litros, tanques: C.tanques, autonomiaKm: C.autonomiaKm, sinPeajes: C.sinPeajes, peajeKey: norm(G.nombre),
      confianza: peorSem(filas.map((f: P) => f.sem)), parcial, sinTrasl, pasa, entra, precio, motivos, chips,
      puntaje: nQuiero * 10 - (G.coord ? 0 : 15) - (entra === false ? 100 : 0),
      lugares: sh.map(p => ({ id: recTxt(p.id), nombre: recTxt(p.nombre), tipo: recTxt(p.tipo), localidad: recTxt(p.localidad), precio: recTxt(p.precio) })),
    });
  });
  type D = P & { entra: boolean | null; puntaje: number; nombre: string; clave: string; costo: number | null; parcial: boolean; precio: unknown };
  const L = lista as D[];
  L.sort((a, b) => Number(a.entra === false) - Number(b.entra === false) || b.puntaje - a.puntaje || recCmp(a.nombre, b.nombre) || recCmp(a.clave, b.clave));
  const conCosto = L.filter(d => d.costo != null);
  const menor = conCosto.length ? conCosto.reduce((m, d) => ((d.costo as number) < (m.costo as number) ? d : m)) : null;
  const nada = !!monto && L.length > 0 && L.every(d => d.entra === false);
  let porQue = '';
  if (!L.length)
    porQue = !(Array.isArray(places) && places.length)
      ? 'Todavía no guardaste lugares. Sumá algunos en Lugares y volvé.'
      : candidatos
        ? `Ninguno entra en ${horas} h de manejo por día desde tu salida; probá con más horas.`
        : 'No queda nada pendiente en estas zonas: todo está visitado, reservado o fuera de las zonas que elegiste.';
  return {
    estado: 'ok',
    destinos: L.slice(0, 3),
    reservados: reservados
      .sort((a, b) => recCmp(recTxt(a.nombre), recTxt(b.nombre)) || recCmp(recTxt(a.id), recTxt(b.id)))
      .map(p => ({ id: recTxt(p.id), nombre: recTxt(p.nombre), localidad: recTxt(p.localidad), provincia: recTxt(p.provincia), precio: recTxt(p.precio) })),
    avisos, sinOrigen: !ogOk, porQue, nada,
    minimo: nada && menor ? { ars: menor.costo, nombre: menor.nombre, precio: menor.precio } : null,
    sugerido: !monto && menor && !menor.parcial ? { ars: menor.costo, nombre: menor.nombre, precio: menor.precio } : null,
    total: L.length,
  };
}
