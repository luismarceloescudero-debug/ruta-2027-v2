'use client';

import { usePlaces } from '@/lib/store/usePlaces';
import { usePlan } from '@/lib/store/usePlan';
import { X, Filter, Search } from 'lucide-react';

const REGIONES = [
  'Patagonia',
  'Cuyo',
  'Noroeste',
  'Centro',
  'Litoral',
  'Costa Atlántica',
  'Buenos Aires',
  'Chile',
  'Brasil',
  'Otro país',
  'A confirmar',
] as const;
const TIPOS = {
  alojamiento: 'Alojamiento',
  gastronomia: 'Comida',
  naturaleza: 'Naturaleza',
  experiencia: 'Experiencia',
} as const;
const ESTADOS = { quiero: 'Quiero ir', reservado: 'Reservado', visitado: 'Visitado' } as const;

export function PlaceFilters() {
  const { q, setPlan: sp } = usePlan();
  const { places } = usePlaces();
  const colecciones = [...new Set(places.map(p => p.coleccion).filter(Boolean))];

  return (
    <div className="toolbar">
      <div className="relative">
        <Search className="text-muted absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2" />
        <input
          id="q"
          type="search"
          placeholder="Buscar lugar, pueblo o provincia"
          value={q}
          onChange={e => sp('q', e.target.value)}
          aria-label="Buscar"
          className="input pl-10"
        />
      </div>
      <div className="filters">
        <select
          id="fRegion"
          onChange={e => sp('f.region', e.target.value)}
          aria-label="Región"
          className="input"
        >
          <option value="">Región</option>
          {REGIONES.map(r => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <select
          id="fTipo"
          onChange={e => sp('f.tipo', e.target.value)}
          aria-label="Tipo"
          className="input"
        >
          <option value="">Tipo</option>
          {Object.entries(TIPOS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select
          id="fEstado"
          onChange={e => sp('f.estado', e.target.value)}
          aria-label="Estado"
          className="input"
        >
          <option value="">Estado</option>
          {Object.entries(ESTADOS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <select
          id="fColeccion"
          onChange={e => sp('f.coleccion', e.target.value)}
          aria-label="Colección"
          className="input"
        >
          <option value="">Colección</option>
          {colecciones.map(c => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      {(q || sp('f.region') || sp('f.tipo') || sp('f.estado') || sp('f.coleccion')) && (
        <button
          className="btn ghost flex items-center gap-1 text-sm"
          onClick={() => {
            sp('q', '');
            sp('f.region', '');
            sp('f.tipo', '');
            sp('f.estado', '');
            sp('f.coleccion', '');
          }}
        >
          <X className="h-4 w-4" /> Limpiar
        </button>
      )}
    </div>
  );
}
