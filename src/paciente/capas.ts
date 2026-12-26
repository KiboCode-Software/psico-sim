import type { Caso, PreguntaEntrevista } from '@/cases/schema';
import type { Evento, SesionEstado } from '@/engine/types';
import { estadoAnimico } from './mood';
import { marcaDe, respondeOtro } from './partes';

/**
 * Nadie contesta con un párrafo completo a un desconocido. Con poca confianza la persona
 * dice lo mínimo; si el terapeuta le devuelve lo que oyó o le pide que amplíe, cuenta el
 * resto, y si se siente escuchada, aparece el detalle que ninguna pregunta directa trae.
 */
const CONFIANZA_COMPLETA = 45;
const CONFIANZA_DETALLE = 30;
/** Lo que toca la seguridad se responde siempre completo: no se esconde información de riesgo. */
const SIEMPRE_COMPLETO = ['seguridad', 'ideacion', 'ideacion_pasiva', 'riesgo', 'alerta', 'trampa'];

/** Primera idea de la respuesta y lo que queda por contar. */
export function cortar(respuesta: string): { primera: string; resto: string } {
  const frases = respuesta.split(/(?<=[.!?…])\s+(?=[¿¡\p{Lu}])/u);
  let n = 1;
  while (n < frases.length && frases.slice(0, n).join(' ').length < 22) n++;
  return { primera: frases.slice(0, n).join(' '), resto: frases.slice(n).join(' ') };
}

/** ¿Va a contestar solo lo mínimo? Se decide en el momento en que le preguntan. */
export function contestaCorto(caso: Caso, sesion: SesionEstado, q: PreguntaEntrevista): boolean {
  if (q.trampa || q.tags.some((x) => SIEMPRE_COMPLETO.includes(x))) return false;
  if (respondeOtro(caso, q.respuesta) || !cortar(q.respuesta).resto) return false;
  return estadoAnimico(caso, sesion).estado.confianza < CONFIANZA_COMPLETA;
}

const CON_VOZ: Evento['tipo'][] = ['pregunta', 'tema', 'espontaneo', 'riesgo', 'reserva', 'respuesta'];

/** De qué se está hablando: lo último que contó la persona. */
export function asunto(sesion: SesionEstado): Evento | null {
  return [...sesion.eventos].reverse().find((e) => CON_VOZ.includes(e.tipo)) ?? null;
}

export interface PorContar {
  clave: string;
  texto: string;
  nivel: number;
}

/** Lo siguiente que contaría sobre una pregunta o una confidencia, si le dan espacio. */
export function porContar(caso: Caso, sesion: SesionEstado, tipo: Evento['tipo'], id: string): PorContar | null {
  const { confianza } = estadoAnimico(caso, sesion).estado;
  if (tipo === 'espontaneo') {
    const e = caso.espontaneos.find((x) => x.id === id);
    const clave = `esp:${id}`;
    if (!e?.detalle || (sesion.profundidad?.[clave] ?? 1) >= 2) return null;
    return { clave, texto: e.detalle, nivel: 2 };
  }
  const q = tipo === 'pregunta' ? caso.entrevista.find((x) => x.id === id) : undefined;
  if (!q || !sesion.preguntasHechas.includes(id)) return null;
  const nivel = sesion.profundidad?.[id] ?? 1;
  if (nivel === 0) return { clave: id, texto: `${marcaDe(q.respuesta)}${cortar(q.respuesta).resto}`, nivel: 1 };
  if (nivel === 1 && q.seguimiento && (confianza >= CONFIANZA_DETALLE || respondeOtro(caso, q.respuesta)))
    return { clave: id, texto: q.seguimiento.detalle, nivel: 2 };
  return null;
}

/** Todo lo que ha contado sobre una pregunta hasta ahora (para las notas). */
export function loContado(sesion: SesionEstado, q: PreguntaEntrevista): string {
  const nivel = sesion.profundidad?.[q.id] ?? 1;
  if (nivel === 0) return cortar(q.respuesta).primera;
  if (nivel === 2 && q.seguimiento)
    return `${q.respuesta} ${marcaDe(q.respuesta) ? q.seguimiento.detalle.replace(/^\([^)]*\)\s*/, '') : q.seguimiento.detalle}`;
  return q.respuesta;
}
