import type { Caso, Estilo } from '@/cases/schema';
import type { ClaseEscucha, SesionEstado } from '@/engine/types';
import { asunto, porContar } from './capas';
import { esMenor, esNino } from './encuadre';
import { estadoAnimico } from './mood';
import { marcaDe, respondeOtro } from './partes';

/**
 * Escuchar también es hablar: reflejar, validar, pedir que amplíe, resumir. Este módulo
 * reconoce esas intervenciones en lo que escribe el estudiante y decide qué contesta la
 * persona. Todo ocurre en el navegador.
 */
export const CIERRAN: ClaseEscucha[] = ['minimiza', 'consejo', 'promesa', 'juicio', 'diagnostico'];
export const cierra = (c: string): boolean => (CIERRAN as string[]).includes(c);

export const sinTildes = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[¿¡"«»]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

/** Patrones de alta precisión: ante la duda no se clasifica como algo que cierra. */
const DANINAS: Array<[ClaseEscucha, RegExp]> = [
  [
    'minimiza',
    /no es para tanto|no es tan grave|no exagere|(esta|estas) exagerando|ech(e|a)le ganas|pon(ga|le)(le)? (ganas|animo)|hay (gente|personas|otros) (que esta |que estan )?(mucho )?peor|podria (ser|haber sido) peor|(piense|piensa) (en )?positivo|(vea|ve|mire|mira) el lado (bueno|positivo)|por lo menos (usted |tu )?(esta|estas|tiene|tienes)|no llor(e|es)\b|sea fuerte|tiene(s)? que ser fuerte|super(e|a)lo|ya paso,? (olvid|deje)|animese|son bobadas|es normal a su edad/,
  ],
  [
    'promesa',
    /todo (va a|le va a|te va a) (estar|salir) bien|(le|te) (prometo|aseguro|garantizo)|(ya|eso|esto) se (le |te )?(va a pasar|pasa rapido|pasa pronto|quita)|(ya )?vera(s)? (que|como) .*\b(pasa|mejora|sale|arregla|olvida|va a)\b|con el tiempo (todo |eso |esto |ya )*(se )?(le |te )?(pasa|cura|mejora|olvida|arregla)\b|(pasa|cura|olvida|arregla) con el tiempo|el tiempo (todo )?lo cura|va(s)? a (estar|quedar) (perfecto|como nuevo|como nueva|bien pronto)|no (se preocupe|te preocupes)(?!.*(tiempo|prisa|afan|necesit|cuando quiera))/,
  ],
  [
    'juicio',
    /(es|fue) (su|tu) culpa|la culpa es (suya|tuya)|(por|en) que (estaba|estabas) pensando|que irresponsable|(no )?(le|te) da verguenza|eso (esta|estuvo) (muy )?mal (hecho)?|como se le ocurre|como se te ocurre|(usted|tu) se lo busco|es (muy )?(debil|flojo|floja|cobarde|egoista)/,
  ],
  [
    'diagnostico',
    /(lo que )?(usted |tu )?(tiene|tienes|sufre de|padece( de)?) (es )?(una |un )?(depresion|ansiedad generalizada|trastorno|toc\b|bipolar|tdah|deficit de atencion|esquizofren|estres postraumatico|demencia|alzheimer|dislexia|autismo)|(usted|tu) (es|eres|esta|estas) (bipolar|depresiv|loc[oa]\b|enferm[oa] mental)/,
  ],
  [
    'consejo',
    /^(pues |bueno,? |mire,? |entonces )?(usted |tu )?(deberia(s)?|tiene(s)? que|debe(s)?)(?! (de )?(ser|estar|sentir|haber|doler|pesar|costar)) |^(yo que usted|yo que tu|yo de usted|en su lugar,? yo|en tu lugar,? yo)|lo (mejor|que tiene que hacer) (es|seria) que|(le|te) (recomiendo|aconsejo) que/,
  ],
];

const SALUDO =
  /^(hola|buen[oa]s( (dias|tardes|noches))?|buen dia|bienvenid[oa]|mucho gusto|(como (esta|estas|le va|te va|se encuentra|amanecio))( (hoy|usted))?|que gusto( (verl[oa]|conocerl[oa]))?|(siga|pase|sientese|sigue|sientate)( (por favor|adelante))?|(pongase|ponte) comod[oa]|gracias por venir)[\s,.!?]*/;

const AMPLIAR =
  /(cuent[ea]me|digame|dime|hableme|hablame|expliqueme|explicame|quisiera saber|me (puede|puedes|podria|podrias) (contar|decir|explicar|hablar)) (un poco |un poquito |algo )?mas|^(y )?(que mas|como asi|a que se refiere|a que te refieres|por ejemplo|como es eso|como fue eso|siga|continue|sigue|aja|mjm+|si\?|y entonces|y eso|cuent[ea]me|digame|en que sentido|que quiere(s)? decir)( con eso| de eso| eso| sobre eso)?[\s?.…]*$|(puede|podria|puedes|podrias) (ampliar|profundizar|darme un ejemplo|explicarme (eso|mejor|un poco))|(deme|dame|me da|me das) un ejemplo|^(y )?que (siente|sintio|sientes|sentiste|piensa|penso|piensas|pensaste) (en ese momento|con eso)/;

const RESUMEN =
  /^(entonces,? |bueno,? |a ver,? |dejeme |dejame )*(si (le |te )?(entiendo|entendi|comprendi) bien|en resumen|resumiendo|para resumir|recapitul|(le |te )?resum|hasta (aqui|ahora) (le |te )?(escucho|he escuchado|entiendo|he entendido|me ha)|lo que (le |te )?(escucho|he escuchado|entiendo|me ha contado) (es|hasta)|dejeme ver si (le )?entendi|voy a repetir lo que)/;

const VALIDACION =
  /(tiene|tienen) (todo el )?sentido|es (muy |totalmente |completamente )?(normal|comprensible|entendible|valido|natural|logico) (que|sentir|estar)|(le |te )?(gracias|agradezco) (por |que )?(contar|cont|decir|compart|confi|abrir|su confianza|tu confianza|su sinceridad|tu sinceridad)|valoro (mucho )?(que|su|tu)|no (esta|estas) sol[oa]|(hace|hizo) falta (mucho )?valor|se necesita (mucho )?valor|cualquiera (se sentiria|en su lugar|en tu lugar)|tomese (su|el) tiempo|tomate (tu|el) tiempo|no hay (prisa|afan)|(esta|estan) bien (llorar|sentir)|puede(s)? llorar/;

const EMPATIA =
  /^(y |ay,? |uf,? |pues |mmm+,? |bueno,? |eso |todo eso |todo esto )*((le |te |la |lo )?(entiendo|comprendo|escucho|noto|veo|oigo|percibo)\b|parece que|suena|se (nota|oye|ve|escucha)|(me )?imagino|debe (de )?(ser|haber|sentir|estar|doler|pesar|costar)|debio (ser|sentir)|ha (debido|de) ser|siento (mucho|que)|lo siento|lamento|que (dificil|duro|doloroso|pesado|agotador|triste|fuerte|cansancio)|(por lo )?que (me |usted )(dice|cuenta)|(usted |tu )?(se|te) (siente|sientes|sintio|sentiste|quedo|quedaste)|es (muy )?(dificil|duro|doloroso|pesado|agotador)|(ha|has) (cargado|sido|tenido|estado|aguantado|pasado)|(usted|tu) (ha|has|esta|estas|carga|cargas|quiere|quieres|necesita|necesitas|extrana|tiene miedo)|hay (mucho|mucha|un|una) )/;

/** ¿Es una pregunta de verdad, o una muletilla del tipo «¿cierto?»? */
const COLETILLA = /[,.]?\s*\b(cierto|verdad|no|si|le entendi( bien)?|te entendi( bien)?|es asi|estoy en lo correcto|me equivoco)\s*\?\s*$/;

/** «¿Es así?», «¿cierto?»: pide confirmar lo que acaba de decir. */
export const soloColetilla = (frase: string): boolean => {
  const s = sinTildes(frase);
  return s.endsWith('?') && s.replace(COLETILLA, '') === '';
};

/** Clasifica una frase completa del terapeuta que no es una pregunta del caso. */
export function claseDe(frase: string): ClaseEscucha | null {
  const s = sinTildes(frase);
  if (!s) return null;
  const esPregunta = s.endsWith('?') && !COLETILLA.test(s);
  // «¿Cree que todo va a salir bien?» pregunta; «Todo va a salir bien» promete.
  if (!esPregunta) {
    for (const [clase, patron] of DANINAS) if (patron.test(s)) return clase;
  } else if (/exagera|para tanto|(gente|otros) peor/.test(s)) return 'minimiza';
  else if (/(su|tu) culpa|como se (le|te) ocurre|en que (estaba|estabas) pensando/.test(s) && !/siente|cree|piensa/.test(s))
    return 'juicio';
  if (RESUMEN.test(s)) return 'resumen';
  if (AMPLIAR.test(s)) return 'ampliar';
  if (VALIDACION.test(s)) return 'validacion';
  if (!esPregunta && EMPATIA.test(s)) return 'empatia';
  if (!quitarSaludo(frase).trim() && SALUDO.test(s)) return 'saludo';
  return null;
}

/** Quita el saludo inicial: «Buenas tardes, Lucía. ¿Qué la trae?» → «¿Qué la trae?» */
export function quitarSaludo(frase: string, nombre = ''): string {
  let s = frase.trim();
  const apodo = nombre ? new RegExp(`^(don |doña |señora? )?${nombre}[\\s,.:;!?]*`, 'i') : /^$/;
  for (let i = 0; i < 6; i++) {
    const plano = sinTildes(s);
    const m = plano.match(SALUDO);
    const signos = s.length - s.replace(/^[¿¡\s]+/, '').length;
    if (m) s = s.slice(signos + m[0].length).replace(/^[\s,.!?]+/, '');
    else if (nombre && apodo.test(s)) s = s.replace(apodo, '');
    else break;
  }
  return s;
}

/** Separa lo que se dice en frases, para distinguir «Debe ser duro. ¿Cómo duerme?» */
export const frasesDe = (texto: string): string[] =>
  texto
    .split(/(?<=[.!?…])\s+|(?<=[^\s,;]),?\s+(?=¿)/)
    .map((x) => x.trim())
    .filter(Boolean);

/** Elige siempre lo mismo para el mismo momento de la sesión, sin repetirse de seguido. */
const una = (sesion: SesionEstado, xs: string[]): string => xs[sesion.eventos.length % xs.length];

const ASIENTE: Record<Estilo, string[]> = {
  reservado: ['Sí...', 'Mmm, sí.', 'Algo así.'],
  expresivo: ['¡Eso! Tal cual.', 'Sí, exactamente eso.', 'Uy, sí.'],
  ansioso: ['Sí, eso, eso es.', 'Sí... no sabía cómo decirlo.', 'Sí, así mismo.'],
  defensivo: ['Pues... sí.', 'Puede ser.', 'Más o menos.'],
  colaborador: ['Sí, así es.', 'Sí, eso es.', 'Así me siento, sí.'],
  abatido: ['Sí...', 'Sí. Así es.', 'Eso.'],
};
const NADA_MAS: Record<Estilo, string[]> = {
  reservado: ['No sé... no tengo mucho más que decir de eso.', 'Eso es, más o menos.'],
  expresivo: ['Pues ya le conté todo, creo. Si me acuerdo de algo más, le digo.', 'Eso fue así, tal cual.'],
  ansioso: ['No sé qué más decirle... eso es lo que tengo en la cabeza.', 'Es que no sé explicarlo mejor.'],
  defensivo: ['Ya le dije. No hay más.', 'Eso es todo.'],
  colaborador: ['Creo que eso es lo principal.', 'De eso no recuerdo más, la verdad.'],
  abatido: ['No sé... no tengo palabras para eso.', 'Eso... no sé qué más decir.'],
};
const RESUMEN_OK: Record<Estilo, string[]> = {
  reservado: ['Sí. Es eso.'],
  expresivo: ['Sí, así tal cual. Uy, dicho así se oye bastante, ¿no?'],
  ansioso: ['Sí... Oírlo todo junto, en orden, me ayuda.'],
  defensivo: ['Sí, eso fue lo que dije. Al menos me puso atención.'],
  colaborador: ['Sí, me entendió bien.'],
  abatido: ['Sí. Es mucho, ¿no?'],
};
const CONTESTA_MAL: Record<string, string[]> = {
  minimiza: ['Sí... eso me dicen todos.', 'Pues será. Pero a mí sí me pesa.'],
  consejo: ['Ya lo he intentado.', 'Si fuera así de fácil, no estaría aquí.'],
  promesa: ['Ojalá.', 'Eso me han dicho otras veces.'],
  juicio: ['...', 'Mejor no debí decir nada.'],
  diagnostico: ['¿Eso es grave?', '¿Así, tan rápido? Si apenas me conoce.'],
};
const CONTESTA_MAL_NINO: Record<string, string[]> = {
  minimiza: ['...'],
  consejo: ['Bueno.'],
  promesa: ['¿De verdad?'],
  juicio: ['...'],
  diagnostico: ['¿Qué es eso?'],
};

export interface RespuestaEscucha {
  dicho: string;
  /** Asunto que avanza y hasta dónde, si contó algo nuevo. */
  avance?: { clave: string; nivel: number };
}

/** Lo que contesta la persona cuando el terapeuta no pregunta, sino que escucha. */
export function respuestaEscucha(caso: Caso, sesion: SesionEstado, clase: ClaseEscucha): RespuestaEscucha {
  const { estilo } = caso.personalidad;
  const ultimo = asunto(sesion);
  const dichoAntes =
    ultimo?.tipo === 'pregunta'
      ? caso.entrevista.find((q) => q.id === ultimo.id)?.respuesta
      : ultimo?.tipo === 'riesgo'
        ? caso.riesgo.preguntas.find((q) => q.id === ultimo.id)?.respuesta
        : ultimo?.dicho;
  // Si venía hablando la mamá, sigue ella; el estilo del paciente no aplica.
  const otro = !!dichoAntes && respondeOtro(caso, dichoAntes);
  const marca = otro ? marcaDe(dichoAntes!) : '';
  const manera: Estilo = otro ? 'colaborador' : estilo;
  const nino = esNino(caso) && !otro;

  if (clase === 'saludo') return { dicho: saludoDe(caso) };
  if (cierra(clase)) return { dicho: `${marca}${una(sesion, (nino ? CONTESTA_MAL_NINO : CONTESTA_MAL)[clase])}` };
  if (clase === 'resumen') {
    const hechas = sesion.preguntasHechas.length;
    if (hechas < 3) return { dicho: `${marca}${una(sesion, ASIENTE[manera])}` };
    return { dicho: `${marca}${nino ? 'Sí.' : una(sesion, RESUMEN_OK[manera])}` };
  }

  const mas = ultimo ? porContar(caso, sesion, ultimo.tipo, ultimo.id) : null;
  const { confianza } = estadoAnimico(caso, sesion).estado;
  const asiente = nino ? 'Sí.' : una(sesion, ASIENTE[manera]);
  if (mas) {
    const conAsentir = clase !== 'ampliar' && !marcaDe(mas.texto) && confianza >= 30;
    return { dicho: conAsentir ? `${asiente} ${mas.texto}` : mas.texto, avance: { clave: mas.clave, nivel: mas.nivel } };
  }
  if (clase === 'ampliar') return { dicho: `${marca}${nino ? 'No sé.' : una(sesion, NADA_MAS[manera])}` };
  if (clase === 'validacion' && !nino && ultimo) return { dicho: `${marca}Gracias por decirlo.` };
  return { dicho: `${marca}${asiente}` };
}

/** Cómo saluda al entrar. */
export function saludoDe(caso: Caso): string {
  if (esNino(caso)) return 'Hola.';
  if (caso.saludo) return caso.saludo;
  switch (caso.personalidad.estilo) {
    case 'defensivo':
    case 'abatido':
      return 'Hola.';
    case 'reservado':
      return esMenor(caso) ? 'Hola.' : 'Buenas...';
    case 'ansioso':
      return 'Hola, buenas. Estoy con un poquito de nervios.';
    default:
      return 'Hola, muy buenas. Gracias por atenderme.';
  }
}

/** Frases para responder a lo último que dijo. Se mezclan: ninguna señala cuál conviene. */
export function frasesEscucha(caso: Caso, sesion: SesionEstado): Array<{ clase: ClaseEscucha; texto: string }> {
  const ultimo = asunto(sesion);
  if (!ultimo || ultimo.tipo === 'reserva') return [];
  const tu = esMenor(caso);
  const q = ultimo.tipo === 'pregunta' ? caso.entrevista.find((x) => x.id === ultimo.id) : undefined;
  const otro = !!q && respondeOtro(caso, q.respuesta);
  const usted = !tu || otro;
  const n = sesion.eventos.length;
  const reflejos = usted
    ? ['Gracias por contármelo. Imagino que no es fácil decirlo.', 'Se nota cuánto le pesa esto.']
    : ['Gracias por contármelo. Imagino que no es fácil decirlo.', 'Se nota cuánto te pesa esto.'];
  const ampliar = usted
    ? ['¿Cómo así? Cuénteme un poco más.', 'Me interesa eso que dice. ¿Me cuenta más?', '¿Me da un ejemplo?']
    : ['¿Cómo así? Cuéntame un poco más.', 'Me interesa eso que dices. ¿Me cuentas más?', '¿Me das un ejemplo?'];
  const cierran: Array<{ clase: ClaseEscucha; texto: string }> = usted
    ? [
        { clase: 'promesa', texto: 'No se preocupe, todo va a estar bien.' },
        { clase: 'consejo', texto: 'Tiene que distraerse y no pensar tanto en eso.' },
        { clase: 'minimiza', texto: 'Piense en positivo, seguro no es tan grave.' },
      ]
    : [
        { clase: 'promesa', texto: 'No te preocupes, todo va a estar bien.' },
        { clase: 'consejo', texto: 'Tienes que distraerte y no pensar tanto en eso.' },
        { clase: 'minimiza', texto: 'Piensa en positivo, seguro no es tan grave.' },
      ];
  const contado = q && (sesion.profundidad?.[q.id] ?? 1) >= 2;
  return [
    { clase: 'empatia', texto: (!contado && q?.seguimiento?.reflejo) || reflejos[n % reflejos.length] },
    { clase: 'ampliar', texto: ampliar[n % ampliar.length] },
    cierran[n % cierran.length],
  ];
}

/** Por qué una intervención ayudó o cerró a la persona. Solo se explica en la revisión. */
export const PORQUE_ESCUCHA: Record<ClaseEscucha, string> = {
  saludo: 'Recibir a la persona antes de preguntar.',
  empatia: 'Le devolviste lo que escuchaste. Sentirse comprendida ayuda a que la persona siga.',
  validacion: 'Reconociste que lo que siente tiene sentido, sin juzgarlo ni corregirlo.',
  ampliar: 'Pediste que ampliara en lugar de saltar a otra pregunta.',
  resumen: 'Resumiste para comprobar que entendiste bien. Eso ordena y corrige malentendidos.',
  minimiza: 'Quitarle importancia le dice que exagera, y suele callar lo que sigue.',
  consejo: 'Aconsejar antes de comprender pone la solución en ti y deja a la persona con otra exigencia.',
  promesa: 'Prometes algo que no depende de ti. Calma un momento y resta credibilidad después.',
  juicio: 'Un juicio cierra la conversación: la persona aprende qué no puede contarte.',
  diagnostico: 'Un diagnóstico sin evaluación completa asusta y puede estar equivocado.',
};
