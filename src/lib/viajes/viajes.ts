// Lista y ficha de Viajes de ruta-2027/index.html (c960582): viewViajes, readTrip, precioCambio, tramosViaje,
// checklist y el prompt de genItin. Puras: reciben todo por parámetros.
import { alertasRuta, urlTramo } from '../nucleo/nucleo.js';
import { TIPOS } from '../lugares';
import type { Doc } from '../respaldo';
import { safeUrl } from '../seguridad';

type T = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export const fmtDate = (d: string) => {
  if (!d) return '';
  const [y, m, dd] = d.split('-');
  return `${+dd}/${+m}/${y}`;
};

export function precioCambio(t: T) {
  const h = (t.precios || []).filter((x: T) => +x.total > 0);
  if (h.length < 2) return null;
  const a = +h[0].total,
    b = +h[h.length - 1].total;
  return { pct: ((b - a) / a) * 100, dif: b - a, cur: h[h.length - 1].cur || h[0].cur || 'ARS' };
}

// Una tarjeta de la lista (viewViajes)
export function tarjetaViaje(t: T) {
  const n = (t.lugares || []).length;
  const fechas = t.desde
    ? `${fmtDate(t.desde)}${t.hasta ? ' al ' + fmtDate(t.hasta) : ''}`
    : 'Sin fechas';
  const pc = precioCambio(t);
  const al = t.ruta
    ? (alertasRuta(t, t.desde, t.hasta) as string[][]).filter(a => a[0] === 'alto')
    : [];
  const chk: T[] = t.checklist || [];
  return {
    nombre: String(t.nombre || ''),
    precio:
      pc && Math.abs(pc.pct) >= 3
        ? {
            baja: pc.pct < 0,
            txt: `${pc.pct < 0 ? 'Bajó' : 'Subió'} ${Math.abs(pc.pct).toFixed(0)}%`,
          }
        : null,
    avisos: al.length
      ? `${al.length} ${al.length === 1 ? 'aviso importante' : 'avisos importantes'}`
      : '',
    linea1: `${fechas}${t.region ? ', ' + t.region : ''}`,
    linea2: `${t.nivel ? t.nivel + ', ' : ''}${n} ${n === 1 ? 'lugar' : 'lugares'}${t.total ? ', total estimado ' + t.total : t.presupuesto ? ', presupuesto ' + t.presupuesto : ''}`,
    reservas: chk.length ? `Reservas: ${chk.filter(c => c.ok).length} de ${chk.length} hechas` : '',
  };
}

// Campos del formulario (tripForm/readTrip)
export type CamposViaje = {
  nombre: string;
  desde: string;
  hasta: string;
  region: string;
  presupuesto: string;
  salida: string;
  lugares: string[];
};
export const camposViaje = (t: T): CamposViaje => ({
  nombre: String(t.nombre || ''),
  desde: String(t.desde || ''),
  hasta: String(t.hasta || ''),
  region: String(t.region || ''),
  presupuesto: String(t.presupuesto || ''),
  salida: String(t.salida || ''),
  lugares: Array.isArray(t.lugares) ? [...t.lugares] : [],
});
export const leerViaje = (base: T, c: CamposViaje): Doc =>
  ({
    ...base,
    kind: 'trip',
    nombre: c.nombre.trim() || 'Viaje sin nombre',
    desde: c.desde,
    hasta: c.hasta,
    region: c.region,
    presupuesto: c.presupuesto.trim(),
    salida: c.salida.trim(),
    lugares: c.lugares,
  }) as unknown as Doc;
// Lugares para elegir: los ya elegidos primero, después por región y nombre (sin tips)
export function opcionesLugares(places: Doc[], elegidos: string[]) {
  const s = new Set(elegidos);
  return places
    .filter(p => p.tipo !== 'tip')
    .sort(
      (a, b) =>
        +s.has(b.id) - +s.has(a.id) ||
        String(a.region || '').localeCompare(String(b.region || '')) ||
        String(a.nombre || '').localeCompare(String(b.nombre || ''))
    );
}

// Iniciar viaje: tramos de Google Maps (pocas paradas por vez)
export const tramosViaje = (t: T): string[] =>
  t && t.ruta
    ? [...urlTramo(t.ruta.ida), ...urlTramo(t.ruta.vuelta)].map(safeUrl).filter(Boolean)
    : [];

// Checklist (bindChk)
export const conCheck = (t: T, i: number, ok: boolean) => {
  const l = (t.checklist || []).map((c: T) => ({ ...c }));
  if (l[i]) l[i].ok = ok;
  return { ...t, checklist: l };
};
export const conPendiente = (t: T, txt: string) => ({
  ...t,
  checklist: [...(t.checklist || []), { t: txt, ok: false }],
});

// Seguimiento de precio (bindPrecio): un total cotizado hoy
export function conPrecio(t: T, valor: string, hoy: string) {
  const v = +String(valor || '').replace(/[^\d]/g, '');
  if (!v) return null;
  const cur =
    ((t.precios || [])[0] || {}).cur || (String(t.total || '').startsWith('USD') ? 'USD' : 'ARS');
  return { ...t, precios: [...(t.precios || []), { f: hoy, total: v, cur, nota: 'cotizado' }] };
}

// genItin: el prompt del itinerario con los lugares elegidos y lo que guardó para comer en esas provincias
export function promptItinerario(nt: T, places: Doc[]) {
  const elegidos = places.filter(p => (nt.lugares || []).includes(p.id));
  if (!elegidos.length) return null;
  const datos = elegidos.map(p => ({
    nombre: p.nombre,
    localidad: p.localidad,
    provincia: p.provincia,
    region: p.region,
    tipo: TIPOS[String(p.tipo)],
    precio: p.precio,
    nota: p.nota,
    ubicacion_a_confirmar: !!p.confirmar,
  }));
  const provs = new Set(elegidos.map(p => p.provincia).filter(Boolean));
  const comer = places
    .filter(
      p => p.tipo === 'gastronomia' && !(nt.lugares || []).includes(p.id) && provs.has(p.provincia)
    )
    .slice(0, 40)
    .map(p => ({
      nombre: p.nombre,
      localidad: p.localidad,
      provincia: p.provincia,
      precio: p.precio,
    }));
  return `Armá un itinerario de viaje en español rioplatense, claro y corto, en texto plano (sin markdown, sin tablas, sin asteriscos).
Viaje: ${nt.nombre}. Fechas: ${nt.desde || 'sin definir'} a ${nt.hasta || 'sin definir'}. Salen desde: ${nt.salida || 'no indicado'}. Presupuesto: ${nt.presupuesto || 'no indicado'}.
Lugares elegidos (de reels guardados de Instagram): ${JSON.stringify(datos)}
${
  comer.length
    ? `Restaurantes y cafés que la persona también guardó en esas provincias: ${JSON.stringify(comer)}
Si alguno queda en el camino o cerca de un lugar elegido, sugerilo para un almuerzo, merienda o cena de ese día, aclarando que lo guardó en Instagram. No fuerces los que quedan lejos.
`
    : ''
}Organizalo día por día ("Día 1, sábado 3/4: …"), agrupando lugares cercanos, con tramos y tiempos de viaje aproximados marcados como estimados.
Si un lugar tiene ubicación a confirmar o queda muy lejos del resto, decilo y sugerí dejarlo para otro viaje. No inventes precios. Cerrá con 3 cosas para reservar con anticipación. Máximo 350 palabras.`;
}
// La IA del Worker devuelve texto o {texto}/{itinerario}: se acepta solo texto
export const textoIA = (r: unknown) =>
  typeof r === 'string'
    ? r
    : r && typeof r === 'object'
      ? String((r as T).texto || (r as T).itinerario || (r as T).text || '')
      : '';

// detalle() de las opciones: servicios en ruta (la IA nombra solo lo que conoce; se sanea con sanearDetalle)
export function promptServicios(o: T, transporte: string, places: Doc[]) {
  const ps = ((o.lugares || []) as string[])
    .map(id => places.find(p => p.id === id))
    .filter(Boolean) as Doc[];
  return `Para esta escapada ${transporte === 'auto' ? 'en auto' : 'en ' + transporte} en Argentina, devolvé información de ruta.
Ida: ${o.ruta.ida.map((x: T) => x.lugar).join(' → ')}
Vuelta: ${(o.ruta.vuelta || []).map((x: T) => x.lugar).join(' → ') || 'la misma'}
Lugares a visitar (id|nombre|localidad|provincia):
${ps.map(p => [p.id, p.nombre, p.localidad, p.provincia].join('|')).join('\n')}
Para cada tramo de ida y de vuelta (si la vuelta es igual, no repitas), listá localidades del camino donde hay estación de servicio, paradores conocidos y localidades con gomería. Nombrá solo lo que conozcas con seguridad; si dudás, dejá la lista vacía. En "aviso" marcá tramos largos sin combustible, ripio, falta de señal o pasos que cierran en invierno.
Respondé SOLO con JSON: {"puntos":[{"id":"","lat":0,"lng":0}],"servicios":[{"tramo":"A → B","horas":0,"combustible":[""],"paradores":[""],"gomerias":[""],"aviso":""}],"consejos":"2 frases"}`;
}
