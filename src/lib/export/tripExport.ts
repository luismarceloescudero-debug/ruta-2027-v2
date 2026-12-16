import { Trip, Alojamiento, Parada } from '@/types';
import { format, parse } from 'date-fns';
import { saveAs } from 'file-saver';

// ---- ICS (iCalendar) ----
function icsEscape(s: string) {
  return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}
function icsDate(d: Date) {
  return format(d, 'yyyyMMdd');
}
function icsDateTime(d: Date) {
  return format(d, "yyyyMMdd'T'HHmmss");
}

export function tripToIcs(trip: Trip): string {
  const base =
    trip.alojamientos.find(a => a.rol.toLowerCase().includes('base')) || trip.alojamientos[0];
  const start = parse(trip.desde, 'yyyy-MM-dd', new Date());
  const end = parse(trip.hasta || trip.desde, 'yyyy-MM-dd', new Date());
  end.setDate(end.getDate() + 1); // DTEND exclusive

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Ruta 2027//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${trip.id}@ruta2027`,
    `DTSTAMP:${icsDateTime(new Date())}`,
    `DTSTART;VALUE=DATE:${icsDate(start)}`,
    `DTEND;VALUE=DATE:${icsDate(end)}`,
    `SUMMARY:${icsEscape(trip.nombre)}`,
    `DESCRIPTION:${icsEscape([trip.itinerario, `Presupuesto: ${trip.presupuesto}`, `Total: ${trip.total || '—'}`].filter(Boolean).join('\\n\\n'))}`,
    base?.localidad ? `LOCATION:${icsEscape(base.localidad)}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .filter(Boolean)
    .join('\r\n');

  return lines + '\r\n';
}

// ---- GPX (GPS Exchange) ----
function gpxEscape(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

export function tripToGpx(trip: Trip): string {
  const pts: { lat: number; lng: number; name: string }[] = [];
  if (trip.ruta) {
    trip.ruta.ida.forEach(p => pts.push({ lat: p.lat, lng: p.lng, name: `${p.tipo}: ${p.lugar}` }));
    trip.ruta.vuelta.forEach(p =>
      pts.push({ lat: p.lat, lng: p.lng, name: `${p.tipo}: ${p.lugar}` })
    );
  } else if (trip.alojamientos.length) {
    const base =
      trip.alojamientos.find(a => a.rol.toLowerCase().includes('base')) || trip.alojamientos[0];
    if (base.lat && base.lng) pts.push({ lat: base.lat, lng: base.lng, name: base.nombre });
  }

  const trkpts = pts
    .map(
      p => `      <trkpt lat="${p.lat}" lon="${p.lng}"><name>${gpxEscape(p.name)}</name></trkpt>`
    )
    .join('\n');

  return `<?xml version="1.0" encoding="UTF-8"?>
<gpx version="1.1" creator="Ruta 2027" xmlns="http://www.topografix.com/GPX/1/1">
  <metadata><name>${gpxEscape(trip.nombre)}</name></metadata>
  <trk><name>${gpxEscape(trip.nombre)}</name>${trkpts ? `\n    <trkseg>\n${trkpts}\n    </trkseg>` : ''}</trk>
  ${pts.map(p => `<wpt lat="${p.lat}" lon="${p.lng}"><name>${gpxEscape(p.name)}</name></wpt>`).join('\n  ')}
</gpx>`;
}

// ---- JSON Backup ----
export function tripToJson(trip: Trip): string {
  return JSON.stringify(
    { app: 'ruta2027', type: 'trip', version: 1, exportedAt: new Date().toISOString(), trip },
    null,
    2
  );
}

// ---- Descargar archivo ----
export function downloadTrip(trip: Trip, format: 'ics' | 'gpx' | 'json') {
  let content: string, mime: string, ext: string;
  switch (format) {
    case 'ics':
      content = tripToIcs(trip);
      mime = 'text/calendar';
      ext = 'ics';
      break;
    case 'gpx':
      content = tripToGpx(trip);
      mime = 'application/gpx+xml';
      ext = 'gpx';
      break;
    default:
      content = tripToJson(trip);
      mime = 'application/json';
      ext = 'json';
  }
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${trip.nombre.replace(/[^a-z0-9áéíóúñ]/gi, '_')}.${ext}`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
