// Cabecera de la v1 (ruta-2027/index.html: <header class="hero">, totales de render() y applyTheme/THEMES).
import { useState, type ReactNode } from 'react';
import { useDatos } from '@/lib/DatosContext';

type Tema = 'auto' | 'light' | 'dark';
const TEMAS: [Tema, string, ReactNode][] = [
  [
    'auto',
    'Automático',
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="8" />
      <path d="M12 4v16" />
      <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
    </svg>,
  ],
  [
    'light',
    'Claro',
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
    </svg>,
  ],
  [
    'dark',
    'Oscuro',
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />
    </svg>,
  ],
];

function temaGuardado(): Tema {
  try {
    const t = localStorage.getItem('ruta2027_theme');
    return t === 'light' || t === 'dark' ? t : 'auto';
  } catch {
    return 'auto';
  }
}
// Como applyTheme de la v1; public/tema.js hace lo mismo antes de pintar.
function aplicarTema(t: Tema) {
  if (t === 'auto') delete document.documentElement.dataset.theme;
  else document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem('ruta2027_theme', t);
  } catch {
    /* sin localStorage */
  }
}

export function Cabecera() {
  const { places, trips } = useDatos();
  const [tema, setTema] = useState(temaGuardado);
  const lugares = places.filter(p => p.tipo !== 'tip');
  const regiones = new Set(lugares.map(p => p.region || 'A confirmar'));
  const [, nombre, icono] = TEMAS.find(x => x[0] === tema) || TEMAS[0];
  function cambiar() {
    const i = TEMAS.findIndex(x => x[0] === tema);
    const t = TEMAS[(i + 1) % 3][0];
    aplicarTema(t);
    setTema(t);
  }
  return (
    <header className="hero">
      <div className="sun" aria-hidden="true" />
      <div className="hero-in">
        <div className="hero-top">
          <h1>
            <span className="shield">27</span>Ruta 2027
          </h1>
          <button
            className="theme"
            id="themeBtn"
            aria-label={`Tema: ${nombre}. Tocá para cambiar`}
            onClick={cambiar}
          >
            {icono}
            <span>{nombre}</span>
          </button>
        </div>
        <p>Tus escapadas guardadas, listas para convertirse en viaje.</p>
        <div className="stats" id="stats">
          <div>
            <b>{lugares.length}</b>lugares
          </div>
          <div>
            <b>{regiones.size}</b>regiones
          </div>
          <div>
            <b>{trips.length}</b>viajes
          </div>
        </div>
      </div>
      <svg className="mts" viewBox="0 0 400 92" preserveAspectRatio="none" aria-hidden="true">
        <path
          className="m1"
          d="M0 70 L30 40 L52 56 L88 18 L118 50 L150 30 L178 52 L214 12 L246 46 L276 28 L306 54 L340 22 L372 48 L400 34 L400 92 L0 92Z"
        />
        <path
          className="sn"
          d="M88 18 L98 30 L92 29 L86 34 L80 27Z M214 12 L225 25 L218 24 L212 30 L205 22Z M340 22 L350 33 L343 32 L338 37 L332 30Z"
        />
        <path
          className="m2"
          d="M0 80 L40 58 L70 72 L110 48 L146 70 L190 50 L228 74 L262 56 L300 76 L344 54 L400 70 L400 92 L0 92Z"
        />
        <path
          className="m3"
          d="M0 92 L0 84 L60 74 L120 86 L180 76 L240 88 L300 78 L360 86 L400 80 L400 92Z"
        />
      </svg>
      <div className="road-strip">
        <div className="lane" aria-hidden="true" />
      </div>
    </header>
  );
}
