import type { Caso } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { cierra, PORQUE_ESCUCHA } from '@/paciente/escucha';
import { estadoAnimico, textoReaccion, type Reaccion } from '@/paciente/mood';
import { sesionHasta } from './scoring';

export interface Comentario {
  texto: string;
  tono: 'bien' | 'mal' | 'neutro';
}

const TONO: Partial<Record<Reaccion, Comentario['tono']>> = {
  retoma: 'bien',
  silencio_util: 'bien',
  agua: 'bien',
  panuelo: 'bien',
  intrusiva: 'mal',
  interrogatorio: 'mal',
  insistencia: 'mal',
  insiste: 'mal',
  panuelo_raro: 'mal',
  silencio_incomodo: 'mal',
  breve: 'neutro',
  reserva: 'neutro',
  repite: 'neutro',
};

/** Supervisión sobre la transcripción: qué pasó en cada momento que cambió la relación. */
export function comentariosSesion(sesion: SesionEstado, caso: Caso): Map<number, Comentario> {
  const r = new Map<number, Comentario>();
  sesion.eventos.forEach((ev, i) => {
    if (ev.tipo === 'escucha') {
      if (ev.id === 'saludo') return;
      // Una frase unida a la pregunta se comenta junto a ella.
      r.set(ev.unida ? i + 1 : i, {
        texto: PORQUE_ESCUCHA[ev.id as keyof typeof PORQUE_ESCUCHA] ?? '',
        tono: cierra(ev.id) ? 'mal' : 'bien',
      });
      return;
    }
    if (ev.tipo === 'pregunta') {
      const q = caso.entrevista.find((x) => x.id === ev.id);
      if (q?.trampa) {
        r.set(i, { texto: q.trampa.porque, tono: 'mal' });
        return;
      }
    }
    if (ev.tipo === 'respuesta') {
      const o = caso.preguntaPaciente?.opciones.find((x) => x.id === ev.id);
      if (o) r.set(i, { texto: o.porque, tono: o.tipo === 'adecuada' ? 'bien' : 'mal' });
      return;
    }
    if (r.has(i) || !['pregunta', 'reserva', 'repite', 'tema', 'cuidado'].includes(ev.tipo)) return;
    const { reaccion } = estadoAnimico(caso, sesionHasta(sesion, i));
    const tono = reaccion && TONO[reaccion];
    if (reaccion && tono) r.set(i, { texto: textoReaccion(caso, reaccion), tono });
  });
  return r;
}
