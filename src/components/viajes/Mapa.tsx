// Mapa de la ruta de ruta-2027/index.html (c960582): mapaInner, lfCargar, lfDibujar y lfPedirGeom. Leaflet 1.9.4 de
// /vendor/leaflet/ (se carga al primer mapa); si no carga, queda el mapa de Google incrustado. Los popups se arman con
// textContent: nada de HTML con datos.
import { useEffect, useRef, useState } from 'react';
import {
  capasMapa,
  ESTACIONES_ATRIB,
  estKmAcum,
  MAPA_COL,
  PASOS_URL,
  pasosChile,
  varianteChile,
} from '@/lib/nucleo/nucleo.js';
import { money } from '@/lib/planear/plan';
import {
  COL_RUTA,
  gmDirLL,
  llOk,
  urlEmbed,
  type Mapa as M,
  type Osrm,
  type Sel,
  type Variante,
} from '@/lib/viajes/ruta';
import { rutas } from '@/lib/viajes/rutasApp';

type O = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
type Lf = any; // eslint-disable-line @typescript-eslint/no-explicit-any
declare global {
  interface Window {
    L?: Lf;
  }
}

// ---- carga de Leaflet y del extracto de estaciones (una vez por app) ----
const LF = {
  estado: '' as '' | 'cargando' | 'ok' | 'no',
  est: null as O[] | null,
  estEstado: '',
  subs: new Set<() => void>(),
};
const avisar = () => LF.subs.forEach(f => f());
function lfCargar() {
  if (LF.estado) return;
  LF.estado = 'cargando';
  const fin = (ok: boolean) => {
    LF.estado = ok ? 'ok' : 'no';
    avisar();
  };
  try {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = '/vendor/leaflet/leaflet.css';
    document.head.appendChild(l);
    const sc = document.createElement('script');
    sc.src = '/vendor/leaflet/leaflet.js';
    sc.onload = () => fin(!!(window.L && window.L.map));
    sc.onerror = () => fin(false);
    document.head.appendChild(sc);
  } catch {
    fin(false);
  }
}
async function lfEstaciones() {
  if (LF.estEstado) return;
  LF.estEstado = 'cargando';
  try {
    const r = await fetch('/datos/estaciones-patagonia.json');
    if (!r.ok) throw new Error('est');
    const j = await r.json();
    LF.est = Array.isArray(j.e) ? j.e : [];
  } catch {
    LF.est = [];
  }
  LF.estEstado = 'ok';
  avisar();
}
function useLeaflet() {
  const [, set] = useState(0);
  useEffect(() => {
    const f = () => set(x => x + 1);
    LF.subs.add(f);
    lfCargar();
    return () => void LF.subs.delete(f);
  }, []);
  return LF.estado;
}

const lfGeom = (Mp: M, v: Variante) => {
  const k = v.key || v.id,
    g: Osrm | undefined = Mp.osrm?.[k] || Mp.lfG?.[k];
  return g && Array.isArray(g.geom) && g.geom.length > 1 ? g.geom : null;
};
function popup(titulo: string, lineas: string[], lat: number, lng: number) {
  const d = document.createElement('div'),
    b = document.createElement('b');
  b.textContent = titulo;
  d.appendChild(b);
  lineas.filter(Boolean).forEach(t => {
    const p = document.createElement('div');
    p.textContent = t;
    d.appendChild(p);
  });
  const a = document.createElement('a');
  a.textContent = 'Navegar hasta acá';
  a.href = `https://www.google.com/maps/dir/?api=1&destination=${(+lat).toFixed(5)},${(+lng).toFixed(5)}&travelmode=driving`;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  d.appendChild(a);
  return d;
}

type Aloj = {
  nombre: string;
  rol?: string;
  noches?: number;
  precio: number;
  lat: number;
  lng: number;
};
type Vista = { c: [number, number]; z: number };
const vistas: Record<string, Vista> = {};

function Leaflet(props: {
  k: string;
  firma: string;
  Mp: M;
  vI: Variante;
  vV: Variante | null;
  o: O;
  alojs: Aloj[];
  moneda: string;
  calculando: boolean;
}) {
  const { k, firma, Mp, vI, vV, calculando } = props;
  const ult = useRef(props);
  ult.current = props; // el dibujo usa lo último; se redibuja solo cuando cambia la firma (ruta, alojamientos, cálculo)
  const el = useRef<HTMLDivElement>(null);
  const [nota, setNota] = useState('');
  const [geoV, setGeoV] = useState(0); // sube cuando llega la ruta por caminos
  const [fin, setFin] = useState(false);
  useEffect(() => {
    const L = window.L;
    if (!L || !el.current) return;
    const { vI, vV, o, alojs, moneda } = ult.current;
    const gI = lfGeom(Mp, vI) || vI.coords,
      gV = vV ? lfGeom(Mp, vV) || vV.coords : gI.slice().reverse();
    const r = o.ruta || {};
    const real = !!lfGeom(Mp, vI) && (!vV || !!lfGeom(Mp, vV));
    const cap = capasMapa({
      ida: gI,
      vuelta: gV,
      paradas: [...(r.ida || []), ...(r.vuelta || [])],
      alojs,
      estaciones: real ? LF.est : null,
    });
    const mapa = L.map(el.current, { scrollWheelZoom: false });
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution:
        '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    }).addTo(mapa);
    const todos: number[][] = [];
    cap.lineas.forEach((l: O) => {
      L.polyline(l.pts, { color: '#0B1426', weight: l.id === 'ida' ? 10 : 8, opacity: 0.55 }).addTo(
        mapa
      );
      todos.push(...l.pts);
    });
    cap.lineas.forEach((l: O) =>
      L.polyline(l.pts, {
        color: l.color,
        weight: l.id === 'ida' ? 6 : 4,
        opacity: 1,
        dashArray: l.dash || null,
      }).addTo(mapa)
    );
    const geoms: Record<string, number[][]> = { ida: gI, vuelta: gV };
    cap.huecos.forEach((h: O) => {
      const { g, c } = estKmAcum(geoms[h.linea] || gI);
      const sub = [
        h.desde,
        ...g.filter((_: unknown, i: number) => c[i] > h.kmDesde && c[i] < h.kmHasta),
        h.hasta,
      ];
      if (sub.every(llOk))
        L.polyline(sub, { color: '#E5484D', weight: 7, opacity: 0.9 })
          .addTo(mapa)
          .bindTooltip(`${Math.round(h.km)} km sin estación (${h.linea})`);
    });
    const punto = (x: O, color: string, rad: number, pop: HTMLElement) =>
      L.circleMarker([x.lat, x.lng], {
        radius: rad,
        color: '#0B1426',
        weight: 2,
        fillColor: color,
        fillOpacity: 1,
      })
        .addTo(mapa)
        .bindPopup(pop);
    cap.estaciones.forEach((e: O) =>
      punto(
        e,
        '#FF9F43',
        5,
        popup(
          e.nombre || 'Estación de servicio',
          ['Estación de servicio (OpenStreetMap): puede estar cerrada, revisá antes de confiar.'],
          e.lat,
          e.lng
        )
      )
    );
    cap.paradas.forEach((x: O) => {
      punto(
        x,
        '#B8A9FF',
        8,
        popup(
          x.lugar,
          [
            x.horas
              ? `${x.horas.toLocaleString('es-AR', { maximumFractionDigits: 1 })} h de manejo desde la parada anterior`
              : '',
          ],
          x.lat,
          x.lng
        )
      );
      todos.push([x.lat, x.lng]);
    });
    cap.alojs.forEach((x: O) => {
      punto(
        x,
        '#7BE495',
        8,
        popup(
          x.nombre,
          [
            x.rol,
            x.noches ? `${x.noches} ${x.noches === 1 ? 'noche' : 'noches'}` : '',
            x.precio ? `${money(x.precio, moneda)} la noche` : '',
          ],
          x.lat,
          x.lng
        )
      );
      todos.push([x.lat, x.lng]);
    });
    if (vistas[k]) mapa.setView(vistas[k].c, vistas[k].z);
    else if (todos.length) mapa.fitBounds(todos, { padding: [24, 24] });
    else mapa.setView([-38, -68], 4);
    setTimeout(() => {
      try {
        mapa.invalidateSize();
      } catch {
        /* mapa ya quitado */
      }
    }, 0);
    setNota(
      cap.resumenEstaciones
        ? cap.resumenEstaciones +
            ' Calculado sobre la ruta por caminos simplificada. ' +
            ESTACIONES_ATRIB
        : LF.est && !LF.est.length
          ? 'No pude cargar el extracto de estaciones de servicio.'
          : !real
            ? fin
              ? 'No pude calcular la ruta por caminos: no marco estaciones porque quedarían mal ubicadas.'
              : 'Calculando la ruta por caminos para marcar las estaciones de servicio…'
            : ''
    );
    return () => {
      try {
        const c = mapa.getCenter();
        vistas[k] = { c: [c.lat, c.lng], z: mapa.getZoom() };
        mapa.remove();
      } catch {
        /* ya quitado */
      }
    };
  }, [k, Mp, firma, geoV, fin, LF.est]); // eslint-disable-line react-hooks/exhaustive-deps
  // La línea sale primero de las paradas; cuando llega la ruta por caminos (OSRM, pedida una vez) se redibuja con ella.
  useEffect(() => {
    if (calculando) return;
    let vivo = true;
    setFin(false); // ruta nueva: «Calculando…» hasta que vuelva OSRM
    (async () => {
      const ped = (Mp.lfPed = Mp.lfPed || {});
      const geoms = (Mp.lfG = Mp.lfG || {});
      let nuevo = false;
      for (const v of [vI, vV].filter(Boolean) as Variante[]) {
        const kk = v.key || v.id;
        if (lfGeom(Mp, v)) continue;
        // un solo pedido por ruta; si el mapa se rehízo mientras tanto, la instancia nueva espera el mismo pedido
        ped[kk] =
          ped[kk] ||
          rutas.rutaOSRM(v.coords).then(
            g => void (geoms[kk] = g),
            () => {}
          ); // si falla, queda la línea de las paradas
        await ped[kk];
        if (lfGeom(Mp, v)) nuevo = true;
      }
      if (vivo) {
        setFin(true);
        if (nuevo) setGeoV(x => x + 1);
      }
    })();
    void lfEstaciones();
    return () => {
      vivo = false;
    };
  }, [Mp, firma, calculando]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <div className="mapa-vp">
        <div
          className="lf-mapa"
          ref={el}
          role="region"
          aria-label="Mapa de la ruta de ida y vuelta"
        />
      </div>
      <p className="mapa-lg">
        <span>
          <i style={{ ['--c' as string]: MAPA_COL.ida }} />
          Ida (línea llena)
        </span>
        <span>
          <i className="da" style={{ ['--c' as string]: MAPA_COL.vuelta }} />
          Vuelta (línea punteada)
        </span>
        <span>
          <i className="pt" style={{ ['--c' as string]: '#B8A9FF' }} />
          Paradas
        </span>
        <span>
          <i className="pt" style={{ ['--c' as string]: '#7BE495' }} />
          Alojamientos
        </span>
        <span>
          <i className="pt" style={{ ['--c' as string]: '#FF9F43' }} />
          Estaciones de servicio
        </span>
      </p>
      <p className="hint">{nota}</p>
    </>
  );
}

// mapaSlot/mapaInner: chips para elegir la ruta (solo en las opciones), mapa y accesos
export function MapaRuta({
  o,
  sel,
  alojs,
  moneda,
  onElegir,
}: {
  o: O;
  sel: Sel | null;
  alojs: Aloj[];
  moneda: string;
  onElegir?: (dir: string, id: string, pasos: { sal: string; ent: string } | null) => void;
}) {
  const estado = useLeaflet();
  const [copiado, setCopiado] = useState(false);
  const k = rutas.mapaKey(o);
  const Mp = k ? rutas.mapas[k] : null;
  if (!Mp) return null;
  const v = sel ? rutas.varSentido(Mp, sel, 'ida') : Mp.vs[0];
  const src = urlEmbed(v.coords),
    ab = gmDirLL(v.coords),
    c0 = Mp.vs[0].coords;
  const vVu = sel ? rutas.varSentido(Mp, sel, 'vuelta') : null;
  const grupo = (dir: string, t: string, act: string) => (
    <div className="mchips" role="group" aria-label={'Ruta de ' + dir}>
      <span className="mlbl">{t}</span>
      {Mp.vs.map((x, i) => (
        <button
          key={x.id}
          type="button"
          className="mchip"
          aria-pressed={x.id === act}
          style={{ ['--c' as string]: COL_RUTA[i % 3] }}
          onClick={() => onElegir?.(dir, x.id, null)}
        >
          {x.nombre}
        </button>
      ))}
    </div>
  );
  // Por Chile: elegir el paso de cruce y el de regreso (a la vuelta se recorren al revés)
  const PS = pasosChile(c0[0], c0[c0.length - 1]) as { sal: string[]; ent: string[] };
  const pasosDe = (dir: 'ida' | 'vuelta') => {
    if (!sel || sel[dir] !== 'chile') return null;
    const vv = rutas.varSentido(Mp, sel, dir),
      act = { sal: vv.sal || '', ent: vv.ent || '' };
    const fila = (campo: 'sal' | 'ent', t: string) => (
      <div className="mchips pasos" role="group" aria-label={t}>
        <span className="mlbl">{t}</span>
        {PS[campo].map(n => {
          const nx = { ...act, [campo]: n },
            ok = varianteChile(c0[0], c0[c0.length - 1], nx.sal, nx.ent);
          return (
            <button
              key={n}
              type="button"
              className="mchip"
              aria-pressed={act[campo] === n}
              disabled={!ok}
              style={{ ['--c' as string]: COL_RUTA[2] }}
              onClick={() => onElegir?.(dir, 'chile', nx)}
            >
              {n}
            </button>
          );
        })}
      </div>
    );
    return dir === 'ida' ? (
      <>
        {fila('sal', 'Cruce a Chile')}
        {fila('ent', 'Regreso a Argentina')}
      </>
    ) : (
      <>
        {fila('ent', 'Cruce a Chile')}
        {fila('sal', 'Regreso a Argentina')}
      </>
    );
  };
  const chips =
    sel && Mp.vs.length > 1 ? (
      <>
        {grupo('ida', 'Ida', sel.ida)}
        {pasosDe('ida')}
        {grupo('vuelta', 'Vuelta', sel.vuelta)}
        {pasosDe('vuelta')}
      </>
    ) : null;
  const vc = v.id === 'chile' ? v : vVu && vVu.id === 'chile' ? vVu : null;
  const idaChile = !!vc && vc === v;
  const calculando = (o.rutaInfo || {}).calc === 'cargando';
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(ab);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      setCopiado(false);
    }
  };
  return (
    <div className="mapa">
      {chips}
      {estado === 'ok' ? (
        <Leaflet
          k={k}
          firma={[
            k,
            JSON.stringify(sel),
            o.rutaAplic || '',
            calculando,
            JSON.stringify(alojs),
            moneda,
          ].join('|')}
          Mp={Mp}
          vI={v}
          vV={vVu}
          o={o}
          alojs={alojs}
          moneda={moneda}
          calculando={calculando}
        />
      ) : (
        <div className="mapa-vp">
          {estado !== 'no' ? (
            <p
              className="hint"
              style={{
                position: 'absolute',
                inset: 0,
                margin: 0,
                display: 'grid',
                placeItems: 'center',
              }}
            >
              Cargando el mapa…
            </p>
          ) : src ? (
            <iframe
              title={'Mapa de la ruta: ' + v.nombre}
              src={src}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          ) : null}
        </div>
      )}
      <div className="mapa-acc">
        <a className="btn primary" href={ab} target="_blank" rel="noopener noreferrer">
          Abrir en Google Maps
        </a>
        <button type="button" className="btn" onClick={() => void copiar()}>
          {copiado ? 'Enlace copiado' : 'Copiar enlace'}
        </button>
      </div>
      {vc ? (
        <p className="check">
          Cruza a Chile por {idaChile ? vc.sal : vc.ent} y vuelve a Argentina por{' '}
          {idaChile ? vc.ent : vc.sal}. Llevá la documentación del auto y de todos los pasajeros, y
          confirmá que los pasos estén abiertos en{' '}
          <a href={PASOS_URL} target="_blank" rel="noopener noreferrer">
            Comisión Nacional de Fronteras
          </a>
          .
        </p>
      ) : null}
      <p className="hint">
        El mapa es interactivo: movelo, acercalo y mirá distancia y tiempo de cada ruta. Los tiempos
        no incluyen tránsito, cierres ni nieve.
      </p>
    </div>
  );
}
