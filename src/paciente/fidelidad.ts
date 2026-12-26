import type { Caso } from '@/cases/schema';
import { tokens } from '@/scoring/normalize';
import { sinTildes } from './escucha';

/**
 * Revisa lo que redactó la IA antes de que la persona lo diga. La IA pone las palabras; los
 * hechos son del caso. Si algo no cuadra, se usa la respuesta escrita en el caso.
 */

const NUMEROS = 'cero dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis diecisiete dieciocho diecinueve veinte treinta cuarenta cincuenta sesenta setenta ochenta noventa'.split(' ');
const VALOR = (p: string): number => {
  const i = NUMEROS.indexOf(p);
  return i <= 0 ? i : i <= 19 ? i + 1 : (i - 17) * 10;
};

/** Cantidades de un texto, escritas con cifras o con letras. «Una» y «mil» son muletillas. */
export function cantidades(texto: string): Set<number> {
  const r = new Set<number>();
  for (const p of sinTildes(texto).split(/[^a-z0-9]+/)) {
    if (/^\d+$/.test(p)) r.add(Number(p));
    else if (VALOR(p) >= 0) r.add(VALOR(p));
  }
  return r;
}

/** Hablar de la propia muerte o de hacerse daño: solo con las palabras del caso. */
const RIESGO_PROPIO =
  /suicid|\bmatar(me|se)\b|(quitar|quite|quitado)(me|se)? la vida|\bmorir(me|se)?\b|\bmorirse\b|hacer(me|se) dano|me (corto|corte|cortaba|hago dano|hice dano|mato|queria matar)|cortar(me|se)|(no|sin) (quiero|querer|queria) (seguir )?vivi|seguir viviendo|acabar con (mi vida|todo)|(mejor|estar) muert[oa]|desaparecer/;

/** Parte de las ideas de la respuesta del caso que siguen estando en lo que se va a decir. */
const IDEAS_MIN = 0.4;
function conservaIdeas(base: string, dice: string): boolean {
  const ideas = new Set(tokens(base).filter((x) => x.length > 3));
  if (ideas.size < 3) return true;
  const dichas = new Set(tokens(dice));
  return [...ideas].filter((x) => dichas.has(x)).length / ideas.size >= IDEAS_MIN;
}

const marcas = (texto: string): string[] => [...texto.matchAll(/\((\p{Lu}[\p{L} ]*)\)/gu)].map((m) => m[1]);

const saber = new Map<string, string>();
/** Todo lo que el caso dice de la persona, para reconocer lo que no salió de ahí. */
function loQueSabe(caso: Caso): string {
  let s = saber.get(caso.id);
  if (!s) {
    s = JSON.stringify([caso.paciente, caso.motivo, caso.entrevista, caso.riesgo.preguntas, caso.espontaneos, caso.biografia]);
    saber.set(caso.id, s);
  }
  return s;
}

export function esFiel(caso: Caso, dice: string, { base, dichoAntes }: { base?: string; dichoAntes: string }): boolean {
  if (!dice || dice.length > (base ? Math.max(260, base.length * 2.2) : 500)) return false;
  const s = sinTildes(dice);
  if (RIESGO_PROPIO.test(s) && !(base && RIESGO_PROPIO.test(sinTildes(base)))) return false;

  // Habla quien venía hablando, y nadie que no esté en la sala.
  const voces = marcas(dice);
  if (base) {
    const suyas = marcas(base);
    if (voces.some((v) => !suyas.includes(v)) || voces[0] !== suyas[0]) return false;
  } else {
    const enSala = new Set([caso.paciente.nombre, ...marcas(loQueSabe(caso))]);
    if (voces.some((v) => !enSala.has(v))) return false;
  }

  const dichas = cantidades(dice);
  if (base && ([...cantidades(base)].some((n) => !dichas.has(n)) || !conservaIdeas(base, dice))) return false;
  const conocidas = cantidades(`${loQueSabe(caso)} ${dichoAntes} ${base ?? ''}`);
  return [...dichas].every((n) => conocidas.has(n));
}
