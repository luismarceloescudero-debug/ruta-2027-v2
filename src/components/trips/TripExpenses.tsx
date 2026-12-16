'use client';

import { useState } from 'react';
import { Trip, Gasto } from '@/types';
import { useTrips } from '@/lib/store/useTrips';
import {
  Plus,
  Trash2,
  Download,
  Calculator,
  Fuel,
  Utensils,
  Hotel,
  Activity,
  CreditCard,
  MoreHorizontal,
} from 'lucide-react';
import { format, parse } from 'date-fns';
import { es } from 'date-fns/locale';

const RUBROS = [
  { key: 'nafta' as const, label: 'Nafta', icon: Fuel, color: 'var(--ruta)' },
  { key: 'peajes' as const, label: 'Peajes', icon: CreditCard, color: 'var(--asfalto)' },
  { key: 'alojamiento' as const, label: 'Alojamiento', icon: Hotel, color: 'var(--green)' },
  { key: 'comida' as const, label: 'Comidas', icon: Utensils, color: 'var(--gas)' },
  { key: 'actividades' as const, label: 'Actividades', icon: Activity, color: 'var(--violet)' },
  { key: 'otros' as const, label: 'Otros', icon: MoreHorizontal, color: 'var(--tip)' },
] as const;

interface TripExpensesProps {
  trip: Trip;
}

export function TripExpenses({ trip }: TripExpensesProps) {
  const { upsert } = useTrips();
  const [gastos, setGastos] = useState<Gasto[]>(trip.gastos || []);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState<Partial<Gasto>>({
    rubro: 'nafta',
    moneda: 'ARS',
    fecha: format(new Date(), 'yyyy-MM-dd'),
  });
  const [saving, setSaving] = useState(false);

  const total = gastos.reduce((s, g) => s + g.monto, 0);
  const porRubro = RUBROS.map(r => ({
    ...r,
    total: gastos.filter(g => g.rubro === r.key).reduce((s, g) => s + g.monto, 0),
  }));

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value, type } = e.target;
    setForm(prev => ({ ...prev, [name]: type === 'number' ? +value : value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.monto || !form.rubro) return;
    setSaving(true);
    const newGasto: Gasto = {
      id: `g_${Date.now().toString(36)}`,
      ...form,
      monto: +form.monto!,
      litros: form.litros ? +form.litros : undefined,
    } as Gasto;
    const updated = [...gastos, newGasto];
    setGastos(updated);
    upsert({ ...trip, gastos: updated });
    setForm({ rubro: 'nafta', moneda: 'ARS', fecha: format(new Date(), 'yyyy-MM-dd') });
    setShowForm(false);
    setSaving(false);
  };

  const handleDelete = (id: string) => {
    const updated = gastos.filter(g => g.id !== id);
    setGastos(updated);
    upsert({ ...trip, gastos: updated });
  };

  const diff = total - (+trip.total || 0);

  return (
    <section className="card space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl">
          <Calculator className="mr-2 h-5 w-5" /> Gastos reales
        </h2>
        <button className="btn-primary" onClick={() => setShowForm(true)}>
          <Plus className="mr-1 h-5 w-4" /> Agregar gasto
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-card2 border-line space-y-3 rounded-xl border p-4"
        >
          <div className="grid gap-2 md:grid-cols-3">
            <select
              name="rubro"
              className="input"
              value={form.rubro}
              onChange={handleChange}
              required
            >
              {RUBROS.map(r => (
                <option key={r.key} value={r.key}>
                  <r.icon className="mr-1 h-4 w-4" style={{ color: r.color }} /> {r.label}
                </option>
              ))}
            </select>
            <input
              name="comercio"
              type="text"
              className="input"
              placeholder="Comercio (opcional)"
              value={form.comercio}
              onChange={handleChange}
            />
            <input
              name="fecha"
              type="date"
              className="input"
              value={form.fecha}
              onChange={handleChange}
              required
            />
          </div>
          <div className="grid gap-2 md:grid-cols-3">
            <input
              name="monto"
              type="number"
              step="0.01"
              className="input"
              placeholder="Monto"
              value={form.monto}
              onChange={handleChange}
              required
            />
            <select name="moneda" className="input" value={form.moneda} onChange={handleChange}>
              <option value="ARS">ARS</option>
              <option value="USD">USD</option>
            </select>
            <input
              name="litros"
              type="number"
              step="0.01"
              className="input"
              placeholder="Litros (nafta)"
              value={form.litros}
              onChange={handleChange}
            />
          </div>
          <input
            name="nota"
            type="text"
            className="input"
            placeholder="Nota (opcional)"
            value={form.nota}
            onChange={handleChange}
          />
          <div className="flex justify-end gap-2">
            <button type="button" className="btn ghost" onClick={() => setShowForm(false)}>
              Cancelar
            </button>
            <button type="submit" className="btn-primary ml-auto" disabled={saving}>
              {saving ? 'Guardando…' : 'Guardar gasto'}
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-2 md:grid-cols-2 lg:grid-cols-3">
        {RUBROS.map(r => (
          <div key={r.key} className="bg-card2 border-line rounded-xl border p-3">
            <div className="text-muted mb-1 flex items-center gap-2 text-sm">
              <r.icon className="h-4 w-4" style={{ color: r.color }} /> {r.label}
            </div>
            <div className="text-lg font-bold">
              {porRubro.find(p => p.key === r.key)?.total.toLocaleString('es-AR') || 0} ARS
            </div>
          </div>
        ))}
        <div className="bg-card2 border-line rounded-xl border p-3 md:col-span-2 lg:col-span-3">
          <div className="flex items-center justify-between">
            <span className="text-lg font-bold">Total gastado</span>
            <span className={`text-xl font-bold ${diff >= 0 ? 'text-roca' : 'text-green'}`}>
              {total.toLocaleString('es-AR')} ARS{' '}
              {diff !== 0 && `(${diff >= 0 ? '+' : ''}${diff.toLocaleString('es-AR')} vs estimado)`}
            </span>
          </div>
        </div>
      </div>

      {total > 0 && (
        <button
          className="btn ghost"
          onClick={() => {
            const blob = new Blob(
              [
                JSON.stringify(
                  { trip: { ...trip, gastos }, exportedAt: new Date().toISOString() },
                  null,
                  2
                ),
              ],
              { type: 'application/json' }
            );
            const url = URL.createObjectURL(
              new Blob(
                [
                  JSON.stringify(
                    { trip: { ...trip, gastos }, exportedAt: new Date().toISOString() },
                    null,
                    2
                  ),
                ],
                { type: 'application/json' }
              )
            );
            const a = document.createElement('a');
            a.href = url;
            a.download = `gastos-${trip.nombre.replace(/[^a-z0-9]/gi, '_')}.json`;
            a.click();
            URL.revokeObjectURL(url);
          }}
        >
          <Download className="mr-1 h-4 w-4" /> Exportar gastos (JSON)
        </button>
      )}

      <ul className="divide-line divide-y">
        {gastos.length === 0 && (
          <li className="text-muted py-4 text-center">
            Sin gastos registrados. Tocá «Agregar gasto».
          </li>
        )}
        {gastos.map(g => {
          const rubro = RUBROS.find(r => r.key === g.rubro);
          return (
            <li key={g.id} className="flex items-center justify-between py-3">
              <div className="flex items-center gap-3">
                <rubro.icon className="h-5 w-5" style={{ color: rubro.color }} />
                <div>
                  <p className="font-medium">{g.comercio || rubro.label}</p>
                  <p className="text-muted text-sm">
                    {format(parse(g.fecha, 'yyyy-MM-dd', new Date()), 'd MMM', { locale: es })} ·{' '}
                    {g.monto.toLocaleString('es-AR')} {g.moneda}
                    {g.litros ? ` · ${g.litros} L` : ''}
                  </p>
                  {g.nota && <p className="text-muted text-xs">{g.nota}</p>}
                </div>
              </div>
              <button
                className="hover:bg-roca/10 text-roca rounded p-1"
                onClick={() => handleDelete(g.id)}
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
