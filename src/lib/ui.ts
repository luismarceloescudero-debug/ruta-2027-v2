// Estado compartido por las pantallas de Lugares y Tips (S.q, S.f y la hoja abierta de la v1).
import { useOutletContext } from 'react-router-dom';
import type { Filtros } from './lugares';
import type { Doc } from './respaldo';

export type HojaAbierta = { tipo: 'ficha' | 'editar'; lugar: Doc } | { tipo: 'agregar' } | { tipo: 'viaje'; viaje: Doc | null } | null;
export type UI = {
  q: string;
  setQ: (q: string) => void;
  f: Filtros;
  setF: (f: Filtros) => void;
  abrir: (h: HojaAbierta) => void;
  ia: boolean;
};
export const SIN_FILTROS: Filtros = { region: '', tipo: '', estado: '' };
export const useUI = () => useOutletContext<UI>();
