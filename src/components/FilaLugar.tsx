import type { CSSProperties } from 'react';
import { COLOR, de, ESTADOS, reelEtq, reelUrl, TIPOS } from '@/lib/lugares';
import type { Doc } from '@/lib/respaldo';

// rowHTML de la v1: el «Ver reel» va fuera del <button> (nunca un <a> dentro de un botón).
export function FilaLugar({ p, onAbrir }: { p: Doc; onAbrir: (p: Doc) => void }) {
  const rl = reelUrl(p);
  const where = [p.localidad, p.provincia].filter(Boolean).join(', ');
  const est = de(ESTADOS, p.estado) ? (p.estado as string) : 'quiero';
  const tipo = String(p.tipo ?? '');
  return (
    <div className="rowbox">
      <button
        className="row"
        data-place={p.id}
        style={{ '--c': de(COLOR, tipo) || 'var(--tip)' } as CSSProperties}
        onClick={() => onAbrir(p)}
      >
        <span className="bar" aria-hidden="true"></span>
        <span>
          <span className="name">{String(p.nombre ?? '')}</span>
          <span className="meta" style={{ display: 'block' }}>
            <span className={'tag t-' + tipo}>{de(TIPOS, tipo) || 'Otro'}</span> {where}
            {p.cuenta ? `${where ? ', ' : ''}@${p.cuenta}` : ''}
          </span>
          {p.confirmar ? (
            <span className="check" style={{ display: 'block' }}>
              Ubicación a confirmar
            </span>
          ) : null}
        </span>
        <span className="right">
          <span className={'pill ' + est}>{ESTADOS[est]}</span>
          {p.precio ? (
            <>
              <br />
              {String(p.precio)}
            </>
          ) : null}
        </span>
      </button>
      {rl ? (
        <a className="rowreel" href={rl} target="_blank" rel="noopener noreferrer">
          {reelEtq(rl)}
        </a>
      ) : null}
    </div>
  );
}
