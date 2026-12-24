import { useState } from 'react';
import { create } from 'zustand';
import type { Caso } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { elegirGesto, estadoAnimico, pausaRespuesta } from './mood';

interface Turno {
  texto: string;
  gesto: string;
}

interface ConversacionState {
  pensando: boolean;
  ultima: Turno | null;
  /** Momento (ms) de la última intervención del terapeuta. */
  ultimaAccion: number;
  marcar: (hace?: number) => void;
  pensar: () => void;
  responder: (t: Turno) => void;
  reiniciar: () => void;
}

/** Lo que el paciente está diciendo ahora (lo lee la escena del consultorio). */
export const useConversacion = create<ConversacionState>((set) => ({
  pensando: false,
  ultima: null,
  ultimaAccion: Date.now(),
  marcar: (hace = 0) => set({ ultimaAccion: Date.now() - hace }),
  pensar: () => set({ pensando: true }),
  responder: (t) => set({ pensando: false, ultima: t }),
  reiniciar: () => set({ pensando: false, ultima: null, ultimaAccion: Date.now() }),
}));

/** Gesto asignado a cada respuesta: cambia de una sesión a otra. */
const gestos = new Map<string, string>();

/**
 * Preguntar con tiempo real: la pregunta se registra de inmediato, y la respuesta
 * aparece tras una pausa que depende de cómo está el paciente.
 */
export function useRespuestas(caso: Caso, sesion: SesionEstado) {
  const [pendientes, setPendientes] = useState<Record<string, true>>({});
  const pensar = useConversacion((s) => s.pensar);
  const responder = useConversacion((s) => s.responder);

  const clave = (id: string) => `${sesion.sesionId}:${id}`;

  const gestoDe = (id: string): string => {
    const k = clave(id);
    if (!gestos.has(k)) gestos.set(k, elegirGesto(caso, estadoAnimico(caso, sesion).estado));
    return gestos.get(k)!;
  };

  /** `texto` es lo que va a contestar; `registrar` guarda la pregunta en la sesión. */
  const preguntar = (id: string, texto: string, registrar: () => void) => {
    const { estado } = estadoAnimico(caso, sesion);
    const ms = pausaRespuesta(caso, estado);
    gestos.set(clave(id), elegirGesto(caso, estado));
    registrar();
    useConversacion.getState().marcar();
    setPendientes((p) => ({ ...p, [id]: true }));
    pensar();
    window.setTimeout(() => {
      setPendientes((p) => {
        const n = { ...p };
        delete n[id];
        return n;
      });
      responder({ texto, gesto: gestoDe(id) });
    }, ms);
  };

  return { pendientes, preguntar, gestoDe };
}
