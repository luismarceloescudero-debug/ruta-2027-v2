// Lugares y Tips: las funciones de pantalla de ruta-2027/index.html (c960582) sin DOM ni estado global.
// La v1 arma HTML; acá se devuelven datos que React dibuja (sin dangerouslySetInnerHTML). Spec: docs/specs/fase-5.md
import {
  anotarConsulta,
  armarConsulta,
  conPrecioFecha,
  CONSULTA_TOPE_DIA,
  contactoValido,
  enc,
  isoOk,
  lugarQ,
  puedeConsultar,
} from './nucleo/nucleo.js';
import type { Doc } from './respaldo';
import { safeUrl } from './seguridad';

export const TIPOS: Record<string, string> = {
  alojamiento: 'Alojamiento',
  gastronomia: 'Comida',
  naturaleza: 'Naturaleza',
  experiencia: 'Experiencia',
  tip: 'Tip de viaje',
};
export const COLOR: Record<string, string> = {
  alojamiento: 'var(--alo)',
  gastronomia: 'var(--gas)',
  naturaleza: 'var(--nat)',
  experiencia: 'var(--exp)',
  tip: 'var(--tip)',
};
export const REGIONES = [
  'Patagonia', 'Cuyo', 'Noroeste', 'Centro', 'Litoral', 'Costa Atlántica', 'Buenos Aires', 'Chile', 'Brasil',
  'Otro país', 'A confirmar',
];
export const ESTADOS: Record<string, string> = { quiero: 'Quiero ir', reservado: 'Reservado', visitado: 'Visitado' };

type P = Record<string, unknown>;
// Solo claves propias: un tipo «constructor» o «__proto__» (de la IA) no cuenta como válido.
export const de = (o: Record<string, string>, k: unknown) =>
  Object.prototype.hasOwnProperty.call(o, String(k)) ? o[String(k)] : '';
const s = (v: unknown) => (v == null ? '' : String(v));

export const newId = (p: string) => p + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const iso = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const hoyISO = () => iso(new Date());

export const reelUrl = (p: P | null | undefined): string => {
  const l = safeUrl(p && p.link);
  if (l) return l;
  const raw = s(p && p.link).trim();
  const ig = /instagram\.com\/(reel|p|tv)\/([A-Za-z0-9_-]+)/i.exec(raw);
  if (ig) return safeUrl('https://www.instagram.com/' + ig[1].toLowerCase() + '/' + ig[2] + '/');
  if (raw) return '';
  const m = /^ig_([A-Za-z0-9_-]+)$/.exec(s(p && p.id));
  return m ? safeUrl('https://www.instagram.com/reel/' + m[1] + '/') : '';
};
export const reelEtq = (u: string) => (/instagram\.com\/reel\//i.test(u) ? 'Ver reel' : 'Ver publicación');

// filtered() de la v1
export type Filtros = { region: string; tipo: string; estado: string };
export function filtrar(list: Doc[], q0: string, f: Filtros): Doc[] {
  const q = q0.trim().toLowerCase();
  return list.filter(
    p =>
      (!f.region || (s(p.region) || 'A confirmar') === f.region) &&
      (!f.tipo || p.tipo === f.tipo) &&
      (!f.estado || (s(p.estado) || 'quiero') === f.estado) &&
      (!q || [p.nombre, p.localidad, p.provincia, p.nota, p.cuenta].map(s).join(' ').toLowerCase().includes(q))
  );
}
// Grupos de viewLugares: en el orden de REGIONES y por nombre.
export function agrupar(list: Doc[]): [string, Doc[]][] {
  const g: Record<string, Doc[]> = {};
  list.forEach(p => {
    const r = s(p.region) || 'A confirmar';
    (g[r] = g[r] || []).push(p);
  });
  return REGIONES.filter(r => g[r]).map(r => [r, g[r].sort((a, b) => s(a.nombre).localeCompare(s(b.nombre)))]);
}
export const filtrarTips = (tips: Doc[], q0: string) => {
  const q = q0.trim().toLowerCase();
  return q ? tips.filter(p => [p.nombre, p.nota, p.cuenta].map(s).join(' ').toLowerCase().includes(q)) : tips;
};

// Búsqueda de alojamiento (busquedaAloj de la v1)
const AL_FILTRO = [
  { ord: 'price', pun: 70, est: [] as number[] },
  { ord: 'review_score_and_price', pun: 80, est: [] as number[] },
  { ord: 'bayesian_review_score', pun: 90, est: [4, 5] },
];
const llOk = (p: unknown): p is [number, number] =>
  Array.isArray(p) && typeof p[0] === 'number' && typeof p[1] === 'number' && isFinite(p[0]) && isFinite(p[1]) &&
  Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180;
export function busquedaAloj(x: {
  loc: string; ci?: string; co?: string; pers?: unknown; nivel?: unknown; ll?: unknown; precio?: unknown; moneda?: string;
}) {
  const nv = Math.max(0, Math.min(2, +(x.nivel as number) || 0));
  const F = AL_FILTRO[nv];
  const mon = /^[A-Z]{3}$/.test(x.moneda || '') ? (x.moneda as string) : 'ARS';
  const ss = lugarQ(x.loc);
  const ll = llOk(x.ll) && !(x.ll[0] === 0 && x.ll[1] === 0) ? x.ll : null;
  const g = (n: number) => String(+(+n).toFixed(4));
  const tope = +(x.precio as number) > 0 ? Math.round(+(x.precio as number) * 1.3) : 0;
  const pers = Math.max(1, +(x.pers as number) || 2);
  const f = [`review_score=${F.pun}`];
  F.est.forEach(e => f.push(`class=${e}`));
  if (tope) f.push(`price=${mon}-min-${tope}-1`);
  const fechas = x.ci && x.co ? `&checkin=${x.ci}&checkout=${x.co}` : '';
  const booking = `https://www.booking.com/searchresults.es.html?ss=${enc(ss)}${ll ? `&latitude=${g(ll[0])}&longitude=${g(ll[1])}&dest_type=latlong` : ''}${fechas}&group_adults=${pers}&no_rooms=${Math.ceil(pers / 2)}&selected_currency=${mon}&order=${F.ord}&nflt=${enc(f.join(';'))}`;
  const a: string[] = [];
  if (x.ci && x.co) a.push(`checkin=${x.ci}`, `checkout=${x.co}`);
  a.push(`adults=${pers}`);
  if (tope && mon === 'ARS') a.push(`price_max=${tope}`);
  if (nv >= 1) a.push(`room_types%5B%5D=${enc('Entire home/apt')}`);
  if (nv === 2) a.push('superhost=true');
  if (ll)
    a.push(`ne_lat=${g(ll[0] + 0.1)}`, `ne_lng=${g(ll[1] + 0.1)}`, `sw_lat=${g(ll[0] - 0.1)}`, `sw_lng=${g(ll[1] - 0.1)}`, 'search_by_map=true');
  const airbnb = `https://www.airbnb.com.ar/s/${enc(ss)}/homes?${a.join('&')}`;
  const fil = [`puntaje ${F.pun / 10}+`];
  if (F.est.length) fil.push('4 o 5 estrellas');
  if (tope) fil.push(`hasta ${String(tope).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} ${mon} por noche`);
  fil.push(nv === 0 ? 'ordenado por precio' : nv === 1 ? 'ordenado por puntaje y precio' : 'ordenado por puntaje');
  return { booking, airbnb, filtros: fil.join(', ').replace(/^./, c => c.toUpperCase()) };
}
const gmSearch = (q: string) => `https://www.google.com/maps/search/?api=1&query=${enc(q)}`;

// Ficha del lugar (fichaHTML de la v1) como datos.
export type Item =
  | { t: 'link'; acc: string; href: string; txt: string; primary?: boolean }
  | { t: 'aviso'; txt: string }
  | { t: 'copiar'; txt: string };
export type Plan = { salida?: string; desde?: string; hasta?: string; personas?: unknown; nivel?: unknown };

export function fichaDatos(p: Doc, plan: Plan, o: { cs?: unknown[]; hoy?: string; firma?: string; ll?: unknown }) {
  const cs = o.cs || [];
  const hoy = o.hoy || hoyISO();
  const A = (acc: string, url: unknown, txt: string, primary = false): Item[] => {
    const u = safeUrl(url);
    return u ? [{ t: 'link', acc, href: u, txt, primary }] : [];
  };
  const aviso = (txt: string): Item[] => [{ t: 'aviso', txt }];
  const partes = [p.nombre, p.localidad, p.provincia].filter(Boolean).join(', ');
  const q = lugarQ(partes);
  const donde = [p.localidad, p.provincia].filter(Boolean).join(', ');
  const sinUbic = p.tipo === 'tip' && !p.localidad && !p.provincia;
  const rl = reelUrl(p);
  const ver: Item[] = [
    ...A('reel', rl, reelEtq(rl), true),
    ...(sinUbic ? [] : A('maps', gmSearch(q), 'Abrir en Google Maps')),
    ...(sinUbic
      ? []
      : plan.salida
        ? A('llegar', `https://www.google.com/maps/dir/?api=1&origin=${enc(lugarQ(plan.salida))}&destination=${enc(q)}`, 'Cómo llegar')
        : aviso('Para ver cómo llegar, cargá tu salida en Planear.')),
  ];
  let reservar: Item[] = [];
  if (p.tipo === 'alojamiento') {
    if (isoOk(plan.desde) && isoOk(plan.hasta)) {
      const b = busquedaAloj({ loc: partes, ci: plan.desde, co: plan.hasta, pers: plan.personas, nivel: plan.nivel || 0, ll: o.ll || p.ll });
      reservar = [...A('booking', b.booking, 'Reservar en Booking'), ...A('airbnb', b.airbnb, 'Buscar en Airbnb')];
    } else reservar = aviso('Elegí fechas en Planear para reservar.');
  }
  const contacto = (p.contacto || {}) as { mail?: string; wa?: string };
  const ct = contactoValido(contacto.mail, contacto.wa);
  let consultar: Item[] = [];
  if (p.tipo === 'alojamiento' || ct.mail || ct.wa) {
    const cons = armarConsulta(p, plan, o.firma || '');
    if (!cons) consultar = aviso('Elegí fechas en Planear para consultar disponibilidad.');
    else {
      const MOT: Record<string, string> = {
        tope_diario: `Llegaste al tope de ${CONSULTA_TOPE_DIA} consultas por día. Probá mañana.`,
        ya_consultado: 'Ya consultaste a este lugar. Podés repetir a los 5 días.',
      };
      const av = new Set<string>();
      const canal = (c: string, falta: string, btns: Item[]) => {
        const r = puedeConsultar(cs, p, c, hoy);
        if (r.ok) return btns;
        av.add(r.motivo === 'sin_contacto' ? falta : MOT[r.motivo] || '');
        return [];
      };
      consultar = [
        ...canal('wa', 'Falta el WhatsApp del lugar: cargalo en Editar.', A('wa', cons.wa, 'Consultar por WhatsApp')),
        ...canal('mail', 'Falta el mail del lugar: cargalo en Editar.', [
          // mailto: no pasa por safeUrl (solo https); sale de armarConsulta con el mail validado por MAIL_RE.
          ...(cons.mail ? [{ t: 'link', acc: 'mail', href: cons.mail, txt: 'Consultar por mail' } as Item] : []),
          ...A('gmail', `https://mail.google.com/mail/?view=cm&fs=1&to=${enc(ct.mail)}&su=${enc(cons.asunto)}&body=${enc(cons.texto)}`, 'Abrir en Gmail web'),
        ]),
        { t: 'copiar', txt: cons.texto },
        ...[...av].filter(Boolean).flatMap(aviso),
      ];
    }
  }
  return { titulo: s(p.nombre), sub: (de(TIPOS, p.tipo) || 'Otro') + (donde ? ' · ' + donde : ''), ver, reservar, consultar };
}

// Formulario del lugar (placeFields/readPlace de la v1)
export type CamposLugar = {
  nombre: string; localidad: string; provincia: string; region: string; tipo: string; estado: string;
  precio: string; link: string; nota: string; confirmar: boolean; mail: string; wa: string;
};
export const camposDe = (p: P): CamposLugar => {
  const c = (p.contacto || {}) as { mail?: string; wa?: string };
  return {
    nombre: s(p.nombre), localidad: s(p.localidad), provincia: s(p.provincia), region: s(p.region) || 'A confirmar',
    tipo: s(p.tipo) || 'alojamiento', estado: s(p.estado) || 'quiero', precio: s(p.precio), link: s(p.link),
    nota: s(p.nota), confirmar: !!p.confirmar, mail: s(c.mail), wa: s(c.wa),
  };
};
export function leerLugar(base: P, c: CamposLugar, hoy: string): Doc {
  const o: P = {
    ...base, kind: 'place', nombre: c.nombre.trim(), localidad: c.localidad.trim(), provincia: c.provincia.trim(),
    region: c.region, tipo: c.tipo, estado: c.estado, precio: c.precio.trim(), link: safeUrl(c.link),
    nota: c.nota.trim(), confirmar: c.confirmar,
  };
  const ct = contactoValido(c.mail, c.wa);
  const resto: P = { ...((base.contacto as P) || {}) };
  delete resto.mail;
  delete resto.wa;
  const mez = { ...resto, ...ct };
  if (Object.keys(mez).length) o.contacto = mez;
  else delete o.contacto;
  const cp = conPrecioFecha(base, o.precio, hoy);
  if (cp.precioFecha) o.precioFecha = cp.precioFecha;
  else delete o.precioFecha;
  return o as Doc;
}
export const contactoAviso = (mail: unknown, wa: unknown) => {
  const m = s(mail).trim();
  const t = s(wa).trim();
  const c = contactoValido(m, t);
  const f: string[] = [];
  if (m && !c.mail) f.push('El mail no parece válido.');
  if (t && !c.wa) f.push('El WhatsApp tiene que tener entre 8 y 15 dígitos (con código de país).');
  return f.join(' ');
};

// Consultas hechas (ruta2027_consultas)
export const CONSULTAS_CLAVE = 'ruta2027_consultas';
export function consultasLeer(st: Storage): unknown[] {
  let raw: string | null = null;
  try {
    raw = st.getItem(CONSULTAS_CLAVE);
  } catch {
    return [];
  }
  if (!raw) return [];
  try {
    const a = JSON.parse(raw);
    if (Array.isArray(a)) return a;
  } catch {
    /* roto: se guarda el crudo abajo */
  }
  try {
    st.setItem(CONSULTAS_CLAVE + '_roto', raw);
  } catch {
    /* sin lugar: se sigue con la lista vacía */
  }
  return [];
}
export function consultaAnotar(st: Storage, p: Doc, canal: string, hoy: string, avisoDeError: (e: unknown) => string) {
  try {
    st.setItem(CONSULTAS_CLAVE, JSON.stringify(anotarConsulta(consultasLeer(st), p, canal, hoy).slice(-200)));
    return '';
  } catch (e) {
    return avisoDeError(e);
  }
}

// Plan guardado por Planear (fase 6); acá solo se lee.
export function planGuardado(st: Storage): Plan {
  try {
    const p = JSON.parse(st.getItem('ruta2027_plan') || '{}');
    return p && typeof p === 'object' ? p : {};
  } catch {
    return {};
  }
}

// IA: reglas, candidatos, catálogo y mensajes de error (EXTRACT_RULES, showCands, catalog, msgIA de la v1)
export const EXTRACT_RULES = `Sos un asistente que ordena destinos de viaje guardados de Instagram (mayormente Argentina).
Devolvé SOLO un array JSON, sin texto alrededor. Cada elemento es una publicación con información útil:
{"nombre": string, "localidad": string, "provincia": string, "region": una de ${JSON.stringify(REGIONES)},
"tipo": "alojamiento"|"gastronomia"|"naturaleza"|"experiencia"|"tip", "precio": string, "nota": string, "link": string, "confirmar": boolean}
Reglas: no inventes datos. Si el nombre del lugar no aparece, describilo corto según el texto visible (ej: "Hotel en La Rioja").
Si la localidad o provincia no aparece escrita, dejala vacía, usá region "A confirmar" o la región que el texto nombre, y poné confirmar en true.
"tip" es para consejos de vuelos, millas o ahorro, no lugares. "nota" es una frase en español rioplatense sobre lo que muestra.
"precio" solo si aparece un precio. Ignorá publicaciones sin ningún texto ni lugar reconocible. Si no hay nada útil, devolvé [].`;

export const promptTexto = (t: string) =>
  EXTRACT_RULES + '\n\nTexto de la publicación:\n' + t.slice(0, 6000) +
  (/^https?:\/\//.test(t) ? '\n(Si solo hay un link, ponelo en "link" y armá lo que se pueda del texto; no podés abrirlo.)' : '');
export const PROMPT_CAPTURAS =
  EXTRACT_RULES + '\n\nTe paso capturas de pantalla de Instagram (grillas de guardados o reels). Leé los textos sobreimpresos de cada publicación.';

export const candidatoALugar = (c: P, id: string, ahora: number): Doc => ({
  id, kind: 'place', createdAt: ahora, fuente: 'Claude', estado: 'quiero',
  nombre: s(c.nombre).slice(0, 120), localidad: s(c.localidad), provincia: s(c.provincia),
  region: REGIONES.includes(s(c.region)) ? s(c.region) : 'A confirmar',
  tipo: de(TIPOS, c.tipo) ? s(c.tipo) : 'experiencia',
  precio: s(c.precio), nota: s(c.nota), link: safeUrl(c.link), confirmar: !!c.confirmar,
});

export function catalog(list: Doc[], extra: boolean) {
  return list
    .map(p =>
      [p.id, p.nombre, p.localidad, p.provincia, p.region, de(TIPOS, p.tipo), p.precio,
        ...(extra ? [p.coleccion, p.cuenta ? '@' + p.cuenta : '', s(p.nota).slice(0, 90)] : [])]
        .map(x => s(x).replace(/[|\n]/g, ' '))
        .join('|')
    )
    .join('\n');
}
export const promptPregunta = (q: string, places: Doc[]) =>
  `Respondé en español rioplatense, breve, una consulta sobre publicaciones de Instagram que la persona guardó (lugares, restaurantes y tips de viaje).
Consulta: ${q.trim()}
Guardados (id|nombre|localidad|provincia|región|tipo|precio|colección de Instagram|cuenta|nota):
${catalog(places, true)}
Usá solo estos datos; si algo no está, decilo. Respondé SOLO con JSON: {"respuesta":"máximo 80 palabras","ids":["hasta 25 ids relevantes, en orden de relevancia"]}`;

export type Tope = { tope?: string; limite?: unknown; renueva?: string } | null;
export function msgIA(c: unknown, que: string, por = '', d: Tope = null): string {
  if (c === 'rate_limited') return 'La IA está ocupada. Esperá un minuto y probá de nuevo.';
  if (c === 'tope_diario') {
    const N: Record<string, string> = { ia: 'consultas a la IA', web: 'búsquedas en internet', ruta: 'cálculos de ruta' };
    let hora = '21:00';
    try {
      if (d && d.renueva)
        hora = new Date(d.renueva).toLocaleTimeString('es-AR', {
          hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Argentina/Buenos_Aires',
        }) || hora;
    } catch {
      /* fecha rara: queda 21:00 */
    }
    const que2 = d && d.tope && Object.prototype.hasOwnProperty.call(N, d.tope) ? N[d.tope] : '';
    const lim = d && +(d.limite as number) > 0 ? ` (${+(d.limite as number)} por día)` : '';
    return `Llegaste al tope de ${que2 || 'consultas'} de hoy${que2 ? lim : ''}. Se renueva a las ${hora} (hora de Argentina).`;
  }
  if (c === 'ia_timeout' || c === 'timeout') return 'La IA tardó demasiado en contestar. Probá de nuevo en un rato.';
  if (c === 'ia_no_autorizada') return 'La IA no está activa para tu código. Mirá Cuentas.';
  if (c === 'ia_sin_saldo')
    return 'La IA no tiene saldo: la cuenta de DeepSeek necesita crédito. Cuando se cargue, vuelve a andar sola.';
  if (c === 'sin_imagenes')
    return 'La IA no pudo leer capturas ni fotos con la cuenta actual (el modelo de visión no está disponible). Escribí el texto o cargá los datos a mano.';
  if (c === 'not_granted') return 'Para ' + que + ' tenés que permitir que la app use Claude.';
  return por || 'No salió. Probá de nuevo.';
}
