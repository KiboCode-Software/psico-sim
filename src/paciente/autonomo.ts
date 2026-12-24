import { useEffect, useRef } from 'react';
import type { Caso, Espontaneo } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { useStore } from '@/app/store';
import { usePausa } from '@/centro/estadoPausa';
import { useRecorrido } from '@/centro/estadoRecorrido';
import { useConversacion } from './conversacion';
import { estadoAnimico } from './mood';

const SEG = 1000;
/** Mínimo entre dos iniciativas del paciente. */
const ENTRE_INICIATIVAS = 24 * SEG;

/**
 * El paciente tiene vida propia: si el silencio se alarga, si la ansiedad sube o si
 * ya hay confianza, dice cosas por iniciativa propia. También puede hacerle una
 * pregunta al terapeuta. Cada iniciativa ocurre una sola vez por sesión.
 */
export function usePacienteAutonomo(caso: Caso, sesion: SesionEstado): void {
  const ultimaIniciativa = useRef(Date.now() - ENTRE_INICIATIVAS);
  const ref = useRef({ caso, sesion });
  ref.current = { caso, sesion };

  useEffect(() => {
    const id = window.setInterval(() => {
      const { caso, sesion } = ref.current;
      if (sesion.fase !== 'entrevista' && sesion.fase !== 'riesgo') return;
      const conv = useConversacion.getState();
      // En pausa o durante el recorrido el paciente espera; mientras el estudiante escribe, no lo interrumpe.
      if (conv.pensando || usePausa.getState().modo || useRecorrido.getState().repetida) return;
      const foco = document.activeElement;
      if (foco instanceof HTMLInputElement && foco.type === 'text' && foco.value.trim()) return;
      const ahora = Date.now();
      const quieto = ahora - conv.ultimaAccion;
      if (ahora - ultimaIniciativa.current < ENTRE_INICIATIVAS && quieto < 30 * SEG) return;
      if (quieto < 5 * SEG) return;

      const { estado } = estadoAnimico(caso, sesion);
      const store = useStore.getState();

      // 1. Una pregunta directa al terapeuta, después de las primeras preguntas.
      const pp = caso.preguntaPaciente;
      const preguntas = sesion.preguntasHechas.length;
      if (pp && !sesion.preguntaPacienteMostrada && (preguntas >= 2 || sesion.fase === 'riesgo')) {
        store.mostrarPreguntaPaciente();
        conv.responder({ texto: pp.texto, gesto: 'Te mira, esperando una respuesta.' });
        ultimaIniciativa.current = ahora;
        return;
      }

      // 2. Lo que dice por iniciativa propia.
      const dichos = sesion.espontaneos ?? [];
      const libre = (e: Espontaneo) => !dichos.includes(e.id);
      const cumple = (e: Espontaneo): boolean => {
        switch (e.cuando) {
          case 'silencio':
            return quieto >= 26 * SEG;
          case 'ansiedad':
            return estado.ansiedad >= 66 && quieto >= 8 * SEG;
          case 'confianza':
            return estado.confianza >= 58 && preguntas >= 3 && quieto >= 8 * SEG;
          case 'riesgo':
            return sesion.fase === 'riesgo' && quieto >= 12 * SEG;
        }
      };
      const e = caso.espontaneos.find((x) => libre(x) && cumple(x));
      if (!e) return;
      store.espontaneo(e.id);
      conv.responder({ texto: e.texto, gesto: e.gesto ?? 'Habla sin que le pregunten.' });
      ultimaIniciativa.current = ahora;
    }, 2500);
    return () => window.clearInterval(id);
  }, []);
}
