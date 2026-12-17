// icsEsc, icsFold y viajeIcs de ruta-2027/index.html (c960582): el viaje como evento de día completo (.ics).
type T = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export const icsEsc = (s: unknown) =>
  String(s == null ? '' : s)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
export const icsFold = (s: string) =>
  s.length <= 74 ? s : (s.match(/[\s\S]{1,74}/g) as string[]).join('\r\n ');

// Texto del viaje para el calendario (lo mismo que gcalAddTrip y viajeIcs de la v1)
export function descViaje(t: T) {
  return [
    'Escapada armada en Ruta 2027.',
    t.total ? 'Total estimado: ' + t.total : t.presupuesto ? 'Presupuesto: ' + t.presupuesto : '',
    t.salida ? 'Salen desde: ' + t.salida : '',
    (t.alojamientos || []).length
      ? 'Alojamiento: ' +
        t.alojamientos
          .map((a: T) =>
            `${a.rol || ''} ${a.nombre || ''} (${a.localidad || ''}, ${+a.noches || 0} noches)`.trim()
          )
          .join('; ')
      : '',
    (t.checklist || []).length
      ? 'Para reservar: ' + t.checklist.map((c: T) => (c.ok ? '[hecho] ' : '') + c.t).join('; ')
      : '',
    t.itinerario || '',
  ]
    .filter(Boolean)
    .join('\n\n')
    .slice(0, 4000);
}

export function viajeIcs(t: T | null | undefined, ahora = new Date()) {
  if (!t || !/^\d{4}-\d{2}-\d{2}$/.test(t.desde || '')) return null;
  const fin =
    t.hasta && /^\d{4}-\d{2}-\d{2}$/.test(t.hasta) && t.hasta >= t.desde ? t.hasta : t.desde;
  const [fa, fm, fd] = fin.split('-').map(Number);
  const hasta = new Date(Date.UTC(fa, fm - 1, fd + 1)).toISOString().slice(0, 10).replace(/-/g, '');
  const base = (t.alojamientos || []).find((a: T) => /base/i.test(a.rol || ''));
  const desc = descViaje(t);
  const L = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Ruta 2027//ES',
    'BEGIN:VEVENT',
    'UID:' + (t.id || 'viaje') + '@ruta-2027',
    'DTSTAMP:' +
      ahora
        .toISOString()
        .replace(/[-:]/g, '')
        .replace(/\.\d{3}/, ''),
    'DTSTART;VALUE=DATE:' + t.desde.replace(/-/g, ''),
    'DTEND;VALUE=DATE:' + hasta,
    'SUMMARY:' + icsEsc(t.nombre || 'Escapada'),
  ];
  if (desc) L.push('DESCRIPTION:' + icsEsc(desc));
  if (base && base.localidad) L.push('LOCATION:' + icsEsc(base.localidad));
  L.push('END:VEVENT', 'END:VCALENDAR');
  return L.map(icsFold).join('\r\n') + '\r\n';
}
export const nombreArchivoIcs = (n: unknown) =>
  String(n || 'viaje')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .toLowerCase() + '.ics';
