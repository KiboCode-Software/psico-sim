import { create } from 'zustand';
import { ESPECIALIDADES, type Especialidad } from '@/cases/schema';

const KEY = 'psico-sim:especialidad';

function inicial(): Especialidad {
  try {
    const v = localStorage.getItem(KEY);
    if (v && (ESPECIALIDADES as readonly string[]).includes(v)) return v as Especialidad;
  } catch {
    // sin almacenamiento: se usa la general
  }
  return 'general';
}

interface EspecialidadState {
  especialidad: Especialidad;
  selectorAbierto: boolean;
  elegir: (e: Especialidad) => void;
  abrirSelector: () => void;
  cerrarSelector: () => void;
}

export const useEspecialidad = create<EspecialidadState>((set) => ({
  especialidad: inicial(),
  selectorAbierto: false,
  elegir: (e) => {
    try {
      localStorage.setItem(KEY, e);
    } catch {
      // ignorado
    }
    set({ especialidad: e, selectorAbierto: false });
  },
  abrirSelector: () => set({ selectorAbierto: true }),
  cerrarSelector: () => set({ selectorAbierto: false }),
}));
