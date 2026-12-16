'use client';

import { useState } from 'react';
import { Plus, Filter, MapPin } from 'lucide-react';
import { usePlaces } from '@/lib/store/usePlaces';
import { usePlan } from '@/lib/store/usePlan';
import { PlaceFilters } from '@/components/places/PlaceFilters';
import { PlaceRow } from '@/components/places/PlaceRow';
import { VirtualList } from '@/components/common/VirtualList';
import { PlaceSheet } from '@/components/places/PlaceSheet';
import { ExtractSheet } from '@/components/places/ExtractSheet';

const TIPOS = {
  alojamiento: 'Alojamiento',
  gastronomia: 'Comida',
  naturaleza: 'Naturaleza',
  experiencia: 'Experiencia',
  tip: 'Tip de viaje',
} as const;

export default function LugaresClient() {
  const { places: allPlaces } = usePlaces();
  const { q, f, setPlan: sp } = usePlan();

  const filtered = allPlaces
    .filter(p => p.tipo !== 'tip')
    .filter(p => !f.region || (p.region || 'A confirmar') === f.region)
    .filter(p => !f.tipo || p.tipo === f.tipo)
    .filter(p => !f.estado || (p.estado || 'quiero') === f.estado)
    .filter(p => !f.coleccion || (p.coleccion || '') === f.coleccion)
    .filter(
      p =>
        !q ||
        [p.nombre, p.localidad, p.provincia, p.nota, p.cuenta]
          .join(' ')
          .toLowerCase()
          .includes(q.toLowerCase())
    )
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

  const [sheet, setSheet] = useState<{ place: Place | null; mode: 'view' | 'new' }>({
    place: null,
    mode: 'view',
  });
  const [extractOpen, setExtractOpen] = useState(false);

  const openSheet = (place: Place | null, mode: 'view' | 'new' = 'view') =>
    setSheet({ place, mode });
  const closeSheet = () => setSheet({ place: null, mode: 'view' });

  const handleExtracted = (newPlaces: Partial<Place>[]) => {
    const { upsert } = usePlaces.getState();
    newPlaces.forEach(p =>
      upsert({
        id: `p_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
        kind: 'place',
        createdAt: Date.now(),
        fuente: 'Claude',
        nombre: p.nombre || '',
        localidad: p.localidad || '',
        provincia: p.provincia || '',
        region: (p.region as any) || 'A confirmar',
        tipo: (p.tipo as any) || 'experiencia',
        estado: (p.estado as any) || 'quiero',
        precio: p.precio || '',
        nota: p.nota || '',
        link: p.link || '',
        confirmar: p.confirmar || false,
        cuenta: p.cuenta || '',
        coleccion: p.coleccion || '',
        fotos: [],
        contacto: p.contacto || { mail: '', wa: '' },
      })
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl">Lugares guardados</h2>
        <div className="flex gap-2">
          <button className="btn-primary" onClick={() => setExtractOpen(true)}>
            <Plus className="mr-1 h-4 w-4" /> Agregar
          </button>
        </div>
      </div>
      <PlaceFilters />
      {filtered.length === 0 ? (
        <div className="empty">
          <strong>Sin lugares</strong>Tocá Agregar y subí una captura o cargalo a mano.
        </div>
      ) : (
        <VirtualList items={filtered} estimateSize={120} className="h-[calc(100vh-300px)]">
          {({ item }) => <PlaceRow place={item} onOpen={p => openSheet(p)} />}
        </VirtualList>
      )}
      {sheet.place && <PlaceSheet place={sheet.place} onClose={closeSheet} />}
      {extractOpen && (
        <ExtractSheet onClose={() => setExtractOpen(false)} onExtracted={handleExtracted} />
      )}
    </div>
  );
}
