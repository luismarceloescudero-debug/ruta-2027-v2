"use client";

import { Place } from "@/types";
import { MapPin, Tag, Circle, ExternalLink, Star, Trash2, Edit2 } from "lucide-react";
import { usePlaces } from "@/lib/store/usePlaces";
import { usePlan } from "@/lib/store/usePlan";

const TIPOS = { alojamiento:"Alojamiento", gastronomia:"Comida", naturaleza:"Naturaleza", experiencia:"Experiencia", tip:"Tip de viaje" } as const;
const COLOR = { alojamiento:"var(--alo)", gastronomia:"var(--gas)", naturaleza:"var(--nat)", experiencia:"var(--exp)", tip:"var(--tip)" };
const ESTADOS = { quiero:"Quiero ir", reservado:"Reservado", visitado:"Visitado" };

interface PlaceRowProps { place: Place; onOpen: (p: Place) => void; }

export function PlaceRow({ place, onOpen }: PlaceRowProps) {
  const { upsert, remove } = usePlaces();
  const { setPlan } = usePlan();
  const estado = place.estado || "quiero";
  const tipo = place.tipo;
  const where = [place.localidad, place.provincia].filter(Boolean).join(", ");
  const rl = place.link?.startsWith("http") ? place.link : null;

  return (
    <div className="rowbox">
      <button className="row" onClick={() => onOpen(place)} style={{ "--c": COLOR[tipo] || "var(--tip)" }}>
        <span className="bar" aria-hidden="true" />
        <span>
          <span className="name">{place.nombre}</span>
          <span className="meta" style={{ display: "block" }}>
            <span className="tag" style={{ background: `color-mix(in srgb, ${COLOR[tipo] || "var(--tip)") 22%, var(--card))`, color: COLOR[tipo] || "var(--tip)" }}>{TIPOS[tipo] || "Otro"}</span>
            {where && ` ${where}`}
            {place.cuenta && `${where ? ", " : ""}@${place.cuenta}`}
          </span>
          {place.confirmar && <span className="check" style={{ display: "block" }}>Ubicación a confirmar</span>}
        </span>
        <span className="right">
          <span className={`pill ${estado}`}>{ESTADOS[estado as keyof typeof ESTADOS]}</span>
          {place.precio && <br>{place.precio}}
        </span>
      </button>
      {rl && (
        <a className="rowreel" href={rl} target="_blank" rel="noopener noreferrer">
          <ExternalLink className="w-4 h-4 mr-1" /> Ver reel
        </a>
      )}
      <div className="flex gap-1 mt-1 ml-12">
        <button className="p-1 rounded hover:bg-card2" onClick={(e) => { e.stopPropagation(); onOpen(place); }} title="Editar"><Edit2 className="w-4 h-4" /></button>
        <button className="p-1 rounded hover:bg-card2 text-roca" onClick={(e) => { e.stopPropagation(); if (confirm(`Eliminar "${place.nombre}"?`)) remove(place.id); }} title="Eliminar"><Trash2 className="w-4 h-4" /></button>
      </div>
    </div>
  );
}