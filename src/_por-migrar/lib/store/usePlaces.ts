import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Place } from '@/types';

interface PlacesState {
  places: Place[];
  setPlaces: (p: Place[]) => void;
  upsert: (p: Place) => void;
  remove: (id: string) => void;
}
export const usePlaces = create<PlacesState>()(
  persist(
    set => ({
      places: [],
      setPlaces: places => set({ places }),
      upsert: p => set(s => ({ places: [...s.places.filter(x => x.id !== p.id), p] })),
      remove: id => set(s => ({ places: s.places.filter(x => x.id !== id) })),
    }),
    { name: 'ruta2027-places', storage: createJSONStorage(() => localStorage) }
  )
);
