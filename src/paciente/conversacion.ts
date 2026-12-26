import { create } from 'zustand';
import type { Caso, Estilo } from '@/cases/schema';
import type { ClaseEscucha, Evento } from '@/engine/types';
import { useAjustes } from '@/app/ajustes';
import { useStore } from '@/app/store';
import { iaActiva, pedirRespuesta, sirveParaEsto, type Contestacion } from './ia';
import { estadoAnimico, pausaRespuesta } from './mood';
import { partes } from './partes';
import { respuestaDe } from './respuesta';
import { turnoDeGuion, type Turno as Intervencion } from './turno';

interface Turno {
  texto: string;
  gesto: string;
}

interface ConversacionState {
  pensando: boolean;
  /** Lo que el terapeuta acaba de decir, mientras se sabe qué significa en la sesión. */
  diciendo: string | null;
  ultima: Turno | null;
  /** Momento (ms) de la última intervención del terapeuta. */
  ultimaAccion: number;
  /** Momento (ms) en que termina de decir lo que está diciendo. */
  hablaHasta: number;
  marcar: (hace?: number) => void;
  /** La persona piensa un momento y luego contesta. Con `lista`, espera también a que llegue. */
  trasPausa: (ms: number, contestar: () => void, lista?: Promise<unknown>) => void;
  /** Empieza a pensar en algo que todavía no está en la sesión. Dice si sigue en eso. */
  escucharA: (texto: string) => () => boolean;
  responder: (t: Turno, duraMs?: number) => void;
  /** Retira lo último que dijo: la conversación pasó a otra cosa. */
  soltar: () => void;
  reiniciar: () => void;
}

// Una sola respuesta en camino. Si la sesión cambia, la anterior no llega a la persona equivocada.
let pausa: number | undefined;
let enCurso = 0;
const interrumpir = () => {
  window.clearTimeout(pausa);
  return ++enCurso;
};

/** Lo que el paciente está diciendo ahora (lo lee la escena del consultorio). */
export const useConversacion = create<ConversacionState>((set) => ({
  pensando: false,
  diciendo: null,
  ultima: null,
  ultimaAccion: Date.now(),
  hablaHasta: 0,
  marcar: (hace = 0) => set({ ultimaAccion: Date.now() - hace, ...(hace > 0 ? { hablaHasta: 0 } : {}) }),
  trasPausa: (ms, contestar, lista) => {
    const este = interrumpir();
    set({ pensando: true, diciendo: null, ultimaAccion: Date.now() });
    pausa = window.setTimeout(() => {
      if (!lista) contestar();
      else void lista.then(() => este === enCurso && contestar());
    }, ms);
  },
  escucharA: (texto) => {
    const este = interrumpir();
    set({ pensando: true, diciendo: texto, ultimaAccion: Date.now() });
    return () => este === enCurso;
  },
  responder: (t, duraMs = 0) => set({ pensando: false, ultima: t, hablaHasta: Date.now() + duraMs }),
  soltar: () => {
    interrumpir();
    set({ pensando: false, diciendo: null, ultima: null, hablaHasta: 0 });
  },
  reiniciar: () => {
    interrumpir();
    set({ pensando: false, diciendo: null, ultima: null, ultimaAccion: Date.now(), hablaHasta: 0 });
  },
}));

const LETRAS_POR_SEGUNDO: Record<Estilo, number> = {
  expresivo: 60,
  ansioso: 64,
  colaborador: 48,
  defensivo: 42,
  reservado: 32,
  abatido: 26,
};
/** Con la voz activa, el texto acompaña al habla en lugar de adelantarse. */
const LETRAS_CON_VOZ = 15;

export const ritmoHabla = (caso: Caso, conVoz: boolean): number =>
  conVoz ? Math.min(LETRAS_CON_VOZ, LETRAS_POR_SEGUNDO[caso.personalidad.estilo]) : LETRAS_POR_SEGUNDO[caso.personalidad.estilo];

/** Muestra lo que dice la persona y calcula cuánto tarda en decirlo. */
export function decirEnEscena(caso: Caso, texto: string, gesto: string): void {
  const propio = partes(caso, texto).find((p) => p.gesto)?.gesto;
  const dura = (texto.length / ritmoHabla(caso, useAjustes.getState().voz)) * 1000;
  useConversacion.getState().responder({ texto, gesto: propio ?? gesto }, dura);
}

/** El riesgo, el encuadre y la despedida se dicen siempre con las palabras del caso. */
const puedeRedactar = (caso: Caso, ev: Evento): boolean =>
  ['pregunta', 'tema', 'escucha', 'repite', 'reserva'].includes(ev.tipo) &&
  !ev.ia &&
  !caso.riesgo.preguntas.some((q) => q.id === ev.id);

interface Palabras {
  /** Lo que escribió el estudiante, si no usó una frase sugerida. */
  texto?: string;
  /** Desde cuándo está pensando (ms), si empezó antes de este turno. */
  desde?: number;
  /** Lo que la IA ya redactó para esto. Si cuenta lo mismo que el caso, no se le vuelve a pedir. */
  ya?: Contestacion;
}

/**
 * Un turno completo: el terapeuta interviene (`registrar` lo guarda en la sesión) y la
 * persona contesta tras una pausa que depende de cómo está. Devuelve false si no pasó nada.
 *
 * Con `texto` (palabras propias) y la IA activa, la persona dice lo mismo a su manera. La
 * respuesta del caso ya quedó guardada: si la IA falla o cambia un hecho, se usa esa.
 */
export function conversar(caso: Caso, registrar: () => void, { texto, desde = Date.now(), ya }: Palabras = {}): boolean {
  const antes = useStore.getState().sesion;
  if (!antes) return false;
  const { estado } = estadoAnimico(caso, antes);
  registrar();
  const sesion = useStore.getState().sesion;
  if (!sesion || sesion.eventos.length === antes.eventos.length) return false;
  const conv = useConversacion.getState();
  // Se acabó el tiempo con esta intervención: la sesión ya terminó.
  if (sesion.fase === 'revision') {
    conv.soltar();
    return true;
  }
  const ev = [...sesion.eventos].reverse().find((e) => !e.unida && respuestaDe(caso, e) !== null);
  if (!ev) return true;
  const i = sesion.eventos.indexOf(ev);
  const base = respuestaDe(caso, ev)!;
  const redactar = (r: Contestacion | null) => {
    if (r) useStore.getState().redactar(sesion.sesionId, i, r.dice, r.gesto);
  };
  let lista: Promise<void> | undefined;
  if (texto && iaActiva() && puedeRedactar(caso, ev)) {
    if (ya && sirveParaEsto(caso, antes, texto, ya.dice, base)) redactar(ya);
    else lista = pedirRespuesta(caso, sesion, texto, { base, hasta: i }).then(redactar);
  }
  conv.trasPausa(
    Math.max(0, pausaRespuesta(caso, estado) - (Date.now() - desde)),
    () => {
      const ahora = useStore.getState().sesion;
      const dicho = (ahora?.sesionId === sesion.sesionId && ahora.eventos[i]) || ev;
      decirEnEscena(caso, respuestaDe(caso, dicho)!, dicho.gesto ?? 'Te mira.');
    },
    lista,
  );
  return true;
}

/** Lleva a la sesión lo que el terapeuta quiso decir. Devuelve false si no ocurrió nada. */
export function intervenir(caso: Caso, turno: Intervencion, texto: string, extra: Omit<Palabras, 'texto'> = {}): boolean {
  const s = useStore.getState();
  return conversar(
    caso,
    () => {
      if ('antes' in turno && turno.antes) s.escuchar(turno.antes, texto, true);
      if (turno.tipo === 'escucha') s.escuchar(turno.clase, texto);
      else if (turno.tipo === 'pregunta') s.hacerPregunta(turno.id, texto);
      else if (turno.tipo === 'riesgo') s.hacerPreguntaRiesgo(turno.id, texto);
      else if (turno.tipo === 'tema') s.preguntarTema(turno.id, texto, turno.dicho);
      else if (turno.tipo === 'repite' || turno.tipo === 'espera') s.repetir(turno.id, texto);
    },
    { ...extra, texto },
  );
}

/**
 * Algo que el caso no tiene previsto. La IA reconoce si es una pregunta del guion dicha de
 * otra manera, y entonces cuenta como tal; si no, la persona contesta desde lo que es.
 * Devuelve false si no hubo una respuesta que se pueda usar.
 */
export async function conversarLibre(caso: Caso, texto: string, antes?: ClaseEscucha): Promise<boolean> {
  const { sesion } = useStore.getState();
  if (!sesion) return false;
  const desde = Date.now();
  const sigue = useConversacion.getState().escucharA(texto);
  const r = await pedirRespuesta(caso, sesion, texto);
  // Mientras tanto se cerró la consulta o pasó otra cosa: esta respuesta ya no tiene lugar.
  if (!sigue() || useStore.getState().sesion?.sesionId !== sesion.sesionId) return true;
  const guion = r?.guion ? turnoDeGuion(r.guion, caso, sesion) : null;
  // Si además de preguntar devolvió lo que oyó, eso también cuenta.
  const turno = guion && antes && guion.tipo !== 'escucha' ? ({ ...guion, antes } as Intervencion) : guion;
  const hecho =
    r !== null &&
    (turno
      ? intervenir(caso, turno, texto, { desde, ya: r })
      : !r.guion &&
        conversar(
          caso,
          () => {
            const s = useStore.getState();
            if (antes) s.escuchar(antes, texto, true);
            const n = useStore.getState().sesion!.eventos.length;
            s.preguntarTema(`libre-${n}`, texto, r.dice);
            if (useStore.getState().sesion?.eventos[n]) s.redactar(sesion.sesionId, n, r.dice, r.gesto);
          },
          { desde },
        ));
  if (!hecho) useConversacion.getState().soltar();
  return hecho;
}
