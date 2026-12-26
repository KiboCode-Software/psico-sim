import type { SesionEstado } from '@/engine/types';
import { parseCaso, type Caso, type Especialidad } from './schema';
import { casoDeSeguimiento } from './seguimiento';

/**
 * Registro de casos. Cualquier .json de esta carpeta se carga solo: para añadir
 * un caso basta con crear el archivo. Se valida con Zod al cargar y se ordena
 * por número de expediente.
 */
const modulos = import.meta.glob<{ default: unknown }>('./*.json', { eager: true });

export const casos: Caso[] = Object.values(modulos)
  .map((m) => parseCaso(m.default))
  .sort((a, b) => a.ficha.numero.localeCompare(b.ficha.numero));

export const casoPorId = (id: string): Caso | undefined => casos.find((c) => c.id === id);

/** El caso como estaba en esa sesión: en las de control, la persona ya cambió. */
export function casoDe(s: SesionEstado): Caso | undefined {
  const base = casoPorId(s.casoId);
  return base && s.seguimiento ? casoDeSeguimiento(base, s.seguimiento) : base;
}

export const casoPorDefecto = (): Caso => casos[0];

export const casosDe = (especialidad: Especialidad): Caso[] =>
  casos.filter((c) => c.ficha.especialidad === especialidad);
