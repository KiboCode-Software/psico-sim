import type { Caso } from '@/cases/schema';

/** Un trozo de lo que se dice en el consultorio: quién habla, qué dice y qué hace. */
export interface Parte {
  quien: string;
  texto: string;
  /** Acotación que venía entre paréntesis: "(levanta la mirada)". */
  gesto?: string;
}

/** "(Madre) ..." cambia de hablante; "(se agita)" o "(Lina baja la mirada.)" es una acotación. */
const HABLANTE = /\((\p{Lu}[\p{L} ]*)\)\s*/gu;
const ACOTACION = /\s*\(([^)]+)\)[.\s]*/g;

const comoGesto = (s: string) => {
  const x = s.trim().replace(/\.$/, '');
  return `${x.charAt(0).toUpperCase()}${x.slice(1)}.`;
};

/** Separa una respuesta en sus voces y acotaciones, en orden. */
export function partes(caso: Caso, dicho: string): Parte[] {
  const cortes = [...dicho.matchAll(HABLANTE)];
  const trozos: Array<[string, string]> = [];
  const inicio = cortes[0]?.index ?? dicho.length;
  if (inicio > 0) trozos.push([caso.paciente.nombre, dicho.slice(0, inicio)]);
  cortes.forEach((m, i) =>
    trozos.push([m[1], dicho.slice(m.index! + m[0].length, cortes[i + 1]?.index ?? dicho.length)]),
  );
  return trozos
    .map(([quien, crudo]) => {
      const gestos = [...crudo.matchAll(ACOTACION)].map((m) => comoGesto(m[1]));
      const texto = crudo.replace(ACOTACION, ' ').replace(/\s+/g, ' ').trim();
      return { quien, texto, ...(gestos.length ? { gesto: gestos.join(' ') } : {}) };
    })
    .filter((p) => p.texto || p.gesto);
}

/** ¿Contesta el paciente, o lo hace quien lo acompaña? */
export const respondeOtro = (caso: Caso, dicho: string): boolean => {
  const p = partes(caso, dicho)[0];
  return !!p && p.quien !== caso.paciente.nombre;
};

/** Marca de hablante inicial, "(Madre) ", para conservarla al armar otra frase. */
export const marcaDe = (dicho: string): string => dicho.match(/^\(\p{Lu}[\p{L} ]*\)\s*/u)?.[0] ?? '';

/** Separa a quién le habla el terapeuta: "(A la madre) ¿Cómo...?" */
export function destinatario(texto: string): { a: string | null; texto: string } {
  const m = texto.match(/^\((A la|Al|A solas)([^)]*)\)\s*/);
  if (!m) return { a: null, texto };
  return { a: `${m[1].toLowerCase()}${m[2]}`, texto: texto.slice(m[0].length) };
}
