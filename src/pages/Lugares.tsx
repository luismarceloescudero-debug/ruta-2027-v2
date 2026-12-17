// Pantallas Lugares y Tips: viewLugares, viewTips, askHTML/askGo y data-acct de ruta-2027/index.html (c960582).
import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { FilaLugar } from '@/components/FilaLugar';
import { topeDiario, type ErrorApi } from '@/lib/api';
import { useDatos } from '@/lib/DatosContext';
import { iaJson } from '@/lib/ia';
import { agrupar, ESTADOS, filtrar, filtrarTips, msgIA, promptPregunta, REGIONES, TIPOS } from '@/lib/lugares';
import type { Doc } from '@/lib/respaldo';
import { SIN_FILTROS, useUI } from '@/lib/ui';

// «Ver lugares» de Cuentas (/lugares?cuenta=x): busca la cuenta y va a Tips si solo tiene tips, como data-acct.
function useCuenta(destino: 'lugares' | 'tips') {
  const [sp, setSp] = useSearchParams();
  const { places, modo } = useDatos();
  const { setQ, setF } = useUI();
  const nav = useNavigate();
  const cuenta = sp.get('cuenta');
  useEffect(() => {
    if (!cuenta || (modo === 'cargando' && !places.length)) return;
    setQ(cuenta);
    setF(SIN_FILTROS);
    const conLugares = places.some(p => p.cuenta === cuenta && p.tipo !== 'tip');
    if (destino === 'lugares' && !conLugares && places.length) nav('/tips', { replace: true });
    else setSp({}, { replace: true });
    window.scrollTo(0, 0);
  }, [cuenta, places, modo, destino, setQ, setF, nav, setSp]);
}

function Preguntar({ abrir }: { abrir: (p: Doc) => void }) {
  const { places } = useDatos();
  const { ia } = useUI();
  const [q, setQ] = useState('');
  const [res, setRes] = useState<{ respuesta: string; ids: string[] } | null>(null);
  const [cargando, setCargando] = useState(false);
  const [err, setErr] = useState('');
  const limpiar = () => {
    setQ('');
    setRes(null);
    setErr('');
  };
  async function ir() {
    if (!q.trim() || cargando || !ia) return;
    setCargando(true);
    setErr('');
    try {
      const r = (await iaJson(promptPregunta(q, places))) as { respuesta?: string; ids?: unknown } | null;
      setRes({
        // lo que manda la IA no se usa sin mirar: texto como texto e ids que existen, sin repetir
        respuesta: (r && typeof r.respuesta === 'string' && r.respuesta) || 'No encontré nada sobre eso en tus guardados.',
        ids: [...new Set(r && Array.isArray(r.ids) ? (r.ids as unknown[]) : [])]
          .filter((id): id is string => typeof id === 'string' && places.some(p => p.id === id))
          .slice(0, 25),
      });
    } catch (e) {
      setErr(msgIA((e as ErrorApi)?.code, 'consultar', 'No pude responder. Probá con otra pregunta.', topeDiario()));
    }
    setCargando(false);
  }
  const filas = (res?.ids || []).map(id => places.find(p => p.id === id)).filter(Boolean) as Doc[];
  return (
    <div className="ask">
      <label htmlFor="askq">Preguntale a tus guardados</label>
      <div className="askrow">
        <input
          className="field"
          id="askq"
          value={q}
          onChange={e => setQ(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && ir()}
          placeholder="Ej: ¿qué guardé en Para viajar sobre lagos en Neuquén?"
        />
        {q || res ? (
          <button className="btn" id="askx" aria-label="Limpiar consulta" onClick={limpiar}>
            ✕
          </button>
        ) : null}
        <button className="btn primary" id="askgo" disabled={!ia || cargando} onClick={ir}>
          {cargando ? '…' : 'Preguntar'}
        </button>
      </div>
      {!ia ? <p className="hint">Requiere tu código con la IA activada (Cuentas).</p> : null}
      {err ? <p className="hint">{err}</p> : null}
      {res ? (
        <>
          <p className="answer">{res.respuesta}</p>
          {filas.map(p => (
            <FilaLugar key={p.id} p={p} onAbrir={abrir} />
          ))}
          <p className="hint">
            <button className="btn" id="askclear" style={{ minHeight: 34, padding: '4px 12px' }} onClick={limpiar}>
              Cerrar respuesta
            </button>
          </p>
        </>
      ) : null}
    </div>
  );
}

const Buscar = ({ ph }: { ph: string }) => {
  const { q, setQ } = useUI();
  return <input id="q" type="search" placeholder={ph} value={q} aria-label="Buscar" onChange={e => setQ(e.target.value)} />;
};

// El aviso de datos (#notice de la v1: modo local, errores al guardar), como en Cuentas.
const Aviso = () => {
  const { aviso } = useDatos();
  return aviso ? <div className="notice">{aviso}</div> : null;
};

// Un título por pantalla, como Cuentas (la v1 lo tiene en la cabecera).
export function Lugares() {
  return (
    <>
      <h1>Lugares</h1>
      <Aviso />
      <ListaLugares />
    </>
  );
}

function ListaLugares() {
  useCuenta('lugares');
  const { places } = useDatos();
  const { q, setQ, f, setF, abrir } = useUI();
  const ficha = (p: Doc) => abrir({ tipo: 'ficha', lugar: p });
  const opt = (o: [string, string][], all: string) => [
    <option key="" value="">
      {all}
    </option>,
    ...o.map(([v, t]) => (
      <option key={v} value={v}>
        {t}
      </option>
    )),
  ];
  const filtro = (id: string, k: keyof typeof f, label: string, o: [string, string][]) => (
    <select id={id} aria-label={label} value={f[k]} onChange={e => setF({ ...f, [k]: e.target.value })}>
      {opt(o, label)}
    </select>
  );
  const tools = (
    <div className="toolbar">
      <Buscar ph="Buscar lugar, pueblo o provincia" />
      <div className="filters">
        {filtro('fRegion', 'region', 'Región', REGIONES.map(r => [r, r]))}
        {filtro('fTipo', 'tipo', 'Tipo', Object.entries(TIPOS).filter(([k]) => k !== 'tip'))}
        {filtro('fEstado', 'estado', 'Estado', Object.entries(ESTADOS))}
      </div>
      {q || f.region || f.tipo || f.estado ? (
        <div>
          <button
            className="clearf"
            id="clearF"
            onClick={() => {
              setQ('');
              setF(SIN_FILTROS);
            }}
          >
            Limpiar búsqueda y filtros
          </button>
        </div>
      ) : null}
    </div>
  );
  const all = places.filter(p => p.tipo !== 'tip');
  if (!all.length)
    return (
      <>
        {tools}
        <div className="empty">
          <strong>Tu ruta está vacía</strong>Tocá Agregar y subí una captura de tus guardados de Instagram: Claude saca los
          lugares por vos.
        </div>
      </>
    );
  const list = filtrar(all, q, f);
  return (
    <>
      <Preguntar abrir={ficha} />
      {tools}
      {!list.length ? (
        <div className="empty">
          <strong>Nada con esos filtros</strong>Probá con otra región o borrá la búsqueda.
        </div>
      ) : (
        agrupar(list).map(([r, ps]) => (
          <section key={r}>
            <div className="region">
              <h2>{r}</h2>
              <span>{ps.length}</span>
            </div>
            {ps.map(p => (
              <FilaLugar key={p.id} p={p} onAbrir={ficha} />
            ))}
          </section>
        ))
      )}
    </>
  );
}

export function Tips() {
  return (
    <>
      <h1>Tips</h1>
      <Aviso />
      <ListaTips />
    </>
  );
}

function ListaTips() {
  useCuenta('tips');
  const { places } = useDatos();
  const { q, abrir } = useUI();
  const all = places.filter(p => p.tipo === 'tip');
  if (!all.length)
    return (
      <div className="empty">
        <strong>Sin tips todavía</strong>Los reels de vuelos baratos, millas y trucos de viaje caen acá.
      </div>
    );
  const tips = filtrarTips(all, q);
  return (
    <>
      <div className="toolbar">
        <Buscar ph="Buscar tip o cuenta" />
      </div>
      <div className="region">
        <h2>Tips para viajar</h2>
        <span>{tips.length}</span>
      </div>
      {tips.map(p => (
        <FilaLugar key={p.id} p={p} onAbrir={x => abrir({ tipo: 'ficha', lugar: x })} />
      ))}
    </>
  );
}
