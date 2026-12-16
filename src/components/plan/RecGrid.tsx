'use client';

import { usePlan } from '@/lib/store/usePlan';
import { usePlaces } from '@/lib/store/usePlaces';
import { MapPin, Star } from 'lucide-react';

export function RecGrid() {
  const {
    desde,
    hasta,
    monto,
    moneda,
    nivel,
    personas,
    transporte,
    horas,
    salida,
    paises,
    zonas,
    excl,
  } = usePlan();
  const places = usePlaces(s =>
    s.places.filter(p => p.tipo !== 'tip' && !excl.includes(p.localidad))
  );

  if (!desde || !hasta) return null;

  // TODO: conectar con lógica de recomendación real (núcleo TS)
  const candidatos = places.filter(p => p.lat && p.lng).slice(0, 3);

  if (!candidatos.length)
    return (
      <section className="card c-rec">
        <h2 className="font-display mb-2 text-xl">Para tus fechas</h2>
        <p className="text-muted">Agregá lugares con coordenadas para ver recomendaciones.</p>
      </section>
    );

  return (
    <section className="card c-rec">
      <h2 className="font-display mb-2 text-xl">Para tus fechas</h2>
      <p className="text-muted mb-4">Lo que ya guardaste y entra en tus fechas y tu plata.</p>
      <div className="grid gap-3 md:grid-cols-3">
        {candidatos.map(p => (
          <div key={p.id} className="border-line bg-card2 rounded-xl border p-3">
            <h3 className="font-bold">{p.nombre}</h3>
            <p className="text-muted text-sm">
              {p.localidad}, {p.provincia}
            </p>
            <p className="text-muted mt-1 text-xs">
              <MapPin className="mr-1 inline h-3 w-3" /> {p.lat?.toFixed(4)}, {p.lng?.toFixed(4)}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
