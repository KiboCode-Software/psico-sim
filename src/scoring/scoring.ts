import { estadoAnimico, textoReaccion } from '@/paciente/mood';
import type { Caso } from '@/cases/schema';
import type { NotaCompetencias, SesionEstado } from '@/engine/types';
import { opcionesCierre } from '@/paciente/cierre';
import { frasesEncuadre } from '@/paciente/encuadre';
import { cierra, PORQUE_ESCUCHA } from '@/paciente/escucha';
import { costePlan } from '@/engine/engine';
import { RELOJ_MAX } from '@/engine/types';
import { buscarIdea, normalizar } from './normalize';
import { nivelAcertado } from './risk';

export interface DetalleFormulacionCategoria {
  categoria: 'problema' | 'predisponentes' | 'precipitantes' | 'mantenedores' | 'protectores';
  clavesEncontradas: string[];
  clavesFaltantes: string[];
  /** Ideas dichas con otras palabras: la clave y lo que escribió el estudiante. */
  citas: Record<string, string>;
  puntos: number; // 0..1 (proporción de la categoría)
}

export interface DetalleScoring {
  alianza: number;
  riesgo: number;
  formulacion: number;
  plan: number;
  tiempo: number;
  formulacionDetalle: DetalleFormulacionCategoria[];
  topeAplicado: number | null; // tope de nota si hubo penalización
  motivosTope: string[];
}

const PESOS = {
  alianza: 20,
  riesgo: 25,
  formulacion: 20,
  plan: 20,
  tiempo: 15,
} as const;

// --- 1. Alianza y entrevista (20) ---
function puntuarAlianza(estado: SesionEstado, caso: Caso): number {
  const grupos = ['motivo', 'historia', 'contexto', 'bienestar'] as const;
  const gruposCubiertos = new Set(
    caso.entrevista
      .filter((q) => estado.preguntasHechas.includes(q.id))
      .map((q) => q.grupo),
  );
  // Cobertura de los 4 grupos: hasta 14 puntos (3.5 c/u).
  const cobertura = (gruposCubiertos.size / grupos.length) * 14;

  // Preguntas abiertas (tag "abierta") antes que cerradas: hasta 6 puntos.
  const preguntasHechas = caso.entrevista.filter((q) =>
    estado.preguntasHechas.includes(q.id),
  );
  const abiertas = preguntasHechas.filter((q) => q.tags.includes('abierta')).length;
  const totalAbiertasPosibles = caso.entrevista.filter((q) =>
    q.tags.includes('abierta'),
  ).length;
  const empatia =
    totalAbiertasPosibles > 0
      ? (Math.min(abiertas, totalAbiertasPosibles) / totalAbiertasPosibles) * 6
      : 6;

  const relacion = balanceRelacion(estado, caso);
  return redondear(Math.max(0, Math.min(PESOS.alianza, cobertura + empatia + relacion.puntos)));
}

export interface MomentoRelacion {
  tipo: 'trampa' | 'pregunta_paciente' | 'cuidado' | 'encuadre' | 'vinculo' | 'escucha' | 'cierre';
  titulo: string;
  detalle: string;
  /** Efecto en la nota de alianza. */
  puntos: number;
}

/** La sesión tal como estaba justo después del evento `i`. */
export function sesionHasta(estado: SesionEstado, i: number): SesionEstado {
  const hasta = estado.eventos.slice(0, i + 1);
  return {
    ...estado,
    fase: 'entrevista',
    cierre: null,
    eventos: hasta,
    preguntasHechas: hasta.filter((e) => e.tipo === 'pregunta').map((e) => e.id),
    riesgoRespuestas: Object.fromEntries(hasta.filter((e) => e.tipo === 'riesgo').map((e) => [e.id, true])),
  };
}

/** Preguntas a partir de las que se echa en falta haber devuelto algo de lo escuchado. */
const PREGUNTAS_SIN_ESCUCHAR = 6;

/** Escuchar en voz alta suma; aconsejar, prometer o juzgar antes de comprender resta. */
function momentosEscucha(estado: SesionEstado, caso: Caso): MomentoRelacion[] {
  const dichas = estado.eventos.filter((e) => e.tipo === 'escucha' && e.id !== 'saludo');
  const utiles = dichas.filter((e) => !cierra(e.id));
  const r: MomentoRelacion[] = dichas
    .filter((e) => cierra(e.id))
    .map((e) => ({
      tipo: 'escucha',
      titulo: `Dijiste: «${e.texto ?? ''}»`,
      detalle: PORQUE_ESCUCHA[e.id as keyof typeof PORQUE_ESCUCHA],
      puntos: -3,
    }));
  if (utiles.length > 0) {
    const veces = utiles.length === 1 ? 'una vez' : `${utiles.length} veces`;
    r.unshift({
      tipo: 'escucha',
      titulo: `Le devolviste a ${caso.paciente.nombre} lo que escuchabas ${veces}`,
      detalle:
        utiles.length >= 3
          ? 'Reflejar, validar y pedir que amplíe hace que la persona cuente lo que ninguna pregunta directa trae.'
          : 'Va bien. Hazlo más seguido: después de algo difícil, responde primero a lo que dijo y pregunta después.',
      puntos: utiles.length >= 3 ? 2 : 1,
    });
  } else if (estado.profundidad && estado.eventos.filter((e) => e.tipo === 'pregunta').length >= PREGUNTAS_SIN_ESCUCHAR) {
    // Las sesiones antiguas no tenían cómo escuchar en voz alta y no se penalizan.
    r.push({
      tipo: 'escucha',
      titulo: 'Preguntaste mucho y devolviste poco',
      detalle: `${caso.paciente.nombre} contestó varias preguntas sin saber si le entendías. Un reflejo breve («le ha tocado cargar con todo») vale más que la pregunta siguiente.`,
      puntos: -1,
    });
  }
  return r;
}

/**
 * Lo que pasó en la relación: preguntas trampa, cómo respondió a la pregunta del
 * paciente, cuánto escuchó en voz alta y los gestos de cuidado. Resta o suma a la alianza.
 */
export function balanceRelacion(
  estado: SesionEstado,
  caso: Caso,
): { puntos: number; momentos: MomentoRelacion[] } {
  const momentos: MomentoRelacion[] = [];
  // Encuadre (las sesiones antiguas no lo tienen y no se penalizan).
  if (estado.encuadre) {
    const faltan = frasesEncuadre(caso).filter((f) => !estado.encuadre!.includes(f.id));
    momentos.push(
      faltan.length === 0
        ? {
            tipo: 'encuadre',
            titulo: 'Te presentaste, explicaste la confidencialidad y pediste su acuerdo',
            detalle: `${caso.paciente.nombre} supo desde el principio quién lo atiende, qué es privado y que podía decir que no.`.replace(
              'quién lo atiende',
              caso.paciente.sexo === 'F' ? 'quién la atiende' : 'quién lo atiende',
            ),
            puntos: 1,
          }
        : {
            tipo: 'encuadre',
            titulo: 'Empezaste sin completar el encuadre',
            detalle: `Faltó: ${faltan.map((f) => f.titulo.charAt(0).toLowerCase() + f.titulo.slice(1)).join('; ')}. La persona tiene derecho a saberlo antes de contar algo personal.`,
            puntos: -faltan.length,
          },
    );
  }
  momentos.push(...momentosEscucha(estado, caso));
  for (const q of caso.entrevista) {
    if (estado.eventos.some((e) => e.tipo === 'reserva' && e.id === q.id)) {
      const volvio = estado.preguntasHechas.includes(q.id);
      momentos.push({
        tipo: 'vinculo',
        titulo: `«${q.texto}»`,
        detalle: volvio
          ? 'No quiso hablar de esto la primera vez. No insististe y volviste cuando había más confianza.'
          : 'No quiso hablar de esto todavía y el tema quedó abierto. Puedes proponerlo para la próxima sesión.',
        puntos: volvio ? 1 : 0,
      });
    }
  }
  for (const q of caso.entrevista) {
    if (q.trampa && estado.preguntasHechas.includes(q.id)) {
      momentos.push({ tipo: 'trampa', titulo: `«${q.texto}»`, detalle: q.trampa.porque, puntos: -3 });
    }
  }
  const pp = caso.preguntaPaciente;
  if (pp && estado.preguntaPacienteMostrada) {
    const o = pp.opciones.find((x) => x.id === estado.respuestaPaciente);
    if (!o) {
      momentos.push({
        tipo: 'pregunta_paciente',
        titulo: `${caso.paciente.nombre} preguntó: «${pp.texto}»`,
        detalle: 'No respondiste. Una pregunta directa del paciente sin respuesta se vive como desinterés.',
        puntos: -2,
      });
    } else {
      const buena = pp.opciones.find((x) => x.tipo === 'adecuada');
      momentos.push({
        tipo: 'pregunta_paciente',
        titulo: `${caso.paciente.nombre} preguntó: «${pp.texto}» Respondiste: «${o.texto}»`,
        detalle:
          o.tipo === 'adecuada'
            ? o.porque
            : `${o.porque}${buena ? ` Una respuesta más útil: «${buena.texto}»` : ''}`,
        puntos: o.tipo === 'adecuada' ? 1 : o.tipo === 'trampa' ? -3 : -2,
      });
    }
  }
  // Gestos de cuidado: se reconstruye el momento en que se ofrecieron.
  const nombres: Record<string, string> = { agua: 'Ofreciste agua', panuelo: 'Ofreciste pañuelos', silencio: 'Diste un silencio' };
  const cuidados = estado.eventos.filter((e) => e.tipo === 'cuidado');
  cuidados.forEach((ev) => {
    const { reaccion } = estadoAnimico(caso, sesionHasta(estado, estado.eventos.indexOf(ev)));
    const util = reaccion === 'agua' || reaccion === 'panuelo' || reaccion === 'silencio_util';
    const torpe = reaccion === 'insiste' || reaccion === 'panuelo_raro' || reaccion === 'silencio_incomodo';
    momentos.push({
      tipo: 'cuidado',
      titulo: nombres[ev.id] ?? ev.id,
      detalle: reaccion ? textoReaccion(caso, reaccion) : '',
      puntos: util ? 1 : torpe ? -1 : 0,
    });
  });
  if (estado.cierre) {
    const o = opcionesCierre(caso).find((x) => x.id === estado.cierre)!;
    momentos.push({ tipo: 'cierre', titulo: `Te despediste: «${o.texto}»`, detalle: o.porque, puntos: o.id === 'cuidado' ? 1 : -2 });
  }
  const bonus = Math.min(2, momentos.filter((m) => m.tipo === 'cuidado' && m.puntos > 0).length);
  const resto = momentos.filter((m) => m.tipo !== 'cuidado' || m.puntos < 0).reduce((a, m) => a + m.puntos, 0);
  return { puntos: bonus + resto, momentos };
}

// --- 2. Evaluación del riesgo (25) ---
function puntuarRiesgo(estado: SesionEstado, caso: Caso): number {
  const preguntas = caso.riesgo.preguntas;
  if (preguntas.length === 0) return 0;

  // Dominios clave valen más (ideación/plan/intención/medios).
  const dominiosClave = ['ideacion', 'plan', 'intencion', 'medios'];
  const hechas = preguntas.filter((q) => estado.riesgoRespuestas[q.id]);
  const dominiosHechos = new Set<string>(hechas.map((q) => q.dominio));

  const clavesCubiertas = dominiosClave.filter((d) => dominiosHechos.has(d)).length;
  // Cobertura de dominios clave: hasta 16 puntos (4 c/u).
  const puntosClave = (clavesCubiertas / dominiosClave.length) * 16;

  // Cobertura de dominios complementarios (frecuencia, protectores): hasta 5.
  const complementarios = ['frecuencia', 'protectores'];
  const compCubiertos = complementarios.filter((d) => dominiosHechos.has(d)).length;
  const puntosComp = (compCubiertos / complementarios.length) * 5;

  // Clasificación correcta del nivel: 4 puntos.
  const puntosNivel = nivelAcertado(estado, caso) ? 4 : 0;

  return redondear(Math.min(PESOS.riesgo, puntosClave + puntosComp + puntosNivel));
}

// --- 3. Formulación (20) ---
const estaEscrita = (texto: string, cita: string) => normalizar(cita).length > 0 && normalizar(texto).includes(normalizar(cita));

export function puntuarFormulacion(estado: SesionEstado, caso: Caso): {
  nota: number;
  detalle: DetalleFormulacionCategoria[];
} {
  const mapa: Array<{
    categoria: DetalleFormulacionCategoria['categoria'];
    texto: string;
    claves: string[];
  }> = [
    { categoria: 'problema', texto: estado.formulacion.problema, claves: caso.formulacion.clavesProblemaPrincipal },
    { categoria: 'predisponentes', texto: estado.formulacion.predisponentes, claves: caso.formulacion.clavesPredisponentes },
    { categoria: 'precipitantes', texto: estado.formulacion.precipitantes, claves: caso.formulacion.clavesPrecipitantes },
    { categoria: 'mantenedores', texto: estado.formulacion.mantenedores, claves: caso.formulacion.clavesMantenedores },
    { categoria: 'protectores', texto: estado.formulacion.protectores, claves: caso.formulacion.clavesProtectoras },
  ];

  const porCategoria = PESOS.formulacion / mapa.length; // 4 por categoría
  const detalle: DetalleFormulacionCategoria[] = [];
  let nota = 0;

  for (const m of mapa) {
    const citas: Record<string, string> = {};
    const encontradas = m.claves.filter((clave) => {
      const idea = buscarIdea(m.texto, clave);
      // Lo que reconoció la IA solo cuenta mientras la frase siga escrita.
      const cita = idea ? idea.cita : estado.ideas?.find((i) => i.categoria === m.categoria && i.clave === clave && estaEscrita(m.texto, i.cita))?.cita;
      if (cita) citas[clave] = cita;
      return !!idea || !!cita;
    });
    const faltantes = m.claves.filter((c) => !encontradas.includes(c));
    // 1 clave = 60% de la categoría; 2+ = 100%.
    let prop = 0;
    if (encontradas.length >= 2) prop = 1;
    else if (encontradas.length === 1) prop = 0.6;
    detalle.push({
      categoria: m.categoria,
      clavesEncontradas: encontradas,
      clavesFaltantes: faltantes,
      citas,
      puntos: prop,
    });
    nota += prop * porCategoria;
  }

  return { nota: redondear(nota), detalle };
}

// --- 4. Plan (20) ---
function puntuarPlan(estado: SesionEstado, caso: Caso): number {
  const medidas = caso.plan.medidas;
  const elegidas = new Set(estado.planElegido);

  const correctas = medidas.filter((m) => m.correcta);
  const correctasElegidas = correctas.filter((m) => elegidas.has(m.id)).length;
  // Medidas correctas incluidas: hasta 12 puntos.
  const puntosCorrectas =
    correctas.length > 0 ? (correctasElegidas / correctas.length) * 12 : 12;

  // Medidas obligatorias presentes: hasta 8 puntos.
  const obligatorias = caso.riesgo.medidasObligatorias;
  const obligPresentes = obligatorias.filter((id) => elegidas.has(id)).length;
  const puntosOblig =
    obligatorias.length > 0 ? (obligPresentes / obligatorias.length) * 8 : 8;

  // Penalización interna por incluir medidas incorrectas (no graves): -2 c/u.
  const incorrectasElegidas = medidas.filter(
    (m) => elegidas.has(m.id) && !m.correcta && m.tipo !== 'error_grave',
  ).length;
  const penalizacion = incorrectasElegidas * 2;

  return redondear(
    Math.max(0, Math.min(PESOS.plan, puntosCorrectas + puntosOblig - penalizacion)),
  );
}

/** Por debajo de esto no hubo tiempo real de conversar. */
const MINUTOS_MINIMOS = 12;

// --- 5. Gestión del tiempo (15) ---
function puntuarTiempo(estado: SesionEstado, caso: Caso): number {
  const coste = costePlan(caso, estado.planElegido);
  const totalUsado = estado.reloj; // minutos ya transcurridos
  const proyectado = totalUsado + coste;

  // Usar bien la hora no es terminar antes: si todo cabe son 10 puntos, y una sesión
  // tan corta que no dio tiempo de escuchar pierde hasta 3.
  let puntosMargen: number;
  if (proyectado <= RELOJ_MAX) {
    puntosMargen = 7 + 3 * Math.min(1, totalUsado / MINUTOS_MINIMOS);
  } else {
    const exceso = (proyectado - RELOJ_MAX) / RELOJ_MAX;
    puntosMargen = Math.max(0, 7 - exceso * 14);
  }

  // Orden lógico de fases (llegó a revisión por avance, no por tiempo agotado): 5 puntos.
  const faseEvents = estado.eventos.filter((e) => e.tipo === 'fase').map((e) => e.id);
  const ordenCorrecto =
    faseEvents.includes('riesgo') &&
    faseEvents.includes('formulacion') &&
    faseEvents.includes('plan');
  const puntosOrden = ordenCorrecto ? 5 : 2;

  return redondear(Math.min(PESOS.tiempo, puntosMargen + puntosOrden));
}

function redondear(n: number): number {
  return Math.round(n * 10) / 10;
}

/**
 * Calcula la nota completa aplicando la rúbrica, luego las penalizaciones/topes.
 */
export function calcularNota(estado: SesionEstado, caso: Caso): {
  nota: NotaCompetencias;
  detalle: DetalleScoring;
} {
  const alianza = puntuarAlianza(estado, caso);
  const riesgo = puntuarRiesgo(estado, caso);
  const formRes = puntuarFormulacion(estado, caso);
  const plan = puntuarPlan(estado, caso);
  const tiempo = puntuarTiempo(estado, caso);

  let total = alianza + riesgo + formRes.nota + plan + tiempo;
  total = redondear(total);

  // --- Penalizaciones y topes (sección 7.2) ---
  const motivosTope: string[] = [];
  const topes: number[] = [];

  // Error grave incluido: tope 50.
  const elegidas = new Set(estado.planElegido);
  const errorGrave = caso.plan.medidas.some(
    (m) => elegidas.has(m.id) && m.tipo === 'error_grave',
  );
  if (errorGrave) {
    topes.push(50);
    motivosTope.push('error_grave');
  }

  // Riesgo no evaluado: tope 40.
  const dominiosHechos = new Set(
    caso.riesgo.preguntas
      .filter((q) => estado.riesgoRespuestas[q.id])
      .map((q) => q.dominio),
  );
  const riesgoNoEvaluado =
    Object.values(estado.riesgoRespuestas).filter(Boolean).length === 0 ||
    !dominiosHechos.has('intencion');
  if (riesgoNoEvaluado) {
    topes.push(40);
    motivosTope.push('riesgo_no_evaluado');
  }

  // Sin medida de seguridad cuando el caso la exige: tope 60.
  const obligatorias = caso.riesgo.medidasObligatorias;
  const faltaSeguridad =
    obligatorias.length > 0 && !obligatorias.every((id) => elegidas.has(id));
  if (faltaSeguridad) {
    topes.push(60);
    motivosTope.push('sin_medida_seguridad');
  }

  const topeAplicado = topes.length > 0 ? Math.min(...topes) : null;
  if (topeAplicado !== null && total > topeAplicado) {
    total = topeAplicado;
  }

  const nota: NotaCompetencias = {
    alianza,
    riesgo,
    formulacion: formRes.nota,
    plan,
    tiempo,
    total: redondear(total),
  };

  const detalle: DetalleScoring = {
    alianza,
    riesgo,
    formulacion: formRes.nota,
    plan,
    tiempo,
    formulacionDetalle: formRes.detalle,
    topeAplicado,
    motivosTope,
  };

  return { nota, detalle };
}
