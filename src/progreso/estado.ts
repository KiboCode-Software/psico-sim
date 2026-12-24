import { create } from 'zustand';
import { useStore } from '@/app/store';
import { cargarHistorial } from '@/persist/storage';
import { META_SEMANAL, novedadesEntre, progresoDe, type Novedades, type Progreso } from './progreso';

const KEY = 'psico-sim:ritmo';
const acotar = (n: number) => Math.max(META_SEMANAL.min, Math.min(META_SEMANAL.max, Math.round(n)));

function leerRitmo(): number {
  try {
    return acotar(Number(localStorage.getItem(KEY)) || META_SEMANAL.inicial);
  } catch {
    return META_SEMANAL.inicial;
  }
}

interface ProgresoState {
  /** Sesiones por semana que el estudiante se propuso. */
  ritmo: number;
  novedades: Novedades | null;
  cambiarRitmo: (n: number) => void;
  /** Cierra la sesión activa y anota lo que se logró con ella. */
  cerrarSesion: () => void;
  olvidar: () => void;
}

export const useProgreso = create<ProgresoState>((set, get) => ({
  ritmo: leerRitmo(),
  novedades: null,
  cambiarRitmo: (n) => {
    const ritmo = acotar(n);
    set({ ritmo });
    try {
      localStorage.setItem(KEY, String(ritmo));
    } catch {
      // sin almacenamiento: dura hasta recargar
    }
  },
  cerrarSesion: () => {
    const antes = progresoActual(get().ritmo);
    useStore.getState().finalizar();
    set({ novedades: novedadesEntre(antes, progresoActual(get().ritmo)) });
  },
  olvidar: () => set({ novedades: null }),
}));

export const progresoActual = (ritmo: number): Progreso => progresoDe(cargarHistorial(), new Date(), ritmo);
