import { create } from 'zustand';

const KEY = 'psico-sim:ajustes';

export const TAMANOS = [1, 1.15, 1.3] as const;

interface Ajustes {
  /** Índice en TAMANOS. */
  letra: number;
  /** Lee en voz alta lo que dice el paciente. */
  voz: boolean;
  /** Sonido del cuarto y de la lluvia. */
  ambiente: boolean;
  /** Muestra frases sugeridas en la entrevista. */
  guia: boolean;
  /** Sin ayudas en pantalla: solo la persona, tus palabras y tus notas. */
  realista: boolean;
  /** Conversación libre con IA. `null`: todavía no ha decidido. Lo que escribe sale del equipo. */
  ia: boolean | null;
  /** A quién aceptó enviarlo, tal como se le dijo. */
  iaServicio: string | null;
}

const INICIAL: Ajustes = { letra: 0, voz: false, ambiente: false, guia: true, realista: false, ia: null, iaServicio: null };

function leer(): Ajustes {
  try {
    const a = { ...INICIAL, ...(JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Ajustes>) };
    return { ...a, letra: TAMANOS[a.letra] ? a.letra : 0 };
  } catch {
    return INICIAL;
  }
}

interface AjustesState extends Ajustes {
  cambiar: (p: Partial<Ajustes>) => void;
}

export const useAjustes = create<AjustesState>((set, get) => ({
  ...leer(),
  cambiar: (p) => {
    set(p);
    const { letra, voz, ambiente, guia, realista, ia, iaServicio } = get();
    try {
      localStorage.setItem(KEY, JSON.stringify({ letra, voz, ambiente, guia, realista, ia, iaServicio }));
    } catch {
      // sin almacenamiento: el ajuste dura hasta recargar
    }
  },
}));
