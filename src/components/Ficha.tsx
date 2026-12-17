import { useMemo, useState, type MouseEvent } from 'react';
import { useDatos } from '@/lib/DatosContext';
import { consultaAnotar, consultasLeer, fichaDatos, hoyISO, planGuardado, type Item } from '@/lib/lugares';
import type { Doc } from '@/lib/respaldo';

const coords = (p: Doc) => {
  const v = [Number(p.lat), Number(p.lng)];
  return p.lat != null && p.lng != null && v.every(isFinite) && !(v[0] === 0 && v[1] === 0) && Math.abs(v[0]) <= 90 && Math.abs(v[1]) <= 180
    ? v
    : undefined;
};

// openFicha de la v1: acciones reales; WhatsApp, mail y Gmail anotan la consulta (clic, ctrl+clic, teclado y botón del medio).
export function Ficha({ p, onCerrar, onEditar }: { p: Doc; onCerrar: () => void; onEditar: () => void }) {
  const { avisoDeError } = useDatos();
  // Como la v1, las consultas se leen al abrir (o si el lugar cambió); tocar WhatsApp no saca el botón en el momento.
  const f = useMemo(
    () => fichaDatos(p, planGuardado(localStorage), { cs: consultasLeer(localStorage), hoy: hoyISO(), ll: coords(p) }),
    [p]
  );
  const [aviso, setAviso] = useState('');
  const [copiado, setCopiado] = useState('');

  const anotar = (canal: string) => (e: MouseEvent) => {
    if (e.button === 2) return;
    const av = consultaAnotar(localStorage, p, canal, hoyISO(), avisoDeError);
    if (av && !aviso) setAviso(av);
  };
  async function copiar(t: string) {
    let ok = false;
    try {
      await navigator.clipboard.writeText(t);
      ok = true;
    } catch {
      try {
        const x = document.createElement('textarea');
        x.value = t;
        document.body.appendChild(x);
        x.select();
        ok = document.execCommand('copy');
        x.remove();
      } catch {
        /* queda «No se pudo copiar» */
      }
    }
    setCopiado(ok ? 'Mensaje copiado' : 'No se pudo copiar');
  }

  const item = (i: Item, k: number) => {
    if (i.t === 'aviso')
      return (
        <p key={k} className="hint">
          {i.txt}
        </p>
      );
    if (i.t === 'copiar')
      return (
        <button key={k} className="btn" data-acc="copiar" onClick={() => copiar(i.txt)}>
          {copiado || 'Copiar mensaje'}
        </button>
      );
    const consulta = i.acc === 'wa' || i.acc === 'mail' || i.acc === 'gmail';
    return (
      <a
        key={k}
        className={'btn' + (i.primary ? ' primary' : '')}
        data-acc={i.acc}
        href={i.href}
        {...(i.acc === 'mail' ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
        {...(consulta ? { onClick: anotar(i.acc), onAuxClick: anotar(i.acc) } : {})}
      >
        {i.txt}
      </a>
    );
  };

  return (
    <>
      <h2>{f.titulo}</h2>
      <p className="hint">{f.sub}</p>
      <div className="acc">
        {f.ver.map(item)}
        {f.reservar.length ? (
          <>
            <h3 className="acc-h">Reservar</h3>
            {f.reservar.map(item)}
          </>
        ) : null}
        {f.consultar.length ? (
          <>
            <h3 className="acc-h">Consultar disponibilidad</h3>
            {f.consultar.map(item)}
          </>
        ) : null}
        {aviso ? (
          <p id="fAviso" className="hint" role="alert">
            {aviso}
          </p>
        ) : null}
      </div>
      <div className="actions">
        <button className="btn" id="fichaCerrar" onClick={onCerrar}>
          Cerrar
        </button>
        <button className="btn" id="fichaEditar" onClick={onEditar}>
          Editar
        </button>
      </div>
    </>
  );
}
