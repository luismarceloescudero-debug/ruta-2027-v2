// viewViajes de ruta-2027/index.html (c960582): una tarjeta por viaje; tocarla abre su ficha.
import { useDatos } from '@/lib/DatosContext';
import { useUI } from '@/lib/ui';
import { tarjetaViaje } from '@/lib/viajes/viajes';

// Un título por pantalla, como Lugares y Cuentas (la v1 lo tiene en la cabecera).
export function Viajes() {
  const { trips, aviso } = useDatos();
  const { abrir } = useUI();
  return (
    <>
      <h1>Viajes</h1>
      {aviso ? <div className="notice">{aviso}</div> : null}
      {!trips.length ? (
        <div className="empty">
          <strong>Ningún viaje armado</strong>Creá un viaje con fechas y región, elegí lugares de tu
          lista y la IA te propone el itinerario.
        </div>
      ) : null}
      {trips.map(t => {
        const c = tarjetaViaje(t);
        return (
          <button
            key={t.id}
            className="trip"
            data-trip={t.id}
            onClick={() => abrir({ tipo: 'viaje', viaje: t })}
          >
            <h3>{c.nombre}</h3>
            {c.precio ? (
              <>
                <span className={'badge ' + (c.precio.baja ? 'baja' : 'sube')}>
                  {c.precio.txt}
                </span>{' '}
              </>
            ) : null}
            {c.avisos ? <span className="badge no">{c.avisos}</span> : null}
            <div className="meta">{c.linea1}</div>
            <div className="meta">{c.linea2}</div>
            {c.reservas ? <div className="meta">{c.reservas}</div> : null}
          </button>
        );
      })}
    </>
  );
}
