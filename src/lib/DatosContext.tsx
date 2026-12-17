import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { abrirDatos } from './datos';
import type { Doc } from './respaldo';

type Datos = {
  places: Doc[];
  trips: Doc[];
  geoDoc: Record<string, unknown[]> | null; // caché de ubicaciones sincronizada (documento kind «geo»), como applyDocs
  modo: 'nube' | 'local' | 'cargando';
  aviso: string;
  setAviso: (t: string) => void;
  guardar: (d: Doc) => Promise<void>;
  borrar: (d: Doc) => Promise<void>;
  avisoDeError: (e: unknown) => string;
};

const Ctx = createContext<Datos | null>(null);
const LOCAL =
  'Modo local: tus lugares se guardan solo en este navegador. Para tenerlos en todos tus dispositivos, creá un código en Cuentas.';
const LENTO =
  'Todavía no se pueden traer tus lugares. Si recién abriste la app, esperá unos segundos.';
const CORTE = 'Se cortó la conexión con tus datos. Recargá la página para volver a sincronizar.';

export function DatosProvider({ children }: { children: ReactNode }) {
  const [docs, setDocs] = useState<Doc[]>([]);
  const [aviso, setAviso] = useState('');
  const [d, setD] = useState<ReturnType<typeof abrirDatos> | null>(null);

  useEffect(() => {
    // Como init() de la v1: en la nube, aviso a los 10 s si no llegan los datos; se borra cuando llegan del Worker.
    let nube = false;
    let espera: ReturnType<typeof setTimeout> | undefined;
    const x = abrirDatos(
      localStorage,
      (docs, definitivo) => {
        setDocs(docs);
        if (nube && definitivo) {
          clearTimeout(espera);
          setAviso('');
        }
      },
      () => {
        clearTimeout(espera);
        setAviso(CORTE);
      }
    );
    nube = x.modo === 'nube';
    setD(x);
    if (nube) espera = setTimeout(() => setAviso(LENTO), 10000);
    else setAviso(LOCAL);
    return () => {
      clearTimeout(espera);
      x.cerrar();
    };
  }, []);

  const valor = useMemo<Datos>(() => {
    const guardar = async (doc: Doc) => {
      if (!d) throw { code: 'cargando' };
      try {
        await d.guardar(doc);
      } catch (e) {
        setAviso(d.avisoDeError(e));
        throw e;
      }
    };
    const borrar = async (doc: Doc) => {
      if (!d) throw { code: 'cargando' };
      try {
        await d.borrar(doc);
      } catch (e) {
        setAviso(d.avisoDeError(e));
        throw e;
      }
    };
    return {
      places: docs.filter(x => x.kind === 'place'),
      // Mismo orden que applyDocs de la v1: por fecha de salida, los sin fecha al final.
      trips: docs
        .filter(x => x.kind === 'trip')
        .sort((a, b) => String(a.desde || '9').localeCompare(String(b.desde || '9'))),
      geoDoc: (() => {
        const g = docs.find(x => x.kind === 'geo') as { map?: unknown } | undefined;
        return g && g.map && typeof g.map === 'object' ? (g.map as Record<string, unknown[]>) : null;
      })(),
      modo: d ? d.modo : 'cargando',
      aviso,
      setAviso,
      guardar,
      borrar,
      avisoDeError: e =>
        d
          ? d.avisoDeError(e)
          : 'No se pudo guardar el cambio. Revisá tu conexión y probá de nuevo.',
    };
  }, [docs, d, aviso]);

  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export function useDatos() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useDatos fuera de DatosProvider');
  return v;
}
