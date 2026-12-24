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

/**
 * ¿El texto del estudiante contiene la clave? La clave puede ser multi-palabra;
 * se exige que todas sus palabras (lematizadas) aparezcan como tokens del texto.
 */
export function contieneClave(textoEstudiante: string, clave: string): boolean {
  const toksTexto = new Set(tokens(textoEstudiante));
  const toksClave = tokens(clave);
  if (toksClave.length === 0) return false;
  return toksClave.every((t) => toksTexto.has(t));
}
