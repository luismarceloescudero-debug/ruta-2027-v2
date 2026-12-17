// Plan guardado, calendario 2027 y textos del formulario de Planear (ruta-2027/index.html c960582), sin DOM.
import { MESES_TXT, nights, parse, sanearDetalle } from '../nucleo/nucleo.js';
import { AR_REG, excluido, paisDe, PAISES, subDe, zonaKey, type GeoMap, type Plan } from './evaluar';
import { coherenciaRuta } from '../viajes/ruta';

// Según Ley 27.399 y Decreto 614/2025. Falta el decreto 2027: días turísticos y el traslado del 20/11.
export const FERIADOS: [string, string, 'f' | 'n' | 'c'][] = [
  ['2027-01-01', 'Año Nuevo', 'f'], ['2027-02-08', 'Carnaval', 'f'], ['2027-02-09', 'Carnaval', 'f'],
  ['2027-03-24', 'Día de la Memoria', 'f'], ['2027-03-25', 'Jueves Santo (no laborable)', 'n'], ['2027-03-26', 'Viernes Santo', 'f'],
  ['2027-04-02', 'Malvinas', 'f'], ['2027-05-01', 'Día del Trabajador', 'f'], ['2027-05-25', 'Revolución de Mayo', 'f'],
  ['2027-06-20', 'Paso a la Inmortalidad de Belgrano', 'f'], ['2027-06-21', 'Güemes (trasladado del 17/6)', 'f'],
  ['2027-07-09', 'Día de la Independencia', 'f'], ['2027-08-16', 'San Martín (trasladado del 17/8)', 'f'],
  ['2027-10-11', 'Diversidad Cultural (trasladado del 12/10)', 'f'], ['2027-11-20', 'Soberanía Nacional (cae sábado; puede pasar al 19 o al 22)', 'c'],
  ['2027-12-08', 'Inmaculada Concepción', 'f'], ['2027-12-25', 'Navidad', 'f'],
];
export const FMAP: Record<string, { n: string; t: string }> = Object.fromEntries(FERIADOS.map(([d, n, t]) => [d, { n, t }]));
export const MESES: string[] = MESES_TXT;

export const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const shortDate = (s: string) => {
  const d = parse(s);
  return `${['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'][d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
};

export type PlanCompleto = Plan & {
  excl: string[]; lv: boolean[]; lvErr: unknown[]; monto: string; moneda: string; modo: string; transporte: string;
  horas: number; personas: number; paises: string[]; zonas: string[]; foco: string | null; prm: Record<string, number> | null;
  destino: string; salida: string; desde: string; hasta: string; mes: number; ops: unknown[] | null; nivel: number;
  loading: boolean; err: string;
};
export const PLAN_DEF: PlanCompleto = {
  excl: [], lv: [false, false, false], lvErr: [], monto: '', moneda: 'ARS', modo: 'max', transporte: 'auto', horas: 7,
  personas: 2, paises: ['Argentina'], zonas: [], foco: null, prm: null, destino: '', salida: '', desde: '', hasta: '',
  mes: 0, ops: null, nivel: 0, loading: false, err: '',
};
export const PLAN_K = 'ruta2027_plan';

// Igual que el arranque de la v1: lo guardado sobre PLAN_DEF, sin «prop» ni estados de carga, y la migración vieja.
export function cargarPlan(st: Storage): PlanCompleto {
  const P = { ...PLAN_DEF } as PlanCompleto & Record<string, unknown>;
  try {
    const sv = JSON.parse(st.getItem(PLAN_K) || '{}');
    delete sv.prop;
    Object.assign(P, sv, { loading: false, detLoading: false, lv: [false, false, false] });
    if (Array.isArray(P.ops) && P.ops.length !== 3) P.ops = null;
    (P.ops || []).forEach(o => {
      const x = o as { rutaInfo?: { calc?: unknown } } | null;
      if (x && x.rutaInfo) delete x.rutaInfo.calc;
      coherenciaRuta(x); // chips y costos de la misma ruta; un cálculo a medias vuelve a lo de la IA
      if (x && 'detalle' in x) (x as Record<string, unknown>).detalle = sanearDetalle((x as Record<string, unknown>).detalle);
    });
  } catch {
    /* JSON roto: se arranca de cero, como la v1 */
  }
  if (P.alcance || !Array.isArray(P.paises))
    P.paises =
      P.alcance === 'arcl'
        ? ['Argentina', 'Chile']
        : P.alcance === 'todo'
          ? ['Argentina', 'Chile', 'Uruguay', 'Brasil', 'Paraguay', 'Bolivia', 'Más lejos']
          : ['Argentina'];
  if (!Array.isArray(P.zonas)) {
    P.zonas = [];
    if (typeof P.destino === 'string' && P.destino.startsWith('r:')) P.zonas = ['Argentina|' + P.destino.slice(2)];
  }
  P.destino = '';
  delete P.alcance;
  return P;
}
export function guardarPlan(st: Storage, P: PlanCompleto) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { loading, ...rest } = P;
    st.setItem(PLAN_K, JSON.stringify(rest));
  } catch {
    /* sin lugar: como la v1, no se avisa */
  }
}

// Un toque en el calendario: primero la ida, después la vuelta; un día anterior a la ida la mueve.
export function tocarDia(P: { desde: string; hasta: string }, k: string) {
  if (!P.desde || P.hasta) return { desde: k, hasta: '' };
  if (k < P.desde) return { desde: k, hasta: P.hasta };
  return { desde: P.desde, hasta: k };
}

export const money = (v: unknown, c: string) => `${c} ${Math.round(Number(v) || 0).toLocaleString('es-AR')}`;
export function perTxt(P: { monto: unknown; moneda: string; personas: unknown; desde: string; hasta: string }) {
  const n = nights(P.desde, P.hasta);
  const m = +(P.monto as number);
  const pers = +(P.personas as number);
  return P.monto
    ? `${money(m, P.moneda)}${pers > 1 ? `, ${money(m / pers, P.moneda)} por persona` : ''}${n ? `, ${money(m / n, P.moneda)} por noche` : ''}`
    : '';
}
export function rangoTxt(P: { desde: string; hasta: string }) {
  const n = nights(P.desde, P.hasta);
  return P.desde
    ? P.hasta
      ? `${shortDate(P.desde)} al ${shortDate(P.hasta)}: ${n} ${n === 1 ? 'noche' : 'noches'}`
      : `Desde ${shortDate(P.desde)}. Tocá el día de vuelta.`
    : 'Elegí un finde largo o tocá dos días en el calendario.';
}

// Días con un viaje guardado (tripDays de la v1).
export function diasDeViajes(trips: Record<string, unknown>[]) {
  const set = new Set<string>();
  trips.forEach(t => {
    if (!t.desde) return;
    const e = parse(t.hasta || t.desde);
    for (let d = parse(t.desde); d <= e; d.setDate(d.getDate() + 1)) set.add(iso(d));
  });
  return set;
}

// Celdas del mes (calHTML): huecos hasta el lunes y un día por botón con sus clases y su etiqueta.
export function celdasMes(P: { mes: number; desde: string; hasta: string }, viajes: Set<string>) {
  const m = P.mes;
  const first = new Date(2027, m, 1);
  const days = new Date(2027, m + 1, 0).getDate();
  const lead = (first.getDay() + 6) % 7;
  const dias = [];
  for (let i = 1; i <= days; i++) {
    const d = new Date(2027, m, i);
    const k = iso(d);
    const f = FMAP[k];
    const dow = d.getDay();
    const cls = ['day'];
    if (dow === 0 || dow === 6) cls.push('we');
    if (f) cls.push(f.t === 'n' ? 'nol' : 'fer');
    if (f && f.t === 'c') cls.push('conf');
    if (P.desde && P.hasta && k > P.desde && k < P.hasta) cls.push('range');
    if (k === P.desde || k === P.hasta) cls.push('edge');
    if (viajes.has(k)) cls.push('trip');
    const label = `${i} de ${MESES[m]}${f ? ', ' + f.n : ''}${viajes.has(k) ? ', tenés un viaje' : ''}`;
    dias.push({ i, k, cls: cls.join(' '), label, title: f ? f.n : '' });
  }
  return { lead, dias };
}

// Chips de países y zonas con sus cantidades (paisesHTML de la v1, como datos).
export function paisesDatos(places: Record<string, unknown>[], P: Plan, geo: GeoMap) {
  const cnt: Record<string, number> = {};
  const zc: Record<string, number> = {};
  places.forEach(p => {
    if (p.tipo === 'tip' || excluido(p, P)) return;
    const pa = paisDe(p, geo);
    cnt[pa] = (cnt[pa] || 0) + 1;
    const k = zonaKey(p, geo);
    zc[k] = (zc[k] || 0) + 1;
  });
  if (!Object.keys(zc).some(k => k.startsWith('Argentina|'))) AR_REG.forEach(r => (zc['Argentina|' + r] = 0));
  const paises = [...PAISES, 'Más lejos', ...(cnt['A confirmar'] ? ['A confirmar'] : [])].map(pa => ({
    pa, txt: pa === 'Más lejos' ? 'Más lejos (Europa, Caribe…)' : pa, n: cnt[pa] || 0, on: (P.paises || []).includes(pa),
  }));
  const grupos = (P.paises || [])
    .map(pa => ({
      pa,
      zonas: Object.keys(zc)
        .filter(k => k.startsWith(pa + '|'))
        .sort((a, b) => zc[b] - zc[a])
        .map(z => ({ z, txt: z.split('|')[1], n: zc[z], on: (P.zonas || []).includes(z) })),
    }))
    .filter(g => g.zonas.length >= 2);
  const subs = (P.zonas || []).map(z => {
    const sc: Record<string, number> = {};
    places.forEach(p => {
      if (p.tipo === 'tip' || excluido(p, P) || zonaKey(p, geo) !== z) return;
      const k = z + '|' + subDe(p, geo);
      sc[k] = (sc[k] || 0) + 1;
    });
    const ks = Object.keys(sc).sort((a, b) => sc[b] - sc[a]);
    return {
      z, txt: z.split('|')[1],
      subs: ks.length > 1 ? ks.map(k => ({ k, txt: k.split('|')[2], n: sc[k], on: (P.subzonas || []).includes(k) })) : [],
    };
  });
  return { paises, grupos, subs };
}
// Tocar un país (nunca queda sin ninguno; al sacarlo se van sus zonas), una zona (se van sus subzonas) o una subzona.
export function tocarPais(P: Plan, pa: string): Partial<Plan> {
  const set = new Set(P.paises || []);
  let zonas = P.zonas || [];
  if (set.has(pa)) {
    if (set.size > 1) {
      set.delete(pa);
      zonas = zonas.filter(z => !z.startsWith(pa + '|'));
    }
  } else set.add(pa);
  return { paises: [...set], zonas };
}
export function tocarZona(P: Plan, z: string): Partial<Plan> {
  const set = new Set(P.zonas || []);
  let subzonas = P.subzonas || [];
  if (set.has(z)) {
    set.delete(z);
    subzonas = subzonas.filter(x => !x.startsWith(z + '|'));
  } else set.add(z);
  return { zonas: [...set], subzonas };
}
export function tocarSub(P: Plan, k: string): Partial<Plan> {
  const set = new Set(P.subzonas || []);
  if (set.has(k)) set.delete(k);
  else set.add(k);
  return { subzonas: [...set] };
}
export const exclLabel = (z: string) => (z.startsWith('l:') ? z.slice(2) : z.startsWith('p:') ? `${z.slice(2)} (provincia)` : z);
