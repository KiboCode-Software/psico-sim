import type { Caso, Estilo } from '@/cases/schema';

/**
 * Voz del paciente con las voces instaladas en el equipo. Solo se usan voces locales:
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

export function hablar(caso: Caso, texto: string): void {
  callar();
  // Si habla el acompañante, no se le pone la voz del paciente.
  const quien = texto.match(/^\(([^)]+)\)/)?.[1];
  if (quien && !quien.includes(caso.paciente.nombre)) return;
  const limpio = texto.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
  const v = elegirVoz(caso.paciente.sexo);
  if (!limpio || !v) return;
  const u = new SpeechSynthesisUtterance(limpio);
  const edad = caso.paciente.edad;
  u.voice = v.voz;
  u.lang = v.voz.lang;
  u.rate = RITMO[caso.personalidad.estilo] * (edad >= 65 ? 0.92 : 1);
  const tono = edad < 13 ? 1.45 : edad < 18 ? 1.12 : edad >= 60 ? 0.92 : 1;
  u.pitch = tono * (v.coincide ? 1 : caso.paciente.sexo === 'F' ? 1.25 : 0.75);
  u.volume = 0.9;
  window.speechSynthesis.speak(u);
}
