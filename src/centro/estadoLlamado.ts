import { create } from 'zustand';
import type { Caso } from '@/cases/schema';
import { useStore } from '@/app/store';
import { ir } from '@/app/router';
import { cargarSesionActiva } from '@/persist/storage';

interface LlamadoState {
  caso: Caso | null;
  /** Paciente elegido mientras otra sesión sigue abierta: hay que decidir antes. */
  enEspera: Caso | null;
  llamar: (caso: Caso, descartarActual?: boolean) => void;
  cancelar: () => void;
}

const reducido = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Llamado por turno: la pantalla de la sala anuncia al paciente y después
 * se entra al consultorio. Abre el caso al final del anuncio.
 */
export const useLlamado = create<LlamadoState>((set, get) => ({
  caso: null,
  enEspera: null,
  cancelar: () => set({ enEspera: null }),
  llamar: (caso, descartarActual = false) => {
    if (get().caso) return;
    if (!descartarActual && cargarSesionActiva()) {
      set({ enEspera: caso });
      return;
    }
    set({ caso, enEspera: null });
    // En la recepción se ve al paciente levantarse y caminas hasta la puerta.
    const enRecepcion = ['', '#/'].includes(window.location.hash);
    window.setTimeout(() => {
      useStore.getState().iniciarCaso(caso.id);
      ir('/consultorio');
      set({ caso: null });
    }, reducido() ? 200 : enRecepcion ? 2200 : 1400);
  },
}));
