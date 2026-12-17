// Las 3 opciones con la IA: NIVELES, levelPrompt, destTexto, rankPrompt, cleanOp, entraOp, baseLoc/baseProv, la
// validación de runLevel, descartar, exportarOpciones y saveProp de ruta-2027/index.html (c960582). Puras.
import { aMoneda, esPasoAl, idxBase, nights, norm, okPt, parse, prmDe, sanearDetalle, totFilas } from '../nucleo/nucleo.js';
import { catalog } from '../lugares';
import type { Doc } from '../respaldo';
import { safeUrl } from '../seguridad';
import { baseList, excluido, geoGet, type Evaluacion, type GeoMap, type Plan } from './evaluar';
import { money } from './plan';

type P = Record<string, unknown>;
export type Costo = { concepto: string; monto: number; ajuste?: boolean };
export type Aloj = { rol?: string; nombre?: string; localidad?: string; noches?: number; id?: string; precio_noche?: number };
export type Op = P & {
  titulo?: string; destino?: string; fechas?: string; resumen?: string; notaRuta?: string; lugares: string[]; costos?: Costo[]; total: number;
  moneda?: string; entra?: boolean; alojamientos: Aloj[]; ruta: { ida: P[]; vuelta: P[] }; itinerario?: string; reservas: string[]; ahorro?: string;
  nivel?: string; _t?: number; detalle?: unknown; rutaInfo?: unknown;
};

export const NIVELES = [
  ['Económico', 'Lo más barato posible, sumando la mayor cantidad de lugares guardados.'],
  ['Equilibrado', 'Buena relación precio y comodidad.'],
  ['Confort', 'Mejor alojamiento y experiencias, sin pasarte.'],
];
const NIVEL_REGLA = [
  'lo más barato posible, combinando la MAYOR cantidad de lugares guardados que se puedan recorrer en esas fechas (cabañas, hostels o camping, cocinar algunas comidas, actividades gratis)',
  'buena relación entre precio y comodidad',
  'mejor alojamiento y experiencias, sin pasarte del presupuesto',
];
const arr = <T>(x: unknown) => (Array.isArray(x) ? (x as T[]) : []);

export function baseLoc(o: Op) {
  const al = o.alojamientos || [];
  const b = al.length ? al[idxBase(al)] : null;
  return ((b && b.localidad) || o.destino || '').split(',')[0].trim();
}
export function baseProv(o: Op) {
  const al = o.alojamientos || [];
  const b = al.length ? al[idxBase(al)] : null;
  const s = ((b && b.localidad) || o.destino || '').split(',');
  return s.length > 1 ? s[s.length - 1].trim() : '';
}

export function destTexto(plan: Plan) {
  const zonas = arr<string>(plan.zonas);
  const subzonas = arr<string>(plan.subzonas);
  const t =
    arr<string>(plan.paises)
      .map(pa => {
        const zs = zonas.filter(z => z.startsWith(pa + '|')).map(z => {
          const sb = subzonas.filter(x => x.startsWith(z + '|')).map(x => x.split('|')[2]);
          return z.split('|')[1] + (sb.length ? ` [${sb.join(', ')}]` : '');
        });
        return zs.length ? `${pa} (solo ${zs.join(', ')})` : pa;
      })
      .join('; ') || 'Argentina';
  const dst = Object.values((plan.dest || {}) as Record<string, { items?: P[] }>).flatMap(d =>
    (d.items || []).filter(x => x.on).map(x => `${x.nombre} (${x.localidad || ''})`)
  );
  return t + (dst.length ? `. Lugares destacados que quiere incluir sí o sí: ${dst.join('; ')}` : '');
}

export function rankPrompt(E: Evaluacion) {
  if (E.estado !== 'ok' || !E.viables.length) return '';
  return (
    'Comparación calculada por la app (km aproximados; total en ARS para todo el grupo; usala para elegir bases que rindan y para que el traslado y los totales sean coherentes):\n' +
    E.viables.slice(0, 8).map(x =>
      `${x.nombre}|${x.pais}|${Math.round(x.km)} km|${x.horas.toFixed(1)} h|${x.diasDest} días en destino|total ${Math.round(x.total)}|${x.entra ? 'entra' : 'se pasa'}|${x.cerca} guardados cerca`
    ).join('\n') + '\n'
  );
}

export function levelPrompt(i: number, plan: Plan, places: Doc[], geo: GeoMap, rank: string) {
  const P = plan as Plan & Record<string, never>;
  const list = baseList(places, plan, geo);
  const destTxt = `solo en ${destTexto(plan)} (la base tiene que quedar en esos países y zonas)` + (P.foco ? `. BASE OBLIGATORIA: ${P.foco}` : '');
  const n = nights(P.desde, P.hasta);
  const ops = arr<Op | null>(P.ops);
  const avoid = [...new Set([...arr<string>(arr<unknown>(P.avoid)[i]), ...(ops[i] && ops[i]!.destino ? [ops[i]!.destino as string] : [])])];
  const prev = avoid.length ? `\nNo repitas estos destinos ya vistos para este nivel: ${avoid.join('; ')}.` : '';
  const otros = ops.map((o, j) => (o && j !== i ? `${o.destino} (${NIVELES[j][0]})` : null)).filter(Boolean);
  const otrosTxt = otros.length && !P.foco ? `\nLas otras opciones ya proponen: ${otros.join('; ')}. Elegí una base en otra localidad.` : '';
  const ex = arr<string>(P.excl);
  const excl = ex.length
    ? `\nNo pongas la base ni el destino en: ${ex.map(z => (z.startsWith('l:') ? 'la localidad ' + z.slice(2) : z.startsWith('p:') ? 'la provincia ' + z.slice(2) : z)).join(', ')}. El resto de esa región o país sigue disponible.`
    : '';
  const lean = ['Priorizá destinos cercanos al punto de salida.', 'Priorizá destinos a distancia media.', 'Priorizá el destino más atractivo que entre en el presupuesto.'][i];
  const tope = P.modo === 'max'
    ? `TOPE MÁXIMO ${P.moneda} ${P.monto}: el total tiene que ser menor o igual; si no entra, achicá alojamiento, actividades o elegí un destino más cercano.`
    : `APROXIMADO ${P.moneda} ${P.monto}, hasta un 15% arriba o abajo.`;
  return `Planificá UNA escapada "${NIVELES[i][0]}" (${NIVEL_REGLA[i]}) para una persona de Argentina, ${list.length ? 'usando lugares que guardó en Instagram' : 'eligiendo vos destinos reales y conocidos'}. ${P.personas} ${P.personas == 1 ? 'persona' : 'personas'}, del ${P.desde} al ${P.hasta} (${n} noches), saliendo desde ${P.salida || 'no indicado'}. Destino: ${destTxt}. Presupuesto total: ${tope} ${lean}${prev}${otrosTxt}${excl}
${rank}
Transporte: ${P.transporte === 'auto' ? `auto, máximo ${P.horas} horas de manejo por día` : P.transporte === 'micro' ? 'micro de larga distancia' : 'avión más traslados locales'}.
Catálogo (id|nombre|localidad|provincia|región|tipo|precio del reel):
${list.length ? catalog(list, false) : '(vacío: elegí vos destinos y alojamientos reales; "lugares" va vacío y los id de alojamientos también)'}
Alojamiento: si la ida supera ${P.horas} h, UNA noche de paso en una localidad concreta (nombrala) a ${P.horas} h o menos; igual a la vuelta. En el destino UN alojamiento base y excursiones de día; dos bases solo si es más barato o hay lugares a más de 2 h 30 de la base (explicalo en resumen). Las noches suman exactamente ${n}. Preferí alojamientos del catálogo (con id); si no hay, poné tipo y localidad sin inventar nombres.
Usá solo ids del catálogo. Costos realistas de hoy en ${P.moneda} para todo el grupo (traslado, alojamiento, comidas, actividades). Si no alcanza, lo más cercano con entra en false. En ruta, horas y km son del tramo anterior; lat/lng aproximadas.
Respondé SOLO con JSON: {"titulo":"","destino":"localidades, provincia","fechas":"texto corto","resumen":"2 frases","lugares":["id"],"costos":[{"concepto":"","monto":0}],"total":0,"moneda":"${P.moneda}","entra":true,"alojamientos":[{"rol":"Noche de paso ida|Base|Segunda base|Noche de paso vuelta","nombre":"","localidad":"localidad, provincia","noches":1,"id":"","precio_noche":0}],"ruta":{"ida":[{"lugar":"localidad, provincia","lat":0,"lng":0,"tipo":"salida|paso|base","horas":0,"km":0}],"vuelta":[{"lugar":"","lat":0,"lng":0,"tipo":"base|paso|llegada","horas":0,"km":0}]},"itinerario":"día por día, texto plano, máximo 90 palabras","reservas":["máximo 4"],"ahorro":"un truco concreto"}`;
}

export function cleanOp(o0: P, i: number, places: Doc[]): Op {
  const o = o0 as Op;
  o.nivel = NIVELES[i][0];
  o.alojamientos = arr<Aloj>(o.alojamientos);
  const r = (o.ruta && typeof o.ruta === 'object' ? o.ruta : {}) as { ida: P[]; vuelta: P[] };
  r.ida = arr<P>(r.ida).filter(okPt);
  r.vuelta = arr<P>(r.vuelta).filter(okPt);
  o.ruta = r;
  o.lugares = arr<string>(o.lugares).filter(id => places.some(p => p.id === id));
  o.reservas = arr<string>(o.reservas).slice(0, 6);
  o.total = totFilas(o.costos, +o.total || 0);
  return o;
}

// «Entra»: el total se pasa a la moneda del plan antes de compararlo con el tope (la IA puede devolver otra moneda).
export function entraOp(o: Partial<Op>, plan: Plan) {
  const t0 = totFilas(o.costos, +(o.total as number) || 0);
  const tot = plan.moneda && o.moneda && o.moneda !== plan.moneda ? aMoneda(t0, o.moneda, plan.moneda, prmDe(plan)) : t0;
  return !!o.entra && !(plan.modo === 'max' && +(plan.monto as number) > 0 && tot > +(plan.monto as number));
}

// runLevel: una primera propuesta que se pasa del tope, repite la base de otra o cae en una zona descartada se rehace una vez.
export function motivoRehacer(o: Op, i: number, plan: Plan) {
  const over = plan.modo === 'max' && Number(o.total) > Number(plan.monto);
  const dup = !plan.foco && arr<Op | null>(plan.ops).some((x, j) => x && j !== i && norm(baseLoc(x)) === norm(baseLoc(o)));
  const zonaMala = arr<string>(plan.excl).some(z =>
    z.startsWith('l:') ? norm(baseLoc(o)).includes(norm(z.slice(2))) : z.startsWith('p:') ? norm(baseProv(o)) === norm(z.slice(2)) : false
  );
  if (!(over || dup || zonaMala)) return '';
  return `\nTu propuesta anterior (${o.destino}, total ${o.total}) ${over ? `supera el tope de ${plan.monto}` : dup ? 'repite la base de otra opción' : 'cae en una zona descartada'}. Rehacela: ${over ? 'tiene que costar menos que el tope' : 'elegí otra localidad base'}.`;
}

// descartar(z): qué opciones hay que rehacer al descartar una zona
export function opcionesAfectadas(z: string, plan: Plan, places: Doc[]) {
  const zz = z.slice(2);
  const ex = (p: P) => excluido(p, plan);
  return arr<Op | null>(plan.ops).flatMap((o, i) => {
    if (!o) return [];
    const ps = (o.lugares || []).map(id => places.find(p => p.id === id)).filter(Boolean) as Doc[];
    const sale = z.startsWith('l:') ? norm(baseLoc(o)).includes(norm(zz))
      : z.startsWith('p:') ? norm(baseProv(o)) === norm(zz) || ps.filter(ex).length > ps.length / 2 : ps.some(ex);
    return sale ? [i] : [];
  });
}

export function exportarOpciones(plan: Plan, places: Doc[], web: Record<string, { items?: P[] }> | null, fecha: string) {
  const P = plan as Plan & Record<string, never>;
  const ops = arr<Op | null>(P.ops).map((o, i) => (o ? { o, i } : null)).filter(Boolean) as { o: Op; i: number }[];
  if (!ops.length) return null;
  const f = (n: unknown) => Math.round(Number(n) || 0).toLocaleString('es-AR');
  const opciones = ops.map(({ o, i }) => ({
    nivel: NIVELES[i][0], titulo: o.titulo || '', destino: o.destino || '', fechas: o.fechas || '', resumen: o.resumen || '', notaRuta: o.notaRuta || '',
    moneda: o.moneda || P.moneda, total: +o.total || 0, entra: !!o.entra,
    costos: (o.costos || []).map(c => ({ concepto: String(c.concepto || ''), monto: +c.monto || 0 })),
    alojamientos: (o.alojamientos || []).map(a => ({ nombre: a.nombre || '', localidad: a.localidad || '', noches: +(a.noches as number) || 0, precio_noche: +(a.precio_noche as number) || 0, rol: a.rol || '' })),
    lugares: (o.lugares || []).map(id => places.find(p => p.id === id)).filter(Boolean).map(p => ({
      id: p!.id, nombre: p!.nombre, localidad: p!.localidad || '', provincia: p!.provincia || '', link: safeUrl(p!.link),
    })),
    itinerario: o.itinerario || '', reservas: o.reservas || [], ahorro: o.ahorro || '',
  }));
  const busquedas = Object.entries(web || {})
    .filter(([, w]) => w && Array.isArray(w.items))
    .map(([k, w]) => ({
      clave: k,
      items: (w.items as P[]).map(x => ({ url: safeUrl(x.url), title: String(x.title || ''), desc: String(x.desc || '') })).filter(x => x.url),
    }))
    .filter(b => b.items.length);
  const pl = { monto: P.monto, moneda: P.moneda, personas: P.personas, salida: P.salida, transporte: P.transporte, desde: P.desde, hasta: P.hasta, modo: P.modo, paises: P.paises || [], descartadas: P.excl || [] };
  const pedido =
    'Auditá estas ofertas de viaje. Para cada opción: 1) comprobá que la suma de los costos listados dé el total declarado; 2) revisá si cada precio, alojamiento, distancia y fecha es verosímil y marcá lo que parezca inventado o desactualizado; 3) decime qué dato falta confirmar antes de reservar; 4) devolvé una tabla con ✔ / ✖ por opción y un veredicto de una línea.';
  const json = { app: 'ruta2027', tipo: 'presupuestos', v: 1, fecha, pedido, plan: pl, opciones, busquedas };
  const L = [
    '# Ruta 2027: presupuestos para auditar', '', `**Pedido:** ${pedido}`, '', '## Datos del viaje',
    `- Presupuesto: ${pl.moneda} ${f(pl.monto)} (${pl.modo === 'max' ? 'tope máximo' : 'aproximado'}), ${pl.personas || 1} persona(s)`,
    `- Sale de: ${pl.salida || 'sin dato'}, en ${pl.transporte || 'sin dato'}`, `- Fechas: ${pl.desde || '?'} al ${pl.hasta || '?'}`, '',
  ];
  opciones.forEach(o => {
    const suma = totFilas(o.costos, 0);
    L.push(`## ${o.nivel}: ${o.titulo}`, `${o.destino}${o.fechas ? ', ' + o.fechas : ''}`, '', ...(o.notaRuta ? [o.notaRuta, ''] : []), o.resumen, '', '| Concepto | Monto |', '|---|---|');
    o.costos.forEach(c => L.push(`| ${c.concepto} | ${o.moneda} ${f(c.monto)} |`));
    L.push(
      `| **Total declarado** | **${o.moneda} ${f(o.total)}** |`, '',
      `Suma de los costos listados: ${o.moneda} ${f(suma)}${Math.round(suma) === Math.round(o.total) ? '' : ' (NO coincide con el total declarado)'}.`,
      `Entra en el presupuesto: ${o.entra ? 'sí' : 'no'}.`, ''
    );
    if (o.alojamientos.length) {
      L.push('Alojamientos:');
      o.alojamientos.forEach(a => L.push(`- ${a.nombre || 'sin nombre'} (${a.localidad}), ${a.noches} noches${a.precio_noche ? `, aprox. ${o.moneda} ${f(a.precio_noche)} la noche` : ''}`));
      L.push('');
    }
    if (o.lugares.length) {
      L.push('Lugares guardados que usa:');
      o.lugares.forEach(p => L.push(`- ${p.nombre} (${[p.localidad, p.provincia].filter(Boolean).join(', ')})${p.link ? ' ' + p.link : ''}`));
      L.push('');
    }
    if (o.itinerario) L.push('Itinerario:', o.itinerario, '');
    if (o.reservas.length) {
      L.push('Para reservar:');
      o.reservas.forEach(r => L.push(`- ${r}`));
      L.push('');
    }
    if (o.ahorro) L.push(`Para ahorrar: ${o.ahorro}`, '');
  });
  if (busquedas.length) {
    L.push('## Resultados de búsqueda');
    busquedas.forEach(b => {
      L.push(`### ${b.clave}`);
      b.items.forEach(x => L.push(`- ${x.title}: ${x.url}${x.desc ? ' (' + x.desc + ')' : ''}`));
      L.push('');
    });
  }
  return { json, md: L.join('\n') };
}

// saveProp: la opción elegida como documento «trip» (lo que muestra Viajes)
export function opAViaje(plan: Plan, id: string, ahora: number, hoy: string): Doc | null {
  const P = plan as Plan & Record<string, never>;
  const nivel = +(P.nivel as number) || 0;
  const r = arr<Op | null>(P.ops)[nivel];
  if (!r) return null;
  const cur = String(r.moneda || P.moneda);
  const costos = (r.costos || []).map(c => `${c.concepto}: ${money(c.monto, cur)}`).join('\n');
  const RI = r.rutaInfo as { ida?: unknown; error?: unknown; calc?: unknown } | undefined;
  return {
    id, kind: 'trip', createdAt: ahora, nombre: r.titulo, nivel: r.nivel || NIVELES[nivel][0], desde: P.desde, hasta: P.hasta, region: '',
    presupuesto: money(P.monto, String(P.moneda)), total: money(r.total, cur), salida: P.salida, lugares: r.lugares || [],
    checklist: (r.reservas || []).map(x => ({ t: x, ok: false })), alojamientos: r.alojamientos || [], ruta: r.ruta || null,
    rutaInfo: RI && RI.ida && !RI.error && RI.calc !== 'cargando' ? JSON.parse(JSON.stringify(RI)) : null, detalle: sanearDetalle(r.detalle),
    personas: P.personas || 2, destino: r.destino || '', notaRuta: r.notaRuta || '',
    precios: +r.total ? [{ f: hoy, total: Math.round(+r.total), cur, nota: 'estimado al guardar' }] : [],
    itinerario: `${r.notaRuta ? r.notaRuta + '\n\n' : ''}${r.resumen || ''}\n\n${r.itinerario || ''}\n\nCostos estimados (${r.nivel || ''})\n${costos}\nTotal: ${money(r.total, cur)}${r.ahorro ? '\n\nPara ahorrar: ' + r.ahorro : ''}`,
  } as Doc;
}

// alojHTML: coordenadas de un alojamiento (las de la IA, las del lugar guardado o las de su localidad ya ubicada)
export function coordsAloj(a: Aloj & { lat?: unknown; lng?: unknown }, places: Doc[], geo: GeoMap): [number, number] | null {
  const ok = (v: unknown[] | null | undefined): [number, number] | null =>
    v && isFinite(+(v[0] as number)) && isFinite(+(v[1] as number)) && v[0] !== null && !(+(v[0] as number) === 0 && +(v[1] as number) === 0) &&
    Math.abs(+(v[0] as number)) <= 90 && Math.abs(+(v[1] as number)) <= 180 ? [+(v[0] as number), +(v[1] as number)] : null;
  if (a.lat != null && a.lng != null) {
    const v = ok([a.lat, a.lng]);
    if (v) return v;
  }
  const p = a.id ? places.find(x => x.id === a.id) : null;
  const g = p ? geoGet(p, geo) : null;
  if (g && g[3] === 'loc' && ok(g)) return ok(g);
  const t = String(a.localidad || '').split(',').map(x => x.trim()).filter(Boolean);
  if (t.length < 2 || /^noche de paso/i.test(t[0])) return null;
  const pre = norm(t[0]) + '|' + norm(t[1]) + '|';
  for (const [k, v] of Object.entries(geo || {})) if (k.startsWith(pre) && v && v[3] === 'loc' && ok(v)) return ok(v);
  return null;
}

// Fechas de cada alojamiento en el orden del viaje (paso de ida, base, paso de vuelta), no en el que los listó la IA
export function fechasAloj(A: Aloj[], desde: string) {
  const b0 = A.findIndex(a => !esPasoAl(a));
  const t = (a: Aloj) => (a.rol || '') + ' ' + (a.nombre || '');
  const orden = A.map((a, i) => ({ a, i, k: !esPasoAl(a) ? 1 : /vuelta/i.test(t(a)) ? 2 : /\bida\b/i.test(t(a)) || b0 < 0 || i < b0 ? 0 : 2 })).sort(
    (x, y) => x.k - y.k || x.i - y.i
  );
  const out = A.map(() => ({ ci: '', co: '' }));
  if (!desde) return out;
  let off = 0;
  orden.forEach(({ a, i }) => {
    const n = Math.max(0, Math.round(+(a.noches as number) || 0));
    if (n) {
      const d = parse(desde);
      d.setDate(d.getDate() + off);
      const ci = isoD(d);
      d.setDate(d.getDate() + n);
      out[i] = { ci, co: isoD(d) };
    }
    off += n;
  });
  return out;
}
const isoD = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;