import type { Caso } from '@/cases/schema';
import type { Evento, SesionEstado } from '@/engine/types';
import { opcionesCierre } from './cierre';
import { frasesEncuadre } from './encuadre';
import { cierra } from './escucha';
import { elegirGesto, estadoAnimico, gestosDeCuidado } from './mood';
import { fraseReserva } from './reserva';

/** Lo que dijo el terapeuta en un momento de la sesión, o null si no habló. */
export function intervencionDe(caso: Caso, ev: Evento): string | null {
  // Lo unido a otra frase ya se lee completo en la intervención principal.
  if (ev.unida) return null;
  switch (ev.tipo) {
    case 'encuadre':
      return ev.texto ?? frasesEncuadre(caso).find((f) => f.id === ev.id)?.texto ?? null;
    case 'pregunta':
    case 'reserva':
      return ev.texto ?? caso.entrevista.find((q) => q.id === ev.id)?.texto ?? null;
    case 'riesgo':
      return ev.texto ?? caso.riesgo.preguntas.find((q) => q.id === ev.id)?.texto ?? null;
    case 'respuesta':
      return caso.preguntaPaciente?.opciones.find((o) => o.id === ev.id)?.texto ?? null;
    case 'cierre':
      return opcionesCierre(caso).find((o) => o.id === ev.id)?.texto ?? null;
    case 'escucha':
    case 'tema':
    case 'repite':
      return ev.texto ?? null;
    default:
      return null;
  }
}

/** Lo que contestó la persona en ese momento, con sus marcas de hablante. */
export function respuestaDe(caso: Caso, ev: Evento): string | null {
  if (ev.unida) return null;
  if (ev.dicho) return ev.dicho;
  switch (ev.tipo) {
    case 'encuadre':
      return frasesEncuadre(caso).find((f) => f.id === ev.id)?.respuesta ?? null;
    case 'pregunta':
      return caso.entrevista.find((q) => q.id === ev.id)?.respuesta ?? null;
    case 'reserva':
      return fraseReserva(caso);
    case 'riesgo':
      return caso.riesgo.preguntas.find((q) => q.id === ev.id)?.respuesta ?? null;
    case 'espontaneo':
      return caso.espontaneos.find((e) => e.id === ev.id)?.texto ?? null;
    case 'respuesta':
      return caso.preguntaPaciente?.opciones.find((o) => o.id === ev.id)?.reaccion ?? null;
    case 'cierre':
      return opcionesCierre(caso).find((o) => o.id === ev.id)?.respuesta ?? null;
    default:
      return null;
  }
}

const AL_CERRARSE = ['Aparta la mirada.', 'Se queda en silencio un momento.', 'Aprieta los labios.', 'Se echa un poco hacia atrás.'];
const AL_HABLAR_DE_RIESGO = ['Tarda en contestar.', 'Baja la voz.', 'Respira hondo antes de hablar.', 'Mira al piso mientras habla.', 'Levanta la mirada y te contesta.'];

const unoDe = (xs: string[], anterior?: string): string => {
  const nuevos = xs.filter((x) => x !== anterior);
  return nuevos[Math.floor(Math.random() * nuevos.length)];
};

/** Gesto con que la persona acompaña lo que dice. Se elige una vez y queda en la sesión. */
export function gestoDe(caso: Caso, sesion: SesionEstado, ev: Evento): string | undefined {
  if (ev.unida || respuestaDe(caso, ev) === null) return undefined;
  switch (ev.tipo) {
    case 'encuadre':
      return 'Te escucha con atención.';
    case 'reserva':
      return 'Baja la mirada antes de contestar.';
    case 'espontaneo':
      return caso.espontaneos.find((e) => e.id === ev.id)?.gesto ?? 'Habla sin que le pregunten.';
    case 'respuesta':
      return 'Escucha tu respuesta con atención.';
    case 'cierre':
      return 'Se prepara para irse.';
  }
  const { estado } = estadoAnimico(caso, sesion);
  const anterior = [...sesion.eventos].reverse().find((e) => e !== ev && e.gesto)?.gesto;
  if (ev.tipo === 'escucha' && cierra(ev.id)) return unoDe(AL_CERRARSE, anterior);
  // Hablar de morir no se acompaña con un gesto cualquiera, como mirar el reloj.
  if (ev.tipo === 'riesgo') return unoDe(AL_HABLAR_DE_RIESGO, anterior);
  return elegirGesto(caso, estado, gestosDeCuidado(caso, sesion), anterior);
}
