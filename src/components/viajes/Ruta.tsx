// rutaHTML, paradasHTML y servHTML de ruta-2027/index.html (c960582): avisos, paradas, nota de la ruta calculada,
// mapa, links de Google Maps, vuelta y zona de la base. Se usa en Viajes y en cada opción de Planear.
import { useMemo } from 'react';
import { Alertas } from '@/components/planear/Ranking';
import { alertasRuta, lugarQ, okPt, sanearDetalle } from '@/lib/nucleo/nucleo.js';
import type { GeoMap } from '@/lib/planear/evaluar';
import { coordsAloj } from '@/lib/planear/opciones';
import type { Doc } from '@/lib/respaldo';
import { gmDir, gmSearch, llTxt, type Sel } from '@/lib/viajes/ruta';
import { MapaRuta } from './Mapa';

type O = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const TIPO_PARADA: Record<string, string> = {
  salida: 'Salida',
  paso: 'Noche de paso',
  base: 'Base',
  llegada: 'Llegada',
  frontera: 'Paso fronterizo',
};
const okLL = (p: O) =>
  p &&
  isFinite(+p.lat) &&
  isFinite(+p.lng) &&
  Math.abs(+p.lat) > 0.01 &&
  Math.abs(+p.lat) <= 90 &&
  Math.abs(+p.lng) <= 180;
const hs = (n: number) => n.toLocaleString('es-AR');

function Paradas({ pts }: { pts: O[] }) {
  return (
    <ol className="stops">
      {pts.map((p, i) => {
        const t = p.tipo || (i === 0 ? 'salida' : '');
        const nm = String(p.lugar || '').split(',')[0];
        const tramo =
          i && (+p.horas || +p.km)
            ? `${+p.horas ? hs(+p.horas) + ' h' : ''}${+p.horas && +p.km ? ', ' : ''}${+p.km ? Math.round(+p.km) + ' km' : ''} desde ${String(pts[i - 1].lugar || '').split(',')[0]}`
            : '';
        const href =
          /^noche de paso/i.test(String(p.lugar || '')) && okPt(p)
            ? gmSearch(llTxt([+p.lat, +p.lng]))
            : gmSearch(lugarQ(p.lugar));
        return (
          <li key={i} className={'stop s-' + t}>
            <i aria-hidden="true" />
            <a href={href} target="_blank" rel="noopener noreferrer">
              {nm}
            </a>
            <span className="meta">
              {TIPO_PARADA[t] || 'Parada'}
              {tramo ? ', ' + tramo : ''}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

const ICO_SAT = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    aria-hidden="true"
  >
    <path d="M3 21l4-4M13 7l4-4 4 4-4 4M9 11l4 4M5 13l6 6-2 2-6-6z" />
    <path d="M14 17a3 3 0 0 0 3-3M14 21a7 7 0 0 0 7-7" />
  </svg>
);
const ICO_MAP = (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" />
  </svg>
);

export function Ruta({
  o,
  desde,
  hasta,
  transporte,
  horas,
  elegir,
  onElegir,
  places,
  geo,
  moneda,
}: {
  o: O;
  desde: string;
  hasta: string;
  transporte: string;
  horas: number;
  elegir: boolean;
  places: Doc[];
  geo: GeoMap;
  moneda: string;
  onElegir?: (dir: string, id: string, pasos: { sal: string; ent: string } | null) => void;
}) {
  const r = o.ruta || {};
  const alojs = useMemo(
    () =>
      ((o.alojamientos || []) as O[])
        .map(a => {
          const c = coordsAloj(a, places, geo),
            sv = a.id ? places.find(x => x.id === a.id) : null;
          return c
            ? {
                nombre: String(sv ? sv.nombre : a.nombre || ''),
                rol: a.rol,
                noches: a.noches,
                precio: +a.precio_noche || 0,
                lat: c[0],
                lng: c[1],
              }
            : null;
        })
        .filter(Boolean) as {
        nombre: string;
        rol?: string;
        noches?: number;
        precio: number;
        lat: number;
        lng: number;
      }[],
    [o.alojamientos, places, geo]
  );
  if (!r.ida || r.ida.length < 2) return null;
  const ida: O[] = r.ida,
    vu: O[] = r.vuelta || [];
  const hi = ida.slice(1).reduce((s, p) => s + (+p.horas || 0), 0);
  const same =
    !vu.length ||
    vu.map(x => x.lugar).join() ===
      ida
        .slice()
        .reverse()
        .map(x => x.lugar)
        .join();
  const hv = vu.slice(1).reduce((s, p) => s + (+p.horas || 0), 0);
  const base = [...ida, ...vu].find(p => p.tipo === 'base') || ida[ida.length - 1];
  const AL = alertasRuta(o, o.desde || desde, o.hasta || hasta) as string[][];
  const RI = o.rutaInfo,
    nb = RI && RI.nochesBase;
  const sel: Sel | null = elegir
    ? { ida: 'principal', vuelta: 'principal', ...(o.rutaSel || {}) }
    : null;
  let zona = null;
  if (okLL(base)) {
    const la = (+base.lat).toFixed(4),
      lo = (+base.lng).toFixed(4),
      nm = String(base.lugar || '').split(',')[0];
    zona = (
      <>
        <label>Zona de la base</label>
        <div className="mapbtns">
          <a
            className="mapbtn sat"
            href={`https://www.google.com/maps/@?api=1&map_action=map&center=${la},${lo}&zoom=13&basemap=satellite`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {ICO_SAT}Satélite de {nm}
          </a>
          <a
            className="mapbtn"
            href={`https://www.openstreetmap.org/?mlat=${la}&mlon=${lo}#map=13/${la}/${lo}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            {ICO_MAP}Mapa en OpenStreetMap
          </a>
        </div>
        <p className="attr">Punto aproximado calculado por la IA.</p>
      </>
    );
  }
  return (
    <>
      {AL.length ? (
        <>
          <label>Avisos para esta ruta y destino</label>
          <Alertas A={AL} />
        </>
      ) : null}
      <label>Ruta{hi ? `, ${hs(hi)} h de manejo a la ida` : ''}</label>
      <Paradas pts={ida} />
      {RI ? (
        <>
          {RI.calc === 'cargando' ? (
            <p className="hint">
              <span className="spin" aria-hidden="true" /> Calculando la ruta real por caminos y
              dónde dormir…
            </p>
          ) : RI.error || !RI.ida ? null : (
            <p className="hint">
              {RI.real
                ? 'Kilómetros y horas por caminos reales.'
                : 'Kilómetros y horas aproximados (no pude calcular la ruta real).'}{' '}
              Noches de paso: {RI.ida.noches} a la ida y {RI.vuelta.noches} a la vuelta,{' '}
              {transporte === 'auto'
                ? `según tu máximo de ${RI.hmax || +horas || 7} h por día`
                : 'según el máximo de 12 h por día en micro/avión'}
              .
              {nb && nb.antes !== nb.ahora
                ? ` Noches en la base: ${nb.antes} → ${Math.max(0, nb.ahora)} ${nb.ahora < nb.antes ? '(se usan en el camino)' : '(el camino es más corto)'}.`
                : ''}
              {RI.nombresAprox
                ? ' No pude obtener el nombre de alguna ciudad; quedó el km aproximado.'
                : ''}{' '}
              El presupuesto ya suma todo. Para calcular rutas y nombres se consultan OSRM y
              OpenStreetMap con las coordenadas de la ruta (sin datos tuyos); si OSRM no responde y
              tenés sesión, se usa OpenRouteService (© openrouteservice.org by HeiGIT, datos ©
              colaboradores de OpenStreetMap).
            </p>
          )}
          {RI.error ? <p className="check">{RI.error}</p> : null}
          {RI.noEntra ? (
            <p className="check">
              Con estas rutas no quedan noches en el destino para tus fechas: elegí otra ruta o sumá
              días.
            </p>
          ) : null}
        </>
      ) : null}
      <MapaRuta o={o} sel={sel} alojs={alojs} moneda={moneda} onElegir={onElegir} />
      <a
        className="rtlink"
        href={gmDir(ida)}
        target="_blank"
        rel="noopener noreferrer"
        style={{ color: 'var(--lake)', fontWeight: 700 }}
      >
        Ver la ida en Google Maps
      </a>
      {same ? (
        <p className="hint" style={{ marginTop: 0 }}>
          Vuelta por el mismo camino{hi ? `, ${hs(hi)} h` : ''}.
        </p>
      ) : (
        <>
          <label>Vuelta{hv ? `, ${hs(hv)} h` : ''}</label>
          <Paradas pts={vu} />
          <a
            className="rtlink"
            href={gmDir(vu)}
            target="_blank"
            rel="noopener noreferrer"
            style={{ color: 'var(--lake)', fontWeight: 700 }}
          >
            Ver la vuelta en Google Maps
          </a>
        </>
      )}
      {zona}
    </>
  );
}

export function Servicios({ d }: { d: unknown }) {
  const x = (sanearDetalle(d) || { servicios: [], consejos: '' }) as O;
  const L = (arr: string[], q: string) =>
    (arr || []).length ? (
      arr.map((s, i) => (
        <span key={i}>
          {i ? ', ' : ''}
          <a href={gmSearch(q + ' ' + s)} target="_blank" rel="noopener noreferrer">
            {s}
          </a>
        </span>
      ))
    ) : (
      <span className="meta">sin datos confiables</span>
    );
  return (
    <>
      <label>Servicios en la ruta</label>
      {(x.servicios || []).map((s: O, i: number) => (
        <div key={i} className="serv">
          <b>{s.tramo || ''}</b>
          {+s.horas ? (
            <>
              {' '}
              <span className="meta">{s.horas} h</span>
            </>
          ) : null}
          <div>
            <span className="meta">Combustible:</span> {L(s.combustible, 'estación de servicio')}
          </div>
          <div>
            <span className="meta">Paradores:</span> {L(s.paradores, 'parador')}
          </div>
          <div>
            <span className="meta">Gomerías:</span> {L(s.gomerias, 'gomería')}
          </div>
          {s.aviso ? <div className="check">{s.aviso}</div> : null}
        </div>
      ))}
      {x.consejos ? <p className="hint">{x.consejos}</p> : null}
      <p className="hint">
        Son localidades orientativas según la IA: cada link abre la búsqueda real en Google Maps
        para confirmar horarios y ubicación.
      </p>
    </>
  );
}
