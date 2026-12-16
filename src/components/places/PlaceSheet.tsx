'use client';

import { useState, useEffect } from 'react';
import { Place, Tipo, Estado, Region } from '@/types';
import { usePlaces } from '@/lib/store/usePlaces';
import {
  X,
  MapPin,
  Tag,
  Circle,
  ExternalLink,
  Save,
  Trash2,
  Image,
  Camera,
  FileText,
} from 'lucide-react';

const TIPOS_OPT: { value: Tipo; label: string }[] = [
  { value: 'alojamiento', label: 'Alojamiento' },
  { value: 'gastronomia', label: 'Comida' },
  { value: 'naturaleza', label: 'Naturaleza' },
  { value: 'experiencia', label: 'Experiencia' },
  { value: 'tip', label: 'Tip de viaje' },
];
const ESTADOS_OPT: { value: Estado; label: string }[] = [
  { value: 'quiero', label: 'Quiero ir' },
  { value: 'reservado', label: 'Reservado' },
  { value: 'visitado', label: 'Visitado' },
];
const REGIONES_OPT: Region[] = [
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
];

interface PlaceSheetProps {
  place: Place | null;
  onClose: () => void;
}

export function PlaceSheet({ place, onClose }: PlaceSheetProps) {
  const { upsert, remove } = usePlaces();
  const isNew = !place;
  const [form, setForm] = useState<Partial<Place>>({
    nombre: '',
    localidad: '',
    provincia: '',
    region: 'A confirmar',
    tipo: 'alojamiento',
    estado: 'quiero',
    precio: '',
    nota: '',
    link: '',
    confirmar: false,
    cuenta: '',
    coleccion: '',
    fotos: [],
    contacto: { mail: '', wa: '' },
  });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (place) setForm({ ...place, contacto: place.contacto || { mail: '', wa: '' } });
    else
      setForm({
        nombre: '',
        localidad: '',
        provincia: '',
        region: 'A confirmar',
        tipo: 'alojamiento',
        estado: 'quiero',
        precio: '',
        nota: '',
        link: '',
        confirmar: false,
        cuenta: '',
        coleccion: '',
        fotos: [],
        contacto: { mail: '', wa: '' },
      });
  }, [place]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value, type } = e.target;
    if (name.startsWith('contacto.')) {
      setForm(prev => ({ ...prev, contacto: { ...prev.contacto, [name.split('.')[1]]: value } }));
    } else if (type === 'checkbox') {
      setForm(prev => ({ ...prev, [name]: (e.target as HTMLInputElement).checked }));
    } else {
      setForm(prev => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nombre) return;
    setSaving(true);
    const newPlace: Place = {
      id: place?.id || `p_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      kind: 'place',
      createdAt: place?.createdAt || Date.now(),
      fuente: place?.fuente || 'Manual',
      ...form,
      contacto: form.contacto || { mail: '', wa: '' },
      fotos: form.fotos || [],
    } as Place;
    upsert(newPlace);
    setSaving(false);
    onClose();
  };

  const handleDelete = () => {
    if (place && confirm(`Eliminar "${place.nombre}"?`)) {
      remove(place.id);
      onClose();
    }
  };

  return (
    <div className="sheet max-h-[90vh] overflow-y-auto">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="font-display text-xl">{isNew ? 'Nuevo lugar' : place!.nombre}</h2>
        <button onClick={onClose} className="hover:bg-card2 rounded p-1">
          <X className="h-5 w-5" />
        </button>
      </div>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-2 md:grid-cols-2">
          <input
            name="nombre"
            className="input"
            placeholder="Nombre del lugar"
            value={form.nombre}
            onChange={handleChange}
            required
          />
          <select name="tipo" className="input" value={form.tipo} onChange={handleChange}>
            {TIPOS_OPT.map(t => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
        <div className="grid gap-2 md:grid-cols-2">
          <input
            name="localidad"
            className="input"
            placeholder="Localidad"
            value={form.localidad}
            onChange={handleChange}
          />
          <input
            name="provincia"
            className="input"
            placeholder="Provincia"
            value={form.provincia}
            onChange={handleChange}
          />
        </div>
        <select name="region" className="input" value={form.region} onChange={handleChange}>
          {REGIONES_OPT.map(r => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
        <select name="estado" className="input" value={form.estado} onChange={handleChange}>
          {ESTADOS_OPT.map(e => (
            <option key={e.value} value={e.value}>
              {e.label}
            </option>
          ))}
        </select>
        <div className="grid gap-2 md:grid-cols-2">
          <input
            name="precio"
            className="input"
            placeholder="Precio (ej: $40.000 la noche)"
            value={form.precio}
            onChange={handleChange}
          />
          <input
            name="link"
            type="url"
            className="input"
            placeholder="Link del reel (https://...)"
            value={form.link}
            onChange={handleChange}
          />
        </div>
        <div className="grid gap-2 md:grid-cols-2">
          <input
            name="cuenta"
            className="input"
            placeholder="@cuenta_instagram"
            value={form.cuenta}
            onChange={handleChange}
          />
          <input
            name="coleccion"
            className="input"
            placeholder="Colección (ej: Para viajar)"
            value={form.coleccion}
            onChange={handleChange}
          />
        </div>
        <div className="grid gap-2 md:grid-cols-2">
          <input
            name="contacto.mail"
            type="email"
            className="input"
            placeholder="Mail del lugar"
            value={form.contacto?.mail}
            onChange={handleChange}
          />
          <input
            name="contacto.wa"
            type="tel"
            className="input"
            placeholder="WhatsApp (+54 9 11 2345 6789)"
            value={form.contacto?.wa}
            onChange={handleChange}
          />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <input
            name="confirmar"
            type="checkbox"
            checked={form.confirmar}
            onChange={handleChange}
          />{' '}
          Ubicación a confirmar
        </label>
        <textarea
          name="nota"
          className="input min-h-[80px] resize-y"
          placeholder="Notas..."
          value={form.nota}
          onChange={handleChange}
        />
        <div className="flex gap-2 pt-2">
          <button type="button" className="btn ghost" onClick={onClose}>
            Cancelar
          </button>
          {place && (
            <button type="button" className="btn danger" onClick={handleDelete}>
              Eliminar
            </button>
          )}
          <button type="submit" className="btn-primary ml-auto" disabled={saving}>
            {saving ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </form>
    </div>
  );
}
