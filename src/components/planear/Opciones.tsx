// Las 3 opciones con la IA: armar, genLevel, runLevel, soltar, descartar, opsHTML, alojHTML y saveProp de
// ruta-2027/index.html (c960582). El mapa, la ruta por caminos, los servicios, reseñas y reels van en la fase 7.
import { useRef, useState, type Dispatch, type SetStateAction } from 'react';
import { useNavigate } from 'react-router-dom';
import { topeDiario, type ErrorApi } from '@/lib/api';
import { useDatos } from '@/lib/DatosContext';
import { iaJson } from '@/lib/ia';
import { busquedaAloj, hoyISO, msgIA, newId } from '@/lib/lugares';
import { lugarQ, nights, norm, totFilas } from '@/lib/nucleo/nucleo.js';
import { baseList, evaluar, type GeoMap } from '@/lib/planear/evaluar';
import {
  baseLoc,
  baseProv,
  cleanOp,
  coordsAloj,
  entraOp,
  exportarOpciones,
  fechasAloj,
  levelPrompt,
  motivoRehacer,
  NIVELES,
  opAViaje,
  opcionesAfectadas,
  rankPrompt,
  type Op,
} from '@/lib/planear/opciones';
import { exclLabel, money, shortDate, type PlanCompleto } from '@/lib/planear/plan';
import type { Doc } from '@/lib/respaldo';
import { safeUrl } from '@/lib/seguridad';
import { FilaLugar } from '@/components/FilaLugar';
import { Ruta, Servicios } from '@/components/viajes/Ruta';
import { sanearDetalle } from '@/lib/nucleo/nucleo.js';
import { promptServicios } from '@/lib/viajes/viajes';
import { rutas } from '@/lib/viajes/rutasApp';

type Ops = (Op | null)[];
const gmSearch = (q: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q || '')}`;
const llTxt = (p: number[]) => (+p[0]).toFixed(5) + ',' + (+p[1]).toFixed(5);
const con = <T,>(a: T[] | undefined | null, i: number, v: T, def: T) => {
  const x = [...(a || [def, def, def])];
  x[i] = v;
  return x;
};

// armar / genLevel / runLevel / soltar / descartar. Todo cambio pasa por `cambiar`, que lee el plan más nuevo (las 3 corren a la vez).
export function useArmar(
  P: PlanCompleto,
  setP: Dispatch<SetStateAction<PlanCompleto>>,
  places: Doc[],
  geo: GeoMap
) {
  const ref = useRef(P);
  ref.current = P;
  const topeIA = useRef(false);
  // «Limpiar todo» o un armado nuevo cambian la época: lo que vuelve de la IA de antes se ignora
  const epoca = useRef(0);
  const cambiar = (f: (p: PlanCompleto) => Partial<PlanCompleto>) => {
    const n = { ...ref.current, ...f(ref.current) };
    ref.current = n;
    setP(n);
  };
  const prompt = (i: number) =>
    levelPrompt(i, ref.current, places, geo, rankPrompt(evaluar(ref.current, places, geo, null)));

  async function runLevel(i: number, pr0: string) {
    const mi = epoca.current;
    cambiar(p => ({ lv: con(p.lv, i, true, false), lvErr: con(p.lvErr as string[], i, '', '') }));
    let pr = pr0;
    let previa: Op | null = null; // primera propuesta válida pero a rehacer: si la 2.ª falla, queda esta
    for (let intento = 0; intento < 2; intento++) {
      try {
        const r = (await iaJson(pr, { reintentos: intento === 0 ? 1 : 0 })) as Record<
          string,
          unknown
        > | null;
        if (mi !== epoca.current) return;
        if (!r || typeof r !== 'object' || !r.titulo) throw { code: 'invalid_json' };
        const o = cleanOp(r, i, places);
        const mot = motivoRehacer(o, i, ref.current);
        if (mot && intento === 0 && !topeIA.current) {
          previa = o;
          pr = pr0 + mot;
          continue;
        }
        o._t = Date.now();
        cambiar(p => ({ ops: con(p.ops as Ops, i, o, null) }));
        break;
      } catch (e) {
        if (mi !== epoca.current) return;
        const c = (e as ErrorApi)?.code;
        if (c === 'tope_diario') topeIA.current = true;
        const m = msgIA(c, 'armar presupuestos', 'No salió esta opción.', topeDiario());
        cambiar(p => {
          const x: Partial<PlanCompleto> = { lvErr: con(p.lvErr as string[], i, m, '') };
          if (previa) {
            previa._t = Date.now();
            x.ops = con(p.ops as Ops, i, previa, null);
            x.err = m + ' Quedó la primera propuesta, sin ajustar.';
          } else if (p.ops && p.ops[i]) x.err = m + ' Queda la opción anterior.';
          return x;
        });
        break;
      }
    }
    cambiar(p => ({ lv: con(p.lv, i, false, false) }));
  }
  async function genLevel(i: number, foco: boolean) {
    if (ref.current.lv && ref.current.lv[i]) return;
    topeIA.current = false;
    cambiar(p => ({ ops: p.ops || [null, null, null], ...(foco ? { nivel: i } : {}) }));
    await runLevel(i, prompt(i));
  }
  async function armar() {
    const p = ref.current;
    if ((p.lv || []).some(Boolean)) return;
    if (!p.monto) return cambiar(() => ({ err: 'Poné cuánto querés gastar.' }));
    if (!p.desde || !p.hasta)
      return cambiar(() => ({
        err: 'Elegí las fechas: un finde largo o dos días del calendario.',
      }));
    if (places.length && !baseList(places, p, geo).length)
      return cambiar(() => ({
        err: 'Con esos filtros y zonas descartadas no quedan lugares. Volvé a incluir alguna zona.',
      }));
    topeIA.current = false;
    epoca.current++;
    const prompts = [0, 1, 2].map(prompt);
    cambiar(() => ({ err: '', ops: [null, null, null], nivel: 0 }));
    setTimeout(
      () => document.querySelector('.cmp')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' }),
      60
    );
    await Promise.all(prompts.map((pr, i) => runLevel(i, pr)));
  }
  function soltar(i: number) {
    const o = ref.current.ops && (ref.current.ops[i] as Op | null);
    if (!o) return;
    cambiar(p => {
      const av = (Array.isArray(p.avoid) ? p.avoid : [[], [], []]) as string[][];
      return {
        avoid: con(av, i, [...new Set([...(av[i] || []), String(o.destino || '')])], []),
      } as Partial<PlanCompleto>;
    });
    void genLevel(i, true);
  }
  function descartar(z: string) {
    cambiar(p => ({
      excl: [...new Set([...(p.excl || []), z])],
      ...(p.destino === 'p:' + z.slice(2) ? { destino: '' } : {}),
    }));
    opcionesAfectadas(z, ref.current, places).forEach(
      i => void genLevel(i, i === ref.current.nivel)
    );
  }
  const cancelar = () => {
    epoca.current++;
  };
  return { armar, genLevel, soltar, descartar, cambiar, cancelar };
}

export function Alojamientos({
  o,
  n,
  P,
  places,
  geo,
}: {
  o: Op;
  n: number;
  P: { personas?: number | string; desde: string; moneda: string; nivel?: number };
  places: Doc[];
  geo: GeoMap;
}) {
  const [copiado, setCopiado] = useState('');
  const A = o.alojamientos || [];
  if (!A.length) return null;
  const tot = A.reduce((s, a) => s + (+(a.noches as number) || 0), 0);
  const pers = Math.max(1, +(P.personas as number) || 2);
  const FA = fechasAloj(A, P.desde);
  const copiar = async (u: string) => {
    try {
      await navigator.clipboard.writeText(u);
      setCopiado(u);
    } catch {
      setCopiado('');
    }
  };
  return (
    <>
      <label>Dónde dormir</label>
      {A.map((a, ai) => {
        const saved = a.id ? places.find(p => p.id === a.id) : undefined;
        const loc = a.localidad || '';
        const lq = lugarQ(loc);
        const { ci, co } = FA[ai];
        const c = coordsAloj(a, places, geo);
        const bs = busquedaAloj({
          loc,
          ll: c,
          ci,
          co,
          pers,
          precio: +(a.precio_noche as number) || 0,
          moneda: o.moneda || P.moneda,
          nivel: P.nivel || 0,
        });
        const nombre = saved ? String(saved.nombre || '') : a.id ? a.nombre || '' : '';
        const reel = saved ? safeUrl(saved.link) : '';
        return (
          <div key={ai} className="aloj">
            <div className="aloj-h">
              <span className="rol">{a.rol || ''}</span>
              <b>{saved ? String(saved.nombre || '') : a.nombre || 'Alojamiento'}</b>
              <span className="meta">
                {loc}, {+(a.noches as number) || 0}{' '}
                {+(a.noches as number) === 1 ? 'noche' : 'noches'}
                {ci ? `, del ${shortDate(ci)} al ${shortDate(co)}` : ''}
                {+(a.precio_noche as number)
                  ? `, aprox. ${money(a.precio_noche, o.moneda || P.moneda)} la noche`
                  : ''}
              </span>
            </div>
            <div className="links">
              {reel ? (
                <a href={reel} target="_blank" rel="noopener noreferrer">
                  Tu reel guardado
                </a>
              ) : null}
              <a
                href={
                  c ? gmSearch(llTxt(c)) : gmSearch((nombre ? nombre + ' ' : 'alojamiento ') + lq)
                }
                target="_blank"
                rel="noopener noreferrer"
              >
                Ver en Google Maps
              </a>
              {saved ? null : (
                <>
                  <a href={safeUrl(bs.booking)} target="_blank" rel="noopener noreferrer">
                    Buscar en Booking
                  </a>
                  <a href={safeUrl(bs.airbnb)} target="_blank" rel="noopener noreferrer">
                    Buscar en Airbnb
                  </a>
                  <button type="button" className="clearf" onClick={() => void copiar(bs.booking)}>
                    {copiado === bs.booking ? 'Copiado' : 'Copiar enlace de Booking'}
                  </button>
                  <button type="button" className="clearf" onClick={() => void copiar(bs.airbnb)}>
                    {copiado === bs.airbnb ? 'Copiado' : 'Copiar enlace de Airbnb'}
                  </button>
                </>
              )}
            </div>
            {saved ? null : <p className="meta">Filtros ya aplicados: {bs.filtros}.</p>}
          </div>
        );
      })}
      {tot !== n ? (
        <p className="check">
          Ojo: las noches suman {tot} y el viaje tiene {n}. Revisalo antes de reservar.
        </p>
      ) : null}
      <p className="hint">
        Las búsquedas salen con los filtros de este presupuesto. Una página web no puede abrir el
        incógnito por sí sola: en la computadora, clic derecho en el enlace y «Abrir en ventana de
        incógnito»; en el celular, mantené apretado el enlace y elegí «Abrir en pestaña de
        incógnito», o tocá «Copiar enlace» y pegalo en una pestaña de incógnito.
      </p>
    </>
  );
}

export function Opciones({
  P,
  set,
  places,
  geo,
  A,
  abrir,
}: {
  P: PlanCompleto;
  set: (x: Partial<PlanCompleto>) => void;
  places: Doc[];
  geo: GeoMap;
  A: ReturnType<typeof useArmar>;
  abrir: (p: Doc) => void;
}) {
  const { guardar } = useDatos();
  const nav = useNavigate();
  const [saliendo, setSaliendo] = useState(-1);
  const [expSt, setExpSt] = useState('');
  const ops = (P.ops || []) as Ops;
  const n = nights(P.desde, P.hasta) || 1;
  const lv = P.lv || [];
  const now = Date.now();
  const nv = +P.nivel || 0;
  // elegirRuta de la v1: la ruta elegida reescribe la opción en el lugar y se guarda el plan
  const elegirRuta = (dir: string, id: string, pasos: { sal: string; ent: string } | null) => {
    const o = ops[nv];
    if (o) void rutas.elegirRuta(o, P, dir, id, pasos, () => A.cambiar(p => ({ ops: [...((p.ops as Ops) || [])] })));
  };
  // detalle() de la v1: estaciones, paradores y gomerías del camino, según la IA
  const verServicios = async (i: number) => {
    const o = ops[i];
    if (!o || P.detLoading) return;
    A.cambiar(() => ({ detLoading: true, err: '' }));
    try {
      const d = await iaJson(promptServicios(o, String(P.transporte), places));
      o.detalle = sanearDetalle(d) || { puntos: [], servicios: [], consejos: '' };
      A.cambiar(p => ({ detLoading: false, ops: [...((p.ops as Ops) || [])] }));
    } catch (e) {
      const c = (e as ErrorApi)?.code;
      A.cambiar(() => ({ detLoading: false, err: msgIA(c, 'ver servicios', 'No pude traer los servicios en ruta. Probá de nuevo.', topeDiario()) }));
    }
  };
  const cmp = (
    <div className="cmp" role="tablist" aria-label="Tres presupuestos">
      {[0, 1, 2].map(i => {
        const o = ops[i];
        const on = i === nv;
        if (!o)
          return (
            <div
              key={i}
              className={`cmpcard t${i}${on ? ' on' : ''}${lv[i] ? ' loading' : ''}`}
              data-card={i}
            >
              <button
                role="tab"
                className="cmpsel"
                data-nivel={i}
                aria-selected={on}
                onClick={() => set({ nivel: i })}
              >
                <span className="lvl">{NIVELES[i][0]}</span>
                {lv[i] ? (
                  <>
                    <span className="sk w80"></span>
                    <span className="sk w60"></span>
                    <span className="sk w70"></span>
                  </>
                ) : (
                  <span>Sin opción</span>
                )}
              </button>
            </div>
          );
        const ok = entraOp(o, P);
        return (
          <div
            key={i}
            className={`cmpcard t${i}${on ? ' on' : ''}${now - (o._t || 0) < 800 ? ' enter' : ''}${saliendo === i ? ' leaving' : ''}`}
            data-card={i}
          >
            <button
              role="tab"
              className="cmpsel"
              data-nivel={i}
              aria-selected={on}
              onClick={() => set({ nivel: i })}
            >
              <span className="lvl">{NIVELES[i][0]}</span>
              <b>{money(totFilas(o.costos, +o.total || 0), o.moneda || P.moneda)}</b>
              <span>{baseLoc(o) || (o.destino || '').split(',')[0]}</span>
              <span>{(o.lugares || []).length} de tus lugares</span>
              <span className={'badge ' + (ok ? 'ok' : 'no')}>{ok ? 'Entra' : 'Se pasa'}</span>
            </button>
            <button
              className="cmpx"
              data-drop={i}
              aria-label={`Descartar ${NIVELES[i][0].toLowerCase()} y buscar otra`}
              onClick={() => {
                const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
                setSaliendo(i);
                setTimeout(
                  () => {
                    setSaliendo(-1);
                    A.soltar(i);
                  },
                  quieto ? 0 : 260
                );
              }}
            >
              ✕
            </button>
          </div>
        );
      })}
    </div>
  );
  const o = ops[nv];
  if (!o)
    return (
      <>
        {cmp}
        <section className={'card result t' + nv}>
          {lv[nv] ? (
            <p>
              <span className="spin" aria-hidden="true"></span> Armando la opción{' '}
              {NIVELES[nv][0].toLowerCase()}…
            </p>
          ) : (
            <>
              <p>{(P.lvErr && (P.lvErr[nv] as string)) || 'No salió esta opción.'}</p>
              <button className="btn" data-regen={nv} onClick={() => void A.genLevel(nv, true)}>
                Intentar de nuevo
              </button>
            </>
          )}
        </section>
      </>
    );
  const cur = o.moneda || P.moneda;
  const ps = (o.lugares || []).map(id => places.find(p => p.id === id)).filter(Boolean) as Doc[];
  const tot = totFilas(o.costos, +o.total || 0);
  const sobra = Number(P.monto) - tot;
  const bl = baseLoc(o);
  const bp =
    baseProv(o) ||
    String(ps.find(p => norm(p.localidad).includes(norm(bl)))?.provincia || '');
  const zonas = [bl ? 'l:' + bl : '', bp ? 'p:' + bp : ''].filter(
    z => z && !(P.excl || []).includes(z)
  );
  const exportar = () => exportarOpciones(P, places, null, new Date().toISOString());
  async function guardarViaje() {
    const t = opAViaje(P, newId('t'), Date.now(), hoyISO());
    if (!t) return;
    try {
      await guardar(t);
      nav('/viajes');
      window.scrollTo(0, 0);
    } catch {
      set({ err: 'No se pudo guardar el viaje. Probá de nuevo.' });
    }
  }
  return (
    <>
      {cmp}
      <section className={`card result t${nv}${now - (o._t || 0) < 800 ? ' enter' : ''}`}>
        <p className="sub" style={{ margin: 0 }}>
          {NIVELES[nv][1]}
        </p>
        <h2>{o.titulo || 'Tu escapada'}</h2>
        <p className="sub">
          {o.destino || ''}
          {o.fechas ? ', ' + o.fechas : ''}
        </p>
        {o.notaRuta ? <p className="check">{o.notaRuta}</p> : null}
        <p>{o.resumen || ''}</p>
        <table className="costs">
          <tbody>
            {(o.costos || []).map((c, k) =>
              c.ajuste ? (
                <tr key={k} className="adj">
                  <td>
                    {c.concepto}
                    <span className="meta"> · por la ruta elegida</span>
                  </td>
                  <td>
                    {c.monto < 0 ? '−' : ''}
                    {money(Math.abs(c.monto), cur)}
                  </td>
                </tr>
              ) : (
                <tr key={k}>
                  <td>{String(c.concepto ?? '')}</td>
                  <td>{money(c.monto, cur)}</td>
                </tr>
              )
            )}
            <tr className="tot">
              <td>Total estimado</td>
              <td>{money(tot, cur)}</td>
            </tr>
          </tbody>
        </table>
        <div className="kpis">
          <div>
            <b>{money(tot / (+P.personas || 1), cur)}</b>por persona
          </div>
          <div>
            <b>{money(tot / n, cur)}</b>por noche
          </div>
          <div>
            <b>{money(Math.abs(sobra), cur)}</b>
            {sobra >= 0 ? 'te sobran' : 'te faltan'}
          </div>
        </div>
        <p className="hint">Costos estimados por Claude: confirmalos antes de reservar.</p>
        <Alojamientos o={o} n={n} P={P} places={places} geo={geo} />
        <Ruta o={o} desde={P.desde} hasta={P.hasta} transporte={String(P.transporte)} horas={+(P.horas as number) || 7} elegir places={places} geo={geo} moneda={cur} onElegir={elegirRuta} />
        {o.ruta && o.ruta.ida && o.ruta.ida.length ? (
          o.detalle ? (
            <Servicios d={o.detalle} />
          ) : (
            <button className="btn" disabled={!!P.detLoading} style={{ width: '100%', marginTop: 8 }} onClick={() => void verServicios(nv)}>
              {P.detLoading ? 'Buscando servicios en ruta…' : 'Ver estaciones, paradores y gomerías en la ruta'}
            </button>
          )
        ) : null}
        {ps.length ? (
          <>
            <div className="region">
              <h2>De tus guardados</h2>
              <span>{ps.length}</span>
            </div>
            {ps.map(p => (
              <FilaLugar key={p.id} p={p} onAbrir={abrir} />
            ))}
          </>
        ) : null}
        {o.itinerario ? (
          <>
            <label>Itinerario</label>
            <div className="itin">{String(o.itinerario)}</div>
          </>
        ) : null}
        {(o.reservas || []).length ? (
          <>
            <label>Para reservar</label>
            <ul className="todo">
              {o.reservas.map((r, k) => (
                <li key={k}>{String(r)}</li>
              ))}
            </ul>
          </>
        ) : null}
        {o.ahorro ? (
          <p className="hint">
            <b>Para ahorrar:</b> {String(o.ahorro)}
          </p>
        ) : null}
        {zonas.length ? (
          <div className="discard">
            <span className="meta">
              ¿No te gusta esta zona? Descartala y busco otra, sin dejar afuera el resto de la
              región:
            </span>
            <div>
              {zonas.map(z => (
                <button key={z} className="xchip" data-excl={z} onClick={() => A.descartar(z)}>
                  Descartar {exclLabel(z)}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        <div className="actions">
          <button className="btn" data-regen={nv} onClick={() => void A.genLevel(nv, true)}>
            {['Otra opción económica', 'Otra opción equilibrada', 'Otra opción de confort'][nv]}
          </button>
          <button className="btn primary" id="saveProp" onClick={() => void guardarViaje()}>
            Guardar como viaje
          </button>
        </div>
        <div className="exp">
          <span className="meta">Para analizar con otra IA o auditar:</span>
          <button
            className="btn ghost"
            id="expCopy"
            onClick={async () => {
              const x = exportar();
              if (!x) return;
              try {
                await navigator.clipboard.writeText(x.md);
                setExpSt('Copiado. Pegalo en otra IA.');
              } catch {
                setExpSt('Este navegador no dejó copiar. Usá Descargar archivo.');
              }
            }}
          >
            Copiar las 3 opciones
          </button>
          <button
            className="btn ghost"
            id="expJson"
            onClick={() => {
              const x = exportar();
              if (!x) return;
              const a = document.createElement('a');
              a.href = URL.createObjectURL(
                new Blob([JSON.stringify(x.json, null, 1)], { type: 'application/json' })
              );
              a.download = 'ruta2027-presupuestos-' + x.json.fecha.slice(0, 10) + '.json';
              document.body.appendChild(a);
              a.click();
              a.remove();
              setExpSt('Archivo descargado.');
            }}
          >
            Descargar archivo
          </button>
          <span className="meta" id="expSt" aria-live="polite">
            {expSt}
          </span>
        </div>
      </section>
    </>
  );
}
