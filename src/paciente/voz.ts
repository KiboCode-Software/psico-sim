import type { Caso, Estilo } from '@/cases/schema';
import { partes } from './partes';

/**
 * Voces de la sesión con las que ya están instaladas en el equipo. Solo se usan voces locales:
 * las que funcionan en línea enviarían el texto de la sesión a un servidor.
 */
const FEMENINAS = /sabina|helena|laura|dalia|paulina|m[oó]nica|salom[eé]|elvira|luc[ií]a|sof[ií]a|female|mujer/i;
const MASCULINAS = /ra[uú]l|pablo|jorge|juan|diego|gonzalo|carlos|[aá]lvaro|enrique|\bmale\b|hombre/i;
const ACENTOS = ['es-co', 'es-419', 'es-mx', 'es-us', 'es'];

const RITMO: Record<Estilo, number> = {
  expresivo: 1.06,
  ansioso: 1.1,
  colaborador: 1,
  defensivo: 0.98,
  reservado: 0.9,
  abatido: 0.84,
};

export const vozDisponible = (): boolean => typeof window !== 'undefined' && 'speechSynthesis' in window;

export function vocesLocales(): SpeechSynthesisVoice[] {
  if (!vozDisponible()) return [];
  return window.speechSynthesis
    .getVoices()
    .filter((v) => v.localService && v.lang.toLowerCase().replace('_', '-').startsWith('es'));
}

function elegirVoz(sexo: string): { voz: SpeechSynthesisVoice; coincide: boolean } | null {
  const voces = vocesLocales();
  if (voces.length === 0) return null;
  const orden = (v: SpeechSynthesisVoice) => {
    const l = v.lang.toLowerCase().replace('_', '-');
    const i = ACENTOS.findIndex((a) => l.startsWith(a));
    return i < 0 ? ACENTOS.length : i;
  };
  const buscada = sexo === 'F' ? FEMENINAS : MASCULINAS;
  const propias = voces.filter((v) => buscada.test(v.name)).sort((a, b) => orden(a) - orden(b));
  if (propias[0]) return { voz: propias[0], coincide: true };
  return { voz: [...voces].sort((a, b) => orden(a) - orden(b))[0], coincide: false };
}

export function callar(): void {
  if (vozDisponible()) window.speechSynthesis.cancel();
}

/** Sexo y edad aproximados de quien acompaña, para darle una voz distinta a la del paciente. */
const MUJER = /madre|mam|espos?a\b|hija|abuela|t[ií]a|hermana|coordinadora|profesora|cuidadora|trabajadora/i;
const HOMBRE = /padre|pap|esposo|hijo|abuelo|t[ií]o|hermano|coordinador|profesor|cuidador/i;

/** Lee lo que se dijo, con una voz para cada persona que habla. */
export function hablar(caso: Caso, dicho: string): void {
  callar();
  for (const { quien, texto } of partes(caso, dicho)) {
    if (!/[\p{L}]/u.test(texto)) continue;
    const propio = quien === caso.paciente.nombre;
    const sexo = propio ? caso.paciente.sexo : MUJER.test(quien) ? 'F' : HOMBRE.test(quien) ? 'M' : null;
    // Sin saber quién es, mejor callar que ponerle la voz equivocada.
    const v = sexo && elegirVoz(sexo);
    if (!v) continue;
    const u = new SpeechSynthesisUtterance(texto);
    const edad = propio ? caso.paciente.edad : 42;
    u.voice = v.voz;
    u.lang = v.voz.lang;
    u.rate = propio ? RITMO[caso.personalidad.estilo] * (edad >= 65 ? 0.92 : 1) : 1;
    const tono = edad < 13 ? 1.45 : edad < 18 ? 1.12 : edad >= 60 ? 0.92 : propio ? 1 : 0.96;
    u.pitch = tono * (v.coincide ? 1 : sexo === 'F' ? 1.25 : 0.75);
    u.volume = 0.9;
    window.speechSynthesis.speak(u);
  }
}
