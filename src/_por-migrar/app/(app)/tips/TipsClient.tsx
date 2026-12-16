'use client';

import { useState } from 'react';
import { Plus, Search, Trash2, Edit2, ExternalLink } from 'lucide-react';
import { usePlaces } from '@/lib/store/usePlaces';
import { usePlan } from '@/lib/store/usePlan';
import { PlaceSheet } from '@/components/places/PlaceSheet';

export default function TipsClient() {
  const { places: all } = usePlaces();
  const { q, setPlan: sp } = usePlan();
  const tips = all
    .filter(p => p.tipo === 'tip')
    .filter(
      p => !q || [p.nombre, p.nota, p.cuenta].join(' ').toLowerCase().includes(q.toLowerCase())
    )
    .sort((a, b) => a.nombre.localeCompare(b.nombre));

  const [sheet, setSheet] = useState<{ place: Place | null }>({ place: null });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl">Tips para viajar</h2>
        <button
          className="btn-primary"
          onClick={() =>
            setSheet({
              place: {
                id: `p_${Date.now().toString(36)}`,
                kind: 'place',
                createdAt: Date.now(),
                fuente: 'Manual',
                nombre: '',
                localidad: '',
                provincia: '',
                region: 'A confirmar',
                tipo: 'tip',
                estado: 'quiero',
                precio: '',
                nota: '',
                link: '',
                confirmar: false,
                cuenta: '',
                coleccion: '',
                fotos: [],
                contacto: { mail: '', wa: '' },
              },
            })
          }
        >
          <Plus className="mr-1 h-4 w-4" /> Nuevo tip
        </button>
      </div>
      <div className="toolbar">
        <input
          type="search"
          placeholder="Buscar tip o cuenta"
          value={q}
          onChange={e => sp('q', e.target.value)}
          className="input"
        />
      </div>
      {tips.length === 0 ? (
        <div className="empty">
          <strong>Sin tips</strong>Los reels de vuelos baratos, millas y trucos caen acá.
        </div>
      ) : (
        <div className="space-y-2">
          {tips.map(t => (
            <button
              key={t.id}
              className="rowbox w-full text-left"
              onClick={() => setSheet({ place: t })}
            >
              <div className="row" style={{ '--c': 'var(--tip)' }}>
                <span className="bar" />
                <span>
                  <span className="name">{t.nombre}</span>
                  <span className="meta" style={{ display: 'block' }}>
                    {t.nota.slice(0, 120)}
                    {t.nota.length > 120 ? '…' : ''}
                  </span>
                </span>
                <span className="right">{t.cuenta && ` @${t.cuenta}`}</span>
              </div>
              {t.link && (
                <a className="rowreel" href={t.link} target="_blank" rel="noopener noreferrer">
                  <ExternalLink className="mr-1 h-4 w-4" /> Ver origen
                </a>
              )}
            </button>
          ))}
        </div>
      )}
      {sheet.place && <PlaceSheet place={sheet.place} onClose={() => setSheet({ place: null })} />}
    </div>
  );
}
