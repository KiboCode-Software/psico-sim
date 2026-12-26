import type { Caso } from '@/cases/schema';

/**
 * Encuadre: lo que el terapeuta dice antes de la primera pregunta. En la consulta
 * real protege los derechos de la persona (Ley 1090 de 2006): saber quién la atiende,
 * qué tan privado es lo que cuente y que puede decir que no.
 */
export const ENCUADRE_IDS = ['presentacion', 'confidencialidad', 'consentimiento'] as const;
export type EncuadreId = (typeof ENCUADRE_IDS)[number];

export interface FraseEncuadre {
  id: EncuadreId;
  titulo: string;
  texto: string;
  respuesta: string;
}

/** Separa quién habla del texto: algunas respuestas las da el acompañante, "(Madre) ...". */
export function hablante(caso: Caso, texto: string): { quien: string; texto: string } {
  const m = texto.match(/^\(([^)]+)\)\s*/);
  const n = caso.paciente.nombre;
  // Solo cuenta como hablante si es un nombre o un rol, no una acotación.
  if (!m || !/^\p{Lu}[\p{L} ]*$/u.test(m[1])) return { quien: n, texto };
  return { quien: m[1], texto: texto.slice(m[0].length) };
}

/** Motivo de consulta entre comillas, con el nombre de quien lo dijo si no fue el paciente. */
export function motivoCita(caso: Caso): string {
  const h = hablante(caso, caso.motivo);
  return h.quien === caso.paciente.nombre ? `«${h.texto}»` : `${h.quien}: «${h.texto}»`;
}

/** Evaluaciones que terminan en un informe para la autoridad: la reserva es distinta. */
export const esPericial = (caso: Caso): boolean =>
  caso.ficha.etiquetas.some((e) => e === 'peritaje' || e === 'responsabilidad penal');

export const esMenor = (caso: Caso): boolean => caso.paciente.edad < 18;
export const esNino = (caso: Caso): boolean => caso.paciente.edad < 13;

function confidencialidad(caso: Caso): string {
  if (esPericial(caso)) {
    return esMenor(caso)
      ? 'Quiero que lo sepas desde ya: esta evaluación va para el juzgado, así que lo que me cuentes puede aparecer en mi informe. Puedes decidir qué responder.'
      : 'Quiero que lo sepa desde ya: esta evaluación va para el juzgado, así que lo que me cuente puede aparecer en mi informe. Puede decidir qué responder.';
  }
  if (esNino(caso))
    return 'Lo que me cuentes lo cuido mucho. Si algo te está haciendo daño, vamos a contárselo a un adulto que te pueda ayudar, y te aviso antes.';
  if (esMenor(caso))
    return 'Lo que hablemos es confidencial. Hay una excepción: si tu vida o la de alguien está en peligro, tengo que buscar ayuda, y te lo diría primero.';
  const base =
    'Lo que hablemos es confidencial. Hay una excepción: si su vida o la de alguien está en peligro, tengo que buscar ayuda, y se lo diría primero.';
  return caso.ficha.especialidad === 'organizacional'
    ? `${base} La empresa no va a conocer lo que usted me cuente.`
    : base;
}

function consentimiento(caso: Caso): string {
  if (esNino(caso))
    return 'La persona que te cuida ya dijo que sí a esta cita, pero también quiero saber qué quieres tú. Si algo no te gusta, me dices y paramos. ¿Empezamos?';
  if (esMenor(caso))
    return 'Tu acudiente autorizó la consulta, pero también me importa lo que tú decidas. Voy a tomar notas. Puedes no responder o parar cuando quieras. ¿Estás de acuerdo?';
  return 'Voy a tomar notas de la sesión. Puede no responder algo, hacer una pausa o parar cuando quiera. ¿Está de acuerdo en que empecemos?';
}

export function frasesEncuadre(caso: Caso): FraseEncuadre[] {
  const n = caso.paciente.nombre;
  const cerrado = caso.personalidad.estilo === 'defensivo' || caso.personalidad.estilo === 'reservado';
  const nino = esNino(caso);
  return [
    {
      id: 'presentacion',
      titulo: 'Presentarte',
      texto: `Hola, ${n}. Hago mi práctica de psicología en este centro y trabajo con la supervisión de un profesional.`,
      respuesta: nino ? 'Hola.' : cerrado ? 'Hola.' : 'Mucho gusto. Gracias por atenderme.',
    },
    {
      id: 'confidencialidad',
      titulo: esPericial(caso) ? 'Explicar para quién es el informe' : 'Explicar la confidencialidad y su límite',
      texto: confidencialidad(caso),
      respuesta: nino
        ? '¿Y me avisas primero? Bueno.'
        : cerrado
          ? 'Bueno... prefiero saberlo desde ya.'
          : 'Entiendo. Gracias por decírmelo antes.',
    },
    {
      id: 'consentimiento',
      titulo: esMenor(caso) ? 'Preguntar si quiere participar' : 'Pedir su consentimiento',
      texto: consentimiento(caso),
      respuesta: nino ? 'Sí.' : cerrado ? 'Sí, está bien.' : 'Sí, de acuerdo. Empecemos.',
    },
  ];
}

const plano = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const CUBRE: Record<EncuadreId, RegExp> = {
  presentacion: /\b(soy|me llamo|mi nombre es)\b|practicante|en formacion|hago mi practica|supervis/,
  confidencialidad: /confidencial|privad|secreto|entre nosotros|entre (tu|usted) y yo|nadie (mas )?(se )?(va|sabra|se entera)|(queda|se queda) (aqui|entre)|juzgado|informe/,
  consentimiento:
    /de acuerdo|acepta|(le|te) parece( bien)?|autoriza|consentimiento|(puede|puedes) (parar|no responder|no contestar|detener|decir que no)|(quiere|quieres) (que )?(empe|participar|seguir)/,
};
const LIMITE = /excepcion|excepto|salvo|a menos que|solo si|si (su|tu|la) vida|peligro|en riesgo|hacerse dano|hacerte dano|dan(o|ino)|buscar ayuda|avisar|juzgado|informe/;

/** Qué partes del encuadre cubre lo que el estudiante dijo con sus palabras. */
export function encuadreDicho(texto: string): { ids: EncuadreId[]; sinLimite: boolean } {
  const s = plano(texto);
  const ids = ENCUADRE_IDS.filter((id) => CUBRE[id].test(s));
  // Prometer reserva sin decir su límite es una promesa que quizá no pueda cumplir.
  const sinLimite = ids.includes('confidencialidad') && !LIMITE.test(s);
  return { ids: sinLimite ? ids.filter((id) => id !== 'confidencialidad') : ids, sinLimite };
}

/** Cuando le prometen reserva total, la persona pregunta por el límite. */
export const dudaDelLimite = (caso: Caso): string =>
  esNino(caso)
    ? '¿Nadie, nadie? ¿Ni mi mamá?'
    : esPericial(caso)
      ? '¿Y entonces lo que yo diga aquí no le llega al juez?'
      : '¿Nadie más se entera, pase lo que pase?';
