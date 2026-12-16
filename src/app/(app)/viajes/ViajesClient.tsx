'use client';

import { useState } from 'react';
import { format, parse } from 'date-fns';
import { Plus, Trash2, MapPin } from 'lucide-react';
import { useTrips } from '@/lib/store/useTrips';
import { TripSheet } from '@/components/trips/TripSheet';

export default function ViajesClient() {
  const { trips, remove } = useTrips();
  const [sheet, setSheet] = useState<{ trip: Trip | null }>({ trip: null });

  const sorted = [...trips].sort((a, b) => (a.desde || '').localeCompare(b.desde || ''));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl">Tus viajes</h2>
        <button className="btn-primary" onClick={() => setSheet({ trip: null })}>
          <Plus className="mr-1 h-4 w-4" /> Nuevo viaje
        </button>
      </div>

      {sorted.length === 0 ? (
        <div className="empty">
          <strong>Sin viajes</strong>Creá tu primer viaje con fechas, lugares y presupuesto.
        </div>
      ) : (
        <div className="space-y-2">
          {sorted.map(t => (
            <button
              key={t.id}
              className="trip bg-card border-line w-full rounded-xl border p-4 text-left shadow-sm transition hover:shadow-md"
              onClick={() => setSheet({ trip: t })}
            >
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-bold">{t.nombre}</h3>
                  <p className="text-muted mt-1 text-sm">
                    {format(parse(t.desde), 'd MMM')} –{' '}
                    {t.hasta ? format(parse(t.hasta), 'd MMM') : '?'} · {t.region}
                  </p>
                  <p className="text-muted mt-1 text-sm">
                    {t.lugares.length} lugares · {t.alojamientos.reduce((s, a) => s + a.noches, 0)}{' '}
                    noches · {t.total || t.presupuesto}
                  </p>
                </div>
                <MapPin className="text-muted h-6 w-6" />
              </div>
            </button>
          ))}
        </div>
      )}

      {sheet.trip !== undefined && (
        <TripSheet trip={sheet.trip} onClose={() => setSheet({ trip: undefined })} />
      )}
    </div>
  );
}
