import { create } from 'zustand';
import type { Caso } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { useAjustes } from '@/app/ajustes';
import { esFiel } from './fidelidad';
import { estadoAnimico } from './mood';
import { intervencionDe, respuestaDe } from './respuesta';

const RUTA = '/api/paciente';
const ESPERA_MAX = 13_000;
const TURNOS_DE_MEMORIA = 24;

interface IAState {
  /** A quién se le envía lo que se escribe. `null` si no hay IA configurada. */
  servicio: string | null;
  /** El último intento no llegó: la conversación siguió con las respuestas del caso. */
  fallo: boolean;
  consultar: () => Promise<void>;
}

let consulta: Promise<void> | undefined;

export const useIA = create<IAState>((set) => ({
  servicio: null,
  fallo: false,
  consultar: () =>
    (consulta ??= fetch(RUTA)
      .then((r) => r.json())
      .then((x: { servicio?: unknown }) => set({ servicio: typeof x.servicio === 'string' ? x.servicio : null }))
      .catch(() => {
        // Sin función de servidor: la aplicación funciona igual, con las respuestas del caso.
        consulta = undefined;
      })),
}));

export const iaActiva = (): boolean => useAjustes.getState().ia === true && useIA.getState().servicio !== null;

/** Lo hablado hasta ahora, sin el momento `hasta`, que es el que se está contestando. */
export function historial(caso: Caso, sesion: SesionEstado, hasta = sesion.eventos.length): Array<{ yo: boolean; t: string }> {
  return sesion.eventos
    .slice(0, hasta)
    .flatMap((ev) => {
      const pregunta = ev.tipo === 'respuesta' ? caso.preguntaPaciente?.texto : undefined;
      const mio = intervencionDe(caso, ev);
      const suyo = respuestaDe(caso, ev);
      return [
        ...(pregunta ? [{ yo: false, t: pregunta }] : []),
        ...(mio ? [{ yo: true, t: mio }] : []),
        ...(suyo ? [{ yo: false, t: suyo }] : []),
      ];
    })
    .slice(-TURNOS_DE_MEMORIA);
}

export interface Contestacion {
  guion: string | null;
  dice: string;
  gesto: string;
}

/**
 * Pide lo que contesta la persona. `base` es lo que el caso contesta a esto: la IA solo lo
 * dice de otra manera. Sin `base`, la pregunta es libre. Devuelve null si no se puede usar.
 */
export async function pedirRespuesta(
  caso: Caso,
  sesion: SesionEstado,
  texto: string,
  { base, hasta }: { base?: string; hasta?: number } = {},
): Promise<Contestacion | null> {
  const antes = historial(caso, sesion, hasta);
  let r: Contestacion;
  try {
    const respuesta = await fetch(RUTA, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      signal: AbortSignal.timeout(ESPERA_MAX),
      body: JSON.stringify({
        caso: caso.id,
        texto,
        ...(base ? { base } : {}),
        estado: estadoAnimico(caso, sesion).estado,
        contado: Object.fromEntries(
          [...sesion.preguntasHechas, ...Object.keys(sesion.riesgoRespuestas)].map((id) => [id, sesion.profundidad?.[id] ?? 1]),
        ),
        historial: antes,
      }),
    });
    if (!respuesta.ok) throw new Error(String(respuesta.status));
    const x = (await respuesta.json()) as Partial<Contestacion>;
    if (typeof x.dice !== 'string') throw new Error('formato');
    r = {
      guion: typeof x.guion === 'string' ? x.guion : null,
      dice: x.dice.trim().replace(/^[«"“]+|[»"”]+$/g, '').trim(),
      gesto: typeof x.gesto === 'string' && x.gesto.length <= 90 ? x.gesto.trim() : '',
    };
  } catch {
    useIA.setState({ fallo: true });
    return null;
  }
  useIA.setState({ fallo: false });
  // Si reconoció una parte del guion, sus palabras se revisan contra esa parte, no aquí.
  if (r.guion && !base) return r;
  return esFiel(caso, r.dice, { base, dichoAntes: dichoHasta(texto, antes) }) ? r : null;
}

const dichoHasta = (texto: string, antes: Array<{ t: string }>) => `${texto} ${antes.map((h) => h.t).join(' ')}`;

/** ¿Lo que ya redactó la IA cuenta lo mismo que el caso contesta aquí? */
export const sirveParaEsto = (caso: Caso, sesion: SesionEstado, texto: string, dice: string, base: string): boolean =>
  esFiel(caso, dice, { base, dichoAntes: dichoHasta(texto, historial(caso, sesion)) });
