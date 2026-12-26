import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { atender, estadoServicio, type Servicio } from './_persona.js';

/**
 * Función de servidor de la conversación con IA. Se configura con variables de entorno:
 * IA_CLAVE (obligatoria), IA_URL e IA_MODELO (opcionales). Sin clave, la aplicación sigue
 * funcionando con las respuestas escritas en cada caso.
 *
 * Con IA_RESPALDO_CLAVE, xAI contesta cuando el servicio principal agota su cuota.
 */
const servicio = (): Servicio => ({
  clave: process.env.IA_CLAVE,
  url: process.env.IA_URL,
  modelo: process.env.IA_MODELO,
  respaldo: {
    clave: process.env.IA_RESPALDO_CLAVE,
    url: process.env.IA_RESPALDO_URL || 'https://api.x.ai/v1',
    modelo: process.env.IA_RESPALDO_MODELO || 'grok-4.3',
  },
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
