import type { Caso } from '@/cases/schema';
import type { Seguimiento } from '@/cases/seguimiento';
import { asunto, contestaCorto, cortar, porContar } from '@/paciente/capas';
import { ENCUADRE_IDS, esMenor } from '@/paciente/encuadre';
import { respuestaEscucha } from '@/paciente/escucha';
import { marcaDe, respondeOtro } from '@/paciente/partes';
import { estaAplazada, fraseInsistencia, puedeRetomar, seReserva } from '@/paciente/reserva';
import {
  FASES_CLINICAS,
  RELOJ_MAX,
  formulacionVacia,
  type ClaseEscucha,
  type Cuidado,
  type Evento,
  type Fase,
  type SesionEstado,
} from './types';

/** Genera un uuid v4 válido también fuera del navegador (tests). */
export function nuevoUuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function sesionNueva(caso: Caso): SesionEstado {
  return {
    sesionId: nuevoUuid(),
    casoId: caso.id,
    reloj: 0,
    fase: 'llegada',
    preguntasHechas: [],
    riesgoRespuestas: {},
    nivelElegido: null,
    formulacion: formulacionVacia(),
    planElegido: [],
    planConfirmado: false,
    eventos: [],
    nota: null,
    retoRespondido: null,
    fechaInicio: new Date().toISOString(),
    fechaFin: null,
    espontaneos: [],
    preguntaPacienteMostrada: false,
    respuestaPaciente: null,
    encuadre: [],
    cierre: null,
    notasPropias: '',
    profundidad: {},
  };
}

/**
 * Sesión 2 o 3 de un proceso. Ya se conocen: no se repite el encuadre, y la formulación y el
 * plan siguen donde quedaron para corregirlos con lo que la persona cuente hoy.
 */
export function sesionDeSeguimiento(caso: Caso, seguimiento: Seguimiento, previa: SesionEstado): SesionEstado {
  const { encuadre: _, ...nueva } = sesionNueva(caso);
  const grave = new Set(caso.plan.medidas.filter((m) => m.tipo === 'error_grave').map((m) => m.id));
  return {
    ...nueva,
    seguimiento,
    formulacion: { ...previa.formulacion },
    ...(previa.ideas ? { ideas: previa.ideas } : {}),
    planElegido: seguimiento.plan.filter((id) => !grave.has(id) && !id.startsWith('sg-')),
  };
}

const FASES_CON_PACIENTE = ['llegada', 'entrevista', 'riesgo'] as const;
const enConversacion = (s: SesionEstado) => s.fase === 'entrevista' || s.fase === 'riesgo';
const conPaciente = (s: SesionEstado) => (FASES_CON_PACIENTE as readonly string[]).includes(s.fase);

/** Ofrecer agua, pañuelos o dar un silencio respetuoso. El silencio toma un minuto. */
export function cuidar(estado: SesionEstado, tipo: Cuidado): boolean {
  if (!conPaciente(estado)) return false;
  if (tipo === 'silencio') avanzarReloj(estado, 1);
  registrar(estado, { tipo: 'cuidado', id: tipo });
  return true;
}

/**
 * Lo que el terapeuta explica antes de la primera pregunta (1 min). Con palabras propias
 * puede cubrir varios puntos de una vez: `unida` marca los que van en la misma frase.
 */
export function decirEncuadre(
  estado: SesionEstado,
  id: string,
  propias: { texto?: string; dicho?: string; unida?: boolean } = {},
): boolean {
  if (estado.fase !== 'llegada' || !(ENCUADRE_IDS as readonly string[]).includes(id)) return false;
  const dichas = (estado.encuadre ??= []);
  if (dichas.includes(id)) return false;
  dichas.push(id);
  if (!propias.unida) avanzarReloj(estado, RELOJ_COSTE.escucha);
  registrar(estado, { tipo: 'encuadre', id, ...propias });
  return true;
}

/**
 * Escuchar en voz alta: reflejar, validar, pedir que amplíe, resumir (1 min). Con `unida`
 * la frase va pegada a la pregunta que sigue y no tiene respuesta ni tiempo propios.
 */
export function escuchar(
  estado: SesionEstado,
  caso: Caso,
  clase: ClaseEscucha,
  texto: string,
  unida = false,
): boolean {
  if (!conPaciente(estado)) return false;
  // Antes de la entrevista solo hay saludos: la persona todavía no ha contado nada.
  if (estado.fase === 'llegada' && clase !== 'saludo') return false;
  if (unida) {
    registrar(estado, { tipo: 'escucha', id: clase, texto, unida });
    return true;
  }
  const { dicho, avance } = respuestaEscucha(caso, estado, clase);
  if (avance) (estado.profundidad ??= {})[avance.clave] = avance.nivel;
  if (clase !== 'saludo') avanzarReloj(estado, RELOJ_COSTE.escucha);
  registrar(estado, { tipo: 'escucha', id: clase, texto, dicho });
  return true;
}

/** Una pregunta que el caso no tiene en su guion, pero que la persona sabe contestar (1 min). */
export function preguntarTema(estado: SesionEstado, id: string, texto: string, dicho: string): boolean {
  if (!enConversacion(estado) || estado.eventos.some((e) => e.tipo === 'tema' && e.id === id)) return false;
  avanzarReloj(estado, RELOJ_COSTE.pregunta);
  registrar(estado, { tipo: 'tema', id, texto, dicho });
  return true;
}

/**
 * Volver a preguntar algo ya contestado (1 min). Si la primera vez contestó corto, ahora
 * cuenta el resto; si ya lo contó todo, lo recuerda en una frase.
 */
export function repetirPregunta(estado: SesionEstado, caso: Caso, id: string, texto: string): boolean {
  if (!enConversacion(estado)) return false;
  const mas = porContar(caso, estado, 'pregunta', id);
  let dicho = mas?.texto;
  if (mas) (estado.profundidad ??= {})[mas.clave] = mas.nivel;
  // Insistir en un tema que pidió dejar para después no lo abre.
  else if (estaAplazada(estado, id)) dicho = fraseInsistencia(caso);
  else {
    const antes =
      caso.entrevista.find((q) => q.id === id)?.respuesta ??
      caso.riesgo.preguntas.find((q) => q.id === id)?.respuesta ??
      estado.eventos.find((e) => e.tipo === 'tema' && `tema:${e.id}` === id)?.dicho;
    if (!antes) return false;
    const marca = marcaDe(antes);
    const recuerda = respondeOtro(caso, antes) || !esMenor(caso) ? 'Como le decía' : 'Ya dije';
    dicho = `${marca}${recuerda}: ${enMinuscula(cortar(antes.slice(marca.length)).primera, caso)}`;
  }
  avanzarReloj(estado, RELOJ_COSTE.pregunta);
  registrar(estado, { tipo: 'repite', id, texto, dicho });
  return true;
}

/** «Como le decía: duermo mal». Un nombre propio conserva su mayúscula. */
function enMinuscula(frase: string, caso: Caso): string {
  const [primera] = frase.split(/[\s,.;:]/);
  if (primera === caso.paciente.nombre || /^[¿¡«]/.test(frase)) return frase;
  return frase.charAt(0).toLowerCase() + frase.slice(1);
}

/** ¿Hay algo dicho por la persona a lo que se pueda responder? */
export const hayAsunto = (estado: SesionEstado): boolean => asunto(estado) !== null;

/** Despedida, después de confirmar el plan. Solo ocurre una vez. */
export function cerrarSesion(estado: SesionEstado, tipo: NonNullable<SesionEstado['cierre']>): boolean {
  if (estado.fase !== 'plan' || !estado.planConfirmado || estado.cierre) return false;
  estado.cierre = tipo;
  registrar(estado, { tipo: 'cierre', id: tipo });
  return true;
}

/** El paciente dijo algo por iniciativa propia (queda en las notas). */
export function registrarEspontaneo(estado: SesionEstado, caso: Caso, id: string): boolean {
  const lista = (estado.espontaneos ??= []);
  if (lista.includes(id) || !caso.espontaneos.some((e) => e.id === id)) return false;
  lista.push(id);
  registrar(estado, { tipo: 'espontaneo', id });
  return true;
}

export function mostrarPreguntaPaciente(estado: SesionEstado): void {
  estado.preguntaPacienteMostrada = true;
}

/** El terapeuta responde la pregunta que le hizo el paciente. */
export function responderPaciente(estado: SesionEstado, caso: Caso, opcion: string): boolean {
  if (estado.respuestaPaciente) return false;
  if (!caso.preguntaPaciente?.opciones.some((o) => o.id === opcion)) return false;
  estado.respuestaPaciente = opcion;
  registrar(estado, { tipo: 'respuesta', id: opcion });
  return true;
}

export const RELOJ_COSTE = {
  pregunta: 1, // conversar también toma tiempo
  riesgo: 2, // cada pregunta de riesgo cuesta 2 min
  escucha: 1, // devolver lo que se oyó, o explicar el encuadre
} as const;

/** Avanza el reloj sin pasar del máximo. Devuelve los minutos realmente aplicados. */
export function avanzarReloj(estado: SesionEstado, minutos: number): number {
  const antes = estado.reloj;
  estado.reloj = Math.min(RELOJ_MAX, estado.reloj + Math.max(0, minutos));
  return estado.reloj - antes;
}

export function tiempoRestante(estado: SesionEstado): number {
  return Math.max(0, RELOJ_MAX - estado.reloj);
}

export function relojAgotado(estado: SesionEstado): boolean {
  return estado.reloj >= RELOJ_MAX;
}

function registrar(estado: SesionEstado, evento: Omit<Evento, 't'>): void {
  estado.eventos.push({ t: estado.reloj, ...evento });
}

/**
 * Registra una pregunta de entrevista (1 min). Ignora duplicados. Si el paciente aún
 * no tiene confianza para ese tema, queda aplazada y se puede retomar más adelante.
 */
export function hacerPregunta(
  estado: SesionEstado,
  caso: Caso,
  idPregunta: string,
  texto?: string,
): boolean {
  if (!enConversacion(estado)) return false;
  if (estado.preguntasHechas.includes(idPregunta)) return false;
  if (estado.preguntasHechas.length >= caso.maxPreguntas) return false;
  const q = caso.entrevista.find((x) => x.id === idPregunta);
  if (!q || !puedeRetomar(estado, idPregunta)) return false;
  const propias = texto ? { texto } : {};
  if (seReserva(caso, estado, idPregunta)) {
    avanzarReloj(estado, RELOJ_COSTE.pregunta);
    registrar(estado, { tipo: 'reserva', id: idPregunta, ...propias });
    return true;
  }
  const corto = contestaCorto(caso, estado, q);
  estado.preguntasHechas.push(idPregunta);
  (estado.profundidad ??= {})[idPregunta] = corto ? 0 : 1;
  avanzarReloj(estado, RELOJ_COSTE.pregunta);
  registrar(estado, {
    tipo: 'pregunta',
    id: idPregunta,
    ...propias,
    ...(corto ? { dicho: cortar(q.respuesta).primera } : {}),
  });
  return true;
}

/**
 * Registra una pregunta de riesgo (coste 2 min). Ignora duplicados. También se puede hacer
 * durante la entrevista: si el tema aparece, no se le pide a la persona que espere.
 */
export function hacerPreguntaRiesgo(
  estado: SesionEstado,
  caso: Caso,
  idPregunta: string,
  texto?: string,
): boolean {
  if (!enConversacion(estado)) return false;
  if (estado.riesgoRespuestas[idPregunta]) return false;
  const existe = caso.riesgo.preguntas.some((q) => q.id === idPregunta);
  if (!existe) return false;
  estado.riesgoRespuestas[idPregunta] = true;
  avanzarReloj(estado, RELOJ_COSTE.riesgo);
  registrar(estado, { tipo: 'riesgo', id: idPregunta, ...(texto ? { texto } : {}) });
  return true;
}

/** Dominios mínimos de riesgo: sin ellos no se puede clasificar el nivel. */
export const DOMINIOS_MINIMOS = ['ideacion', 'plan', 'intencion', 'medios'] as const;

/** ¿Se cubrieron los dominios mínimos de riesgo (ideación, plan, intención, medios)? */
export function riesgoEvaluado(estado: SesionEstado, caso: Caso): boolean {
  return dominiosFaltantes(estado, caso).length === 0;
}

/** Dominios mínimos por los que todavía no se ha preguntado. */
export function dominiosFaltantes(estado: SesionEstado, caso: Caso): Array<(typeof DOMINIOS_MINIMOS)[number]> {
  const dominiosCubiertos = new Set(
    caso.riesgo.preguntas
      .filter((q) => estado.riesgoRespuestas[q.id])
      .map((q) => q.dominio),
  );
  return DOMINIOS_MINIMOS.filter((d) => !dominiosCubiertos.has(d));
}

/** Coste total en minutos de las medidas elegidas. */
export function costePlan(caso: Caso, planElegido: string[]): number {
  return planElegido.reduce((acc, id) => {
    const m = caso.plan.medidas.find((x) => x.id === id);
    return acc + (m?.coste ?? 0);
  }, 0);
}

export function alternarMedida(estado: SesionEstado, caso: Caso, idMedida: string): boolean {
  if (estado.fase !== 'plan') return false;
  const existe = caso.plan.medidas.some((m) => m.id === idMedida);
  if (!existe) return false;
  const idx = estado.planElegido.indexOf(idMedida);
  if (idx >= 0) {
    estado.planElegido.splice(idx, 1);
  } else {
    estado.planElegido.push(idMedida);
    registrar(estado, { tipo: 'medida', id: idMedida });
  }
  return true;
}

/** Reglas de transición hacia adelante. Devuelve null si la transición no es válida. */
export function puedeAvanzar(estado: SesionEstado, caso: Caso): { ok: boolean; motivo?: string } {
  switch (estado.fase) {
    case 'llegada':
    case 'entrevista':
      return { ok: true };
    case 'riesgo':
      if (!riesgoEvaluado(estado, caso)) {
        return { ok: false, motivo: 'riesgo_incompleto' };
      }
      if (estado.nivelElegido === null) {
        return { ok: false, motivo: 'nivel_sin_elegir' };
      }
      return { ok: true };
    case 'formulacion':
      return { ok: true };
    case 'plan':
      if (!estado.planConfirmado) {
        return { ok: false, motivo: 'plan_sin_confirmar' };
      }
      return { ok: true };
    case 'revision':
      return { ok: false, motivo: 'fase_final' };
    default:
      return { ok: false };
  }
}

function siguienteFaseClinica(fase: Fase): Fase | null {
  const idx = FASES_CLINICAS.indexOf(fase);
  if (idx < 0 || idx >= FASES_CLINICAS.length - 1) return null;
  return FASES_CLINICAS[idx + 1];
}

/** Intenta avanzar a la siguiente fase respetando las reglas. */
export function avanzarFase(estado: SesionEstado, caso: Caso): { ok: boolean; motivo?: string } {
  const permiso = puedeAvanzar(estado, caso);
  if (!permiso.ok) return permiso;
  const siguiente = siguienteFaseClinica(estado.fase);
  if (!siguiente) return { ok: false, motivo: 'fase_final' };
  estado.fase = siguiente;
  registrar(estado, { tipo: 'fase', id: siguiente });
  return { ok: true };
}

/** Si el reloj llega a 0, cierra la fase activa y salta a revisión. */
export function cerrarPorTiempo(estado: SesionEstado): boolean {
  if (relojAgotado(estado) && estado.fase !== 'revision') {
    estado.fase = 'revision';
    registrar(estado, { tipo: 'fase', id: 'revision' });
    return true;
  }
  return false;
}

export function elegirNivel(estado: SesionEstado, nivel: SesionEstado['nivelElegido']): void {
  estado.nivelElegido = nivel;
  if (nivel) registrar(estado, { tipo: 'nivel', id: nivel });
}

export function confirmarPlan(estado: SesionEstado): void {
  estado.planConfirmado = true;
}
