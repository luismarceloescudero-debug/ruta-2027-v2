// «Para tus fechas»: recHTML, recVista, recBind, recRefrescar, recBuscarUno, recAuto, filasHTML, origenHTML,
// vehiculoHTML y peajeForm de ruta-2027/index.html (c960582). Todo enlace pasa por safeUrl().
import { useEffect, useMemo, useRef, useState } from 'react';
import { apiFetch, claveGuardada, topeDiario, type ErrorApi } from '@/lib/api';
import { iaJson } from '@/lib/ia';
import { busquedaAloj, hoyISO, msgIA } from '@/lib/lugares';
import { prmDe } from '@/lib/nucleo/nucleo.js';
import { type GeoMap } from '@/lib/planear/evaluar';
import { money, type PlanCompleto } from '@/lib/planear/plan';
import {
  peajeNuevo, recCargar, recEtiqueta, recExtraer, recGastar, recGuardar, recIAValida, recPromptIA, recUso, REC_DIA, REC_TOPE,
  type Item, type RecEstado,
} from '@/lib/planear/precios';
import { recomendar, recTxt } from '@/lib/planear/recomendar';
import type { Doc } from '@/lib/respaldo';
import { safeUrl } from '@/lib/seguridad';
import { FilaLugar } from '@/components/FilaLugar';

type F = Record<string, unknown> & { rubro: string; sem: string; centavos: number; origen: string; fecha?: string; unidad?: string; cant?: number; precio?: number };
type D = Record<string, unknown> & {
  clave: string; nombre: string; loc: string; pais: string; coord: number[] | null; costo: number | null; parcial: boolean; entra: boolean | null;
  veredicto: string | null; pasa: number; motivos: string[]; chips: string[]; filas: F[]; confianza: string; peajeKey: string;
  rango: { min: number; max: number } | null; litros: number; tanques: number; autonomiaKm: number; sinPeajes: boolean;
  lugares: { id: string }[]; precio: (Record<string, unknown> & { noche: number; url?: string; ajustado?: unknown; original?: number; fechaOriginal?: string }) | null;
};
const CONF_TXT: Record<string, string> = { verde: 'alta', amarillo: 'media', rojo: 'baja' };
const RUBRO_TXT: Record<string, string> = {
  nafta: 'Nafta', peajes: 'Peajes', 'cruce de frontera': 'Cruce de frontera', micro: 'Micro', avion: 'Avión', alojamiento: 'Alojamiento',
  'noches de paso': 'Noches de paso', comida: 'Comidas y salidas', actividades: 'Actividades',
};
const diaMes = (f: unknown) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(f || ''));
  return m ? `${+m[3]}/${+m[2]}` : '';
};
const numL = (x: unknown) => (+(x as number) || 0).toLocaleString('es-AR', { maximumFractionDigits: 1 });
const Sem = ({ c }: { c: string }) => {
  const s = CONF_TXT[c] ? c : 'rojo';
  return <span className={'sem sem-' + s} role="img" aria-label={'Confianza ' + CONF_TXT[s]}></span>;
};
// la v1 manda los links por /ir?u= solo en su propio dominio; acá van directo, como en la ficha (fase 5)
const A = ({ href, children }: { href: unknown; children: React.ReactNode }) => {
  const u = safeUrl(href);
  return u ? (
    <a className="rc-a" href={u} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  ) : null;
};

function Origen({ f, mm }: { f: F; mm: (v: number) => string }) {
  const dm = diaMes(f.fecha);
  if (f.origen === 'supuesto') return <>supuesto fijo del {dm || '—'}, revisalo</>;
  if (f.origen === 'guardado')
    return f.ajustado ? <>guardado: {mm(f.original as number)} del {diaMes(f.fechaOriginal)} → ahora (ajustado por inflación)</> : <>guardado{dm ? ' el ' + dm : ', sin fecha'}</>;
  if (f.origen === 'web') {
    const u = safeUrl(f.url);
    return (
      <>
        precio publicado{f.dom ? ' en ' + recTxt(f.dom) : ''}, visto {dm ? 'el ' + dm : 'sin fecha'}
        {u ? <> · <A href={u}>ver publicación</A></> : null}
      </>
    );
  }
  if (f.origen === 'ia') return <>leído por IA{f.dom ? ' de ' + recTxt(f.dom) : ''}, a confirmar · {dm || 'sin fecha'}</>;
  if (f.origen === 'cotizacion') return <>cotización recibida el {dm || '—'}</>;
  if (f.origen === 'manual') return <>cargado por vos{dm ? ' el ' + dm : ', sin fecha'}</>;
  return <>origen sin confirmar</>;
}

function Filas({ d, mm, P, abierto, setAbierto, peaje }: {
  d: D; mm: (v: number) => string; P: PlanCompleto; abierto: boolean; setAbierto: (b: boolean) => void; peaje: (k: string, v: string) => void;
}) {
  const [pe, setPe] = useState<string | null>(null);
  if (!Array.isArray(d.filas) || !d.filas.length) return null;
  const c = CONF_TXT[d.confianza] ? d.confianza : 'rojo';
  const r = prmDe(P);
  const v = String(P.vehiculo || '').trim();
  const fp = d.filas.find(x => x.rubro === 'peajes');
  return (
    <details className="rc-det" data-k={d.peajeKey || ''} open={abierto} onToggle={e => setAbierto((e.target as HTMLDetailsElement).open)}>
      <summary>
        <Sem c={c} />
        Confianza {CONF_TXT[c]}: cómo se calculó
      </summary>
      {d.litros > 0 ? (
        <p className="rc-veh">
          <small>
            {v ? <><b>{v}</b> · </> : null}
            {numL(r.consumoRuta)} L/100 km en ruta, {numL(r.consumoCiudad)} en ciudad. Este viaje: ≈ {numL(d.litros)} L, {numL(d.tanques)}{' '}
            {d.tanques >= 1.95 ? 'tanques' : 'tanque'} de {numL(r.tanque)} L (autonomía ≈ {Math.round(d.autonomiaKm)} km).
          </small>
        </p>
      ) : null}
      <ul className="rc-fl">
        {d.filas.map((f, i) => (
          <li key={i} className="rc-f" data-rubro={f.rubro}>
            <Sem c={f.sem} />
            <b>{RUBRO_TXT[f.rubro] || f.rubro}</b> {mm(f.centavos / 100)}
            <small>
              {f.unidad === 'litro' ? `≈ ${numL(f.cant)} L × ${mm(f.precio as number)} por litro · ` : ''}
              <Origen f={f} mm={mm} />
            </small>
          </li>
        ))}
      </ul>
      {d.peajeKey ? (
        <>
          {d.sinPeajes ? (
            <p className="rc-sp">
              <small>Sin peajes conocidos en este tramo: no se suman. Si cruzás alguno, cargalo y se recalcula.</small>
            </p>
          ) : null}
          <div className="rc-pe">
            <label>
              Peajes ida y vuelta, ARS
              <input
                className="field" data-peaje={d.peajeKey} inputMode="decimal" placeholder="ej. 6.500"
                value={pe ?? (fp ? String(Math.round(fp.centavos / 100)) : '')} onChange={e => setPe(e.target.value)}
              />
            </label>
            <button type="button" className="btn" data-peaje-ok={d.peajeKey} onClick={() => peaje(d.peajeKey, pe ?? '')}>
              Guardar peaje
            </button>
          </div>
        </>
      ) : null}
    </details>
  );
}

export function Rec({ P, set, places, geo, abrir, onFoco }: {
  P: PlanCompleto; set: (x: Partial<PlanCompleto>) => void; places: Doc[]; geo: GeoMap; abrir: (p: Doc) => void; onFoco: (d: string) => void;
}) {
  const est = useRef<RecEstado>(recCargar(localStorage));
  const [vivos, setVivos] = useState(est.current.vivos);
  const [cargando, setCargando] = useState(false);
  const [msg, setMsg] = useState('');
  const [abiertos, setAbiertos] = useState<Record<string, boolean>>({});
  const autoHecho = useRef(false);
  const puede = !!claveGuardada() && /^https?:$/.test(location.protocol);
  // M2 de la v1: solo existe cuando ya hay presupuestos armados
  const listo = !!(P.ops && P.ops.some(Boolean)) && !!P.desde && !!P.hasta;
  const R = useMemo(() => {
    if (!listo) return null;
    try {
      return recomendar(places, P, geo, Date.now(), vivos, null);
    } catch {
      return 'error' as const;
    }
  }, [listo, places, P, geo, vivos]);

  async function buscarUno(d: D, sinIA: boolean): Promise<{ tope?: boolean; err?: string; hit?: ReturnType<typeof recExtraer> }> {
    const E = est.current;
    if (recUso(E, hoyISO()) >= REC_TOPE) return { tope: true };
    recGastar(E, hoyISO(), localStorage);
    let items: Item[] = [];
    try {
      const r = await apiFetch<{ resultados?: Record<string, unknown>[] }>('POST', '/api/web', {
        q: `alojamiento ${d.nombre} precio por noche`.slice(0, 300), limite: 4, ex: ['instagram.com', 'facebook.com'], tipo: 'precio', pais: d.pais,
      });
      items = (r.resultados || [])
        .map(x => ({ url: safeUrl(x && x.url), title: recTxt(x && x.titulo).slice(0, 120), desc: recTxt(x && x.resumen).slice(0, 300) }))
        .filter(x => x.url);
    } catch (e) {
      return { err: (e as ErrorApi)?.code || 'network' };
    }
    const r = prmDe(P);
    let hit = recExtraer(items, d.pais, r);
    // la búsqueda automática nunca gasta cupo de IA: solo «Buscar precios en internet»
    if (!hit && items.length && !sinIA) {
      if (recUso(E, hoyISO()) >= REC_TOPE) return { tope: true };
      recGastar(E, hoyISO(), localStorage);
      try {
        hit = recIAValida(await iaJson(recPromptIA(items, d.nombre, d.pais)), items, d.pais, r);
      } catch (e) {
        return { err: (e as ErrorApi)?.code || 'network' };
      }
    }
    return { hit };
  }

  async function refrescar(destinos: D[], o: { forzar?: boolean; auto?: boolean }) {
    if (cargando) return;
    const E = est.current;
    const t = Date.now();
    const L = destinos.filter(d => d && d.clave).slice(0, 3).filter(d => {
      const v = E.vivos[d.clave];
      return o.forzar || !v || t - (+v.ts || 0) >= REC_DIA;
    });
    if (!L.length) return;
    setCargando(true);
    setMsg('');
    let fallo = '';
    for (const d of L) {
      E.intentos[d.clave] = Date.now();
      const x = await buscarUno(d, !!o.auto);
      if (x.tope) {
        fallo = `Llegaste al tope de actualizaciones de precios de hoy (${REC_TOPE} por día, se cuentan en este dispositivo y se renuevan a medianoche de tu hora). Quedan los precios guardados.`;
        break;
      }
      if (x.err) {
        fallo = x.err === 'tope_diario' ? msgIA('tope_diario', '', '', topeDiario()) + ' Quedan los precios guardados.' : 'No pude actualizar los precios ahora: quedan los guardados.';
        if (['tope_diario', 'ia_no_autorizada', 'ia_sin_saldo', 'sin_buscador'].includes(x.err)) break;
        continue;
      }
      if (x.hit) E.vivos[d.clave] = { ars: x.hit.ars, persona: !!x.hit.persona, ts: Date.now(), dom: x.hit.dom, url: x.hit.url, ia: !!x.hit.ia };
      else if (!fallo && !o.auto) fallo = 'No encontré precios publicados de alguno: quedan los guardados.';
      recGuardar(E, localStorage);
      setVivos({ ...E.vivos });
    }
    setCargando(false);
    setMsg(fallo);
    recGuardar(E, localStorage);
  }

  // recAuto: una vez por sesión, solo destinos sin precio de las últimas 24 h ni intento en ese lapso
  const destinos = R && R !== 'error' && R.estado === 'ok' ? (R.destinos as D[]) : [];
  useEffect(() => {
    if (!puede || autoHecho.current || !destinos.length) return;
    autoHecho.current = true;
    const E = est.current;
    const t = Date.now();
    const L = destinos.filter(d => {
      const v = E.vivos[d.clave];
      return (!v || t - (+v.ts || 0) >= REC_DIA) && t - (+E.intentos[d.clave] || 0) >= REC_DIA;
    });
    if (L.length) void refrescar(L, { auto: true });
  });

  if (!R) return null;
  const cab = (cuerpo: React.ReactNode) => (
    <section className="card c-rec" id="rec" aria-labelledby="recT">
      <h2 id="recT">Para tus fechas</h2>
      {cuerpo}
    </section>
  );
  if (R === 'error') return cab(<p className="hint">No pude armar las recomendaciones con tus datos.</p>);
  if (R.estado === 'sin_fechas') return null;
  if (R.estado === 'fechas_invalidas') return cab(<p className="hint">Las fechas no cierran: la vuelta tiene que ser después de la ida.</p>);
  if (R.estado === 'pasadas') return cab(<p className="hint">Esas fechas ya pasaron. Elegí fechas que vengan para ver propuestas.</p>);
  const f = P.moneda === 'USD' ? prmDe(P).usd : 1;
  const mm = (v: number) => money(v / f, P.moneda);
  const ahora = Date.now();
  const aplicarMonto = (ars: number) => {
    const v = Math.round((+ars || 0) / f);
    if (v > 0 && confirm(`¿Cambiar tu presupuesto a ${P.moneda === 'USD' ? 'USD' : '$'} ${v.toLocaleString('es-AR')}?`)) set({ monto: String(v) });
  };
  const peaje = (k: string, v: string) => {
    const m = peajeNuevo(P.peajes, k, v, hoyISO());
    if (!m) return;
    set({ peajes: m } as Partial<PlanCompleto>);
    setAbiertos(a => ({ ...a, [k]: true }));
  };
  const Rx = R as unknown as { nada?: boolean; minimo: { ars: number; nombre: string; precio: D['precio'] } | null; sugerido: { ars: number; nombre: string } | null };
  return cab(
    <>
      <p className="sub">Lo que ya guardaste y entra en tus fechas y tu plata.</p>
      {R.avisos.map((a: string) => (
        <p key={a} className="hint">
          {a}
        </p>
      ))}
      {Rx.nada && Rx.minimo ? (
        <div className="rc-nada">
          <b>No hay propuestas para {mm((+P.monto || 0) * f)}</b>
          <p className="rc-m">
            Lo más barato hoy: {mm(Rx.minimo.ars)} en {Rx.minimo.nombre}
            {Rx.minimo.precio ? `, ${recEtiqueta(Rx.minimo.precio, ahora)}` : ''}.
          </p>
          <button className="btn" data-rec-monto={Math.round(Rx.minimo.ars)} onClick={() => aplicarMonto(Rx.minimo!.ars)}>
            Probar con {mm(Rx.minimo.ars)}
          </button>
        </div>
      ) : Rx.sugerido ? (
        <div className="rc-nada">
          <b>Monto sugerido: {mm(Rx.sugerido.ars)}</b>
          <p className="rc-m">Es lo más barato entre tus destinos ({Rx.sugerido.nombre}). Todavía no cargaste un monto.</p>
          <button className="btn" data-rec-monto={Math.round(Rx.sugerido.ars)} onClick={() => aplicarMonto(Rx.sugerido!.ars)}>
            Usar este monto
          </button>
        </div>
      ) : null}
      {destinos.length ? (
        <div className="rc-grid">
          {destinos.map(d => {
            const pr = d.precio;
            const b = busquedaAloj({ loc: d.nombre, ci: P.desde, co: P.hasta, pers: P.personas, nivel: P.nivel || 0, ll: d.coord, precio: 0, moneda: 'ARS' });
            return (
              <div key={d.clave} className="rc">
                <div className="rk-h">
                  <h3>{d.nombre}</h3>
                  {d.entra === true ? <span className="badge ok">Entra</span>
                    : d.veredicto === 'tal_vez' ? <span className="badge tal">Tal vez</span>
                      : d.entra === false ? <span className="badge no">Se pasa por {mm(d.pasa)}</span>
                        : d.costo == null ? <span className="pill">Sin precio</span>
                          : d.parcial ? <span className="pill">Falta alojamiento</span> : null}
                </div>
                <p className="rc-m">{d.motivos.join(' · ')}</p>
                {d.chips.length ? (
                  <div className="rc-chips">
                    {d.chips.map(c => (
                      <span key={c} className="pill">
                        {c}
                      </span>
                    ))}
                  </div>
                ) : null}
                {d.costo != null ? (
                  <>
                    <p className="rc-p">
                      <b>{mm(d.costo)}</b> estimado{d.parcial ? ' (sin alojamiento)' : ''}
                      {d.rango ? (
                        <>
                          <br />
                          <small>
                            entre {mm(d.rango.min)} y {mm(d.rango.max)}
                          </small>
                        </>
                      ) : null}
                      {pr ? (
                        <>
                          <br />
                          <small>
                            Alojamiento ≈ {mm(pr.noche)} la noche,{' '}
                            {pr.ajustado
                              ? `${mm(pr.original as number)} del ${diaMes(pr.fechaOriginal)} → ${mm(pr.noche)} hoy (ajustado por inflación)`
                              : recEtiqueta(pr, ahora)}
                          </small>
                        </>
                      ) : null}
                      {pr && safeUrl(pr.url) ? (
                        <>
                          <br />
                          <A href={pr.url}>Ver fuente</A>
                        </>
                      ) : null}
                    </p>
                    <Filas
                      d={d} mm={mm} P={P} peaje={peaje} abierto={!!abiertos[d.peajeKey]}
                      setAbierto={o => setAbiertos(a => (!!a[d.peajeKey] === o ? a : { ...a, [d.peajeKey]: o }))}
                    />
                  </>
                ) : (
                  <p className="rc-p">
                    <small>Sin precio cargado para comparar.</small>
                  </p>
                )}
                <div className="rc-l">
                  {d.lugares.map(l => {
                    const p = places.find(x => x && x.id === l.id);
                    return p ? <FilaLugar key={l.id} p={p} onAbrir={abrir} /> : null;
                  })}
                </div>
                <p className="rc-lk">
                  <A href={b.booking}>Ver en Booking con tus fechas</A> <A href={b.airbnb}>Ver en Airbnb</A>
                </p>
                <button className="btn" data-foco={d.loc || d.nombre} onClick={() => onFoco(d.loc || d.nombre)}>
                  Armar presupuestos con este destino
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <p className="hint">{(R as { porQue?: string }).porQue || 'Por ahora no hay propuestas.'}</p>
      )}
      {R.reservados.length ? (
        <div className="rc-res">
          <b>Ya reservado en estas fechas</b>
          {(R.reservados as { id: string; nombre: string; localidad: string }[]).map(x => {
            const p = places.find(y => y && y.id === x.id);
            return (
              <button key={x.id} className="rc-r" data-place={x.id} onClick={() => p && abrir(p)}>
                {x.nombre}
                {x.localidad ? <> <small>{x.localidad}</small></> : null}
              </button>
            );
          })}
        </div>
      ) : null}
      {destinos.length ? (
        puede ? (
          <div className="rc-act">
            <button className="btn ghost" id="recAct" disabled={cargando} onClick={() => void refrescar(destinos, { forzar: true })}>
              {cargando ? 'Buscando precios…' : 'Buscar precios en internet'}
            </button>
            <span className="hint" aria-live="polite">
              {msg}
            </span>
            <p className="hint">Busca el precio por noche publicado en la web para estos 3 destinos. No consulta a nadie ni reserva.</p>
          </div>
        ) : (
          <p className="hint">Para ver precios publicados recientes creá tu código en Cuentas; mientras tanto se usan los que guardaste.</p>
        )
      ) : null}
      <p className="hint">
        Son precios publicados que vimos: orientativos, no una cotización. El precio exacto lo ves en el link con tus fechas. Entra solo si entra el
        máximo del rango; tal vez, si entra lo más probable pero no el máximo.
      </p>
    </>
  );
}
