// Pantalla Planear: viewPlanear, calHTML, paisesHTML y rankHTML de ruta-2027/index.html (c960582). Spec: docs/specs/fase-6.md
import { useEffect, useMemo, useState } from 'react';
import { useDatos } from '@/lib/DatosContext';
import { FINDES, nights, prmDe } from '@/lib/nucleo/nucleo.js';
import { evaluar, type GeoMap } from '@/lib/planear/evaluar';
import {
  cargarPlan, celdasMes, diasDeViajes, exclLabel, guardarPlan, MESES, money, paisesDatos, perTxt, PLAN_DEF,
  rangoTxt, shortDate, tocarDia, tocarPais, tocarSub, tocarZona, type PlanCompleto,
} from '@/lib/planear/plan';

const GEO_K = 'ruta2027_geo';
// como la v1: la caché de ubicaciones viene del documento «geo» sincronizado o de este navegador
const geoGuardado = (doc: GeoMap | null): GeoMap => {
  if (doc) return doc;
  try {
    return JSON.parse(localStorage.getItem(GEO_K) || 'null') || {};
  } catch {
    return {};
  }
};

function Calendario({ P, set, viajes }: { P: PlanCompleto; set: (x: Partial<PlanCompleto>) => void; viajes: Set<string> }) {
  const { lead, dias } = celdasMes(P, viajes);
  return (
    <>
      <div className="cal-head">
        <button id="mPrev" aria-label="Mes anterior" disabled={P.mes === 0} onClick={() => set({ mes: Math.max(0, P.mes - 1) })}>
          ‹
        </button>
        <h3>{MESES[P.mes]} 2027</h3>
        <button id="mNext" aria-label="Mes siguiente" disabled={P.mes === 11} onClick={() => set({ mes: Math.min(11, P.mes + 1) })}>
          ›
        </button>
      </div>
      <div className="cal">
        {['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((d, i) => (
          <span key={'d' + i} className="dow">
            {d}
          </span>
        ))}
        {Array.from({ length: lead }, (_, i) => (
          <span key={'h' + i}></span>
        ))}
        {dias.map(d => (
          <button key={d.k} className={d.cls} data-day={d.k} aria-label={d.label} title={d.title} onClick={() => set(tocarDia(P, d.k))}>
            {d.i}
          </button>
        ))}
      </div>
      <div className="legend">
        <span>
          <i style={{ background: 'var(--ruta)' }}></i>Feriado
        </span>
        <span>
          <i style={{ boxShadow: 'inset 0 0 0 2px var(--ruta)' }}></i>No laborable
        </span>
        <span>
          <i style={{ background: 'var(--lake)' }}></i>Tu escapada
        </span>
        <span>
          <i style={{ background: 'var(--roca)', borderRadius: '50%', width: 8, height: 8 }}></i>Viaje guardado
        </span>
      </div>
    </>
  );
}

function Paises({ P, set, places, geo }: { P: PlanCompleto; set: (x: Partial<PlanCompleto>) => void; places: Record<string, unknown>[]; geo: GeoMap }) {
  const D = paisesDatos(places, P, geo);
  const hay = places.length > 0;
  return (
    <>
      <label>Países limítrofes y más</label>
      <div className="pchips" role="group" aria-label="Países">
        {D.paises.map(x => (
          <button key={x.pa} className="pchip" data-pais={x.pa} aria-pressed={x.on} onClick={() => set(tocarPais(P, x.pa) as Partial<PlanCompleto>)}>
            {x.txt}
            {hay ? <span>{x.n}</span> : null}
          </button>
        ))}
      </div>
      {D.grupos.map(g => (
        <div key={g.pa} className="zgroup">
          <b>Zonas de {g.pa}</b>
          <div className="pchips">
            {g.zonas.map(z => (
              <button key={z.z} className="pchip" data-zona={z.z} aria-pressed={z.on} onClick={() => set(tocarZona(P, z.z) as Partial<PlanCompleto>)}>
                {z.txt}
                {hay ? <span>{z.n}</span> : null}
              </button>
            ))}
          </div>
        </div>
      ))}
      {D.grupos.length ? (
        <p className="hint" style={{ marginTop: 2 }}>
          Sin zonas marcadas, busca en todo el país.
        </p>
      ) : null}
      {D.subs.map(s => (
        <div key={s.z} className="zgroup">
          <b>Dentro de {s.txt}</b>
          {s.subs.length ? (
            <div className="pchips">
              {s.subs.map(x => (
                <button key={x.k} className="pchip" data-sub={x.k} aria-pressed={x.on} onClick={() => set(tocarSub(P, x.k) as Partial<PlanCompleto>)}>
                  {x.txt}
                  <span>{x.n}</span>
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ))}
    </>
  );
}

const nf = (v: number, d = 0) => v.toLocaleString('es-AR', { maximumFractionDigits: d });

// rankHTML de la v1 (sin alertas ni parámetros editables todavía: parte 6c).
function Ranking({ P, places, geo }: { P: PlanCompleto; places: Record<string, unknown>[]; geo: GeoMap }) {
  const E = useMemo(() => evaluar(P, places, geo, null), [P, places, geo]);
  const usd = prmDe(P).usd;
  const cv = (v: number) => (P.moneda === 'USD' ? money(v / usd, 'USD') : money(v, 'ARS'));
  return (
    <section className="card">
      <h2>¿Qué rinde más con tu plata?</h2>
      <p className="sub">La app suma lo que cuesta cada base de punta a punta y la divide por los días que realmente disfrutás allá.</p>
      {E.estado === 'faltan' ? (
        <p className="hint">Completá desde dónde salen y las fechas para comparar destinos.</p>
      ) : E.estado === 'geo' ? (
        <p>Para medir kilómetros necesito ubicar tus lugares y tu punto de salida en el mapa (una sola vez; después se guarda).</p>
      ) : (
        <>
          {E.viables.length ? (
            <div className="rank">
              {E.viables.slice(0, 5).map((x, i) => {
                const est = x.veredicto === 'tal_vez' ? ['tal', 'Tal vez'] : x.entra ? ['ok', 'Entra'] : ['no', 'Se pasa'];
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
                    <table className="costs">
                      <tbody>
                        <tr>
                          <td>Traslado{P.transporte === 'auto' ? ' (nafta y peajes)' : ''}</td>
                          <td>{cv(x.trasl)}</td>
                        </tr>
                        {x.front ? (
                          <tr>
                            <td>Cruce de frontera</td>
                            <td>{cv(x.front)}</td>
                          </tr>
                        ) : null}
                        <tr>
                          <td>
                            Alojamiento, {x.nochesDest} {x.nochesDest === 1 ? 'noche' : 'noches'} (
                            {x.fuente === 'reel' ? 'precio del reel' : 'valor por defecto'})
                          </td>
                          <td>{cv(x.alojT)}</td>
                        </tr>
                        <tr>
                          <td>Comidas y salidas</td>
                          <td>{cv(x.com)}</td>
                        </tr>
                        <tr className="tot">
                          <td>
                            Total
                            {P.monto
                              ? `, ${Math.round((x.total / (P.moneda === 'USD' ? usd : 1) / +P.monto) * 100)}% del presupuesto`
                              : ''}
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
            <p>Con estos países y zonas no hay bases que rindan en {nights(P.desde, P.hasta)} noches.</p>
          )}
          {E.descartados ? (
            <p className="hint">
              {E.descartados} {E.descartados === 1 ? 'base quedó afuera' : 'bases quedaron afuera'}: con {nights(P.desde, P.hasta)} noches pasarías
              casi todo el viaje en la ruta.
            </p>
          ) : null}
          {E.sinGeo ? (
            <p className="hint">
              Faltan ubicar {E.sinGeo} {E.sinGeo === 1 ? 'lugar' : 'lugares'}.
            </p>
          ) : null}
        </>
      )}
    </section>
  );
}

export function Planear() {
  const { places, trips, geoDoc } = useDatos();
  const [P, setP] = useState<PlanCompleto>(() => cargarPlan(localStorage));
  useEffect(() => guardarPlan(localStorage, P), [P]);
  const set = (x: Partial<PlanCompleto>) => setP(p => ({ ...p, ...x }));
  const geo = useMemo(() => geoGuardado(geoDoc), [geoDoc]);
  const viajes = useMemo(() => diasDeViajes(trips), [trips]);
  const dirty = P.monto || P.salida || P.desde || P.ops || (P.zonas || []).length;
  const E = P.excl || [];
  return (
    <>
      <h1>Planear</h1>
      <div className="plan-top">
        <h2 className="wide">Armá tu escapada</h2>
        {dirty ? (
          <button className="btn ghost" id="pClear" onClick={() => setP({ ...PLAN_DEF, excl: P.excl || [], avoid: [[], [], []] } as PlanCompleto)}>
            Limpiar todo
          </button>
        ) : null}
      </div>
      <div className="plan-split">
        <div className="plan-cols">
          <section className="card c-money">
            <h2>¿Cuánto querés gastar?</h2>
            <p className="sub">Total del viaje para todos: traslados, alojamiento, comidas y actividades.</p>
            <div className="seg" role="group" aria-label="Tipo de presupuesto">
              <button data-modo="max" aria-pressed={P.modo === 'max'} onClick={() => set({ modo: 'max' })}>
                Tope máximo
              </button>
              <button data-modo="aprox" aria-pressed={P.modo === 'aprox'} onClick={() => set({ modo: 'aprox' })}>
                Aproximado
              </button>
            </div>
            <div className="money">
              <input
                className="field" id="pMonto" inputMode="numeric" placeholder="Ej: 800000" aria-label="Presupuesto" value={P.monto}
                onChange={e => set({ monto: e.target.value.replace(/[^\d]/g, '') })}
              />
              <select className="field" id="pMoneda" aria-label="Moneda" value={P.moneda} onChange={e => set({ moneda: e.target.value })}>
                <option>ARS</option>
                <option>USD</option>
              </select>
            </div>
            <p className="hint" id="pPer">
              {perTxt(P) || ' '}
            </p>
            <div className="two">
              <div>
                <label htmlFor="pPers">Personas</label>
                <input
                  className="field" id="pPers" type="number" min={1} max={20} value={P.personas}
                  onChange={e => set({ personas: Math.max(1, parseInt(e.target.value) || 1) })}
                />
              </div>
              <div>
                <label htmlFor="pSal">Salen desde</label>
                <input className="field" id="pSal" value={P.salida} placeholder="Ej: Mendoza" onChange={e => set({ salida: e.target.value })} />
              </div>
            </div>
            <div className="two">
              <div>
                <label htmlFor="pTr">Viajan en</label>
                <select className="field" id="pTr" value={P.transporte} onChange={e => set({ transporte: e.target.value })}>
                  <option value="auto">Auto</option>
                  <option value="micro">Micro</option>
                  <option value="avion">Avión</option>
                </select>
              </div>
              <div>
                {P.transporte === 'auto' ? (
                  <>
                    <label htmlFor="pHs">Manejo máximo por día</label>
                    <select className="field" id="pHs" value={+P.horas} onChange={e => set({ horas: +e.target.value })}>
                      {[4, 5, 6, 7, 8, 9, 10].map(x => (
                        <option key={x} value={x}>
                          {x} horas
                        </option>
                      ))}
                    </select>
                  </>
                ) : null}
              </div>
            </div>
            <Paises P={P} set={set} places={places} geo={geo} />
            {E.length ? (
              <div className="excl">
                <span className="meta">Zonas descartadas:</span>{' '}
                {E.map(z => (
                  <button key={z} className="xchip" aria-label={`Volver a incluir ${exclLabel(z)}`} onClick={() => set({ excl: E.filter(x => x !== z) })}>
                    {exclLabel(z)} ✕
                  </button>
                ))}
              </div>
            ) : null}
          </section>
          <section className="card c-when">
            <h2>¿Cuándo?</h2>
            <p className="sub">Fines de semana largos de 2027 según la ley de feriados. Faltan confirmar los días turísticos.</p>
            <div className="chips">
              {(FINDES as string[][]).map(([a, b, nm]) => (
                <button
                  key={a} className="chip" data-finde={a + '|' + b} aria-pressed={P.desde === a && P.hasta === b}
                  onClick={() => set({ desde: a, hasta: b, mes: +a.slice(5, 7) - 1 })}
                >
                  <b>{nm}</b>
                  {shortDate(a)} al {shortDate(b)}
                </button>
              ))}
            </div>
            <Calendario P={P} set={set} viajes={viajes} />
            <p className="range-txt">{rangoTxt(P)}</p>
          </section>
          <Ranking P={P} places={places} geo={geo} />
        </div>
        <div className="plan-out">
          <div className="plan-empty">
            <h2 className="wide">Tus 3 presupuestos van acá</h2>
            <p>
              Poné cuánto querés gastar y cuándo, y tocá <b>Ver 3 presupuestos</b>. Los vas a poder comparar lado a lado, exportar y guardar
              como viaje.
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
