import type { Caso, PreguntaEntrevista, PreguntaRiesgo } from '@/cases/schema';
import type { ClaseEscucha, SesionEstado } from '@/engine/types';
import { claseDe, cierra, frasesDe, quitarSaludo, sinTildes, soloColetilla } from './escucha';
import { hablaDeSiMismo, interpretar, interpretarRiesgo, preguntaPorRiesgo, temasDe } from './interpretar';
import { esNino } from './encuadre';
import { estadoAnimico } from './mood';
import { puedeRetomar } from './reserva';

/** Lo que significa, dentro de la sesión, una frase escrita con palabras propias. */
export type Turno = (
  | { tipo: 'ayuda' }
  | { tipo: 'escucha'; clase: ClaseEscucha }
  | { tipo: 'pregunta'; id: string; antes?: ClaseEscucha }
  | { tipo: 'riesgo'; id: string; antes?: ClaseEscucha }
  | { tipo: 'tema'; id: string; dicho: string; antes?: ClaseEscucha }
  | { tipo: 'repite'; id: string; antes?: ClaseEscucha }
  | { tipo: 'espera'; id: string }
  | { tipo: 'duda'; parecidas: PreguntaEntrevista[] }
  | { tipo: 'nada' }
) & {
  /** Es lo más parecido, no algo seguro: si hay IA, ella decide qué se quiso decir. */
  dudosa?: true;
};

/** Preguntas que cualquiera contesta sobre sí mismo sin que el caso tenga que escribirlas. */
function deCajon(texto: string, caso: Caso, sesion: SesionEstado): { id: string; dicho: string } | null {
  const s = sinTildes(texto);
  const { paciente: p, personalidad, ciudad } = caso;
  if (/que edad|cuantos anos (tiene|tienes|cumples?)( usted| tu)?\W*$|(su|tu) edad/.test(s)) return { id: 'edad', dicho: esNino(caso) ? `${p.edad} años.` : `Tengo ${p.edad}.` };
  if (/como (se|te) llamas?( usted)?\W*$|(su|tu) nombre/.test(s)) return { id: 'nombre', dicho: `${p.nombre}.` };
  if (/(con quien (vino|viene|vienes|viniste))|quien (lo|la|te) (trajo|acompano|acompana hoy)|vin(o|iste) sol[oa]/.test(s)) {
    const quien = personalidad.acompanante?.replace(/^su /, 'mi ').replace(/,.*$/, '');
    return { id: 'compania', dicho: quien ? `Vine con ${quien}.` : `Vine ${p.sexo === 'F' ? 'sola' : 'solo'}.` };
  }
  if (/donde (vive|vives|esta viviendo)|en que (barrio|ciudad|parte) (vive|vives)/.test(s)) return { id: 'lugar', dicho: `Aquí en ${ciudad.split(',')[0]}.` };
  if (/(se|te) dedicas?\b|en que (trabaja|trabajas)|(su|tu) (oficio|profesion|ocupacion)|que hace (usted )?en la vida/.test(s) && !caso.biografia.ocupacion)
    return { id: 'ocupacion', dicho: esNino(caso) ? 'Voy al colegio.' : `Soy ${p.ocupacion[0].toLowerCase()}${p.ocupacion.slice(1)}.` };
  if (/como (esta|estas|se siente|te sientes|se encuentra) (hoy|ahora|aqui|en este momento)|como (llega|llegas) hoy/.test(s)) {
    const { estado } = estadoAnimico(caso, sesion);
    const dicho =
      estado.ansiedad >= 60
        ? 'Con nervios, la verdad. No sabía muy bien qué esperar.'
        : estado.animo <= 30
          ? 'Con cansancio. Pero aquí estoy.'
          : estado.confianza >= 60
            ? 'Con más calma que cuando entré.'
            : 'Bien... normal.';
    return { id: 'ahora', dicho: esNino(caso) ? 'Bien.' : dicho };
  }
  return null;
}

/** Maneras de preguntar por lo que pasó entre una sesión y la siguiente. */
const DE_CONTROL: Array<[RegExp, string]> = [
  [/(se|te) (siente|sientes|ha sentido|has sentido)\b.*\b(aqui|conmigo|viniendo|consultas?|sesion(es)?|terapia|este espacio)\b|como (le|te) (parece|ha parecido) (venir|la terapia|esto)/, 'sg-vinculo'],
  [/lo que (le |te |nos )?(acordamos|quedamos|hablamos|propuse|dije|recomende|deje|pedi|habiamos)|en que quedamos|los (acuerdos|ejercicios|compromisos)|\b(pudo|pudiste|pudieron|logro|lograste|alcanzo a|alcanzaste a) (hacer|poner|cumplir|practicar|intentar|probar|aplicar|seguir|llamar)/, 'sg-plan'],
  [/(ha|has|han) (notado|visto|sentido) (algo|algun|alguna|cambios?|diferencias?|mejoria)|que (cambios|avances)|\balgun(a)? (cambio|avance|mejoria|diferencia)|algo (distinto|diferente|nuevo)|que ha (mejorado|sido diferente|cambiado)\W*$/, 'sg-cambio'],
  [/como (estan?|van?|siguen?|andan?|le va|te va|se ha portado|se han portado)\b.*\b(familia|casa|hogar|pareja|espos[oa]|novi[oa]|mama|papa|papas|amig[oa]s?|hij[oa]s?|companer[oa]s|gente)\b|^\W*(y )?(la |su |tu )(familia|casa|pareja)\W*$/, 'sg-entorno'],
  [/como (le|te|les) (ha ido|han ido|fue|va)( (estos|estas|esta|en|desde|todo|ultimamente)\b.*)?\W*$|como (ha|has|han) (estado|seguido|venido|visto|pasado)|como (sigue|sigues|siguen|va|vas|van)( todo| las cosas| usted| tu)?\W*$|que ha pasado (desde|en est)/, 'sg-como'],
];

const preguntadoTema = (s: SesionEstado, id: string) => s.eventos.some((e) => e.tipo === 'tema' && e.id === id);

/**
 * Entiende una intervención escrita: puede saludar, reflejar y preguntar en la misma frase,
 * como en la vida real. Nunca atribuye una pregunta inadecuada que el estudiante no eligió.
 */
export function entender(texto: string, caso: Caso, sesion: SesionEstado): Turno {
  if (hablaDeSiMismo(texto)) return { tipo: 'ayuda' };
  const nombre = caso.paciente.nombre;

  // Una frase que escucha y otra que pregunta: se registran las dos.
  let antes: ClaseEscucha | undefined;
  const resto: string[] = [];
  for (const f of frasesDe(texto)) {
    const util = quitarSaludo(f, nombre);
    // «…, ¿es así?» cierra lo que acaba de decir: no es otra pregunta.
    if (util && soloColetilla(util)) continue;
    const clase = util ? claseDe(util) : 'saludo';
    if (clase && !(clase === 'ampliar' && antes)) antes = pesa(antes, clase);
    else if (util) resto.push(util);
  }
  // «Cuénteme, ¿cómo duerme?» es una sola pregunta, no una invitación a ampliar.
  if (antes === 'ampliar' && resto.length > 0) antes = undefined;
  if (antes && cierra(antes)) return { tipo: 'escucha', clase: antes };
  if (antes && resto.length === 0) return { tipo: 'escucha', clase: antes };
  const pregunta = resto.join(' ');
  if (!pregunta) return { tipo: 'nada' };
  const con = antes ? { antes } : {};

  const reciente = sesion.eventos.slice(-3).some((e) => e.tipo === 'riesgo');
  const deRiesgo = (): PreguntaRiesgo | null => interpretarRiesgo(pregunta, caso, sesion.fase === 'riesgo' || reciente);
  const alRiesgo = (q: PreguntaRiesgo): Turno =>
    sesion.riesgoRespuestas[q.id] ? { tipo: 'repite', id: q.id, ...con } : { tipo: 'riesgo', id: q.id, ...con };

  // Preguntar por el suicidio se contesta siempre que se pregunte.
  if (preguntaPorRiesgo(pregunta) || sesion.fase === 'riesgo') {
    const q = deRiesgo();
    if (q) return alRiesgo(q);
  }

  if (sesion.seguimiento) {
    const id = DE_CONTROL.find(([patron]) => patron.test(sinTildes(pregunta)))?.[1];
    if (id) return { tipo: sesion.preguntasHechas.includes(id) ? 'repite' : 'pregunta', id, ...con };
  }

  const cajon = deCajon(pregunta, caso, sesion);
  if (cajon) return preguntadoTema(sesion, cajon.id) ? { tipo: 'repite', id: `tema:${cajon.id}`, ...con } : { tipo: 'tema', ...cajon, ...con };

  const temas = temasDe(pregunta);
  // Preguntas de adultos hechas a un niño: contesta sin drama y sigue.
  if (esNino(caso) && temas.some((t) => t === 'estadoCivil' || t === 'consumo') && !temas.some((t) => caso.biografia[t]))
    return { tipo: 'tema', id: 'nino', dicho: 'No.', ...con };
  const { directa, firme = 0, parecidas } = interpretar(pregunta, caso.entrevista, nombre);
  // Si el caso tiene su propia respuesta para ese asunto, una sola palabra en común no basta
  // para contestar otra cosa: a «¿Tiene hijos?» no se responde con quién la acompaña.
  const tema = temas.find((t) => caso.biografia[t]);
  if (directa && !(tema && firme < 2)) {
    const duda = firme < 2 ? ({ dudosa: true } as const) : {};
    if (sesion.preguntasHechas.includes(directa.id)) return { tipo: 'repite', id: directa.id, ...con, ...duda };
    if (!puedeRetomar(sesion, directa.id)) return { tipo: 'espera', id: directa.id, ...duda };
    return { tipo: 'pregunta', id: directa.id, ...con, ...duda };
  }
  if (reciente) {
    const q = deRiesgo();
    if (q) return alRiesgo(q);
  }
  if (tema)
    return preguntadoTema(sesion, tema)
      ? { tipo: 'repite', id: `tema:${tema}`, ...con, dudosa: true }
      : { tipo: 'tema', id: tema, dicho: caso.biografia[tema]!, ...con, dudosa: true };
  const libres = parecidas.filter((q) => !sesion.preguntasHechas.includes(q.id) && puedeRetomar(sesion, q.id));
  // Si lo único parecido es una pregunta inadecuada, ofrecerla sería empujar al error.
  if (libres.some((q) => !q.trampa)) return { tipo: 'duda', parecidas: libres };
  return antes ? { tipo: 'escucha', clase: antes, dudosa: true } : { tipo: 'nada' };
}

/** Lleva al guion del caso lo que la IA reconoció en una pregunta hecha con otras palabras. */
export function turnoDeGuion(id: string, caso: Caso, sesion: SesionEstado): Turno | null {
  if (id === 'empatia' || id === 'validacion' || id === 'ampliar' || id === 'resumen') return { tipo: 'escucha', clase: id };
  if (caso.riesgo.preguntas.some((q) => q.id === id)) return { tipo: sesion.riesgoRespuestas[id] ? 'repite' : 'riesgo', id };
  // Una pregunta inadecuada nunca se le atribuye a quien no la eligió.
  if (!caso.entrevista.some((q) => q.id === id && !q.trampa)) return null;
  if (sesion.preguntasHechas.includes(id)) return { tipo: 'repite', id };
  return { tipo: puedeRetomar(sesion, id) ? 'pregunta' : 'espera', id };
}

/** Si en la misma intervención hay varias, cuenta la que más le llega a la persona. */
function pesa(a: ClaseEscucha | undefined, b: ClaseEscucha): ClaseEscucha {
  if (!a) return b;
  const orden = (c: ClaseEscucha) => (cierra(c) ? 0 : c === 'saludo' ? 9 : c === 'ampliar' ? 5 : c === 'empatia' ? 3 : c === 'validacion' ? 2 : 1);
  return orden(b) < orden(a) ? b : a;
}

/** Cuando no entiende, la persona pide que le repitan: no aparece un mensaje del sistema. */
export function pideRepetir(caso: Caso, sesion: SesionEstado): string {
  if (esNino(caso)) return '¿Qué?';
  const xs = caso.personalidad.estilo === 'defensivo'
    ? ['¿Cómo así? No le entiendo.', '¿Qué es lo que me está preguntando?']
    : ['Perdón, ¿cómo me dijo?', 'No le entendí bien. ¿Me lo pregunta de otra forma?'];
  return xs[sesion.eventos.length % xs.length];
}
