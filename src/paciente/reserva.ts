import type { Caso } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { esNino } from './encuadre';
import { estadoAnimico } from './mood';
import { respondeOtro } from './partes';

/**
 * Nadie le cuenta todo a un desconocido. Si todavía no hay confianza suficiente para
 * un tema, el paciente lo aplaza. La información no se pierde: se puede retomar más
 * adelante, y la segunda vez siempre responde.
 *
 * Lo relacionado con la seguridad nunca se aplaza: el simulador no debe enseñar que
 * hay que "ganarse" una respuesta sobre el riesgo.
 */
const CONFIANZA_NECESARIA: Record<string, number> = {
  consumo: 50,
  sustancias: 50,
  antecedente: 45,
  antecedentes: 45,
  acoso: 40,
  animo: 40,
  conflicto: 40,
  discriminacion: 40,
  duelo: 40,
  emocion: 40,
  hecho: 40,
  pareja: 40,
  precipitante: 35,
};
const NUNCA_SE_APLAZA = ['seguridad', 'ideacion', 'ideacion_pasiva', 'riesgo', 'trampa'];
/** Intervenciones que deben pasar antes de volver a un tema aplazado. */
const ESPERA_RETOMAR = 2;

const veces = (s: SesionEstado, id: string) =>
  s.eventos.filter((e) => e.tipo === 'reserva' && e.id === id).length;

export function seReserva(caso: Caso, sesion: SesionEstado, id: string): boolean {
  const q = caso.entrevista.find((x) => x.id === id);
  if (!q || q.trampa || q.tags.some((x) => NUNCA_SE_APLAZA.includes(x))) return false;
  // Si responde el acompañante, no depende de la confianza del paciente.
  if (respondeOtro(caso, q.respuesta)) return false;
  if (veces(sesion, id) > 0) return false;
  const necesaria = Math.max(0, ...q.tags.map((x) => CONFIANZA_NECESARIA[x] ?? 0));
  return estadoAnimico(caso, sesion).estado.confianza < necesaria;
}

/** ¿El tema quedó aplazado y todavía no se ha respondido? */
export function estaAplazada(sesion: SesionEstado, id: string): boolean {
  return veces(sesion, id) > 0 && !sesion.preguntasHechas.includes(id);
}

/** Volver de inmediato sería insistir: antes tienen que pasar otras cosas. */
export function puedeRetomar(sesion: SesionEstado, id: string): boolean {
  const i = sesion.eventos.map((e) => e.tipo === 'reserva' && e.id === id).lastIndexOf(true);
  if (i < 0) return true;
  const despues = sesion.eventos
    .slice(i + 1)
    .filter((e) => ['pregunta', 'reserva', 'cuidado', 'respuesta', 'escucha', 'tema', 'riesgo'].includes(e.tipo));
  return despues.length >= ESPERA_RETOMAR;
}

export function fraseReserva(caso: Caso): string {
  if (esNino(caso)) return 'Eso no lo quiero contar todavía.';
  switch (caso.personalidad.estilo) {
    case 'defensivo':
      return '¿Y eso qué tiene que ver? Prefiero no hablar de eso ahora.';
    case 'reservado':
      return 'Mmm... de eso todavía me cuesta hablar.';
    case 'ansioso':
      return 'Es que hablar de eso me da nervios. ¿Podemos dejarlo para después?';
    case 'abatido':
      return 'Ahora no tengo fuerzas para hablar de eso.';
    case 'expresivo':
      return 'Uy, eso es largo... mejor más adelante.';
    default:
      return '¿Podemos hablar de eso más adelante?';
  }
}

/** Lo que contesta si le insisten en un tema que pidió dejar para después. */
export function fraseInsistencia(caso: Caso): string {
  if (esNino(caso)) return 'Que no quiero.';
  switch (caso.personalidad.estilo) {
    case 'defensivo':
      return 'Ya le dije que de eso no.';
    case 'ansioso':
      return 'Es que todavía no puedo... ¿podemos seguir con otra cosa?';
    case 'abatido':
    case 'reservado':
      return 'Todavía no, por favor.';
    default:
      return 'Más adelante, sí. Ahora prefiero que no.';
  }
}
