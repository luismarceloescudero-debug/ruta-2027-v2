// Copia de seguridad: mismo formato y mismas reglas que ruta-2027/index.html (c960582).
import { safeUrl } from './seguridad';

export type Doc = { id: string; kind: string; [k: string]: unknown };
export const ESTADOS: Record<string, string> = { quiero: 'Quiero ir', reservado: 'Reservado', visitado: 'Visitado' };

export function respaldoValidar(o: unknown): Doc[] {
  const docs = Array.isArray(o) ? o : o && Array.isArray((o as { docs?: unknown }).docs) ? (o as { docs: unknown[] }).docs : null;
  if (!docs) throw new Error('formato');
  return docs
    .filter(
      (d): d is Doc =>
        !!d && typeof d === 'object' && (d.kind === 'place' || d.kind === 'trip') &&
        typeof d.id === 'string' && !!d.id && d.id.length <= 80 && !d.id.includes('/')
    )
    .map(d =>
      d.kind === 'place'
        ? { ...d, link: safeUrl(d.link), estado: ESTADOS[d.estado as string] ? d.estado : 'quiero' }
        : { ...d }
    );
}

// Cuántos documentos del archivo se descartaron (el geo no cuenta: no es un lugar ni un viaje).
export const respaldoIgnorados = (o: unknown, docs: Doc[]) =>
  (Array.isArray(o) ? o : (o as { docs: unknown[] }).docs).filter(d => !(d && (d as Doc).kind === 'geo')).length - docs.length;

export function armarRespaldo(docs: Doc[], ahora = new Date()) {
  const data = { app: 'ruta2027', v: 1, fecha: ahora.toISOString(), docs };
  return { nombre: `ruta2027-${data.fecha.slice(0, 10)}.json`, texto: JSON.stringify(data, null, 1) };
}
