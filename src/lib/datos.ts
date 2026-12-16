// Dónde viven lugares y viajes: lo decide el almacén de la v1 (src/lib/almacen/almacen.js).
// Con código de sincronización, el Worker (/api/datos) hace de "colección" como fueraDeClaude() de la v1;
// sin código, este navegador (localStorage, clave "ruta2027").
import { crearAlmacen } from './almacen/almacen.js';
import { apiFetch, CLAVE_K, type ErrorApi } from './api';
import type { Doc } from './respaldo';

type Snap = { metadata: { fromCache: boolean }; docs: { data: () => Doc }[] };
type Sub = { cb: (s: Snap) => void; err?: (e: ErrorApi) => void };

function coleccionWorker() {
  const subs: Sub[] = [];
  let timer: ReturnType<typeof setInterval> | undefined;
  const tirar = async () => {
    try {
      const j = await apiFetch<{ docs: Doc[] }>('GET', '/api/datos');
      const snap = { metadata: { fromCache: false }, docs: j.docs.map(d => ({ data: () => d })) };
      subs.forEach(s => s.cb(snap));
    } catch (e) {
      subs.forEach(s => s.err && s.err(e as ErrorApi));
    }
  };
  const tras = async (p: Promise<unknown>) => {
    await p;
    tirar();
  };
  const db = {
    collection: () => ({
      doc: (id: string) => ({
        set: (d: Doc) => tras(apiFetch('PUT', '/api/datos/' + encodeURIComponent(id), d)),
        delete: () => tras(apiFetch('DELETE', '/api/datos/' + encodeURIComponent(id))),
      }),
      onSnapshot(cb: Sub['cb'], err: Sub['err']) {
        subs.push({ cb, err });
        tirar();
        if (!timer) timer = setInterval(() => !document.hidden && tirar(), 30000);
        return () => {};
      },
    }),
  };
  const cerrar = () => {
    clearInterval(timer);
    subs.length = 0;
  };
  return { db, cerrar };
}

// alVer(docs, definitivo): definitivo = vino del Worker (o de este navegador), no de una copia vieja.
export function abrirDatos(
  storage: Storage,
  alVer: (docs: Doc[], definitivo: boolean) => void,
  alError?: (e: ErrorApi) => void
) {
  const conClave = () => {
    try {
      return !!storage.getItem(CLAVE_K);
    } catch {
      return false;
    }
  };
  const almacen = crearAlmacen({
    claude: { hay: () => false }, // la v2 no corre dentro de Claude
    worker: { hay: conClave },
    local: { storage, clave: 'ruta2027' },
  });
  const w = coleccionWorker();
  const nube = almacen.modo() === 'worker' && almacen.abrir(w.db, 'sync');
  almacen.cargar(
    (docs: Doc[], def: boolean) => alVer(docs, def),
    (e: ErrorApi) => alError?.(e)
  );
  // En local el almacén devuelve la lista nueva; en la nube los datos llegan por cargar.
  const ver = (r: Doc[] | undefined) => r && alVer(r, true);
  return {
    modo: nube ? ('nube' as const) : ('local' as const),
    guardar: async (item: Doc) => ver(await almacen.guardar(item)),
    borrar: async (item: Doc) => ver(await almacen.borrar(item)),
    avisoDeError: (e: unknown): string => almacen.avisoDeError(e),
    cerrar: w.cerrar,
  };
}
