import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export const useTheme = create<{
  theme: 'auto' | 'light' | 'dark';
  setTheme: (t: 'auto' | 'light' | 'dark') => void;
}>()(
  persist(
    set => ({
      theme: 'auto',
      setTheme: t => {
        document.documentElement.dataset.theme = t === 'auto' ? '' : t;
        set({ theme: t });
      },
    }),
    { name: 'ruta2027-theme', storage: createJSONStorage(() => localStorage) }
  )
);
