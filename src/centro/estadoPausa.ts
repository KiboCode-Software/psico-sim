import { create } from 'zustand';

interface PausaState {
  /** 'pausa': respirar y seguir. 'ayuda': las líneas de atención van primero. */
  modo: 'pausa' | 'ayuda' | null;
  abrir: (modo?: 'pausa' | 'ayuda') => void;
  cerrar: () => void;
}

export const usePausa = create<PausaState>((set) => ({
  modo: null,
  abrir: (modo = 'pausa') => set({ modo }),
  cerrar: () => set({ modo: null }),
}));
