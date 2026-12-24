// openTrip de ruta-2027/index.html (c960582): ficha de un viaje (crear, editar, eliminar) con reservas, dónde dormir,
// ruta y mapa, iniciar viaje y GPX, servicios, calendario (.ics), seguimiento de precio, gastos e itinerario.
import { useMemo, useState } from 'react';
import { Alertas } from '@/components/planear/Ranking';
import { Alojamientos } from '@/components/planear/Opciones';
import { topeDiario, type ErrorApi } from '@/lib/api';
import { useDatos } from '@/lib/DatosContext';
import { iaJson } from '@/lib/ia';
import { hoyISO, msgIA, newId, REGIONES } from '@/lib/lugares';
import { descargar } from '@/lib/navegador';
import { gpxViaje, nights, nombreArchivoGpx } from '@/lib/nucleo/nucleo.js';
import type { GeoMap } from '@/lib/planear/evaluar';
import { cargarPlan, money } from '@/lib/planear/plan';
import type { Doc } from '@/lib/respaldo';
import { nombreArchivoIcs, viajeIcs } from '@/lib/viajes/ics';
import {
  camposViaje,
  conCheck,
  conPendiente,
  conPrecio,
  fmtDate,
  leerViaje,
  opcionesLugares,
  precioCambio,
  promptItinerario,
  textoIA,
  tramosViaje,
  type CamposViaje,
} from '@/lib/viajes/viajes';
import { Gastos } from './Gastos';
import { Ruta, Servicios } from './Ruta';

type O = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

// La caché de ubicaciones: el documento sincronizado o, sin él, la de este navegador (como Planear)
function geoGuardado(doc: GeoMap | null): GeoMap {
  if (doc) return doc;
  try {
    return JSON.parse(localStorage.getItem('ruta2027_geo') || 'null') || {};
  } catch {
    return {};
  }
}

export function FichaViaje({
  viaje,
  ia,
  onCerrar,
  onAbrir,
}: {
  viaje: Doc | null;
  ia: boolean;
  onCerrar: () => void;
  onAbrir: (t: Doc) => void;
}) {
  const { places, trips, guardar, borrar, avisoDeError, geoDoc } = useDatos();
  const isNew = !viaje;
  const base = useMemo<O>(() => viaje || { id: newId('t'), createdAt: Date.now() }, [viaje]);
  // el viaje como está ahora (si cambió en otro dispositivo o con un gasto)
  const t: O = (trips.find(x => x.id === base.id) as O) || base;
  const plan = useMemo(() => cargarPlan(localStorage), []);
  const geo = useMemo<GeoMap>(() => geoGuardado(geoDoc as GeoMap | null), [geoDoc]);
  const [c, setC] = useState<CamposViaje>(() => camposViaje(base));
  const [st, setSt] = useState('');
  const [guardando, setGuardando] = useState(false);
  const [armado, setArmado] = useState(false);
  const [nuevo, setNuevo] = useState('');
  const [precio, setPrecio] = useState('');
  const [itin, setItin] = useState<{ cargando: boolean; texto: string }>({
    cargando: false,
    texto: '',
  });
  const opts = opcionesLugares(places, c.lugares);
  const conLista = (x: CamposViaje): CamposViaje => ({
    ...x,
    lugares: opts.filter(p => x.lugares.includes(p.id)).map(p => p.id),
  });
  const g1 = async (nt: O) => {
    try {
      await guardar(nt as Doc);
      return true;
    } catch (e) {
      setSt(avisoDeError(e));
      return false;
    }
  };
  const save = async () => {
    setGuardando(true);
    const nt = leerViaje(t, conLista(c));
    if (await g1(nt)) {
      if (isNew) onAbrir(nt);
      else onCerrar();
    }
    setGuardando(false);
  };
  const eliminar = async () => {
    if (!armado) return setArmado(true);
    try {
      await borrar(t as Doc);
      onCerrar();
    } catch (e) {
      setSt(avisoDeError(e));
    }
  };
  const agregarPendiente = async () => {
    const v = nuevo.trim();
    if (v && (await g1(conPendiente(t, v)))) setNuevo('');
  };
  const anotarPrecio = async () => {
    const nt = conPrecio(t, precio, hoyISO());
    if (!nt) return;
    if (await g1(nt)) setPrecio(''); // si falla, queda el aviso de g1
  };
  const armarItinerario = async () => {
    const nt = leerViaje(t, conLista(c));
    const prompt = promptItinerario(nt, places);
    if (!prompt) return setSt('Elegí al menos un lugar para armar el itinerario.');
    setItin({ cargando: true, texto: '' });
    setSt('La IA está armando el itinerario…');
    try {
      const txt = textoIA(
        await iaJson(
          prompt + '\nRespondé SOLO con JSON: {"itinerario":"el itinerario en texto plano"}'
        )
      ).trim();
      if (!txt) throw { code: 'invalid_json' };
      await guardar({ ...nt, itinerario: txt } as Doc);
      setSt('Itinerario guardado en el viaje.');
    } catch (e) {
      setSt(
        msgIA(
          (e as ErrorApi)?.code,
          'armar itinerarios',
          'No se pudo armar el itinerario. Probá de nuevo.',
          topeDiario()
        )
      );
    }
    setItin({ cargando: false, texto: '' });
  };
  const tramos = tramosViaje(t);
  const pc = precioCambio(t);
  const h: O[] = t.precios || [];
  const chk: O[] = t.checklist || [];
  return (
    <>
      <h2>{isNew ? 'Nuevo viaje' : String(t.nombre || '')}</h2>
      {!isNew && t.notaRuta ? <p className="check">{String(t.notaRuta)}</p> : null}
      <label htmlFor="tNombre">Nombre del viaje</label>
      <input
        className="field"
        id="tNombre"
        value={c.nombre}
        placeholder="Ej: Semana Santa en la Patagonia"
        onChange={e => setC({ ...c, nombre: e.target.value })}
      />
      <div className="two">
        <div>
          <label htmlFor="tDesde">Desde</label>
          <input
            className="field"
            id="tDesde"
            type="date"
            value={c.desde}
            onChange={e => setC({ ...c, desde: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="tHasta">Hasta</label>
          <input
            className="field"
            id="tHasta"
            type="date"
            value={c.hasta}
            onChange={e => setC({ ...c, hasta: e.target.value })}
          />
        </div>
      </div>
      <div className="two">
        <div>
          <label htmlFor="tReg">Región</label>
          <select
            className="field"
            id="tReg"
            value={c.region}
            onChange={e => setC({ ...c, region: e.target.value })}
          >
            <option value="">Varias</option>
            {REGIONES.map(r => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="tPres">Presupuesto</label>
          <input
            className="field"
            id="tPres"
            value={c.presupuesto}
            placeholder="Ej: USD 1.500"
            onChange={e => setC({ ...c, presupuesto: e.target.value })}
          />
        </div>
      </div>
      <label htmlFor="tSale">Salen desde</label>
      <input
        className="field"
        id="tSale"
        value={c.salida}
        placeholder="Ej: Mendoza, en auto"
        onChange={e => setC({ ...c, salida: e.target.value })}
      />
      <label>Lugares del viaje</label>
      <div className="picker" id="picker">
        {opts.length ? (
          opts.map(p => {
            const reg = String(p.region || 'A confirmar'),
              on = c.lugares.includes(p.id);
            return (
              <label
                key={p.id}
                className="cand"
                style={{ color: 'var(--ink)', margin: 0 }}
                hidden={!!c.region && reg !== c.region && !on}
              >
                <input
                  type="checkbox"
                  checked={on}
                  onChange={e =>
                    setC({
                      ...c,
                      lugares: e.target.checked
                        ? [...c.lugares, p.id]
                        : c.lugares.filter(x => x !== p.id),
                    })
                  }
                />
                <span>
                  {String(p.nombre || '')}
                  <span className="meta" style={{ display: 'block' }}>
                    {reg}
                  </span>
                </span>
              </label>
            );
          })
        ) : (
          <p className="hint">Primero agregá lugares a tu lista.</p>
        )}
      </div>
      {!isNew ? (
        <>
          <label>Para reservar</label>
          <div id="chkl">
            {chk.length ? (
              chk.map((x, i) => (
                <label key={i} className={'chk' + (x.ok ? ' ok' : '')}>
                  <input
                    type="checkbox"
                    checked={!!x.ok}
                    onChange={e => void g1(conCheck(t, i, e.target.checked))}
                  />
                  <span>{String(x.t || '')}</span>
                </label>
              ))
            ) : (
              <p className="hint">Nada pendiente todavía.</p>
            )}
          </div>
          <div className="askrow" style={{ marginTop: 8 }}>
            <input
              className="field"
              aria-label="Agregar algo para reservar o llevar"
              placeholder="Agregar algo para reservar o llevar"
              value={nuevo}
              onChange={e => setNuevo(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Enter') void agregarPendiente();
              }}
            />
            <button className="btn" onClick={() => void agregarPendiente()}>
              Agregar
            </button>
          </div>
          {(t.alojamientos || []).length ? (
            <Alojamientos
              o={t as never}
              n={nights(t.desde, t.hasta)}
              P={{
                desde: t.desde,
                personas: Math.max(1, +t.personas || 2),
                moneda: plan.moneda,
                nivel: +plan.nivel || 0,
              }}
              places={places}
              geo={geo}
            />
          ) : null}
          {t.ruta ? (
            <Ruta
              o={t}
              desde={t.desde}
              hasta={t.hasta}
              transporte={String(plan.transporte)}
              horas={+(plan.horas as number) || 7}
              elegir={false}
              places={places}
              geo={geo}
              moneda={plan.moneda}
            />
          ) : null}
          {tramos.length ? (
            <>
              <label>Iniciar viaje</label>
              <a
                className="btn primary"
                href={tramos[0]}
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'block', textAlign: 'center', textDecoration: 'none' }}
              >
                Iniciar viaje
              </a>
              {tramos.length > 1 ? (
                <p className="hint">
                  Google Maps acepta pocas paradas por vez: son {tramos.length} tramos.{' '}
                  {tramos.map((u, i) => (
                    <span key={i}>
                      {i ? ' · ' : ''}
                      <a
                        className="rtlink ivTramo"
                        href={u}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Tramo {i + 1}
                      </a>
                    </span>
                  ))}
                </p>
              ) : null}
              <button
                className="btn ghost"
                style={{ width: '100%' }}
                onClick={() => {
                  try {
                    descargar(
                      nombreArchivoGpx(t.nombre) + '.gpx',
                      gpxViaje(t),
                      'application/gpx+xml;charset=utf-8'
                    );
                  } catch {
                    setSt('No se pudo armar el archivo GPX en este navegador.');
                  }
                }}
              >
                Descargar GPX
              </button>
              <p className="hint">Importalo en CoMaps u OsmAnd para navegar sin señal.</p>
            </>
          ) : null}
          {t.detalle ? <Servicios d={t.detalle} /> : null}
          {t.desde ? (
            <>
              <label>Agendar en tu calendario</label>
              <button
                className="btn"
                style={{ width: '100%' }}
                onClick={() => {
                  const ics = viajeIcs(t);
                  if (ics)
                    descargar(nombreArchivoIcs(t.nombre), ics, 'text/calendar;charset=utf-8');
                }}
              >
                Descargar .ics
              </button>
            </>
          ) : null}
          <label>Seguimiento de precio</label>
          {pc ? (
            <Alertas
              A={[
                [
                  pc.pct <= -3 ? 'info' : pc.pct >= 3 ? 'medio' : 'info',
                  pc.pct <= -3
                    ? `Bajó ${Math.abs(pc.pct).toFixed(0)}% desde que lo guardaste`
                    : pc.pct >= 3
                      ? `Subió ${pc.pct.toFixed(0)}% desde que lo guardaste`
                      : 'El precio se mantiene',
                  `${pc.dif < 0 ? 'Ahorrás' : 'Pagarías'} ${money(Math.abs(pc.dif), pc.cur)} ${pc.dif < 0 ? 'frente' : 'más que'} al primer precio.`,
                  '',
                ],
              ]}
            />
          ) : null}
          {h.length ? (
            <ul className="ph">
              {h.map((x, i) => (
                <li key={i}>
                  <span>
                    {fmtDate(x.f)}
                    {x.nota ? `, ${x.nota}` : ''}
                  </span>
                  <b>{money(x.total, x.cur || 'ARS')}</b>
                </li>
              ))}
            </ul>
          ) : (
            <p className="hint">Todavía no hay precios anotados.</p>
          )}
          <div className="askrow">
            <input
              className="field"
              inputMode="numeric"
              placeholder="Total que cotizaste hoy"
              aria-label="Total que cotizaste hoy"
              value={precio}
              onChange={e => setPrecio(e.target.value)}
            />
            <button className="btn" onClick={() => void anotarPrecio()}>
              Anotar
            </button>
          </div>
          <Gastos t={t} plan={plan} ia={ia} />
          <label>Itinerario</label>
          {t.itinerario ? (
            <div className="itin" id="itin">
              {String(t.itinerario)}
            </div>
          ) : (
            <div className="itin" id="itin" style={{ color: 'var(--muted)' }}>
              Todavía no hay itinerario.
            </div>
          )}
        </>
      ) : null}
      <div className="status" id="st" aria-live="polite">
        {st}
      </div>
      <div className="actions">
        {!isNew ? (
          <button className="btn danger" id="del" onClick={() => void eliminar()}>
            {armado ? 'Tocá de nuevo para eliminar' : 'Eliminar'}
          </button>
        ) : null}
        <button className="btn" id="cancel" onClick={onCerrar}>
          Cerrar
        </button>
        {!isNew && ia ? (
          <button
            className="btn"
            id="gen"
            disabled={itin.cargando}
            onClick={() => void armarItinerario()}
          >
            {t.itinerario ? 'Rehacer itinerario' : 'Armar itinerario'}
          </button>
        ) : null}
        <button className="btn primary" id="save" disabled={guardando} onClick={() => void save()}>
          {isNew ? 'Crear viaje' : 'Guardar'}
        </button>
      </div>
    </>
  );
}
