import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { Trip } from '@/types';

interface TripsState {
  trips: Trip[];
  setTrips: (t: Trip[]) => void;
  upsert: (t: Trip) => void;
  remove: (id: string) => void;
}
export const useTrips = create<TripsState>()(
  persist(
    set => ({
      trips: [],
      setTrips: trips => set({ trips }),
      upsert: t => set(s => ({ trips: [...s.trips.filter(x => x.id !== t.id), t] })),
      remove: id => set(s => ({ trips: s.trips.filter(x => x.id !== id) })),
    }),
    { name: 'ruta2027-trips', storage: createJSONStorage(() => localStorage) }
  )
);
