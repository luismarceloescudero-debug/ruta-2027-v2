import type { Place, Trip } from '@/types';

export type Doc = Place | Trip | { kind: 'geo'; id: 'geo_cache'; map: any };

export interface Puerta {
  suscribir: (
    cb: (docs: Doc[], definitivo: boolean) => void,
    err?: (e: Error) => void
  ) => () => void;
  guardar: (item: Doc) => Promise<Doc[] | void>;
  borrar: (item: Doc) => Promise<Doc[] | void>;
}

export function puertaLocal(storage: Storage, clave: string): Puerta {
  let docs: Doc[] | null = null;
  const leer = () => {
    if (docs) return docs;
    try {
      const j = JSON.parse(storage.getItem(clave) || '[]');
      docs = Array.isArray(j) ? j : [];
    } catch {
      docs = [];
    }
    return docs;
  };
  const persistir = (antes: Doc[]) => {
    try {
      storage.setItem(
        clave,
        JSON.stringify([
          ...antes.filter(d => d.kind === 'place'),
          ...antes.filter(d => d.kind === 'trip'),
        ])
      );
    } catch {
      docs = antes;
      throw { code: 'quota_exceeded' };
    }
    return docs.slice();
  };
  return {
    suscribir: cb => {
      docs = null;
      cb(leer().slice(), true);
      return () => {};
    },
    guardar: async item => {
      const antes = leer().slice(),
        i = antes.findIndex(x => x.id === item.id);
      docs = antes.slice();
      if (i >= 0) docs[i] = item;
      else docs.push(item);
      return persistir(antes);
    },
    borrar: async item => {
      const antes = leer().slice();
      docs = antes.filter(x => x.id !== item.id);
      return persistir(antes);
    },
  };
}

export function puertaNube(col: any): Puerta {
  return {
    suscribir: (cb, err) =>
      col.onSnapshot(
        (s: any) =>
          cb(
            s.docs.map((d: any) => d.data()),
            !s.metadata.fromCache
          ),
        err
      ),
    guardar: async item => {
      await col.doc(item.id).set(item);
    },
    borrar: async item => {
      await col.doc(item.id).delete();
    },
  };
}

const AVISOS_GUARDADO: Record<string, string> = {
  quota_exceeded: 'Se llenó el espacio de la app.',
  tope_escrituras: 'Llegaste al tope de guardados de hoy.',
  no_habilitado: 'Tu código no está habilitado para guardar en la nube.',
};

export function crearAlmacen({
  claude,
  worker,
  local,
}: {
  claude: { hay: () => boolean };
  worker: { hay: () => boolean };
  local: { storage: Storage; clave: string };
}) {
  const pLocal = puertaLocal(local.storage, local.clave);
  let activa: Puerta = pLocal;
  return {
    modo: () => (claude.hay() ? 'claude' : worker.hay() ? 'worker' : 'local'),
    abrir: (db: any, uid: string) => {
      activa = db && uid ? puertaNube(db.collection('data/users/' + uid)) : pLocal;
      return activa !== pLocal;
    },
    nube: () => activa !== pLocal,
    cargar: (cb: (docs: Doc[], definitivo: boolean) => void, err?: (e: Error) => void) =>
      activa.suscribir(cb, err),
    guardar: (item: Doc) => activa.guardar(item),
    borrar: (item: Doc) => activa.borrar(item),
    avisoDeError: (e: any) => (e && AVISOS_GUARDADO[e.code]) || 'No se pudo guardar el cambio.',
  };
}
