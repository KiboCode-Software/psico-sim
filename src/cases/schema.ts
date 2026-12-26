import { z } from 'zod';

/** Niveles de riesgo que el caso puede esperar y el estudiante puede elegir. */
export const nivelRiesgoSchema = z.enum(['bajo', 'medio', 'alto']);
export type NivelRiesgo = z.infer<typeof nivelRiesgoSchema>;

export const grupoEntrevistaSchema = z.enum([
  'motivo',
  'historia',
  'contexto',
  'bienestar',
]);
export type GrupoEntrevista = z.infer<typeof grupoEntrevistaSchema>;

export const retroSchema = z.object({
  bien: z.string(),
  falto: z.string(),
  porque: z.string(),
});
export type Retro = z.infer<typeof retroSchema>;

export const preguntaEntrevistaSchema = z.object({
  id: z.string(),
  grupo: grupoEntrevistaSchema,
  texto: z.string(),
  respuesta: z.string(),
  tags: z.array(z.string()).default([]),
  /**
   * Pregunta trampa: suena bien intencionada pero no ayuda (minimiza, juzga, aconseja,
   * tranquiliza antes de tiempo...). No se distingue en pantalla; se explica en la revisión.
   */
  trampa: z.object({ tipo: z.string(), porque: z.string() }).optional(),
  /**
   * Lo que pasa si el terapeuta no salta a la pregunta siguiente: `reflejo` es una forma de
   * devolverle lo que acaba de decir, y `detalle` lo que cuenta cuando se siente escuchado.
   */
  seguimiento: z.object({ reflejo: z.string(), detalle: z.string() }).optional(),
});
export type PreguntaEntrevista = z.infer<typeof preguntaEntrevistaSchema>;

export const preguntaRiesgoSchema = z.object({
  id: z.string(),
  texto: z.string(),
  respuesta: z.string(),
  tags: z.array(z.string()).default([]),
  /** Dominio de riesgo que cubre: ideacion, frecuencia, plan, intencion, medios, protectores */
  dominio: z.enum([
    'ideacion',
    'frecuencia',
    'plan',
    'intencion',
    'medios',
    'protectores',
  ]),
});
export type PreguntaRiesgo = z.infer<typeof preguntaRiesgoSchema>;

export const tipoMedidaSchema = z.enum([
  'intervencion',
  'seguridad',
  'derivacion',
  'evaluacion',
  'incorrecta',
  'error_grave',
]);
export type TipoMedida = z.infer<typeof tipoMedidaSchema>;

export const medidaSchema = z.object({
  id: z.string(),
  nombre: z.string(),
  coste: z.number().int().min(0),
  correcta: z.boolean(),
  tipo: tipoMedidaSchema,
  descripcion: z.string().optional(),
  /** Lo que la persona cuenta en la sesión siguiente si esta medida se eligió. */
  efecto: z.string().optional(),
  /** Lo que cuenta si era obligatoria y faltó. */
  falta: z.string().optional(),
});
export type Medida = z.infer<typeof medidaSchema>;

export const riesgoSchema = z.object({
  preguntas: z.array(preguntaRiesgoSchema),
  nivelEsperado: nivelRiesgoSchema,
  derivacion: z.string(),
  medidasObligatorias: z.array(z.string()).default([]),
  retro: retroSchema.optional(),
});
export type Riesgo = z.infer<typeof riesgoSchema>;

export const formulacionCasoSchema = z.object({
  clavesProblemaPrincipal: z.array(z.string()),
  clavesPredisponentes: z.array(z.string()),
  clavesPrecipitantes: z.array(z.string()),
  clavesMantenedores: z.array(z.string()),
  clavesProtectoras: z.array(z.string()),
});
export type FormulacionCaso = z.infer<typeof formulacionCasoSchema>;

export const planCasoSchema = z.object({
  medidas: z.array(medidaSchema),
});
export type PlanCaso = z.infer<typeof planCasoSchema>;

export const pistaSchema = z.object({
  id: z.string(),
  texto: z.string(),
  /** Pista obtenida si TODAS estas preguntas (ids de entrevista o riesgo) fueron hechas. */
  obtenidaSi: z.array(z.string()),
});
export type Pista = z.infer<typeof pistaSchema>;

export const slideSchema = z.object({
  titulo: z.string(),
  cuerpo: z.string(),
  imagen: z.string().optional(),
});
export type Slide = z.infer<typeof slideSchema>;

export const retoSchema = z.object({
  pregunta: z.string(),
  opciones: z.array(z.string()),
  respuestaCorrecta: z.string(),
  explicacion: z.string().optional(),
});
export type Reto = z.infer<typeof retoSchema>;

export const pacienteSchema = z.object({
  nombre: z.string(),
  edad: z.number().int(),
  sexo: z.string(),
  ocupacion: z.string(),
});
export type Paciente = z.infer<typeof pacienteSchema>;

/** Áreas clínicas del centro. Añadir aquí un área nueva la muestra en la sala de espera. */
export const AREAS_CLINICAS = ['adultos', 'infancia', 'pareja', 'crisis', 'otros'] as const;
export const areaClinicaSchema = z.enum(AREAS_CLINICAS);
export type AreaClinica = z.infer<typeof areaClinicaSchema>;

/**
 * Especialidades del centro (campos de la psicología en Colombia).
 * Cada caso pertenece a una sola; el estudiante solo ve los de la que eligió.
 */
export const ESPECIALIDADES = [
  'general',
  'clinica',
  'neuropsicologia',
  'educativa',
  'organizacional',
  'juridica',
  'social',
] as const;
export const especialidadSchema = z.enum(ESPECIALIDADES);
export type Especialidad = z.infer<typeof especialidadSchema>;

/** Metadatos del expediente para la sala de espera (filtros, orden, etiquetas). */
export const fichaSchema = z
  .object({
    numero: z.string().default('EXP-000'),
    especialidad: especialidadSchema.default('general'),
    area: areaClinicaSchema.default('adultos'),
    dificultad: z.number().int().min(1).max(3).default(1),
    duracionMin: z.number().int().default(60),
    etiquetas: z.array(z.string()).default([]),
  })
  .default({});
export type Ficha = z.infer<typeof fichaSchema>;

/**
 * Personalidad y estado de ánimo inicial del paciente (0 a 100).
 * El estado cambia en vivo según cómo se conduzca la entrevista.
 */
export const ESTILOS = ['reservado', 'expresivo', 'ansioso', 'defensivo', 'colaborador', 'abatido'] as const;
export const personalidadSchema = z
  .object({
    estilo: z.enum(ESTILOS).default('colaborador'),
    animo: z.number().min(0).max(100).default(50),
    ansiedad: z.number().min(0).max(100).default(40),
    confianza: z.number().min(0).max(100).default(40),
    rasgos: z.array(z.string()).default([]),
    gestos: z.array(z.string()).default([]),
    acompanante: z.string().optional(),
    /** Su manera de ser en la conversación: la usa la IA para contestar como esta persona. */
    caracter: z
      .object({
        /** Cómo habla: ritmo, palabras, manías. */
        habla: z.string(),
        /** Lo que le cuesta decir y cómo lo esquiva. */
        cuesta: z.string(),
        /** Lo que hace que se abra. */
        abre: z.string(),
      })
      .optional(),
  })
  .default({});
export type Personalidad = z.infer<typeof personalidadSchema>;
export type Estilo = (typeof ESTILOS)[number];

/** Lo que el paciente dice por iniciativa propia, según cómo va la sesión. */
export const espontaneoSchema = z.object({
  id: z.string(),
  /** silencio: lleva rato sin que le pregunten · ansiedad: está muy ansioso · confianza: ya confía · riesgo: durante la evaluación del riesgo */
  cuando: z.enum(['silencio', 'ansiedad', 'confianza', 'riesgo']),
  texto: z.string(),
  gesto: z.string().optional(),
  /** Lo que agrega si le devuelven lo que dijo o le piden que amplíe. */
  detalle: z.string().optional(),
});
export type Espontaneo = z.infer<typeof espontaneoSchema>;

/**
 * Asuntos por los que cualquiera preguntaría aunque no estén en el guion del caso. Cada caso
 * responde solo los que sus preguntas de entrevista no cubren.
 */
export const TEMAS_BIOGRAFIA = [
  'inicio',
  'medicamentos',
  'convive',
  'estadoCivil',
  'tieneHijos',
  'apoyo',
  'sueno',
  'apetito',
  'animo',
  'familia',
  'pareja',
  'hijos',
  'amistades',
  'ocupacion',
  'estudio',
  'salud',
  'consumo',
  'infancia',
  'dinero',
  'fe',
  'gustos',
  'tratamiento',
  'expectativa',
] as const;
export type TemaBiografia = (typeof TEMAS_BIOGRAFIA)[number];

/** Una pregunta que el paciente le hace al psicólogo, con respuestas posibles. */
export const preguntaPacienteSchema = z.object({
  texto: z.string(),
  opciones: z.array(
    z.object({
      id: z.string(),
      texto: z.string(),
      tipo: z.enum(['adecuada', 'trampa', 'evasiva']),
      reaccion: z.string(),
      porque: z.string(),
    }),
  ),
});
export type PreguntaPaciente = z.infer<typeof preguntaPacienteSchema>;

const segunRumbo = <T extends z.ZodTypeAny>(x: T) => z.object({ mejora: x, igual: x, empeora: x });
/** Cómo llega la persona a un control: qué cuenta, qué nota distinto y cómo está su gente. */
const momentoSchema = z.object({ como: z.string(), cambio: z.string(), entorno: z.string() });

/** Cómo sigue la vida de la persona según lo que hizo el estudiante. Sin esto, el caso es de una sesión. */
export const evolucionSchema = z.object({
  sesion2: segunRumbo(momentoSchema),
  sesion3: segunRumbo(momentoSchema),
  /** Seis meses después de la última sesión. */
  final: segunRumbo(z.string()),
  /** Nivel al que sube el riesgo si empeora. Si falta, no cambia. */
  riesgoSiEmpeora: nivelRiesgoSchema.optional(),
});
export type Evolucion = z.infer<typeof evolucionSchema>;

export const casoSchema = z.object({
  id: z.string(),
  version: z.number().int(),
  titulo: z.string(),
  ficha: fichaSchema,
  avatar: z.string(),
  escena: z.string(),
  paciente: pacienteSchema,
  personalidad: personalidadSchema,
  motivo: z.string(),
  ciudad: z.string().default('Bogotá'),
  entrevista: z.array(preguntaEntrevistaSchema),
  /** Máximo de preguntas de entrevista permitidas. */
  maxPreguntas: z.number().int().default(20),
  riesgo: riesgoSchema,
  formulacion: formulacionCasoSchema,
  plan: planCasoSchema,
  pistas: z.array(pistaSchema).default([]),
  revision: z.object({ slides: z.array(slideSchema) }),
  reto: retoSchema,
  espontaneos: z.array(espontaneoSchema).default([]),
  preguntaPaciente: preguntaPacienteSchema.optional(),
  biografia: z.record(z.enum(TEMAS_BIOGRAFIA), z.string()).default({}),
  evolucion: evolucionSchema.optional(),
  /** Solo en las sesiones 2 y 3: lo que la persona ya contó antes. No se escribe en el JSON. */
  antecedentes: z.array(z.string()).optional(),
  /** También solo en las sesiones 2 y 3: cómo saluda quien ya conoce el consultorio. */
  saludo: z.string().optional(),
});
export type Caso = z.infer<typeof casoSchema>;

/** Valida y devuelve un caso tipado, lanzando si el JSON no cumple el esquema. */
export function parseCaso(data: unknown): Caso {
  return casoSchema.parse(data);
}
