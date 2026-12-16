"use client";

import { useState } from "react";
import { X, Camera, FileText, Zap, Loader2 } from "lucide-react";

type Mode = "captura" | "texto" | "mano";

interface ExtractSheetProps { onClose: () => void; onExtracted: (places: Partial<Place>[]) => void; }

export function ExtractSheet({ onClose, onExtracted }: ExtractSheetProps) {
  const [mode, setMode] = useState<Mode>("captura");
  const [text, setText] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Partial<Place>[]>([]);
  const [error, setError] = useState("");

  const handleExtract = async () => {
    if (mode === "captura" && !files.length) { setError("Seleccioná al menos una imagen."); return; }
    if (mode === "texto" && !text.trim()) { setError("Pegá un texto o link."); return; }
    setLoading(true); setError("");
    try {
      // TODO: llamar a /api/ia o /api/extract con files o text
      // Simulación:
      await new Promise(r => setTimeout(r, 1500));
      const mock = [
        { nombre: "Cabaña del Lago", localidad: "Villa La Angostura", provincia: "Neuquén", region: "Patagonia", tipo: "alojamiento", estado: "quiero", precio: "$45.000 la noche", nota: "Vista al lago, leña incluida", link: "", confirmar: false },
        { nombre: "Parrilla Don Juan", localidad: "San Martín de los Andes", provincia: "Neuquén", region: "Patagonia", tipo: "gastronomia", estado: "quiero", precio: "$12.000 por persona", nota: "Mejor cordero de la zona", link: "", confirmar: false },
      ];
      setResults(mock);
    } catch (e) { setError("No se pudo extraer. Probá de nuevo."); }
    setLoading(false);
  };

  const handleSave = () => { onExtracted(results); onClose(); };

  return (
    <div className="sheet">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display text-xl">Agregar a tu ruta</h2>
        <button onClick={onClose} className="p-1 rounded hover:bg-card2"><X className="w-5 h-5" /></button>
      </div>
      <div className="seg" role="group" aria-label="Forma de agregar">
        {(["captura","texto","mano"] as Mode[]).map(m => (
          <button key={m} type="button" className={mode===m?"bg-ink text-paper":""} onClick={()=>setMode(m)}>{m==="captura"?"📸 Captura":m==="texto"?"📝 Texto":"✍️ A mano"}</button>
        ))}
      </div>
      {mode === "captura" && (
        <div className="space-y-3">
          <input type="file" accept="image/*" multiple onChange={e=>setFiles(Array.from(e.target.files))} className="input" />
          <p className="text-sm text-muted">Sirve grilla de guardados o reel individual. Múltiples imágenes OK.</p>
        </div>
      )}
      {mode === "texto" && (
        <textarea className="input min-h-[120px]" placeholder="Pegá descripción del reel, link o texto del video..." value={text} onChange={e=>setText(e.target.value)} />
      )}
      {mode === "mano" && <p className="text-sm text-muted">Usá la ficha «Nuevo lugar» (botón Agregar en la lista) para cargar a mano.</p>}
      {error && <p className="text-roca text-sm">{error}</p>}
      {results.length && (
        <div className="space-y-2 mt-4 max-h-60 overflow-auto">
          {results.map((r,i) => (
            <div key={i} className="p-2 rounded border border-line bg-card2 text-sm">
              <b>{r.nombre}</b> — {r.localidad}, {r.provincia} <span className="text-muted">({r.tipo})</span>
            </div>
          ))}
        </div>
      )}
      <div className="flex gap-2 mt-4">
        <button className="btn ghost flex-1" onClick={onClose}>Cancelar</button>
        <button className="btn-primary flex-1" onClick={handleExtract} disabled={loading || results.length>0}>{loading?<Loader2 className="w-4 h-4 animate-spin mr-1"/>:"Analizar con IA"}</button>
        {results.length && <button className="btn-primary" onClick={handleSave}>Guardar {results.length} lugares</button>}
      </div>
    </div>
  >
}