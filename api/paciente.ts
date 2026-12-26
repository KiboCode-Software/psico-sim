import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { atender, estadoServicio, type Servicio } from './_persona.js';

/**
 * Función de servidor de la conversación con IA. Se configura con variables de entorno:
 * IA_CLAVE (obligatoria), IA_URL e IA_MODELO (opcionales). Sin clave, la aplicación sigue
 * funcionando con las respuestas escritas en cada caso.
 */
const servicio = (): Servicio => ({
  clave: process.env.IA_CLAVE,
  url: process.env.IA_URL,
  modelo: process.env.IA_MODELO,
});

/** `id` ya viene validado: solo letras, números y guiones. */
const leerCaso = async (id: string) => {
  try {
    return JSON.parse(await readFile(join(process.cwd(), 'src', 'cases', `${id}.json`), 'utf8'));
  } catch {
    return null;
  }
};

export function GET(): Response {
  return estadoServicio(servicio());
}

export function POST(request: Request): Promise<Response> {
  return atender(request, servicio(), leerCaso);
}
