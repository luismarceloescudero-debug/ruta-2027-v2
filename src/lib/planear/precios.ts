// Precios en vivo de «Para tus fechas»: recExtraer, recIAExtraer (la validación), recEtiqueta, el tope diario
// (ruta2027_rec) y recPeaje de ruta-2027/index.html (c960582). Puras: la red y la IA las usa la pantalla.
import { aARS, PRECIO_PERSONA } from '../nucleo/nucleo.js';
import { safeUrl } from '../seguridad';
import { recTxt } from './recomendar';

export const REC_TOPE = 12;
export const REC_DIA = 864e5;
export const REC_K = 'ruta2027_rec';
export const REC_MON: Record<string, string[]> = { Argentina: ['ARS', 'USD'], Chile: ['CLP', 'USD'], Brasil: ['BRL', 'USD'], Uruguay: ['UYU', 'USD'] };

export type Vivo = { ars: number; persona?: boolean; ts: number; dom?: string; url?: string; ia?: boolean };
export type RecEstado = { vivos: Record<string, Vivo>; uso: { d: string; n: number }; intentos: Record<string, number> };
export type Item = { url: string; title: string; desc: string };
type Hit = { ars: number; persona: boolean; dom: string; url: string; of?: boolean; ia?: boolean };

const obj = (x: unknown) => (x && typeof x === 'object' ? (x as Record<string, never>) : null);
export const host = (u: unknown) => {
  try {
    return new URL(String(u)).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};
const recNum = (s: unknown) => +String(s).replace(/[.,\s]/g, '');

export function recCargar(st: Storage): RecEstado {
  const E: RecEstado = { vivos: {}, uso: { d: '', n: 0 }, intentos: {} };
  try {
    const g = obj(JSON.parse(st.getItem(REC_K) || 'null'));
    if (g) {
      E.vivos = obj(g.vivos) || {};
      E.uso = (obj(g.uso) as RecEstado['uso'] | null) || E.uso;
      E.intentos = obj(g.intentos) || {};
    }
  } catch {
    /* guardado roto: arranca vacío, como la v1 */
  }
  return E;
}
export function recGuardar(E: RecEstado, st: Storage) {
  try {
    st.setItem(REC_K, JSON.stringify({ vivos: E.vivos, uso: E.uso, intentos: E.intentos }));
  } catch {
    /* sin espacio: queda para esta sesión */
  }
}
export const recUso = (E: RecEstado, hoy: string) => (E.uso && E.uso.d === hoy ? +E.uso.n || 0 : 0);
export function recGastar(E: RecEstado, hoy: string, st: Storage) {
  E.uso = { d: hoy, n: recUso(E, hoy) + 1 };
  recGuardar(E, st);
}

// Reglas: un monto con moneda del país, al lado de «noche», entre 8.000 y 3.000.000 ARS; primero los sitios oficiales.
export function recExtraer(items: Item[], pais: string, r: unknown): Hit | null {
  const ok = REC_MON[pais];
  if (!ok) return null;
  const c: Hit[] = [];
  (items || []).forEach(x => {
    const t = recTxt(x.title) + ' ' + recTxt(x.desc);
    const re = /(US\$|USD|u\$s|R\$|CLP|UYU|ARS|\$)\s*(\d{1,3}(?:[.,\s]\d{3})+|\d+)/gi;
    let m: RegExpExecArray | null;
    while ((m = re.exec(t))) {
      const mk = m[1].toUpperCase();
      const cur = mk === '$' ? ok[0] : /^(US\$|U\$S|USD)$/.test(mk) ? 'USD' : mk === 'R$' ? 'BRL' : mk;
      if (!ok.includes(cur)) continue;
      const alrededor = t.slice(Math.max(0, m.index - 25), m.index) + ' ' + t.slice(m.index + m[0].length, m.index + m[0].length + 45);
      if (!/noche|night|por d[ií]a/i.test(alrededor)) continue;
      const ars = aARS(recNum(m[2]), cur, r);
      if (ars >= 8000 && ars <= 3000000)
        c.push({ ars, persona: PRECIO_PERSONA.test(alrededor), dom: host(x.url), url: safeUrl(x.url), of: /(^|\.)(gob|gov|gub)\.|municipalidad|turismo/i.test(host(x.url)) });
    }
  });
  c.sort((a, b) => Number(b.of) - Number(a.of) || a.ars - b.ars);
  return c[0] || null;
}

export const recPromptIA = (items: Item[], nombre: string, pais: string) =>
  `Del texto de abajo (resultados de una búsqueda web) sacá, SOLO si está escrito, el precio más bajo por noche de un alojamiento en ${nombre}. No estimes ni recuerdes precios: si no hay un monto escrito, devolvé monto null. Respondé SOLO con JSON: {"monto":número o null,"moneda":"${(REC_MON[pais] || []).join('|')}","dominio":"dominio donde aparece"}\n\n` +
  items.map((x, i) => `[${i}] ${host(x.url)} | ${x.title} | ${x.desc}`).join('\n');

// La IA solo LEE: un monto que no está escrito en la página del dominio que nombra se descarta.
export function recIAValida(a0: unknown, items: Item[], pais: string, r: unknown): Hit | null {
  const mon = REC_MON[pais];
  const a = obj(a0) as { monto?: unknown; moneda?: unknown; dominio?: unknown } | null;
  if (!mon || !a || !(+(a.monto as number) > 0) || !mon.includes(String(a.moneda))) return null;
  const it = items.find(x => host(x.url) === String(a.dominio || '').toLowerCase().replace(/^www\./, ''));
  if (!it) return null;
  const txt = recTxt(it.title) + ' ' + recTxt(it.desc);
  const nums = [...txt.matchAll(/\d{1,3}(?:[.,\s]\d{3})+|\d+/g)].map(m => recNum(m[0]));
  if (!nums.includes(Math.round(+(a.monto as number)))) return null;
  const ars = aARS(+(a.monto as number), String(a.moneda), r);
  return ars >= 8000 && ars <= 3000000 ? { ars, persona: PRECIO_PERSONA.test(txt), dom: host(it.url), url: safeUrl(it.url), ia: true } : null;
}

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function recEtiqueta(p0: object | null, ahora: number) {
  const p = p0 as { tipo?: unknown; ts?: unknown; dom?: unknown } | null;
  if (!p) return 'sin precio cargado';
  const t = +(p.ts as number) || 0;
  const d = new Date(t);
  const dm = `${d.getDate()}/${d.getMonth() + 1}`;
  const hhmm = `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  const hoyMismo = t && iso(d) === iso(new Date(ahora));
  const hs = Math.max(1, Math.floor((ahora - t) / 36e5));
  const reciente = t && ahora - t < REC_DIA;
  if (p.tipo === 'guardado') return t ? `guardado el ${dm}` : 'guardado, sin fecha';
  if (p.tipo === 'cotizacion') return t ? `cotización del ${dm}` : 'cotización, sin fecha';
  const cuando = hoyMismo ? `hoy ${hhmm}` : reciente ? `hace ${hs} h` : `el ${dm}`;
  if (p.tipo === 'ia') return `leído por IA de ${p.dom || 'la web'}, a confirmar · ${cuando}`;
  return (hoyMismo ? `de hoy ${hhmm}` : reciente ? `hace ${hs} h` : `visto el ${dm}`) + (p.dom ? ` · visto en ${p.dom}` : '');
}

// Peaje ida y vuelta de un destino: vacío lo borra; un valor malo o una clave peligrosa no cambia nada (null).
export function peajeNuevo(peajes: unknown, k0: unknown, v: unknown, hoy: string) {
  const k = String(k0 || '').slice(0, 120);
  if (!k || ['__proto__', 'constructor', 'prototype'].includes(k)) return null;
  const m: Record<string, unknown> = { ...(obj(peajes) || {}) };
  const t = String(v == null ? '' : v).trim();
  if (t === '') delete m[k];
  else {
    const n = parseFloat(t.replace(/\./g, '').replace(',', '.'));
    if (!isFinite(n) || n <= 0) return null;
    m[k] = { valor: n, fecha: hoy };
  }
  return m;
}
