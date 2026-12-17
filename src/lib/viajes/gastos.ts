// Gastos reales del viaje de ruta-2027/index.html (c960582): a mano o leídos de un ticket (OCR con reglas en el
// celular, o la IA si el OCR no encuentra importe). La foto NUNCA se guarda: solo los campos del gasto.
import { aARS, DIA_MS, fechaMs, prmDe } from '../nucleo/nucleo.js';
import { newId } from '../lugares';

type T = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
export type Gasto = {
  id: string;
  rubro: string;
  comercio: string;
  monto: number;
  moneda: string;
  fecha: string;
  nota: string;
  litros?: number;
  precioLitro?: number;
  dudoso?: boolean;
};

export const GASTO_RUBROS = ['nafta', 'peajes', 'alojamiento', 'comida', 'actividades', 'otros'];
export const GASTO_RUBRO_TXT: Record<string, string> = {
  nafta: 'Nafta',
  peajes: 'Peajes',
  alojamiento: 'Alojamiento',
  comida: 'Comidas y salidas',
  actividades: 'Actividades',
  otros: 'Otros',
};
export const GASTO_MONEDAS = ['ARS', 'USD', 'CLP', 'BRL', 'UYU'];
export const GASTO_MAX = 200; // el documento del viaje tiene tope de tamaño
const numPos = (x: unknown) => (typeof x === 'number' && isFinite(x) && x > 0 ? x : null);
const txtCorto = (x: unknown, n: number) =>
  String(x == null || typeof x === 'object' ? '' : x)
    .trim()
    .slice(0, n);

// Un gasto limpio con SOLO sus campos (nada de fotos ni campos ajenos), o null si no sirve.
export function gastoValidar(g: unknown, hoy: number): Gasto | null {
  if (!g || typeof g !== 'object') return null;
  const x = g as T;
  const monto = numPos(x.monto);
  if (monto == null) return null;
  const moneda = x.moneda == null || x.moneda === '' ? 'ARS' : String(x.moneda).toUpperCase();
  if (!GASTO_MONEDAS.includes(moneda)) return null;
  const rubro = GASTO_RUBROS.includes(x.rubro) ? x.rubro : 'otros',
    t = fechaMs(x.fecha);
  const o: Gasto = {
    id: /^g_/.test(String(x.id || '')) ? String(x.id).slice(0, 40) : newId('g'),
    rubro,
    comercio: txtCorto(x.comercio, 80),
    monto,
    moneda,
    fecha:
      t && t >= hoy - 800 * DIA_MS && t <= hoy + 400 * DIA_MS ? String(x.fecha).slice(0, 10) : '',
    nota: txtCorto(x.nota, 200),
  };
  const l = numPos(x.litros);
  if (rubro === 'nafta' && l != null && l <= 200) {
    o.litros = l;
    const pl = numPos(x.precioLitro);
    if (pl != null) o.precioLitro = pl;
  }
  return o;
}

export function ticketPrompt() {
  return `Esta imagen es un ticket, factura o captura de una compra. TRANSCRIBÍ solo lo que está escrito: no inventes ni estimes nada. Si un dato no se ve, poné null.
Respondé SOLO con JSON: {"comercio":texto o null,"monto":número total pagado o null,"moneda":"ARS"|"USD"|"CLP"|"BRL"|"UYU" o null,"fecha":"AAAA-MM-DD" o null,"rubro":"nafta"|"peajes"|"alojamiento"|"comida"|"actividades"|"otros" o null,"litros":número o null,"precioLitro":número o null}.
Reglas: el monto es el TOTAL (con punto de miles, ej. 52.000 es 52000); litros y precioLitro solo si es una carga de combustible; la fecha en formato AAAA-MM-DD.`;
}
// Un precio por litro que no cierra con monto y litros (más de 5 %) es una lectura dudosa: se descarta y se avisa.
export function afinarTicket(g: Gasto) {
  if (g.precioLitro && g.litros && Math.abs(g.monto - g.litros * g.precioLitro) / g.monto > 0.05) {
    delete g.precioLitro;
    g.dudoso = true;
  }
  return g;
}
// Lo que devolvió la IA, validado: un monto que no es un número se descarta.
export function ticketDeIA(j: unknown, hoy: number) {
  if (!j || typeof j !== 'object') return null;
  const x = j as T;
  const g = gastoValidar(
    {
      rubro: x.rubro,
      comercio: x.comercio,
      monto: x.monto,
      moneda: x.moneda,
      fecha: x.fecha,
      litros: x.litros,
      precioLitro: x.precioLitro,
    },
    hoy
  );
  return g ? afinarTicket(g) : null;
}

/* ---- Lectura con OCR: el texto que devuelve el OCR se convierte en gasto con REGLAS, sin IA ---- */
const MESES_ES: Record<string, number> = {
  ene: 1,
  feb: 2,
  mar: 3,
  abr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  ago: 8,
  sep: 9,
  set: 9,
  oct: 10,
  nov: 11,
  dic: 12,
};
const mesDeNombre = (n: string) =>
  MESES_ES[String(n).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').slice(0, 3)] || null;
const sinTildes = (t: string) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
// «10.660» → 10660, «6.800,00» → 6800, «1.234.567,89» → 1234567.89, «15000» → 15000
export function numAR(t: string) {
  const m = /^(\d{1,3}(?:\.\d{3})+|\d{1,9})(?:,(\d{1,2}))?$/.exec(String(t).trim());
  return m ? +(m[1].replace(/\./g, '') + (m[2] ? '.' + m[2] : '')) : null;
}
const RE_MONTO =
  /(US\$|U\$S|USD|ARS|CLP|BRL|R\$|UYU|\$)\s*(\d{1,3}(?:\.\d{3})+(?:,\d{1,2})?|\d{1,9}(?:,\d{1,2})?)(?![\d.])/gi;
const MONEDA_DE: Record<string, string> = {
  $: 'ARS',
  ARS: 'ARS',
  US$: 'USD',
  U$S: 'USD',
  USD: 'USD',
  CLP: 'CLP',
  BRL: 'BRL',
  R$: 'BRL',
  UYU: 'UYU',
};
const MARCAS: [RegExp, string][] = [
  [/ypf/i, 'YPF'],
  [/shell/i, 'Shell'],
  [/axion/i, 'Axion'],
  [/\bpuma\b/i, 'Puma'],
  [/petrobras/i, 'Petrobras'],
  [/carrefour/i, 'Carrefour'],
  [/\bcoto\b/i, 'Coto'],
  [/jumbo/i, 'Jumbo'],
  [/mcdonald/i, "McDonald's"],
  [/burger king/i, 'Burger King'],
  [/starbucks/i, 'Starbucks'],
  [/havanna/i, 'Havanna'],
  [/booking/i, 'Booking'],
  [/airbnb/i, 'Airbnb'],
];
const RUBROS_PALABRAS: [string, RegExp][] = [
  ['peajes', /\b(peaje|autopista|corredores viales|telepase|telepeaje|vialidad)\b/],
  [
    'nafta',
    /\b(ypf|shell|axion|puma|petrobras|gulf|nafta|gasoil|diesel|combustible|gnc|estacion de servicio|surtidor|litros?)\b/,
  ],
  [
    'alojamiento',
    /\b(hotel|hosteria|cabanas?|hostel|alojamiento|hospedaje|posada|apart|booking|airbnb|estadia)\b/,
  ],
  [
    'actividades',
    /\b(entrada|excursion|parque|museo|bodega|degustacion|cabalgata|rafting|trekking|ski|teleferico)\b/,
  ],
  [
    'comida',
    /\b(restaurante|resto|parrilla|cafe|cafeteria|bar|pizzeria|heladeria|panaderia|supermercado|carrefour|coto|jumbo|kiosco|almacen|rotiseria|comida|mcdonald|burger|havanna|starbucks|propina|cubierto)\b/,
  ],
];
// Fechas de una línea: dd/mm/aaaa (con mes en número o letras, tolerando el ruido del OCR), «4 de noviembre», «3 ene 2027» e ISO.
export function fechasDeLinea(l: string) {
  const o: { d: number; m: number; y: number | null }[] = [];
  const mk = (d: string | number, m: number | null, y: number | null) => {
    const dd = +d;
    if (!(m != null && m >= 1 && m <= 12) || !(dd >= 1 && dd <= 31)) return;
    o.push({ d: dd, m, y: y == null ? null : y < 100 ? 2000 + y : y });
  };
  let x: RegExpExecArray | null;
  const A =
    /(\d{1,2})\s*[/\-.]\s*[^\w\s]?\s*(\d{1,2}|[A-Za-zÁÉÍÓÚáéíóú]{3,10})\s*[/\-.]\s*[^\w\s]?\s*(\d{4}|\d{2})\b/g;
  while ((x = A.exec(l))) mk(x[1], /^\d+$/.test(x[2]) ? +x[2] : mesDeNombre(x[2]), +x[3]);
  const B = /(\d{1,2})\s+de\s+([A-Za-zÁÉÍÓÚáéíóú]{3,10})(?:\s+de\s+(\d{4}))?/gi;
  while ((x = B.exec(l))) mk(x[1], mesDeNombre(x[2]), x[3] ? +x[3] : null);
  const C = /(\d{1,2})\s+([A-Za-z]{3,4})\.?\s+(\d{4})/g;
  while ((x = C.exec(l))) mk(x[1], mesDeNombre(x[2]), +x[3]);
  const D = /\b(20\d\d)-(\d{2})-(\d{2})\b/g;
  while ((x = D.exec(l))) mk(x[3], +x[2], +x[1]);
  return o;
}
function isoValida(d: number, m: number, y: number) {
  const t = Date.UTC(y, m - 1, d),
    f = new Date(t);
  return f.getUTCFullYear() === y && f.getUTCMonth() === m - 1 && f.getUTCDate() === d
    ? `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
    : '';
}
export function ticketDeTexto(texto: unknown, hoy: number) {
  if (typeof texto !== 'string') return null;
  const lineas = texto
    .slice(0, 20000)
    .split(/\r?\n/)
    // eslint-disable-next-line no-control-regex
    .map(l => l.replace(/[\u0000-\u001f]/g, ' ').trim())
    .slice(0, 400);
  const bajo = sinTildes(texto.slice(0, 20000));
  // importe: manda el último «TOTAL»/«IMPORTE» (no subtotal); sin etiqueta, el primero con símbolo; dos valores distintos sin etiqueta = dudoso
  const cand: { v: number; moneda: string; total: boolean; i: number }[] = [];
  lineas.forEach((l, i) => {
    let x: RegExpExecArray | null;
    RE_MONTO.lastIndex = 0;
    while ((x = RE_MONTO.exec(l))) {
      const v = numAR(x[2]);
      if (v && v > 0)
        cand.push({
          v,
          moneda: MONEDA_DE[x[1].toUpperCase()] || 'ARS',
          total: /\b(total|importe|monto a pagar|a pagar)\b/i.test(l) && !/sub\s*total/i.test(l),
          i,
        });
    }
  });
  if (!cand.length) return null;
  const tot = cand.filter(c => c.total),
    m = tot.length ? tot[tot.length - 1] : cand[0];
  const idxMonto = m.i;
  const distintos = new Set(cand.map(c => Math.round(c.v * 100)));
  let rubro: string | null = null;
  for (const [k, re] of RUBROS_PALABRAS)
    if (re.test(bajo)) {
      rubro = k;
      break;
    }
  // fecha: del pago, no un vencimiento; la que tiene hora gana; sin año se completa con el actual (o el anterior si quedaría en el futuro)
  const t0 = hoy,
    fechas: { iso: string; hora: boolean }[] = [];
  lineas.forEach((l, i) => {
    const ctx = sinTildes((lineas[i - 1] || '') + ' ' + l);
    if (/venc|vence|hasta el|periodo/.test(ctx)) return;
    const hora = /\d{1,2}:\d{2}|\ba las\b|\bhs\b/i.test(l);
    fechasDeLinea(l).forEach(f => {
      let y = f.y;
      if (y == null) {
        y = new Date(t0).getFullYear();
        if (Date.UTC(y, f.m - 1, f.d) > t0 + 45 * DIA_MS) y--;
      }
      const iso = isoValida(f.d, f.m, y);
      const t = fechaMs(iso);
      if (iso && t >= t0 - 800 * DIA_MS && t <= t0 + 400 * DIA_MS) fechas.push({ iso, hora });
    });
  });
  const fecha = (fechas.find(f => f.hora) || fechas[0] || { iso: '' }).iso;
  // comercio: marca conocida; la línea que sigue a «Comercio»; o la que sigue al importe suelto (nunca nombres de personas de una transferencia)
  let comercio = '';
  for (const [re, n] of MARCAS)
    if (re.test(texto)) {
      comercio = n;
      break;
    }
  const sig = (i: number) => {
    for (let j = i + 1; j < lineas.length && j < i + 3; j++) if (lineas[j]) return lineas[j];
    return '';
  };
  // El OCR lee el ícono circular del avatar como 1 o 2 letras y deja un hueco de 2+ espacios: se descarta.
  if (!comercio) {
    const k = lineas.findIndex(l => /comercio\s*$/i.test(l));
    if (k >= 0) comercio = sig(k).replace(/^[A-Za-z]{1,2}\s{2,}(?=[A-Z0-9])/, '');
  }
  if (!comercio && /transferencia/.test(bajo)) comercio = 'Transferencia';
  if (!comercio && /^\W*(US\$|U\$S|USD|ARS|\$)\s*[\d.,]+\W*$/i.test(lineas[idxMonto] || '')) {
    const n = sig(idxMonto);
    if (n && !/^(motivo|vencimiento|n\.?\s?[°o]|c[oó]digo|origen)/i.test(n)) comercio = n;
  }
  if (/transferencia/.test(bajo)) rubro = rubro && rubro !== 'comida' ? rubro : 'otros';
  let litros: number | undefined, precioLitro: number | undefined;
  if (rubro === 'nafta') {
    const L =
      /(?:litros?|lts?|lt)\b\D{0,12}(\d{1,3}(?:[.,]\d{1,3})?)/i.exec(texto) ||
      /(\d{1,3}[.,]\d{1,3})\s*(?:lts?|litros?)\b/i.exec(texto);
    if (L) litros = +L[1].replace(',', '.');
    const Pm = /(?:precio|p\.?\s?unit)\D{0,15}?\$?\s*(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?)/i.exec(
      texto
    );
    if (Pm) {
      const pv = numAR(Pm[1]);
      if (pv) precioLitro = pv;
    }
  }
  const g = gastoValidar(
    { rubro, comercio, monto: m.v, moneda: m.moneda, fecha, litros, precioLitro },
    hoy
  );
  if (!g) return null;
  if (!tot.length && distintos.size > 1) g.dudoso = true;
  return afinarTicket(g);
}

/* ---- resumen, consumo real y set dorado ---- */
export function gastosResumen(t: T, plan: unknown) {
  const r = prmDe(plan),
    l: T[] = Array.isArray(t.gastos) ? t.gastos : [],
    por: Record<string, number> = {};
  let total = 0,
    litros = 0;
  GASTO_RUBROS.forEach(k => (por[k] = 0));
  l.forEach(g => {
    const m = +g.monto;
    if (!(m > 0)) return;
    const ars = aARS(m, g.moneda || 'ARS', r),
      k = GASTO_RUBROS.includes(g.rubro) ? g.rubro : 'otros';
    por[k] += ars;
    total += ars;
    if (k === 'nafta' && +g.litros > 0) litros += +g.litros;
  });
  const km = +t.kmReal;
  return {
    porRubro: por,
    total,
    litros,
    cantidad: l.length,
    consumoReal: litros > 0 && km > 0 ? (litros / km) * 100 : null,
  };
}
// El bloque `real` del set dorado: solo números, nada de comercios ni nombres.
export function gastosReal(t: T, plan: unknown) {
  const R = gastosResumen(t, plan),
    p = R.porRubro;
  return {
    moneda: 'ARS',
    km: +t.kmReal > 0 ? +t.kmReal : null,
    nafta: Math.round(p.nafta),
    peajes: Math.round(p.peajes),
    alojamiento: Math.round(p.alojamiento),
    comida: Math.round(p.comida),
    actividades: Math.round(p.actividades),
    otros: Math.round(p.otros),
    total: Math.round(R.total),
  };
}
export const conGasto = (t: T, g: Gasto) => ({
  ...t,
  gastos: [...(Array.isArray(t.gastos) ? t.gastos : []), g].slice(-GASTO_MAX),
});
export const sinGasto = (t: T, id: string) => ({
  ...t,
  gastos: (Array.isArray(t.gastos) ? t.gastos : []).filter((g: T) => g.id !== id),
});
