/** Orden aleatorio pero estable para una misma semilla (por ejemplo, el id de la sesión). */
export function barajar<T>(xs: readonly T[], semilla: string): T[] {
  let h = 2166136261;
  for (const ch of semilla) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  const r = [...xs];
  for (let i = r.length - 1; i > 0; i--) {
    h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0;
    const j = h % (i + 1);
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}
