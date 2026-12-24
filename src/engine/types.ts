import type { NivelRiesgo } from '@/cases/schema';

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
  tipo: 'pregunta' | 'riesgo' | 'medida' | 'fase' | 'nivel' | 'cuidado' | 'espontaneo' | 'respuesta' | 'encuadre' | 'reserva' | 'cierre';
  id: string;
  /** Palabras propias del estudiante, si no usó la frase sugerida. */
  texto?: string;
}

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
