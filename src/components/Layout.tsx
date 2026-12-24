import { useEffect, useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Agregar } from './Agregar';
import { Ficha } from './Ficha';
import { EditarLugar } from './FormLugar';
import { Hoja } from './Hoja';
import { FichaViaje } from './viajes/FichaViaje';
import { useDatos } from '@/lib/DatosContext';
import { Cabecera } from './Cabecera';
import { iaDisponible } from '@/lib/ia';
import { SIN_FILTROS, type HojaAbierta, type UI } from '@/lib/ui';

// Mismas secciones, orden e íconos que la barra de la v1 (ruta-2027/index.html, <nav class="tabs">).
const SECCIONES = [
  { ruta: '/planear', nombre: 'Planear', icono: <path d="M4 19h16M7 19V9l5-4 5 4v10M10 19v-5h4v5" /> },
  {
    ruta: '/lugares',
    nombre: 'Lugares',
    icono: (
      <>
        <path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" />
        <circle cx="12" cy="9.5" r="2.5" />
      </>
    ),
  },
  { ruta: '/viajes', nombre: 'Viajes', icono: <path d="M3 17l6-10 4 6 3-4 5 8z" /> },
  {
    ruta: '/tips',
    nombre: 'Tips',
    icono: (
      <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-4 10.5c.8.8 1 1.5 1 2.5h6c0-1 .2-1.7 1-2.5A6 6 0 0 0 12 3z" />
    ),
  },
  {
    ruta: '/cuentas',
    nombre: 'Cuentas',
    icono: (
      <>
        <circle cx="12" cy="8" r="4" />
        <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
      </>
    ),
  },
];

export function Layout() {
  const { pathname } = useLocation();
  const { places } = useDatos();
  const [q, setQ] = useState('');
  const [f, setF] = useState(SIN_FILTROS);
  const [hoja, abrir] = useState<HojaAbierta>(null);
  const [ia, setIa] = useState(false);
  useEffect(() => {
    iaDisponible().then(setIa);
  }, []);
  useEffect(() => abrir(null), [pathname]); // la hoja no sobrevive a un cambio de pantalla (botón atrás)
  const ui = useMemo<UI>(() => ({ q, setQ, f, setF, abrir, ia }), [q, f, ia]);
  const cerrar = () => abrir(null);
  // La ficha muestra el lugar como está ahora (si se editó o borró en otro dispositivo).
  const lugar = hoja && (hoja.tipo === 'ficha' || hoja.tipo === 'editar') ? places.find(p => p.id === hoja.lugar.id) || hoja.lugar : null;
  const conFab = pathname === '/lugares' || pathname === '/tips' || pathname === '/viajes';
  const enViajes = pathname === '/viajes';
  return (
    <>
      <Cabecera />
      <main id="view" data-tab={pathname.slice(1)}>
        <Outlet context={ui} />
      </main>
      {conFab ? (
        <button className="fab" id="fab" onClick={() => abrir(enViajes ? { tipo: 'viaje', viaje: null } : { tipo: 'agregar' })}>
          {enViajes ? 'Nuevo viaje' : 'Agregar'}
        </button>
      ) : null}
      {hoja ? (
        <Hoja onCerrar={cerrar}>
          {hoja.tipo === 'viaje' ? (
            <FichaViaje key={'v' + (hoja.viaje ? hoja.viaje.id : 'nuevo')} viaje={hoja.viaje} ia={ia} onCerrar={cerrar} onAbrir={t => abrir({ tipo: 'viaje', viaje: t })} />
          ) : hoja.tipo === 'agregar' ? (
            <Agregar ia={ia} onCerrar={cerrar} />
          ) : hoja.tipo === 'ficha' && lugar ? (
            <Ficha key={'f' + lugar.id} p={lugar} onCerrar={cerrar} onEditar={() => abrir({ tipo: 'editar', lugar })} />
          ) : lugar ? (
            <EditarLugar key={'e' + lugar.id} p={lugar} onCerrar={cerrar} />
          ) : null}
        </Hoja>
      ) : null}
      <nav className="tabs" aria-label="Secciones">
        {SECCIONES.map(s => (
          <NavLink key={s.ruta} to={s.ruta}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              {s.icono}
            </svg>
            <span>{s.nombre}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
