'use client';

import { Calendar } from './Calendar';
import { RankList } from './RankList';
import { RecGrid } from './RecGrid';
import { usePlan } from '@/lib/store/usePlan';
import { usePlaces } from '@/lib/store/usePlaces';
import { MapPin, Users, Car, Bus, Plane, DollarSign, X, Plus, Filter, Save } from 'lucide-react';

export function PlanForm() {
  const {
    monto,
    setPlan,
    moneda,
    personas,
    transporte,
    horas,
    salida,
    desde,
    hasta,
    mes,
    paises,
    zonas,
    excl,
    foco,
    modo,
    prm,
    lv,
    err,
    _navT,
  } = usePlan();

  const lugares = usePlaces(s => s.places.filter(p => p.tipo !== 'tip'));
  const sp = setPlan;

  const resetAll = () => {
    sp('excl', []);
    sp('zonas', []);
    sp('paises', ['Argentina']);
    sp('subzonas', []);
    sp('foco', null);
    sp('destino', '');
    sp('salida', '');
    sp('desde', '');
    sp('hasta', '');
    sp('monto', '');
    sp('modo', 'max');
    sp('transporte', 'auto');
    sp('horas', 7);
    sp('personas', 2);
    sp('nivel', 0);
    sp('ops', null);
    sp('prm', null);
  };

  return (
    <section className="card space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-display text-xl">Armá tu escapada</h2>
        <button onClick={resetAll} className="btn ghost text-sm">
          Limpiar todo
        </button>
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <label className="block text-sm font-medium">Presupuesto total ({moneda})</label>
          <div className="flex gap-2">
            <input
              type="number"
              className="input flex-1"
              value={monto}
              onChange={e => sp('monto', e.target.value)}
              placeholder="Ej: 800000"
            />
            <select
              className="input w-24"
              value={moneda}
              onChange={e => sp('moneda', e.target.value)}
            >
              <option>ARS</option>
              <option>USD</option>
            </select>
          </div>
          <div className="flex gap-2">
            <label className="flex items-center gap-1 text-sm">
              <input
                type="radio"
                name="modo"
                value="max"
                checked={modo === 'max'}
                onChange={() => sp('modo', 'max')}
              />{' '}
              Tope máximo
            </label>
            <label className="flex items-center gap-1 text-sm">
              <input
                type="radio"
                name="modo"
                value="aprox"
                checked={modo === 'aprox'}
                onChange={() => sp('modo', 'aprox')}
              />{' '}
              Aproximado (±15%)
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-sm">Personas</label>
              <input
                type="number"
                min={1}
                max={20}
                className="input"
                value={personas}
                onChange={e => sp('personas', +e.target.value)}
              />
            </div>
            <div>
              <label className="block text-sm">Salen desde</label>
              <input
                type="text"
                className="input"
                value={salida}
                onChange={e => sp('salida', e.target.value)}
                placeholder="Ej: Mendoza"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-sm">Transporte</label>
              <select
                className="input"
                value={transporte}
                onChange={e => sp('transporte', e.target.value)}
              >
                <option value="auto">Auto</option>
                <option value="micro">Micro</option>
                <option value="avion">Avión</option>
              </select>
            </div>
            <div>
              <label className="block text-sm">Máx. horas/día (auto)</label>
              <select
                className="input"
                value={horas}
                onChange={e => sp('horas', +e.target.value)}
                disabled={transporte !== 'auto'}
              >
                <option value={4}>4</option>
                <option value={5}>5</option>
                <option value={6}>6</option>
                <option value={7}>7</option>
                <option value={8}>8</option>
                <option value={9}>9</option>
                <option value={10}>10</option>
              </select>
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <label className="block text-sm font-medium">Países / Zonas</label>
          <div className="flex flex-wrap gap-2">
            {['Argentina', 'Chile', 'Uruguay', 'Brasil', 'Paraguay', 'Bolivia', 'Más lejos'].map(
              p => (
                <button
                  key={p}
                  className={paises.includes(p) ? 'btn-primary' : 'btn'}
                  onClick={() => {
                    const n = new Set(paises);
                    n.has(p) ? n.delete(p) : n.add(p);
                    sp('paises', [...n]);
                  }}
                >
                  {p}
                </button>
              )
            )}
          </div>
          <div className="text-muted text-sm">
            Zonas, subzonas y excluidas: pendientes (próximo commit).
          </div>
        </div>
      </div>
      <Calendar />
      <RankList />
      <RecGrid />
      {err && <p className="text-roca text-sm">{err}</p>}
      <button
        className="btn-primary w-full py-3 text-lg"
        disabled={lv.some(Boolean) || !monto}
        onClick={() => {
          /* armar() */
        }}
      >
        {lv.some(Boolean) ? 'Armando presupuestos…' : 'Ver 3 presupuestos'}
      </button>
    </section>
  );
}
