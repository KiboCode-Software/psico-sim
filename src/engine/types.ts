import type { NivelRiesgo } from '@/cases/schema';
import type { Seguimiento } from '@/cases/seguimiento';

export const FASES = [
  'inicio',
  'llegada',
  'entrevista',
  'riesgo',
  'formulacion',
  'plan',
  'revision',
] as const;

export type Fase = (typeof FASES)[number];

/** Fases que forman el recorrido clínico (sin inicio). */
export const FASES_CLINICAS: Fase[] = [
  'llegada',
  'entrevista',
  'riesgo',
  'formulacion',
  'plan',
  'revision',
];

export const RELOJ_MAX = 60; // minutos simulados de sesión

export interface FormulacionEstudiante {
  problema: string;
  predisponentes: string;
  precipitantes: string;
  mantenedores: string;
  protectores: string;
}

export interface Evento {
  t: number; // minuto del reloj en que ocurrió
  tipo:
    | 'pregunta'
    | 'riesgo'
    | 'medida'
    | 'fase'
    | 'nivel'
    | 'cuidado'
    | 'espontaneo'
    | 'respuesta'
    | 'encuadre'
    | 'reserva'
    | 'cierre'
    | 'escucha' // devolver lo que se oyó, pedir que amplíe, resumir... (id: ClaseEscucha)
    | 'tema' // pregunta fuera del guion del caso (id: tema de la biografía)
    | 'repite'; // volvió a preguntar algo ya contestado (id: la pregunta original)
  id: string;
  /** Palabras propias del estudiante, si no usó la frase sugerida. */
  texto?: string;
  /** Lo que contestó de verdad, cuando no es la respuesta completa del caso. */
  dicho?: string;
  /** Gesto con que lo dijo. Se guarda para que la transcripción sea fiel al recargar. */
  gesto?: string;
  /** Lo redactó la IA a partir del caso, no es el texto escrito en él. */
  ia?: boolean;
  /** Se dijo en la misma frase que la intervención siguiente: no tiene turno propio. */
  unida?: boolean;
}

/** Lo que el terapeuta hace entre pregunta y pregunta. Las cinco últimas cierran a la persona. */
export type ClaseEscucha =
  | 'saludo'
  | 'empatia'
  | 'validacion'
  | 'ampliar'
  | 'resumen'
  | 'minimiza'
  | 'consejo'
  | 'promesa'
  | 'juicio'
  | 'diagnostico';

/** Gestos de cuidado que el terapeuta puede tener con el paciente. */
export type Cuidado = 'agua' | 'panuelo' | 'silencio';

export interface NotaCompetencias {
  alianza: number; // 0-20
  riesgo: number; // 0-25
  formulacion: number; // 0-20
  plan: number; // 0-20
  tiempo: number; // 0-15
  total: number; // 0-100
}

export interface SesionEstado {
  sesionId: string;
  casoId: string;
  reloj: number;
  fase: Fase;
  preguntasHechas: string[];
  riesgoRespuestas: Record<string, boolean>; // id de pregunta de riesgo -> hecha
  nivelElegido: NivelRiesgo | null;
  formulacion: FormulacionEstudiante;
  planElegido: string[]; // ids de medidas
  planConfirmado: boolean;
  eventos: Evento[];
  nota: NotaCompetencias | null;
  retoRespondido: string | null;
  fechaInicio: string; // ISO
  fechaFin: string | null;
  /** Ids de lo que el paciente dijo por iniciativa propia. */
  espontaneos?: string[];
  /** La pregunta del paciente ya apareció en pantalla. */
  preguntaPacienteMostrada?: boolean;
  /** Id de la opción con que el terapeuta respondió la pregunta del paciente. */
  respuestaPaciente?: string | null;
  /** Lo que el terapeuta explicó antes de empezar. Ausente en sesiones antiguas. */
  encuadre?: string[];
  /** Cómo se despidió del paciente. Ausente en sesiones antiguas. */
  cierre?: 'cuidado' | 'promesa' | 'brusco' | null;
  /** Observaciones que el estudiante escribe en su libreta. */
  notasPropias?: string;
  /**
   * Cuánto ha contado de cada asunto: 0 contestó corto, 1 contestó completo, 2 contó el
   * detalle que solo aparece si se siente escuchado. Ausente equivale a 1.
   */
  profundidad?: Record<string, number>;
  /** Solo en las sesiones 2 y 3 de un proceso: de dónde viene y cómo llega la persona. */
  seguimiento?: Seguimiento;
  /** Ideas de la formulación que la IA reconoció dichas con otras palabras, con la cita que lo prueba. */
  ideas?: Idea[];
}

export interface Idea {
  categoria: keyof FormulacionEstudiante;
  clave: string;
  cita: string;
}

export function formulacionVacia(): FormulacionEstudiante {
  return {
    problema: '',
    predisponentes: '',
    precipitantes: '',
    mantenedores: '',
    protectores: '',
  };
}
