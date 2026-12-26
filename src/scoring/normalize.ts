import { SINONIMOS } from './sinonimos';

/** Normaliza texto: minúsculas, sin tildes, sin signos, espacios colapsados. */
export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // quita diacríticos
    .replace(/[^a-z0-9ñ\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Lematización básica: quita plurales y algunas terminaciones comunes. */
export function lematizar(palabra: string): string {
  let p = palabra;
  // plural -es / -s
  if (p.length > 4 && p.endsWith('es')) p = p.slice(0, -2);
  else if (p.length > 3 && p.endsWith('s')) p = p.slice(0, -1);
  return p;
}

export function tokens(texto: string): string[] {
  return normalizar(texto)
    .split(' ')
    .filter(Boolean)
    .map(lematizar);
}

const SUFIJOS = /(aciones|iciones|acion|icion|amiento|imiento|idad|edad|osos|osas|oso|osa|ados|adas|idos|idas|ado|ada|ido|ida|ando|iendo|able|ible|aron|ieron|aba|aban|eza|io|ia|ar|er|ir|an|en|as|os|es|a|e|o)$/;
const VACIAS = new Set(['de', 'del', 'la', 'el', 'los', 'las', 'en', 'por', 'con', 'y', 'a', 'al', 'su', 'un', 'una', 'que']);

/** Raíces posibles de una palabra: «preocupa», «preocupado» y «preocupación» comparten «preocup». */
function raices(palabra: string): string[] {
  const lema = lematizar(palabra);
  const formas = [palabra, lema, palabra.replace(SUFIJOS, ''), lema.replace(SUFIJOS, '')];
  // Una raíz muy corta se parece a demasiadas palabras: en ese caso solo vale la palabra completa.
  return [...new Set(formas.filter((x) => x === palabra || x === lema || x.length >= 4))];
}

const separar = (t: string) => normalizar(t).split(' ').filter(Boolean);

/**
 * ¿El texto del estudiante contiene la clave? La clave puede ser multi-palabra; se exige que
 * aparezcan todas sus palabras con significado, en cualquiera de sus formas («evita» cubre
 * «evitación»): lo que se evalúa es la idea, no la palabra exacta.
 */
export function contieneClave(textoEstudiante: string, clave: string): boolean {
  const texto = new Set(separar(textoEstudiante).flatMap(raices));
  const palabras = separar(clave);
  const utiles = palabras.filter((p) => !VACIAS.has(p));
  const buscadas = utiles.length > 0 ? utiles : palabras;
  return buscadas.length > 0 && buscadas.every((p) => raices(p).some((r) => texto.has(r)));
}

/** ¿Cada grupo de alternativas aparece en la frase, con una palabra distinta para cada uno? */
function cumple(frase: string[][], grupos: string[][], usadas: number[] = []): boolean {
  const [grupo, ...resto] = grupos;
  if (!grupo) return true;
  return frase.some(
    (formas, i) => !usadas.includes(i) && grupo.some((p) => raices(p).some((r) => formas.includes(r))) && cumple(frase, resto, [...usadas, i]),
  );
}

const expresiones = (clave: string): string[][][] =>
  (SINONIMOS[normalizar(clave)] ?? '').split('|').filter((x) => x.trim()).map((x) => x.trim().split(/\s+/).map((g) => g.split('/')));

/**
 * Busca una idea en lo que escribió el estudiante. Si la dijo con otras palabras («terminó con
 * su novia» por «ruptura»), devuelve también la frase donde lo hizo.
 */
export function buscarIdea(texto: string, clave: string): { cita?: string } | null {
  if (contieneClave(texto, clave)) return {};
  const opciones = expresiones(clave);
  for (const cita of texto.split(/[.;\n]+/)) {
    const frase = separar(cita).map(raices);
    if (opciones.some((grupos) => cumple(frase, grupos))) return { cita: cita.trim() };
  }
  return null;
}
