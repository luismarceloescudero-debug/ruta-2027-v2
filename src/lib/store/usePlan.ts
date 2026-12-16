import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { PlanState } from '@/types';

const PLAN_DEF: PlanState = {
  excl: [],
  lv: [false, false, false],
  lvErr: ['', '', ''],
  monto: '',
  moneda: 'ARS',
  modo: 'max',
  transporte: 'auto',
  horas: 7,
  personas: 2,
  paises: ['Argentina'],
  zonas: [],
  subzonas: [],
  foco: null,
  prm: null,
  destino: '',
  salida: '',
  desde: '',
  hasta: '',
  mes: new Date().getMonth(),
  ops: null,
  nivel: 0,
  loading: false,
  err: '',
  avoid: [[], [], []],
};

export const usePlan = create<PlanState>()(
  persist(
    set => ({
      ...PLAN_DEF,
      setPlan: (k: keyof PlanState, v: any) => set(s => ({ ...s, [k]: v })),
      resetPlan: () => set(PLAN_DEF),
    }),
    { name: 'ruta2027-plan', storage: createJSONStorage(() => localStorage) }
  )
);
