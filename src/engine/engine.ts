import type { Caso } from '@/cases/schema';
import { ENCUADRE_IDS } from '@/paciente/encuadre';
import { puedeRetomar, seReserva } from '@/paciente/reserva';
import {
  FASES_CLINICAS,
  RELOJ_MAX,
  formulacionVacia,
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
  };
}

const FASES_CON_PACIENTE = ['llegada', 'entrevista', 'riesgo'] as const;
const conPaciente = (s: SesionEstado) => (FASES_CON_PACIENTE as readonly string[]).includes(s.fase);

/** Ofrecer agua, pañuelos o dar un silencio respetuoso. El silencio toma un minuto. */
export function cuidar(estado: SesionEstado, tipo: Cuidado): boolean {
  if (!conPaciente(estado)) return false;
  if (tipo === 'silencio') avanzarReloj(estado, 1);
  registrar(estado, { tipo: 'cuidado', id: tipo });
  return true;
}

/** Lo que el terapeuta explica antes de la primera pregunta. */
export function decirEncuadre(estado: SesionEstado, id: string): boolean {
  if (estado.fase !== 'llegada' || !(ENCUADRE_IDS as readonly string[]).includes(id)) return false;
  const dichas = (estado.encuadre ??= []);
  if (dichas.includes(id)) return false;
  dichas.push(id);
  registrar(estado, { tipo: 'encuadre', id });
  return true;
}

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
  if (estado.fase !== 'entrevista') return false;
  if (estado.preguntasHechas.includes(idPregunta)) return false;
  if (estado.preguntasHechas.length >= caso.maxPreguntas) return false;
  const existe = caso.entrevista.some((q) => q.id === idPregunta);
  if (!existe || !puedeRetomar(estado, idPregunta)) return false;
  const aplaza = seReserva(caso, estado, idPregunta);
  if (!aplaza) estado.preguntasHechas.push(idPregunta);
  avanzarReloj(estado, RELOJ_COSTE.pregunta);
  registrar(estado, { tipo: aplaza ? 'reserva' : 'pregunta', id: idPregunta, ...(texto ? { texto } : {}) });
  return true;
}

/** Registra una pregunta de riesgo (coste 2 min). Ignora duplicados. */
export function hacerPreguntaRiesgo(estado: SesionEstado, caso: Caso, idPregunta: string): boolean {
  if (estado.fase !== 'riesgo') return false;
  if (estado.riesgoRespuestas[idPregunta]) return false;
  const existe = caso.riesgo.preguntas.some((q) => q.id === idPregunta);
  if (!existe) return false;
  estado.riesgoRespuestas[idPregunta] = true;
  avanzarReloj(estado, RELOJ_COSTE.riesgo);
  registrar(estado, { tipo: 'riesgo', id: idPregunta });
  return true;
}

/** ¿Se cubrieron los dominios mínimos de riesgo (ideación, plan, intención, medios)? */
export function riesgoEvaluado(estado: SesionEstado, caso: Caso): boolean {
  const dominiosRequeridos = ['ideacion', 'plan', 'intencion', 'medios'] as const;
  const dominiosCubiertos = new Set(
    caso.riesgo.preguntas
      .filter((q) => estado.riesgoRespuestas[q.id])
      .map((q) => q.dominio),
  );
  return dominiosRequeridos.every((d) => dominiosCubiertos.has(d));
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
