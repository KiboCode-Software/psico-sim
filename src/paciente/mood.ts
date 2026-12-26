import type { Caso, Estilo } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { FASES_CLINICAS } from '@/engine/types';

export interface EstadoAnimo {
  animo: number;
  ansiedad: number;
  confianza: number;
}

export type Reaccion =
  | 'abre'
  | 'neutral'
  | 'intrusiva'
  | 'honesto'
  | 'defensivo'
  | 'alivio'
  | 'cierra'
  | 'agua'
  | 'agua_rechaza'
  | 'insiste'
  | 'panuelo'
  | 'panuelo_raro'
  | 'silencio_util'
  | 'silencio_incomodo'
  | 'respuesta_bien'
  | 'respuesta_floja'
  | 'encuadre'
  | 'reserva'
  | 'retoma'
  | 'breve'
  | 'saludo'
  | 'escuchado'
  | 'amplia'
  | 'resumen'
  | 'interrogatorio'
  | 'repite'
  | 'insistencia'
  | 'cierre_bien'
  | 'cierre_flojo';

/** A partir de aquí, otra pregunta sin escuchar se siente como un interrogatorio. */
const RACHA_MAX = 4;

const limitar = (n: number) => Math.max(0, Math.min(100, n));

/** Hablar de gustos, metas o apoyos es una puerta de entrada, no una intromisión. */
const TEMAS_AMABLES = ['protector', 'meta', 'recursos'];

/** ¿Está conmovido (llorando o a punto)? Decide si los pañuelos tienen sentido. */
export function conmovido(e: EstadoAnimo): boolean {
  return e.animo <= 34 || (e.ansiedad >= 72 && e.animo <= 48);
}

/** Expresión del rostro y el cuerpo según el estado. */
export type Expresion = 'neutral' | 'triste' | 'tenso' | 'aliviado';
export function expresionDe(e: EstadoAnimo): Expresion {
  if (e.animo <= 30) return 'triste';
  // La angustia de quien ya confía se ve como dolor; la de quien no, como defensa.
  if (e.ansiedad >= 66 && e.confianza >= 45) return 'triste';
  if (e.ansiedad >= 66 || e.confianza <= 24) return 'tenso';
  if (e.confianza >= 62 && e.ansiedad <= 48) return 'aliviado';
  return 'neutral';
}

/**
 * Estado de ánimo del paciente a partir de su personalidad y de lo que ha pasado en
 * la sesión, en el orden en que pasó. Es determinista: la misma sesión produce el
 * mismo estado (también al recargar). La variación en vivo se suma encima con useVivo.
 */
export function estadoAnimico(
  caso: Caso,
  sesion: SesionEstado,
): { estado: EstadoAnimo; reaccion: Reaccion | null } {
  const p = caso.personalidad;
  const e: EstadoAnimo = { animo: p.animo, ansiedad: p.ansiedad, confianza: p.confianza };
  let reaccion: Reaccion | null = null;
  let preguntas = 0;
  let aguas = 0;
  let panuelos = 0;
  /** Preguntas seguidas sin devolverle nada de lo que contó. */
  let racha = 0;
  let silencios = 0;
  let silenciosSeguidos = 0;
  let escuchas = 0;
  let resumenes = 0;
  const vistos = new Set<string>();
  const aplazadas = new Set<string>();
  const ajustar = () => {
    e.animo = limitar(e.animo);
    e.ansiedad = limitar(e.ansiedad);
    e.confianza = limitar(e.confianza);
  };

  const pregunta = (id: string) => {
    const q = caso.entrevista.find((x) => x.id === id);
    if (!q) return;
    const i = preguntas++;
    if (q.trampa) {
      e.confianza -= 9;
      e.ansiedad += 4;
      e.animo -= 3;
      reaccion = 'cierra';
    } else if (aplazadas.has(id)) {
      // Respetó el "todavía no" y volvió con calma: eso construye confianza.
      e.confianza += 6;
      e.ansiedad -= 3;
      reaccion = 'retoma';
    } else if (q.grupo === 'bienestar' && i < 3 && !q.tags.some((x) => TEMAS_AMABLES.includes(x))) {
      e.confianza -= 6;
      e.ansiedad += 5;
      reaccion = 'intrusiva';
    } else if (q.tags.includes('abierta')) {
      e.confianza += 7;
      e.ansiedad -= 3;
      reaccion = 'abre';
    } else {
      e.confianza += 2;
      reaccion = 'neutral';
    }
    if (sesion.profundidad?.[id] === 0) reaccion = 'breve';
    interrogar();
  };

  /** Pregunta tras pregunta, la entrevista empieza a sentirse como un cuestionario. */
  const interrogar = () => {
    racha++;
    if (racha <= RACHA_MAX) return;
    e.confianza -= 3;
    if (reaccion !== 'cierra' && reaccion !== 'intrusiva') reaccion = 'interrogatorio';
  };

  const escucha = (clase: string, unida: boolean) => {
    if (clase === 'saludo') {
      e.confianza += 1;
      reaccion = 'saludo';
    } else if (['minimiza', 'consejo', 'promesa', 'juicio', 'diagnostico'].includes(clase)) {
      e.confianza -= 8;
      e.ansiedad += 4;
      e.animo -= 3;
      reaccion = 'cierra';
    } else {
      racha = 0;
      if (clase === 'ampliar') {
        e.confianza += 2;
        reaccion = 'amplia';
      } else if (clase === 'resumen') {
        // Resumir sin haber escuchado no resume nada; repetirlo tampoco suma.
        e.confianza += preguntas >= 3 && ++resumenes <= 2 ? 6 : 1;
        e.ansiedad -= 3;
        reaccion = 'resumen';
      } else {
        e.confianza += ++escuchas > 4 ? 1 : unida ? 3 : 5;
        e.ansiedad -= 2;
        reaccion = 'escuchado';
      }
    }
  };

  const riesgo = (id: string) => {
    if (!caso.riesgo.preguntas.some((q) => q.id === id)) return;
    if (e.confianza >= 45) {
      e.ansiedad += 3;
      e.confianza += 1;
      reaccion = 'honesto';
    } else {
      e.ansiedad += 5;
      e.confianza -= 3;
      reaccion = 'defensivo';
    }
  };

  const cuidado = (tipo: string) => {
    if (tipo === 'agua') {
      aguas++;
      if (aguas > 1) {
        e.confianza -= 2;
        reaccion = 'insiste';
      } else if (p.estilo === 'defensivo' && e.confianza < 40) {
        e.confianza += 1;
        reaccion = 'agua_rechaza';
      } else {
        e.ansiedad -= e.ansiedad >= 55 ? 10 : 4;
        e.confianza += 4;
        reaccion = 'agua';
      }
    } else if (tipo === 'panuelo') {
      panuelos++;
      if (conmovido(e) && panuelos === 1) {
        e.confianza += 6;
        e.animo += 2;
        reaccion = 'panuelo';
      } else {
        e.confianza -= 3;
        e.ansiedad += 2;
        reaccion = 'panuelo_raro';
      }
    } else if (tipo === 'silencio') {
      racha = 0;
      silencios++;
      silenciosSeguidos++;
      if (silenciosSeguidos > 1) {
        // Un silencio acoge; uno detrás de otro deja a la persona sola.
        e.confianza -= 2;
        e.ansiedad += 4;
        reaccion = 'silencio_incomodo';
      } else if (silencios > 4) {
        reaccion = 'neutral';
      } else if (e.animo <= 42 || e.ansiedad >= 55 || p.estilo === 'reservado') {
        e.confianza += 5;
        e.ansiedad -= 3;
        reaccion = 'silencio_util';
      } else if (p.estilo === 'ansioso' || p.estilo === 'expresivo') {
        e.ansiedad += 4;
        reaccion = 'silencio_incomodo';
      } else {
        e.confianza += 1;
        reaccion = 'neutral';
      }
    }
  };

  const respuesta = (id: string) => {
    const o = caso.preguntaPaciente?.opciones.find((x) => x.id === id);
    if (!o) return;
    if (o.tipo === 'adecuada') {
      e.confianza += 9;
      e.ansiedad -= 5;
      reaccion = 'respuesta_bien';
    } else if (o.tipo === 'trampa') {
      // Alivia un momento, pero no construye confianza real.
      e.ansiedad -= 2;
      e.confianza -= 3;
      reaccion = 'respuesta_floja';
    } else {
      e.confianza -= 8;
      e.ansiedad += 4;
      reaccion = 'respuesta_floja';
    }
  };

  for (const ev of sesion.eventos) {
    if (['pregunta', 'riesgo', 'respuesta', 'escucha', 'tema', 'repite', 'reserva'].includes(ev.tipo)) silenciosSeguidos = 0;
    if (ev.tipo === 'escucha') escucha(ev.id, !!ev.unida);
    else if (ev.tipo === 'tema') {
      e.confianza += 2;
      reaccion = 'neutral';
      interrogar();
    } else if (ev.tipo === 'repite') {
      const insiste = aplazadas.has(ev.id) && !vistos.has(ev.id);
      e.confianza -= insiste ? 4 : 1;
      reaccion = insiste ? 'insistencia' : 'repite';
    } else if (ev.tipo === 'pregunta') {
      vistos.add(ev.id);
      pregunta(ev.id);
    } else if (ev.tipo === 'riesgo') {
      vistos.add(ev.id);
      riesgo(ev.id);
    } else if (ev.tipo === 'cuidado') cuidado(ev.id);
    else if (ev.tipo === 'respuesta') respuesta(ev.id);
    else if (ev.tipo === 'encuadre') {
      // Saber quién lo atiende y qué pasará con lo que cuente baja la incertidumbre.
      e.confianza += 4;
      e.ansiedad -= 2;
      reaccion = 'encuadre';
    } else if (ev.tipo === 'reserva') {
      aplazadas.add(ev.id);
      e.ansiedad += 2;
      reaccion = 'reserva';
    }
    ajustar();
  }
  // Sesiones antiguas o armadas a mano sin eventos.
  for (const id of sesion.preguntasHechas) if (!vistos.has(id)) (pregunta(id), ajustar());
  for (const q of caso.riesgo.preguntas)
    if (sesion.riesgoRespuestas[q.id] && !vistos.has(q.id)) (riesgo(q.id), ajustar());

  if (FASES_CLINICAS.indexOf(sesion.fase) > FASES_CLINICAS.indexOf('riesgo')) {
    e.ansiedad -= 12;
    e.animo += 8;
    e.confianza += 4;
    reaccion = 'alivio';
  }
  if (sesion.cierre === 'cuidado') {
    e.confianza += 6;
    e.ansiedad -= 6;
    e.animo += 4;
    reaccion = 'cierre_bien';
  } else if (sesion.cierre) {
    e.confianza -= sesion.cierre === 'brusco' ? 10 : 4;
    e.ansiedad += 5;
    reaccion = 'cierre_flojo';
  }
  ajustar();

  return { estado: { ...e }, reaccion };
}

const g = (caso: Caso, f: string, m: string) => (caso.paciente.sexo === 'F' ? f : m);

/** Etiqueta del estado, como la escribiría un terapeuta en sus notas. */
export function etiquetaAnimo(caso: Caso, e: EstadoAnimo): string {
  if (e.ansiedad >= 75) return g(caso, 'Muy ansiosa', 'Muy ansioso');
  if (e.animo <= 25) return g(caso, 'Abatida', 'Abatido');
  if (e.confianza <= 25) return g(caso, 'Desconfiada', 'Desconfiado');
  if (e.ansiedad >= 55) return g(caso, 'Tensa', 'Tenso');
  if (e.confianza >= 65) return 'En confianza';
  return g(caso, 'Tranquila', 'Tranquilo');
}

export function nivelTexto(v: number): string {
  if (v >= 67) return 'Alta';
  if (v >= 34) return 'Media';
  return 'Baja';
}

export function textoReaccion(caso: Caso, r: Reaccion): string {
  const n = caso.paciente.nombre;
  switch (r) {
    case 'abre':
      return `${n} se abre un poco más con la pregunta abierta.`;
    case 'neutral':
      return `${n} responde, sin extenderse.`;
    case 'intrusiva':
      return `${n} se incomoda: es una pregunta muy personal para tan temprano.`;
    case 'honesto':
      return `${n} responde con honestidad, aunque le cuesta.`;
    case 'defensivo':
      return `${n} se pone a la defensiva: todavía no hay suficiente confianza.`;
    case 'alivio':
      return `${n} parece ${g(caso, 'aliviada', 'aliviado')} después de hablar.`;
    case 'cierra':
      return `${n} se queda un momento en silencio y responde más corto.`;
    case 'agua':
      return `${n} recibe el vaso con las dos manos y toma un sorbo. Se ${g(caso, 'nota más tranquila', 'nota más tranquilo')}.`;
    case 'agua_rechaza':
      return `${n} dice que no con la cabeza, pero el ofrecimiento no le pasa desapercibido.`;
    case 'insiste':
      return `${n} señala que todavía tiene agua. Parece un poco incómod${g(caso, 'a', 'o')} con tanta atención.`;
    case 'panuelo':
      return `${n} toma un pañuelo y se seca los ojos. Agradece en voz baja.`;
    case 'panuelo_raro':
      return `${n} mira la caja de pañuelos, extrañad${g(caso, 'a', 'o')}: no está llorando.`;
    case 'silencio_util':
      return `En el silencio, ${n} respira hondo y parece ordenar lo que quiere decir.`;
    case 'silencio_incomodo':
      return `El silencio pone nervios${g(caso, 'a', 'o')} a ${n}; mira a los lados esperando la siguiente pregunta.`;
    case 'respuesta_bien':
      return `${n} asiente. La respuesta le dio claridad.`;
    case 'respuesta_floja':
      return `${n} acepta la respuesta, pero algo no le termina de convencer.`;
    case 'encuadre':
      return `${n} te escucha y asiente. Saber a qué atenerse le da seguridad.`;
    case 'reserva':
      return `${n} prefiere no entrar ahí todavía. Dale tiempo y vuelve más adelante.`;
    case 'retoma':
      return `${n} retoma el tema. Notó que no le insististe.`;
    case 'breve':
      return `${n} contesta corto. Quizá hay más: devuélvele lo que escuchaste o pídele que amplíe.`;
    case 'saludo':
      return `${n} te devuelve el saludo.`;
    case 'escuchado':
      return `${n} levanta la mirada: siente que le estás escuchando.`;
    case 'amplia':
      return `${n} busca las palabras. Le diste espacio para contarlo a su manera.`;
    case 'resumen':
      return `${n} te sigue con atención mientras ordenas lo que ha contado.`;
    case 'interrogatorio':
      return `Van varias preguntas seguidas y ${n} empieza a contestar por cumplir. Devuélvele algo de lo que te ha dicho.`;
    case 'repite':
      return `${n} nota que eso ya te lo había contado.`;
    case 'insistencia':
      return `${n} te pidió dejar ese tema para después y siente que le insistes.`;
    case 'cierre_bien':
      return `${n} se despide con más calma de la que traía.`;
    case 'cierre_flojo':
      return `${n} se levanta despacio, como si le faltara algo por decir.`;
  }
}

const EXTRA_ESTILO: Record<Estilo, number> = {
  reservado: 500,
  abatido: 700,
  defensivo: 300,
  ansioso: 0,
  colaborador: 0,
  expresivo: -250,
};

/** Milisegundos que tarda en responder: depende de su estilo, ansiedad y confianza. */
export function pausaRespuesta(caso: Caso, e: EstadoAnimo): number {
  const ms =
    450 + e.ansiedad * 5 + (100 - e.confianza) * 6 + EXTRA_ESTILO[caso.personalidad.estilo] +
    Math.random() * 600;
  return Math.round(Math.max(400, Math.min(3200, ms)));
}

/** Gesto no verbal: mezcla los propios del paciente con los de su estado actual. */
export function elegirGesto(caso: Caso, e: EstadoAnimo, extras: string[] = [], anterior?: string): string {
  const pool = [...caso.personalidad.gestos, ...extras];
  if (e.ansiedad >= 60) pool.push('Respira rápido.', 'Se mueve en el sillón.');
  if (e.confianza < 35) pool.push('Duda antes de responder.', 'Responde mirando a otro lado.');
  if (e.confianza >= 60) pool.push('Te mira a los ojos.', 'Se relaja en el sillón.');
  if (e.animo <= 30) pool.push('Suspira.', 'Habla despacio, sin energía.');
  // El mismo gesto dos veces seguidas parece un tic de la pantalla, no de la persona.
  const nuevos = pool.filter((x) => x !== anterior);
  return nuevos[Math.floor(Math.random() * nuevos.length)] ?? 'Te escucha en silencio.';
}

const ESPERA: Record<Estilo, string[]> = {
  ansioso: ['mueve la pierna sin parar.', 'mira el reloj a cada rato.'],
  abatido: ['mira al piso.', 'suspira despacio.'],
  reservado: ['mira por la ventana.', 'se acomoda en la silla sin hablar con nadie.'],
  defensivo: ['cruza los brazos.', 'mira la puerta con desconfianza.'],
  expresivo: ['comenta algo con la recepcionista.', 'hojea una revista.'],
  colaborador: ['llena el formulario de ingreso.', 'espera con paciencia.'],
};

/** Lo que hace el paciente mientras espera su turno. */
export function gestoEspera(caso: Caso): string {
  const propios = caso.personalidad.gestos.map((x) => x.charAt(0).toLowerCase() + x.slice(1));
  const pool = [...ESPERA[caso.personalidad.estilo], ...propios];
  return `${caso.paciente.nombre} ${pool[Math.floor(Math.random() * pool.length)]}`;
}

/** Color de la ropa: estable por paciente, para las siluetas de las escenas. */
const ROPA = ['#6f8f7f', '#8a6f9e', '#b07d4f', '#5c7da0', '#a0645c', '#7d8a4f', '#4f7d86', '#9e7a5c'];
export function colorRopa(id: string): string {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return ROPA[h % ROPA.length];
}

/** Gestos que dejan los cuidados del terapeuta (el vaso de agua, el pañuelo). */
export function gestosDeCuidado(caso: Caso, sesion: SesionEstado): string[] {
  const r: string[] = [];
  if (sesion.eventos.some((ev) => ev.tipo === 'cuidado' && ev.id === 'agua'))
    r.push('Toma un sorbo de agua.', 'Sostiene el vaso entre las manos.');
  if (sesion.eventos.some((ev) => ev.tipo === 'cuidado' && ev.id === 'panuelo'))
    r.push('Aprieta el pañuelo en la mano.');
  return caso.personalidad.estilo === 'defensivo' ? r.slice(0, 1) : r;
}

/** Lo que dice en voz alta al recibir un cuidado. */
export function fraseCuidado(caso: Caso, r: Reaccion | null): string | null {
  switch (r) {
    case 'agua':
      return caso.paciente.edad < 13 ? 'Gracias...' : 'Gracias, sí me hacía falta.';
    case 'agua_rechaza':
      return 'No, así estoy bien.';
    case 'insiste':
      return 'Todavía tengo, gracias.';
    case 'panuelo':
      return 'Perdón... gracias.';
    case 'panuelo_raro':
      return '¿Pañuelos? No, estoy bien.';
    default:
      return null;
  }
}
