"use client";

import { useState, useEffect } from "react";
import { Trip, Alojamiento, Parada, CheckItem } from "@/types";
import { useTrips } from "@/lib/store/useTrips";
import { usePlaces } from "@/lib/store/usePlaces";
import { usePlan } from "@/lib/store/usePlan";
import { X, MapPin, Calendar, Users, Car, Bus, Plane, DollarSign, Plus, Trash2, Edit2, Save, Map, Download, ChevronDown, ChevronUp } from "lucide-react";
import { format, parse, addDays, differenceInDays } from "date-fns";
import { es } from "date-fns/locale";
import { TripMap } from "./TripMap";
import { TripExpenses } from "./TripExpenses";
import { downloadTrip } from "@/lib/export/tripExport";

const TRANSPORTE_OPT = [{ value: "auto", label: "Auto" }, { value: "micro", label: "Micro" }, { value: "avion", label: "Avión" }];
const NIVELES = [{ value: 0, label: "Económico" }, { value: 1, label: "Equilibrado" }, { value: 2, label: "Confort" }];

interface TripSheetProps { trip: Trip | null; onClose: () => void; }

export function TripSheet({ trip, onClose }: TripSheetProps) {
  const { upsert, remove } = useTrips();
  const { places } = usePlaces();
  const { setPlan } = usePlan();
  const isNew = !trip;
  const [form, setForm] = useState<Partial<Trip>>({
    nombre: "", desde: "", hasta: "", region: "", presupuesto: "", total: "", salida: "",
    nivel: 0, transporte: "auto", personas: 2, notas: "", lugares: [], alojamientos: [], ruta: null,
    checklist: [], itinerario: "", gastos: [], kmReal: 0,
  });
  const [activeTab, setActiveTab] = useState<"datos" | "mapa" | "gastos" | "itinerario" | "checklist">("datos");
  const [saving, setSaving] = useState(false);
  const [showAlojForm, setShowAlojForm] = useState<{ editing?: Alojamiento }>({});

  useEffect(() => {
    if (trip) setForm({ ...trip, alojamientos: trip.alojamientos || [], checklist: trip.checklist || [], gastos: trip.gastos || [] });
    else setForm({ nombre: "", desde: "", hasta: "", region: "", presupuesto: "", total: "", salida: "", nivel: 0, transporte: "auto", personas: 2, notas: "", lugares: [], alojamientos: [], checklist: [], gastos: [], kmReal: 0 });
  }, [trip]);

  const lugaresDisponibles = places.filter(p => p.tipo !== "tip");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    setForm(prev => ({ ...prev, [name]: type === "number" ? +value : type === "checkbox" ? (e.target as HTMLInputElement).checked : value }));
  };

  const handleArrayChange = <T>(arr: T[], updater: (arr: T[]) => T[]) => {
    setForm(prev => ({ ...prev, [name]: updater(prev[name] as T[]) }));
  };

  const addAlojamiento = () => setShowAlojForm({ editing: undefined });
  const editAlojamiento = (a: Alojamiento) => setShowAlojForm({ editing: a });
  const saveAlojamiento = (data: Alojamiento) => {
    const arr = [...(form.alojamientos || [])];
    if (showAlojForm.editing) {
      const i = arr.findIndex(a => a.id === showAlojamiento.editing!.id);
      if (i >= 0) arr[i] = data; else arr.push(data);
    } else arr.push({ ...data, id: `a_${Date.now().toString(36)}` });
    setForm(prev => ({ ...prev, alojamientos: arr }));
    setShowAlojamiento({});
  };
  const deleteAlojamiento = (id: string) => setForm(prev => ({ ...prev, alojamientos: (prev.alojamientos || []).filter(a => a.id !== id) }));

  const addCheck = () => setForm(prev => ({ ...prev, checklist: [...(prev.checklist || []), { t: "", ok: false }] }));
  const toggleCheck = (i: number) => setForm(prev => ({ ...prev, checklist: prev.checklist!.map((c, idx) => idx === i ? { ...c, ok: !c.ok } : c) }));
  const deleteCheck = (i: number) => setForm(prev => ({ ...prev, checklist: prev.checklist!.filter((_, idx) => idx !== i) }));

  const handleSave = async () => {
    if (!form.nombre || !form.desde || !form.hasta) return;
    setForm(prev => ({ ...prev, kind: "trip", createdAt: trip?.createdAt || Date.now(), id: trip?.id || `t_${Date.now().toString(36)}` }));
    upsert(form as Trip);
    onClose();
  };

  const handleDelete = () => { if (trip && confirm(`Eliminar viaje "${trip.nombre}"?`)) { remove(trip.id); onClose(); } };

  const tabs = [
    { id: "datos", label: "Datos", icon: Calendar },
    { id: "mapa", label: "Mapa", icon: Map },
    { id: "gastos", label: "Gastos", icon: CreditCard },
    { id: "itinerario", label: "Itinerario", icon: FileText },
    { id: "checklist", label: "Checklist", icon: ClipboardList },
  ];

  return (
    <div className="sheet max-h-[95vh] overflow-hidden flex flex-col">
      <div className="flex items-center justify-between mb-4 border-b border-line pb-3">
        <h2 className="font-display text-xl">{isNew ? "Nuevo viaje" : trip!.nombre}</h2>
        <div className="flex items-center gap-2">
          <button className="btn ghost" onClick={() => downloadTrip(form as Trip, "ics")} title="Calendario (.ics)"><Calendar className="w-4 h-4" /></button>
          <button className="btn ghost" onClick={() => downloadTrip(form as Trip, "gpx")} title="GPS (.gpx)"><MapPin className="w-4 h-4" /></button>
          <button className="btn ghost" onClick={() => downloadTrip(form as Trip, "json")} title="Backup (.json)"><Download className="w-4 h-4" /></button>
          <button onClick={onClose} className="p-1 rounded hover:bg-card2"><X className="w-5 h-5" /></button>
        </div>
      </div>

      <div className="flex border-b border-line mb-4" role="tablist">
        {tabs.map(t => (
          <button key={t.id} role="tab" aria-selected={activeTab === t.id} onClick={() => setActiveTab(t.id as any)} className={`px-4 py-2 text-sm font-medium border-b-2 transition ${activeTab === t.id ? "border-ruta text-ruta" : "border-transparent text-muted hover:text-ink"}`}>{t.label}</button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* DATOS */}
        {activeTab === "datos" && (
          <form onSubmit={e => { e.preventDefault(); handleSave(); }} className="space-y-4">
            <div className="grid gap-2 md:grid-cols-2">
              <input name="nombre" className="input" placeholder="Nombre del viaje" value={form.nombre} onChange={handleChange} required />
              <select name="transporte" className="input" value={form.transporte} onChange={handleChange}>{TRANSPORTE_OPT.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}</select>
            </div>
            <div className="grid gap-2 md:grid-cols-3">
              <input name="desde" type="date" className="input" value={form.desde} onChange={handleChange} required />
              <input name="hasta" type="date" className="input" value={form.hasta} onChange={handleChange} required />
              <input name="personas" type="number" min={1} max={20} className="input" placeholder="Personas" value={form.personas} onChange={handleChange} />
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              <input name="salida" className="input" placeholder="Salen desde (ej: Mendoza)" value={form.salida} onChange={handleChange} />
              <input name="region" className="input" placeholder="Región" value={form.region} onChange={handleChange} />
            </div>
            <div className="grid gap-2 md:grid-cols-2">
              <input name="presupuesto" className="input" placeholder="Presupuesto (ej: ARS 800.000)" value={form.presupuesto} onChange={handleChange} />
              <input name="total" className="input" placeholder="Total estimado" value={form.total} onChange={handleChange} />
            </div>
            <select name="nivel" className="input" value={form.nivel} onChange={handleChange}>{NIVELES.map(n => <option key={n.value} value={n.value}>{n.label}</option>)}</select>
            <textarea name="notas" className="input min-h-[80px]" placeholder="Notas / Itinerario breve..." value={form.notas} onChange={handleChange} />
            <div className="flex gap-2 justify-end pt-4 border-t border-line">
              <button type="button" className="btn ghost" onClick={onClose}>Cancelar</button>
              {trip && <button type="button" className="btn danger" onClick={() => { if (confirm(`Eliminar "${trip.nombre}"?`)) { useTrips.getState().remove(trip.id); onClose(); } }}>Eliminar</button>}
              <button type="submit" className="btn-primary ml-auto" disabled={saving}>{saving ? "Guardando…" : isNew ? "Crear viaje" : "Guardar cambios"}</button>
            </div>
          </form>
        )}

        {/* MAPA */}
        {activeTab === "mapa" && <TripMap trip={form as Trip} height={500} />}

        {/* GASTOS */}
        {activeTab === "gastos" && <TripExpenses trip={form as Trip} />}

        {/* ITINERARIO */}
        {activeTab === "itinerario" && (
          <div className="space-y-4">
            <label className="block text-sm font-medium">Itinerario día por día</label>
            <textarea className="input min-h-[300px] font-mono text-sm" placeholder="Día 1: Salida 06:00 → Llegada 12:00 → Check-in..." value={form.itinerario} onChange={handleChange} />
            {form.desde && form.hasta && (
              <div className="grid gap-1">
                {[...Array(differenceInDays(parse(form.hasta), parse(form.desde)) + 1)].map((_, i) => {
                  const d = addDays(parse(form.desde), i);
                  return (
                    <div key={i} className="p-2 rounded bg-card2 border border-line">
                      <p className="font-medium">{format(d, "EEEE d 'de' MMMM", { locale: es })}</p>
                      <textarea className="input min-h-[60px] text-sm mt-1" placeholder="Actividades..." />
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* CHECKLIST */}
        {activeTab === "checklist" && (
          <div className="space-y-3">
            <div className="flex justify-between"><h3 className="font-medium">Por reservar / llevar</h3><button className="btn-primary text-sm" onClick={addCheck}><Plus className="w-4 h-4 mr-1" /> Agregar</button></div>
            <ul className="space-y-2">
              {(form.checklist || []).map((c, i) => (
                <li key={i} className="flex items-center gap-2 p-2 rounded bg-card2 border border-line">
                  <input type="checkbox" checked={c.ok} onChange={() => toggleCheck(i)} />
                  <input type="text" className="input flex-1 bg-transparent" value={c.t} onChange={e => { const arr = [...(form.checklist || [])]; arr[i] = { ...arr[i], t: e.target.value }; setForm(prev => ({ ...prev, checklist: arr })); }} />
                  <button className="p-1 rounded hover:bg-roca/10 text-roca" onClick={() => deleteCheck(i)}><Trash2 className="w-4 h-4" /></button>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* ALOJAMIENTOS (siempre visible al final de Datos) */}
        {activeTab === "datos" && (
          <fieldset className="border-t border-line pt-4 space-y-3">
            <legend className="font-medium">Alojamientos</legend>
            <button type="button" className="btn ghost" onClick={addAlojamiento}><Plus className="w-4 h-4 mr-1" /> Agregar alojamiento</button>
            {(form.alojamientos || []).map((a, i) => (
              <div key={a.id} className="p-3 rounded bg-card2 border border-line space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium">{a.rol} — {a.nombre}</span>
                  <div className="flex gap-1">
                    <button className="p-1 rounded hover:bg-card" onClick={() => editAlojamiento(a)}><Edit2 className="w-4 h-4" /></button>
                    <button className="p-1 rounded hover:bg-roca/10 text-roca" onClick={() => deleteAlojamiento(a.id)}><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
                <div className="grid gap-2 md:grid-cols-4 text-sm">
                  <span><b>Localidad:</b> {a.localidad}</span>
                  <span><b>Noches:</b> {a.noches}</span>
                  <span><b>Precio/noche:</b> {a.precio_noche.toLocaleString("es-AR")}</span>
                  <span><b>Rol:</b> {a.rol}</span>
                </div>
              </div>
            ))}
          </fieldset>
        )}
      </div>

      {/* MODAL ALOJAMIENTO */}
      {showAlojamiento.editing !== undefined && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-card rounded-2xl p-6 w-full max-w-md space-y-4 max-h-[90vh] overflow-auto">
            <h3 className="font-display text-lg">{showAlojamiento.editing ? "Editar" : "Nuevo"} alojamiento</h3>
            <div className="space-y-3">
              <input className="input" placeholder="Rol (Base, Noche paso ida, etc.)" value={showAlojamiento.editing?.rol || ""} onChange={e => setShowAlojamiento({ ...showAlojamiento, editing: { ...showAlojamiento.editing!, rol: e.target.value } })} />
              <input className="input" placeholder="Nombre" value={showAlojamiento.editing?.nombre || ""} onChange={e => setShowAlojamiento({ ...showAlojamiento, editing: { ...showAlojamiento.editing!, nombre: e.target.value } })} />
              <div className="grid gap-2 md:grid-cols-2">
                <input className="input" placeholder="Localidad" value={showAlojamiento.editing?.localidad || ""} onChange={e => setShowAlojamiento({ ...showAlojamiento, editing: { ...showAlojamiento.editing!, localidad: e.target.value } })} />
                <input className="input" type="number" min={1} placeholder="Noches" value={showAlojamiento.editing?.noches || 1} onChange={e => setShowAlojamiento({ ...showAlojamiento, editing: { ...showAlojamiento.editing!, noches: +e.target.value } })} />
              </div>
              <div className="grid gap-2 md:grid-cols-2">
                <input className="input" type="number" step="0.01" placeholder="Precio/noche" value={showAlojamiento.editing?.precio_noche || 0} onChange={e => setShowAlojamiento({ ...showAlojamiento, editing: { ...showAlojamiento.editing!, precio_noche: +e.target.value } })} />
                <input className="input" placeholder="ID lugar (opcional)" value={showAlojamiento.editing?.id || ""} onChange={e => setShowAlojamiento({ ...showAlojamiento, editing: { ...showAlojamiento.editing!, id: e.target.value } })} />
              </div>
              <div className="flex gap-2 justify-end pt-2">
                <button className="btn ghost" onClick={() => setShowAlojamiento({})}>Cancelar</button>
                <button className="btn-primary" onClick={() => { if (showAlojamiento.editing) saveAlojamiento(showAlojamiento.editing); }}>Guardar</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}