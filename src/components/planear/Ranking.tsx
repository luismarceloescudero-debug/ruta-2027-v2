// «¿Qué rinde más con tu plata?»: rankHTML, rubroOrigen, alertasHTML, bindEval y geoGo de ruta-2027/index.html (c960582).
import { useMemo, useState } from 'react';
import { claveGuardada, topeDiario, type ErrorApi } from '@/lib/api';
import { useDatos } from '@/lib/DatosContext';
import { iaJson } from '@/lib/ia';
import { msgIA } from '@/lib/lugares';
import { alertas, nights, peorSem, PRM_DEF, prmDe } from '@/lib/nucleo/nucleo.js';
import { evaluar, geoK, oKey, type Base, type GeoMap } from '@/lib/planear/evaluar';
import { money, type PlanCompleto } from '@/lib/planear/plan';
import { safeUrl } from '@/lib/seguridad';

export const PRM_TXT: Record<string, string> = {
  nafta: 'Nafta, ARS por litro', consumoRuta: 'Consumo de tu auto en ruta, litros cada 100 km',
  consumoCiudad: 'Consumo de tu auto en ciudad, litros cada 100 km', tanque: 'Tanque de tu auto, litros',
  frontera: 'Cruce a otro país, ARS por viaje (seguro y trámites)', usd: 'Dólar, en ARS', clp: 'Peso chileno, en ARS',
  brl: 'Real, en ARS', uyu: 'Peso uruguayo, en ARS', comAR: 'Comidas y salidas en Argentina, ARS por persona y día',
  comCL: 'Ídem en Chile', comOT: 'Ídem en otros países', aloj0: 'Noche sin precio en el reel, económico (ARS, hab. doble)',
  aloj1: 'Ídem, equilibrado', aloj2: 'Ídem, confort', micro: 'Micro, ARS por km y persona',
  avionFijo: 'Avión ida y vuelta, fijo por persona', avionKm: 'Avión, ARS por km y persona',
};
const CONF_TXT: Record<string, string> = { verde: 'alta', amarillo: 'media', rojo: 'baja' };
const diaMes = (f: unknown) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(f || ''));
  return m ? `${+m[3]}/${+m[2]}` : '';
};
const nf = (v: number, d = 0) => v.toLocaleString('es-AR', { maximumFractionDigits: d });

function RubroOrigen({ x, grupo }: { x: Base; grupo: string }) {
  const fs = (x.filas || []).filter(f => f.grupo === grupo);
  if (!fs.length) return null;
  const c = peorSem(fs.map(f => f.sem));
  const f = fs[0];
  const dm = diaMes(f.fecha);
  const t =
    f.origen === 'supuesto' ? `supuesto fijo del ${dm || '—'}`
      : f.origen === 'guardado' ? `guardado${dm ? ' el ' + dm : ', sin fecha'}`
        : f.origen === 'web' ? `precio publicado${dm ? ' el ' + dm : ''}`
          : f.origen === 'ia' ? 'leído por IA, a confirmar'
            : f.origen === 'cotizacion' ? `cotización del ${dm || '—'}` : 'origen sin confirmar';
  return (
    <>
      <br />
      <small className="rc-fo">
        <span className={'sem sem-' + (CONF_TXT[c] ? c : 'rojo')} role="img" aria-label={'Confianza ' + (CONF_TXT[c] || 'baja')}></span>
        {t}
      </small>
    </>
  );
}

export function Alertas({ A, max }: { A: string[][]; max?: number }) {
  if (!A.length) return null;
  const L = max ? A.slice(0, max) : A;
  const ico: Record<string, string> = { alto: '!', medio: '•', info: 'i' };
  return (
    <div className="alerts" role="list">
      {L.map(([n, t, d, u, ut], i) => {
        const link = safeUrl(u);
        return (
          <div key={i} className={'al ' + n} role="listitem">
            <i aria-hidden="true">{ico[n]}</i>
            <div>
              <b>{t}</b>
              {d}
              {link ? (
                <>
                  <br />
                  <a href={link} target="_blank" rel="noopener noreferrer">
                    {ut || 'Más información'}
                  </a>
                </>
              ) : null}
            </div>
          </div>
        );
      })}
      {max && A.length > max ? (
        <p className="hint" style={{ margin: 0 }}>
          y {A.length - max} {A.length - max === 1 ? 'aviso' : 'avisos'} más en la propuesta.
        </p>
      ) : null}
    </div>
  );
}

// Ubicar lugares y salida con la IA (geoGo): lotes de 60; la caché se guarda sincronizada o en este navegador.
function useUbicar(P: PlanCompleto, geo: GeoMap, setGeo: (g: GeoMap) => void) {
  const { places, modo, guardar } = useDatos();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  async function ir() {
    if (busy) return;
    const G: GeoMap = { ...geo };
    const need: Record<string, string[]> = {};
    places.forEach(p => {
      if (p.tipo === 'tip' || (!p.localidad && !p.provincia)) return;
      const k = geoK(p.localidad, p.provincia, p.region);
      if (!G[k]) need[k] = [p.localidad, p.provincia, p.region, p.pais || ''].map(x => String(x ?? ''));
    });
    if (P.salida && !G[oKey(P.salida)]) need[oKey(P.salida)] = [P.salida, '', '', ''];
    const keys = Object.keys(need);
    if (!keys.length) return;
    setBusy(true);
    setMsg(`Ubicando ${keys.length} ${keys.length === 1 ? 'lugar' : 'lugares'}…`);
    let fallos = 0;
    for (let i = 0; i < keys.length; i += 60) {
      const lote = keys.slice(i, i + 60);
      const prompt =
        `Devolvé coordenadas aproximadas del centro de cada localidad (si no hay localidad, del centro de la provincia o región) y el país, en español. Si no podés ubicarla con seguridad, poné lat y lng en null. Respondé SOLO con JSON: {"r":[{"k":"número de línea","lat":0,"lng":0,"pais":""}]}.\nLíneas (número|localidad|provincia|región|país):\n` +
        lote.map((k, j) => [j, ...need[k]].map(x => String(x ?? '').replace(/[|\n]/g, ' ')).join('|')).join('\n');
      try {
        const d = (await iaJson(prompt)) as { r?: unknown } | null;
        (d && Array.isArray(d.r) ? d.r : []).forEach((x: Record<string, unknown>) => {
          const k = x && lote[parseInt(String(x.k), 10)];
          if (!k) return;
          const la = +(x.lat as number);
          const lo = +(x.lng as number);
          G[k] =
            isFinite(la) && isFinite(lo) && x.lat !== null && Math.abs(la) <= 90 && Math.abs(lo) <= 180
              ? [la, lo, String(x.pais || ''), need[k][0] ? 'loc' : 'prov']
              : [null, null, String(x.pais || ''), 'x'];
        });
        setGeo({ ...G });
        setMsg(`Ubicados ${Math.min(i + 60, keys.length)} de ${keys.length}…`);
      } catch (e) {
        fallos++;
        setMsg(msgIA((e as ErrorApi)?.code, 'ubicar lugares', 'No pude ubicar parte de los lugares. Tocá de nuevo para seguir.', topeDiario()));
        break;
      }
    }
    setBusy(false);
    if (!fallos) setMsg('');
    try {
      if (modo === 'nube') await guardar({ kind: 'geo', id: 'geo_cache', map: G });
      else localStorage.setItem('ruta2027_geo', JSON.stringify(G));
    } catch {
      /* como la v1: si no se puede guardar, queda para esta sesión */
    }
  }
  return { ir, busy, msg };
}

export function Ranking({ P, set, places, geo, setGeo, ia }: {
  P: PlanCompleto; set: (x: Partial<PlanCompleto>) => void; places: Record<string, unknown>[]; geo: GeoMap;
  setGeo: (g: GeoMap) => void; ia: boolean;
}) {
  const E = useMemo(() => evaluar(P, places, geo, null), [P, places, geo]);
  const U = useUbicar(P, geo, setGeo);
  const p = prmDe(P);
  const cv = (v: number) => (P.moneda === 'USD' ? money(v / p.usd, 'USD') : money(v, 'ARS'));
  const n = nights(P.desde, P.hasta);
  const setPrm = (k: string, txt: string) => {
    const v = parseFloat(txt.replace(/\./g, '').replace(',', '.'));
    const prm = { ...(P.prm || {}) };
    if (isFinite(v) && v >= 0) prm[k] = v;
    else delete prm[k];
    set({ prm });
  };
  const ubicar = (txt: string, cls: string, style?: React.CSSProperties) => (
    <button className={cls} id="geoGo" disabled={U.busy} style={style} onClick={U.ir}>
      {txt}
    </button>
  );
  return (
    <section className="card">
      <h2>¿Qué rinde más con tu plata?</h2>
      <p className="sub">La app suma lo que cuesta cada base de punta a punta y la divide por los días que realmente disfrutás allá.</p>
      {E.estado === 'faltan' ? (
        <p className="hint">Completá desde dónde salen y las fechas para comparar destinos.</p>
      ) : E.estado === 'geo' ? (
        <>
          <p>Para medir kilómetros necesito ubicar tus lugares y tu punto de salida en el mapa (una sola vez; después se guarda).</p>
          {ia ? (
            ubicar(U.busy ? 'Ubicando lugares…' : 'Ubicar mis lugares', 'btn primary', { width: '100%' })
          ) : (
            <p className="hint">
              {claveGuardada()
                ? 'Activá la IA para tu código en Cuentas (copiá tu ID y cargalo en el Worker).'
                : 'Creá tu código en Cuentas para ubicarlos.'}
            </p>
          )}
          <div className="status" aria-live="polite">
            {U.msg}
          </div>
        </>
      ) : (
        <>
          {E.viables.length ? (
            <div className="rank">
              {E.viables.slice(0, 5).map((x, i) => {
                const est = x.veredicto === 'tal_vez' ? ['tal', 'Tal vez'] : x.entra ? ['ok', 'Entra'] : ['no', 'Se pasa'];
                const A = alertas({
                  lat: x.c[0], lng: x.c[1], pais: x.pais, nombre: x.nombre.split(',')[0], desde: P.desde, hasta: P.hasta,
                  pasos: x.paso ? [x.paso] : [], horasIda: P.transporte === 'auto' ? x.horas : 0,
                });
                return (
                  <div key={x.nombre} className={'rk' + (x.entra || x.veredicto === 'tal_vez' ? '' : ' no')}>
                    <div className="rk-h">
                      <h3>
                        {i + 1}. {x.nombre}
                      </h3>
                      <span className={'badge ' + est[0]}>{est[1]}</span>
                    </div>
                    <div className="meta">
                      {x.pais}, {Math.round(x.km)} km
                      {P.transporte === 'auto' ? `, ${nf(x.horas, 1)} h de manejo` : ''}
                      {x.paso ? `, por el paso ${x.paso}` : ''}. {nf(x.diasDest)} de {x.D} días allá
                      {x.nochesPaso ? `, con ${x.nochesPaso * 2} noches de paso` : ''}.
                    </div>
                    <Alertas A={A} max={2} />
                    <table className="costs">
                      <tbody>
                        <tr>
                          <td>
                            Traslado{P.transporte === 'auto' ? ' (nafta y peajes)' : ''}
                            <RubroOrigen x={x} grupo="traslado" />
                          </td>
                          <td>{cv(x.trasl)}</td>
                        </tr>
                        {x.front ? (
                          <tr>
                            <td>
                              Cruce de frontera
                              <RubroOrigen x={x} grupo="frontera" />
                            </td>
                            <td>{cv(x.front)}</td>
                          </tr>
                        ) : null}
                        <tr>
                          <td>
                            Alojamiento, {x.nochesDest} {x.nochesDest === 1 ? 'noche' : 'noches'} (
                            {x.fuente === 'reel' ? 'precio del reel' : 'valor por defecto'})
                            <RubroOrigen x={x} grupo="alojamiento" />
                          </td>
                          <td>{cv(x.alojT)}</td>
                        </tr>
                        <tr>
                          <td>
                            Comidas y salidas
                            <RubroOrigen x={x} grupo="comida" />
                          </td>
                          <td>{cv(x.com)}</td>
                        </tr>
                        <tr className="tot">
                          <td>
                            Total
                            {P.monto ? `, ${Math.round((x.total / (P.moneda === 'USD' ? p.usd : 1) / +P.monto) * 100)}% del presupuesto` : ''}
                          </td>
                          <td>{cv(x.total)}</td>
                        </tr>
                      </tbody>
                    </table>
                    <div className="why">
                      <span>
                        <b>{cv(x.porDia)}</b> por día allá
                      </span>
                      <span>
                        <b>{x.cerca}</b> {x.cerca === 1 ? 'lugar guardado' : 'lugares guardados'} a menos de 1 h
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p>Con estos países y zonas no hay bases que rindan en {n} noches.</p>
          )}
          {E.descartados ? (
            <p className="hint">
              {E.descartados} {E.descartados === 1 ? 'base quedó afuera' : 'bases quedaron afuera'}: con {n} noches pasarías casi todo
              el viaje en la ruta.
            </p>
          ) : null}
          {E.sinGeo ? (
            <p className="hint">
              Faltan ubicar {E.sinGeo} {E.sinGeo === 1 ? 'lugar' : 'lugares'}. {ia ? ubicar('Ubicarlos', 'clearf') : null}
            </p>
          ) : null}
          <details className="params">
            <summary>Cómo se calcula y qué valores usa</summary>
            <p className="hint">
              Kilómetros: distancia en línea recta por 1,25 (y por el paso fronterizo más corto si cruzás a Chile), a 75 km/h. Rinde mejor la
              base con menor costo por día en destino, con un plus por cada lugar guardado cerca. Los precios de alojamiento salen del reel
              cuando el reel dice cuánto cuesta la noche; si no, se usan los valores de abajo. Cambiá cualquier número y la comparación se
              rehace.
            </p>
            <div className="pgrid">
              <div>
                <label htmlFor="plVeh">Tu vehículo (nombre)</label>
                <input
                  className="field" id="plVeh" maxLength={60} defaultValue={String(P.vehiculo || '')}
                  placeholder="ej. Peugeot 207 Compact XS 1.4" onBlur={e => set({ vehiculo: e.target.value.trim().slice(0, 60) })}
                />
              </div>
            </div>
            <div className="pgrid">
              {Object.keys(PRM_DEF).map(k => (
                <div key={k}>
                  <label htmlFor={'prm_' + k}>{PRM_TXT[k]}</label>
                  <input
                    className="field" id={'prm_' + k} data-prm={k} inputMode="decimal"
                    key={String((p as Record<string, number>)[k])}
                    defaultValue={String((p as Record<string, number>)[k]).replace('.', ',')}
                    onBlur={e => setPrm(k, e.target.value)}
                  />
                </div>
              ))}
            </div>
            <p className="hint">
              Valores de partida del 12/11/2026: nafta súper YPF en Mendoza cerca de ARS 2.125 a fines de septiembre y dólar oficial ARS
              1.570. Revisalos antes de decidir.
            </p>
            <button className="btn ghost" id="prmReset" onClick={() => set({ prm: null })}>
              Volver a los valores de partida
            </button>
          </details>
        </>
      )}
    </section>
  );
}
