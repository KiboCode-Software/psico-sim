import { create } from 'zustand';

/** Las dos partes del recorrido: la recepción y la primera consulta. */
export type Guia = 'recepcion' | 'consulta';

const COMPROMISO = 'psico-sim:compromiso';
const RECORRIDO = 'psico-sim:recorrido';

function leer(clave: string): string {
  try {
    return localStorage.getItem(clave) ?? '';
  } catch {
    return '';
  }
}

function guardar(clave: string, valor: string): void {
  try {
    localStorage.setItem(clave, valor);
  } catch {
    // sin almacenamiento se vuelve a mostrar en la próxima visita
  }
}

interface RecorridoState {
  /** Aceptó el aviso inicial: el recorrido espera hasta entonces. */
  compromiso: boolean;
  vistas: Guia[];
  /** Parte que se pidió repetir desde Ajustes. */
  repetida: Guia | null;
  /** Cuántas veces se pidió: cada una empieza desde el principio. */
  vez: number;
  aceptar: () => void;
  terminar: (...guias: Guia[]) => void;
  repetir: (guia: Guia) => void;
}

export const useRecorrido = create<RecorridoState>((set, get) => ({
  compromiso: leer(COMPROMISO) === '1',
  vistas: leer(RECORRIDO)
    .split(',')
    .filter((g): g is Guia => g === 'recepcion' || g === 'consulta'),
  repetida: null,
  vez: 0,
  aceptar: () => {
    guardar(COMPROMISO, '1');
    set({ compromiso: true });
  },
  terminar: (...guias) => {
    const vistas = [...new Set([...get().vistas, ...guias])];
    guardar(RECORRIDO, vistas.join(','));
    set({ vistas, repetida: null });
  },
  repetir: (guia) => set((s) => ({ repetida: guia, vez: s.vez + 1 })),
}));

/** ¿Toca mostrar esta parte? `puedeArrancar` evita que salga sola a mitad de una sesión. */
export function useToca(guia: Guia, puedeArrancar = true): boolean {
  return useRecorrido((s) => s.repetida === guia || (s.compromiso && puedeArrancar && !s.vistas.includes(guia)));
}
