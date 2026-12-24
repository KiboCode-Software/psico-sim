import type { Caso, Especialidad } from '@/cases/schema';
import type { Expresion } from './mood';

const FONDOS = import.meta.glob('../art/consultorios/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
const CUERPOS = import.meta.glob('../art/cases/*/cuerpo*.webp', { eager: true, import: 'default' }) as Record<string, string>;

const SILLONES = import.meta.glob('../art/sillones/*.webp', { eager: true, import: 'default' }) as Record<string, string>;

export const EXPRESIONES: Expresion[] = ['neutral', 'triste', 'tenso', 'aliviado'];

/** Foto del consultorio donde se atiende la especialidad. */
export const fotoConsultorio = (e: Especialidad): string | undefined =>
  FONDOS[`../art/consultorios/${e}.webp`] ?? FONDOS['../art/consultorios/general.webp'];

/** El mismo sillón de las fotos de esa especialidad, sin nadie sentado. */
export const fotoSillon = (e: Especialidad): string | undefined => SILLONES[`../art/sillones/${e}.webp`];

/** Fotos de cuerpo completo del paciente, una por expresión, si existen. */
export function fotosPaciente(caso: Caso): Partial<Record<Expresion, string>> {
  const slug = caso.avatar.match(/cases\/([^/]+)\//)?.[1];
  const variantes: Partial<Record<Expresion, string>> = {};
  if (!slug) return variantes;
  for (const ex of EXPRESIONES) {
    const url = CUERPOS[`../art/cases/${slug}/cuerpo${ex === 'neutral' ? '' : `-${ex}`}.webp`];
    if (url) variantes[ex] = url;
  }
  return variantes;
}
