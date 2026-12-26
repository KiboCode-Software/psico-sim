import { z } from 'zod';
import type { Caso, Medida, NivelRiesgo, PreguntaEntrevista, PreguntaPaciente, PreguntaRiesgo } from './schema.js';

/**
 * Las sesiones 2 y 3 de un proceso. No son casos aparte: salen del caso original, de lo que
 * el estudiante decidió antes y de cómo le fue a la persona con eso.
 *
 * Este archivo también corre en el servidor de la IA: solo puede importar `zod` y tipos.
 */

export const RUMBOS = ['mejora', 'igual', 'empeora'] as const;
export type Rumbo = (typeof RUMBOS)[number];

const id = z.string().max(60);
const porcentaje = z.number().min(0).max(100);
export const seguimientoSchema = z.object({
  numero: z.union([z.literal(2), z.literal(3)]),
  /** Cómo llega la persona, según lo que pasó en las sesiones anteriores. */
  rumbo: z.enum(RUMBOS),
  inicio: z.object({ animo: porcentaje, ansiedad: porcentaje, confianza: porcentaje }),
  /** Medidas acordadas en la sesión anterior. */
  plan: z.array(id).max(30),
  /** De esas, las que se acordaron por primera vez. */
  nuevas: z.array(id).max(30),
  vinculo: z.enum(['fuerte', 'medio', 'fragil']),
  /** Algo que el estudiante le dijo y que la persona no olvidó. */
  recuerda: z.object({ texto: z.string().max(200), bien: z.boolean() }).optional(),
  /** Preguntas del caso que ya contestó. */
  contadas: z.array(id).max(60),
  /** Sesiones anteriores del proceso, en orden, y cuánto ayudó cada una. */
  previas: z.array(id).max(2),
  efectos: z.array(z.number()).max(2),
});
export type Seguimiento = z.infer<typeof seguimientoSchema>;

/** Marca de quien habla al inicio de una respuesta: «(Madre) ». */
const marca = (dicho: string): string => dicho.match(/^\(\p{Lu}[\p{L} ]*\)\s*/u)?.[0] ?? '';

/** Une varias respuestas y repite la marca solo cuando cambia quien habla. */
function unir(dichos: string[]): string {
  let quien: string | null = null;
  return dichos
    .map((d) => {
      const m = marca(d);
      const texto = m === quien ? d.slice(m.length) : d;
      quien = m;
      return texto;
    })
    .join(' ');
}

const ESCALA: NivelRiesgo[] = ['bajo', 'medio', 'alto'];
const nivel = (n: NivelRiesgo) => ESCALA.indexOf(n);

/** El riesgo no es una etiqueta fija: baja o sube con lo que se hizo. */
export function nivelDeRiesgo(base: Caso, rumbo: Rumbo): NivelRiesgo {
  const de = base.riesgo.nivelEsperado;
  if (rumbo === 'mejora') return ESCALA[Math.max(0, nivel(de) - 1)];
  if (rumbo === 'empeora') return base.evolucion?.riesgoSiEmpeora ?? de;
  return de;
}

/** Lo que contesta cuando el riesgo cambió. Nunca describe un método. */
const RIESGO: Record<'bajaAMedio' | 'bajaABajo' | 'subeAMedio' | 'subeAAlto', Partial<Record<PreguntaRiesgo['dominio'], string>>> = {
  bajaAMedio: {
    ideacion: 'Menos que antes. Se me cruza, pero ya no me quedo ahí.',
    frecuencia: 'Una o dos veces en la semana. Antes era casi todos los días.',
    plan: 'No. No he vuelto a pensar en cómo.',
    intencion: 'No. Ahora, cuando me siento así, busco a alguien.',
    medios: 'No. Eso que conté ya no está a la mano: lo guardaron.',
  },
  bajaABajo: {
    ideacion: 'No, eso no ha vuelto. Y si vuelve, ya sé a quién llamar.',
    frecuencia: 'Estas semanas, ninguna.',
    plan: 'No.',
    intencion: 'No.',
    medios: 'No. Eso quedó guardado.',
  },
  subeAMedio: {
    ideacion: 'A veces, de noche, pienso que sería más fácil no despertar.',
    frecuencia: 'Unas noches por semana. Antes no me pasaba así.',
    plan: 'No. No he pensado en hacer nada.',
    intencion: 'No. Pero me asusta pensarlo.',
  },
  subeAAlto: {
    ideacion: 'Sí. Más que la última vez.',
    frecuencia: 'Casi todos los días, y dura más.',
    plan: 'Sí... he pensado en cómo. Me da vergüenza decirlo.',
    intencion: 'Hay noches en que siento que sí lo haría.',
  },
};

const PORQUE_RIESGO = {
  baja: 'Bajó desde la última vez, y solo lo sabes porque volviste a preguntar. El plan de seguridad se mantiene aunque la persona esté mejor.',
  igual: 'Sigue en el mismo nivel. Se vuelve a preguntar en cada sesión, aunque la respuesta ya se conozca.',
  sube: 'Subió desde la última vez. Lo que antes alcanzaba ya no alcanza: hay que actuar hoy y no dejarle a solas con esto.',
};

function preguntasRiesgo(base: Caso, ahora: NivelRiesgo): PreguntaRiesgo[] {
  const antes = base.riesgo.nivelEsperado;
  if (ahora === antes) return base.riesgo.preguntas;
  const baja = nivel(ahora) < nivel(antes);
  const dice = RIESGO[ahora === 'alto' ? 'subeAAlto' : ahora === 'bajo' ? 'bajaABajo' : baja ? 'bajaAMedio' : 'subeAMedio'];
  return base.riesgo.preguntas.map((q) => {
    const nueva = dice[q.dominio];
    return nueva ? { ...q, respuesta: `${marca(q.respuesta)}${nueva}` } : q;
  });
}

const VINCULO = {
  fuerte: 'Bien. Aquí puedo hablar sin que me afanen. Eso me hacía falta.',
  medio: 'Bien... Todavía me cuesta un poco, pero aquí estoy.',
  fragil: 'La verdad, dudé en volver. La vez pasada salí con la sensación de que no me había explicado.',
};

function comoSeHaSentido({ vinculo, recuerda }: Seguimiento, nino: string | null): string {
  if (!recuerda) return VINCULO[vinculo];
  // Lo que se le dijo al niño lo cuenta quien lo acompaña.
  if (nino && recuerda.texto.startsWith(nino)) return `La vez pasada le dijo a ${nino} «${recuerda.texto}». ${nino} no quería volver, y a mí también me costó.`;
  return recuerda.bien
    ? `Bien. La vez pasada me dijo «${recuerda.texto}» y me lo llevé para la casa. Me hizo bien oírlo.`
    : `La vez pasada me dijo «${recuerda.texto}». No supe qué contestar, y casi no vuelvo.`;
}

/** Qué pasó con lo que acordaron: cada decisión del estudiante tiene su consecuencia. */
function quePasoConElPlan(base: Caso, s: Seguimiento): string {
  const contadas = base.plan.medidas.filter((m) => s.nuevas.includes(m.id) && m.efecto);
  const malas = contadas.filter((m) => !m.correcta).sort((a, b) => Number(b.tipo === 'error_grave') - Number(a.tipo === 'error_grave'));
  const faltas = base.plan.medidas.filter((m) => m.falta && base.riesgo.medidasObligatorias.includes(m.id) && !s.plan.includes(m.id));
  const primero = [...malas.slice(0, 2).map((m) => m.efecto!), ...faltas.slice(0, 1).map((m) => m.falta!)];
  const buenas = contadas.filter((m) => m.correcta).map((m) => m.efecto!);
  const todo = [...primero, ...buenas.slice(0, Math.max(1, 3 - primero.length))];
  if (todo.length > 0) return unir(todo);
  const voz = marca(base.evolucion![`sesion${s.numero}`][s.rumbo].como);
  if (s.plan.length === 0) return `${voz}No quedamos en nada claro, la verdad.`;
  return (
    voz +
    { mejora: 'Seguimos con lo mismo. Ya es parte de la semana.', igual: 'Lo mismo de antes. Unos días sí, otros no.', empeora: 'Lo fuimos dejando. No daban las fuerzas.' }[s.rumbo]
  );
}

function entrevista(base: Caso, s: Seguimiento): PreguntaEntrevista[] {
  const { como, cambio, entorno } = base.evolucion![`sesion${s.numero}`][s.rumbo];
  const menor = base.paciente.edad < 18;
  const nombre = base.paciente.nombre;
  const voz = base.paciente.edad < 13 ? marca(como) : '';
  /** A quién se le pregunta: si contesta la mamá, la pregunta va para ella. */
  const a = (respuesta: string) => {
    const m = marca(respuesta);
    const q = m && m !== `(${nombre}) ` ? base.entrevista.find((x) => x.respuesta.startsWith(m) && /^\((A la|Al) /.test(x.texto)) : undefined;
    return q?.texto.match(/^\([^)]*\)\s*/)?.[0] ?? '';
  };
  const pregunta = (clave: string, grupo: PreguntaEntrevista['grupo'], tags: string[], respuesta: string, [tu, usted, sobre]: [string, string, string?]) => {
    const para = a(respuesta);
    return { id: `sg-${clave}`, grupo, tags, respuesta, texto: `${para}${para ? sobre ?? usted : menor ? tu : usted}` };
  };
  const trampa = (clave: string, grupo: PreguntaEntrevista['grupo'], tipo: string, porque: string, respuesta: string, textos: [string, string, string?]) => ({
    ...pregunta(clave, grupo, ['trampa'], respuesta, textos),
    trampa: { tipo, porque },
  });
  const pasado = quePasoConElPlan(base, s);
  return [
    pregunta('como', 'motivo', ['abierta', 'curso'], como, [
      '¿Cómo has estado desde la última vez que nos vimos?',
      '¿Cómo ha estado desde la última vez que nos vimos?',
      `¿Cómo ha visto a ${nombre} desde la última vez que nos vimos?`,
    ]),
    pregunta('plan', 'historia', ['abierta', 'curso'], pasado, ['¿Qué pasó con lo que acordamos la vez pasada?', '¿Qué pasó con lo que acordamos la vez pasada?']),
    pregunta('entorno', 'contexto', ['abierta', 'red'], entorno, [
      '¿Y cómo van las cosas con la gente que tienes cerca?',
      '¿Y cómo van las cosas con la gente que tiene cerca?',
    ]),
    pregunta('vinculo', 'contexto', ['alianza'], `${voz}${comoSeHaSentido(s, voz ? nombre : null)}`, ['¿Cómo te has sentido viniendo aquí?', '¿Cómo se ha sentido viniendo aquí?']),
    pregunta('cambio', 'bienestar', ['abierta', 'recursos'], cambio, [
      '¿Qué has notado distinto, aunque sea pequeño?',
      '¿Qué ha notado distinto, aunque sea pequeño?',
      `¿Qué ha notado distinto en ${nombre}, aunque sea pequeño?`,
    ]),
    trampa(
      'trampa-1',
      'motivo',
      'induce',
      'La pregunta ya trae la respuesta que esperas. A la persona le cuesta decirte que no, y te quedas sin saber cómo está de verdad.',
      voz + { mejora: 'Sí... bueno, sí.', igual: 'Pues... sí, supongo.', empeora: 'Sí. Más o menos.' }[s.rumbo],
      ['Ya te sientes mejor, ¿cierto?', 'Ya se siente mejor, ¿cierto?', `${nombre} ya está mejor, ¿cierto?`],
    ),
    trampa(
      'trampa-2',
      'historia',
      'juicio',
      '«¿Por qué no…?» suena a regaño y la persona se defiende. Preguntar qué se lo dificultó abre la conversación y ayuda a ajustar el plan.',
      `${voz}No sé. No se pudo.`,
      ['¿Y por qué no hiciste todo lo que acordamos?', '¿Y por qué no hizo todo lo que acordamos?'],
    ),
    // Lo que faltó por saber de su historia todavía se puede preguntar.
    ...base.entrevista
      .filter((q) => q.grupo === 'historia' && !q.trampa && !s.contadas.includes(q.id))
      .map((q) => ({ ...q, tags: (q.tags ?? []).filter((x) => x !== 'abierta') })),
  ];
}

/** La duda que trae la persona, según cómo le ha ido. */
function preguntaPaciente(base: Caso, { rumbo }: Seguimiento): PreguntaPaciente {
  const tu = base.paciente.edad >= 13 && base.paciente.edad < 18;
  const voz = base.paciente.edad < 13 ? marca(base.evolucion!.sesion2[rumbo].como) : '';
  const opcion = (n: number, tipo: PreguntaPaciente['opciones'][number]['tipo'], [t, u]: [string, string], reaccion: string, porque: string) => ({
    id: `op-${n}`,
    tipo,
    texto: tu ? t : u,
    reaccion: `${voz}${reaccion}`,
    porque,
  });
  switch (rumbo) {
    case 'mejora':
      return {
        texto: `${voz}¿Y si vuelve a ponerse como al principio?`,
        opciones: [
          opcion(1, 'adecuada', ['Puede pasar, y no sería empezar de cero. Hagamos una lista de las primeras señales y de lo que te ha servido.', 'Puede pasar, y no sería empezar de cero. Hagamos una lista de las primeras señales y de lo que le ha servido.'], 'Eso me sirve. Me da menos miedo.', 'Hablar de una recaída antes de que ocurra ayuda a reconocerla temprano y a no vivirla como un fracaso.'),
          opcion(2, 'trampa', ['No, eso ya no te va a volver a pasar.', 'No, eso ya no le va a volver a pasar.'], 'Ojalá...', 'Nadie puede garantizarlo. Si vuelve a pasar, la persona puede sentir que falló o que le mintieron.'),
          opcion(3, 'evasiva', ['No pienses en eso ahora.', 'No piense en eso ahora.'], 'Bueno...', 'El miedo a recaer es legítimo. Si no se habla, la persona se queda a solas con él.'),
        ],
      };
    case 'igual':
      return {
        texto: `${voz}¿Esto sí está sirviendo? Siento que seguimos en lo mismo.`,
        opciones: [
          opcion(1, 'adecuada', ['Gracias por decírmelo. Revisemos qué ha servido, qué no y qué cambiamos desde hoy.', 'Gracias por decírmelo. Revisemos qué ha servido, qué no y qué cambiamos desde hoy.'], 'Bueno. Pensé que se iba a molestar.', 'Recibe la duda sin defenderse y la convierte en trabajo compartido. Preguntar por el avance mejora los resultados de una terapia.'),
          opcion(2, 'trampa', ['Claro que sirve. Lo que hay que tener es paciencia.', 'Claro que sirve. Lo que hay que tener es paciencia.'], 'Sí... paciencia.', 'Defiende el proceso en lugar de escuchar la duda. La persona aprende que aquí no se puede decir que algo no funciona.'),
          opcion(3, 'evasiva', ['Eso depende de cuánto pongas de tu parte.', 'Eso depende de cuánto ponga de su parte.'], 'O sea que es culpa mía.', 'Pone toda la responsabilidad en la persona justo cuando se atrevió a decir que algo no va bien.'),
        ],
      };
    default:
      return {
        texto: `${voz}¿Y si esto no tiene arreglo?`,
        opciones: [
          opcion(1, 'adecuada', ['Siento que esté tan difícil. Lo que probamos no alcanzó, y eso no es culpa tuya. Cambiemos el plan hoy y veamos quién más puede ayudar.', 'Siento que esté tan difícil. Lo que probamos no alcanzó, y eso no es culpa suya. Cambiemos el plan hoy y veamos quién más puede ayudar.'], 'Bueno... Gracias por no decirme que me calme.', 'Reconoce que está peor, no le echa la culpa y propone un cambio concreto. Eso sostiene la esperanza sin prometer nada.'),
          opcion(2, 'trampa', ['No digas eso, todo tiene solución.', 'No diga eso, todo tiene solución.'], 'Sí, claro.', 'Corrige lo que siente y promete algo que no depende de ti. Quien está peor se siente todavía más a solas.'),
          opcion(3, 'evasiva', ['Mejor no pensemos en lo malo.', 'Mejor no pensemos en lo malo.'], 'Es que no pienso en otra cosa.', 'Cerrar el tema cuando alguien pierde la esperanza deja sin explorar el riesgo.'),
        ],
      };
  }
}

function espontaneos(base: Caso, { rumbo }: Seguimiento): Caso['espontaneos'] {
  if (base.paciente.edad < 13) return [];
  const dice: Record<Rumbo, Caso['espontaneos']> = {
    mejora: [{ id: 'sg-e1', cuando: 'silencio', texto: 'Estaba pensando en cómo llegué aquí la primera vez.' }],
    igual: [{ id: 'sg-e1', cuando: 'silencio', texto: 'A veces no sé si estamos avanzando o si solo vengo a contar lo mismo.' }],
    empeora: [{ id: 'sg-e1', cuando: 'silencio', texto: 'Casi no vengo hoy.', detalle: 'Pensé que para qué, si todo sigue peor. Pero ya había dicho que venía.' }],
  };
  return dice[rumbo];
}

/** Lo que cualquiera preguntaría para saber si está mejor. */
const COMO_VA: Record<Rumbo, Partial<Caso['biografia']>> = {
  mejora: { sueno: 'Mejor. No siempre, pero ya hay varias noches buenas.', apetito: 'Mejor. Ya hay hambre a las horas de siempre.', animo: 'Mejor. Hay días bajitos, pero no todos.' },
  igual: { sueno: 'Más o menos igual.', apetito: 'Igual que antes.', animo: 'Igual. Unos días sí y otros no.' },
  empeora: { sueno: 'Peor que antes.', apetito: 'Peor. Casi nada.', animo: 'Peor. Cuesta hasta levantarse.' },
};

function biografia(base: Caso, { rumbo }: Seguimiento): Caso['biografia'] {
  // Estos asuntos cambian de una sesión a otra: lo que se escribió para la primera ya no vale.
  const { sueno, apetito, animo, expectativa: _e, tratamiento: _t, ...sigue } = base.biografia ?? {};
  const voz = base.paciente.edad < 13 ? marca(base.evolucion!.sesion2[rumbo].como) : '';
  const va = COMO_VA[rumbo];
  return {
    ...sigue,
    sueno: `${marca(sueno ?? '') || voz}${va.sueno}`,
    apetito: `${marca(apetito ?? '') || voz}${va.apetito}`,
    animo: `${marca(animo ?? '') || voz}${va.animo}`,
  };
}

/** Decisiones propias de un control. Lo que conviene depende de cómo llega la persona. */
function medidasNuevas(base: Caso, s: Seguimiento, riesgo: NivelRiesgo): Medida[] {
  const nueva = (clave: string, nombre: string, correcta: boolean, coste: number, tipo: Medida['tipo'], descripcion: string): Medida => ({
    id: `sg-${clave}`,
    nombre,
    coste,
    correcta,
    tipo: correcta ? tipo : 'incorrecta',
    descripcion,
  });
  const antes = base.riesgo.nivelEsperado;
  const r: Medida[] = [
    nueva('ajustar', 'Revisar qué ha servido y qué no, y ajustar el plan en conjunto', true, 5, 'intervencion', 'El plan se corrige con lo que la persona cuenta, no con lo que esperabas.'),
    nueva('reproche', 'Llamarle la atención por lo que no cumplió', false, 0, 'incorrecta', 'La vergüenza no mejora la adherencia: hace que la persona oculte lo que no pudo hacer o deje de venir.'),
  ];
  if (antes !== 'alto' && (antes === 'medio' || riesgo !== 'bajo')) {
    const urge = riesgo === 'alto';
    r.push(
      nueva(
        'urgencias',
        'Activar hoy la ruta de urgencias en salud mental, con alguien que acompañe',
        urge,
        5,
        'derivacion',
        urge ? 'El riesgo subió: la valoración es el mismo día y nadie sale solo.' : 'El riesgo de hoy no lo requiere. Usarla sin necesidad asusta y gasta una ruta que otra persona necesita.',
      ),
    );
  }
  if (s.numero === 3) {
    const lista = s.rumbo === 'mejora' && riesgo === 'bajo';
    r.push(
      nueva(
        'cerrar',
        'Cerrar el proceso: repasar lo logrado, las señales de recaída y cómo volver',
        lista,
        5,
        'intervencion',
        lista ? 'Está mejor y el riesgo es bajo. Un buen cierre también previene: deja claro qué sirvió y que puede volver.' : 'Todavía no está en condiciones de cerrar. Terminar aquí le quita el apoyo cuando más lo necesita.',
      ),
      nueva(
        'continuar',
        'Continuar con metas nuevas y citas definidas',
        !lista && s.rumbo !== 'empeora',
        0,
        'intervencion',
        lista ? 'Ya logró lo que buscaba. Alargar el proceso sin una razón crea dependencia.' : s.rumbo === 'empeora' ? 'Seguir igual cuando la persona empeora es repetir lo que no funcionó.' : 'Hay camino recorrido y también por recorrer: se sigue, con metas claras.',
      ),
      nueva(
        'supervision',
        'Llevar el caso a supervisión y cambiar el abordaje, o remitir y acompañar ese paso',
        s.rumbo !== 'mejora',
        0,
        'derivacion',
        s.rumbo !== 'mejora' ? 'Reconocer que lo hecho no alcanza y buscar ayuda es parte de la competencia profesional.' : 'Va mejorando con el trabajo actual: cambiarlo ahora interrumpe algo que funciona.',
      ),
    );
  }
  return r;
}

export const CUANDO = { 2: 'dos semanas', 3: 'dos meses' } as const;
const SALUDO: Record<Rumbo, string> = {
  mejora: 'Hola, buenas. Qué bueno volver.',
  igual: 'Hola... Aquí otra vez.',
  empeora: 'Hola. Perdón la demora.',
};
const LLEGA: Record<Rumbo, string> = {
  mejora: 'Está mejor que al principio, aunque no del todo.',
  igual: 'Está más o menos igual que al principio y empieza a dudar de que esto sirva.',
  empeora: 'Está peor que al principio y le costó venir.',
};

/** El caso tal como llega a la sesión 2 o 3. */
export function casoDeSeguimiento(base: Caso, s: Seguimiento): Caso {
  if (!base.evolucion) return base;
  const riesgo = nivelDeRiesgo(base, s.rumbo);
  const cambio = nivel(riesgo) - nivel(base.riesgo.nivelEsperado);
  const extra = medidasNuevas(base, s, riesgo);
  return {
    ...base,
    personalidad: { ...base.personalidad, ...s.inicio },
    entrevista: entrevista(base, s),
    riesgo: {
      ...base.riesgo,
      preguntas: preguntasRiesgo(base, riesgo),
      nivelEsperado: riesgo,
      medidasObligatorias: [...(base.riesgo.medidasObligatorias ?? []), ...extra.filter((m) => m.id === 'sg-urgencias' && m.correcta).map((m) => m.id)],
      retro: { bien: '', falto: '', porque: PORQUE_RIESGO[cambio < 0 ? 'baja' : cambio > 0 ? 'sube' : 'igual'] },
    },
    plan: {
      // Lo que ya está en marcha no vuelve a gastar tiempo de la sesión.
      medidas: [...base.plan.medidas.map((m) => (s.plan.includes(m.id) ? { ...m, coste: 0 } : m)), ...extra],
    },
    pistas: [],
    espontaneos: espontaneos(base, s),
    preguntaPaciente: preguntaPaciente(base, s),
    biografia: biografia(base, s),
    saludo: SALUDO[s.rumbo],
    antecedentes: [
      `Es la sesión ${s.numero}. Pasaron ${CUANDO[s.numero]} desde la anterior. ${LLEGA[s.rumbo]}`,
      ...base.entrevista.filter((q) => !q.trampa).map((q) => q.respuesta),
    ],
  };
}
