import { create } from 'zustand';
import type { Caso } from '@/cases/schema';
import { useStore } from '@/app/store';
import { ir } from '@/app/router';
import { cargarSesionActiva } from '@/persist/storage';

interface LlamadoState {
  caso: Caso | null;
  /** Paciente elegido mientras otra sesión sigue abierta: hay que decidir antes. */
  enEspera: Caso | null;
  /** Sesión cerrada desde la que continúa el proceso. Vacío: empieza de cero. */
  previa: string | null;
  llamar: (caso: Caso, opciones?: { descartarActual?: boolean; previa?: string | null }) => void;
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
  previa: null,
  cancelar: () => set({ enEspera: null }),
  llamar: (caso, { descartarActual = false, previa = null } = {}) => {
    if (get().caso) return;
    if (!descartarActual && cargarSesionActiva()) {
      set({ enEspera: caso, previa });
      return;
    }
    set({ caso, enEspera: null, previa });
    // En la recepción se ve al paciente levantarse y caminas hasta la puerta.
    const enRecepcion = ['', '#/'].includes(window.location.hash);
    window.setTimeout(() => {
      if (!previa || !useStore.getState().continuarProceso(previa)) useStore.getState().iniciarCaso(caso.id);
      ir('/consultorio');
      set({ caso: null, previa: null });
    }, reducido() ? 200 : enRecepcion ? 2200 : 1400);
  },
}));
