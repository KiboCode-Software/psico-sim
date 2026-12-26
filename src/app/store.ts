import { create } from 'zustand';
import type { Caso, NivelRiesgo } from '@/cases/schema';
import { casoDe, casoPorId, casoPorDefecto } from '@/cases';
import type { ClaseEscucha, Cuidado, Idea, SesionEstado } from '@/engine/types';
import {
  sesionNueva,
  sesionDeSeguimiento,
  hacerPregunta as engHacerPregunta,
  hacerPreguntaRiesgo as engHacerPreguntaRiesgo,
  alternarMedida as engAlternarMedida,
  avanzarFase as engAvanzarFase,
  elegirNivel as engElegirNivel,
  confirmarPlan as engConfirmarPlan,
  cerrarPorTiempo,
  cuidar as engCuidar,
  registrarEspontaneo as engEspontaneo,
  mostrarPreguntaPaciente as engMostrarPP,
  responderPaciente as engResponderPaciente,
  decirEncuadre as engDecirEncuadre,
  escuchar as engEscuchar,
  preguntarTema as engPreguntarTema,
  repetirPregunta as engRepetirPregunta,
  cerrarSesion as engCerrarSesion,
} from '@/engine/engine';
import { gestoDe } from '@/paciente/respuesta';
import { calcularNota } from '@/scoring/scoring';
import { seguimientoDe } from '@/scoring/proceso';
import {
  cargarHistorial,
  cargarSesionActiva,
  guardarSesionActiva,
  archivarSesion,
} from '@/persist/storage';

function clonar(s: SesionEstado): SesionEstado {
  return JSON.parse(JSON.stringify(s)) as SesionEstado;
}

interface StoreState {
  sesion: SesionEstado | null;
  caso: Caso | null;
  // acciones
  cargarGuardada: () => boolean;
  iniciarCaso: (casoId?: string) => void;
  /** Abre la sesión siguiente del proceso al que pertenece una sesión ya cerrada. */
  continuarProceso: (previaId: string) => boolean;
  /** Ideas de la formulación que la IA reconoció dichas con otras palabras. */
  reconocerIdeas: (sesionId: string, ideas: Idea[]) => void;
  descartar: () => void;
  decirEncuadre: (ids: string[], texto?: string, dicho?: string) => void;
  escuchar: (clase: ClaseEscucha, texto: string, unida?: boolean) => void;
  preguntarTema: (id: string, texto: string, dicho: string) => void;
  repetir: (id: string, texto: string) => void;
  /** Cambia las palabras con que la persona contestó en un momento de la sesión, no los hechos. */
  redactar: (sesionId: string, evento: number, dicho: string) => void;
  hacerPregunta: (id: string, texto?: string) => void;
  hacerPreguntaRiesgo: (id: string, texto?: string) => void;
  elegirNivel: (nivel: NivelRiesgo) => void;
  actualizarFormulacion: (campo: keyof SesionEstado['formulacion'], valor: string) => void;
  alternarMedida: (id: string) => void;
  confirmarPlan: () => void;
  avanzar: () => { ok: boolean; motivo?: string };
  responderReto: (opcion: string) => void;
  finalizar: () => void;
  cuidar: (tipo: Cuidado) => void;
  espontaneo: (id: string) => void;
  mostrarPreguntaPaciente: () => void;
  responderPaciente: (opcion: string) => void;
  cerrarSesion: (tipo: NonNullable<SesionEstado['cierre']>) => void;
  escribirNotas: (texto: string) => void;
}

/** La nota se calcula una sola vez, al llegar a la revisión. */
function evaluar(s: SesionEstado, caso: Caso): void {
  if (s.nota === null) s.nota = calcularNota(s, caso).nota;
  if (!s.fechaFin) s.fechaFin = new Date().toISOString();
}

/** Aplica una mutación sobre una copia de la sesión, persiste y publica el nuevo estado. */
function conSesion(
  get: () => StoreState,
  set: (p: Partial<StoreState>) => void,
  fn: (s: SesionEstado, caso: Caso) => void,
): void {
  const { sesion, caso } = get();
  if (!sesion || !caso) return;
  const copia = clonar(sesion);
  fn(copia, caso);
  for (const ev of copia.eventos.slice(sesion.eventos.length)) {
    const gesto = gestoDe(caso, copia, ev);
    if (gesto) ev.gesto = gesto;
  }
  if (cerrarPorTiempo(copia)) evaluar(copia, caso);
  guardarSesionActiva(copia);
  set({ sesion: copia });
}

export const useStore = create<StoreState>((set, get) => ({
  sesion: null,
  caso: null,

  cargarGuardada: () => {
    const guardada = cargarSesionActiva();
    if (!guardada) return false;
    const caso = casoDe(guardada) ?? null;
    if (!caso) return false;
    set({ sesion: guardada, caso });
    return true;
  },

  iniciarCaso: (casoId) => {
    const caso = casoId ? casoPorId(casoId) ?? casoPorDefecto() : casoPorDefecto();
    const sesion = sesionNueva(caso);
    guardarSesionActiva(sesion);
    set({ sesion, caso });
  },

  continuarProceso: (previaId) => {
    const previa = cargarHistorial().find((s) => s.sesionId === previaId);
    const casoPrevio = previa && casoDe(previa);
    const seguimiento = casoPrevio ? seguimientoDe(previa, casoPrevio) : null;
    if (!previa || !casoPrevio || !seguimiento) return false;
    const sesion = sesionDeSeguimiento(casoPorId(previa.casoId)!, seguimiento, previa);
    guardarSesionActiva(sesion);
    set({ sesion, caso: casoDe(sesion)! });
    return true;
  },

  reconocerIdeas: (sesionId, ideas) =>
    conSesion(get, set, (s) => {
      if (s.sesionId === sesionId && s.nota === null) s.ideas = ideas;
    }),

  descartar: () => {
    guardarSesionActiva(null);
    set({ sesion: null, caso: null });
  },

  decirEncuadre: (ids, texto, dicho) =>
    conSesion(get, set, (s) =>
      ids.forEach((id, i) => engDecirEncuadre(s, id, i === 0 ? { ...(texto ? { texto } : {}), ...(dicho ? { dicho } : {}) } : { unida: true })),
    ),
  escuchar: (clase, texto, unida) => conSesion(get, set, (s, caso) => engEscuchar(s, caso, clase, texto, unida)),
  preguntarTema: (id, texto, dicho) => conSesion(get, set, (s) => engPreguntarTema(s, id, texto, dicho)),
  repetir: (id, texto) => conSesion(get, set, (s, caso) => engRepetirPregunta(s, caso, id, texto)),
  redactar: (sesionId, evento, dicho) =>
    conSesion(get, set, (s) => {
      const ev = s.sesionId === sesionId ? s.eventos[evento] : undefined;
      if (ev) Object.assign(ev, { dicho, ia: true });
    }),
  hacerPregunta: (id, texto) => conSesion(get, set, (s, caso) => engHacerPregunta(s, caso, id, texto)),
  hacerPreguntaRiesgo: (id, texto) =>
    conSesion(get, set, (s, caso) => engHacerPreguntaRiesgo(s, caso, id, texto)),
  elegirNivel: (nivel) => conSesion(get, set, (s) => engElegirNivel(s, nivel)),
  actualizarFormulacion: (campo, valor) =>
    conSesion(get, set, (s) => {
      s.formulacion[campo] = valor;
    }),
  alternarMedida: (id) => conSesion(get, set, (s, caso) => engAlternarMedida(s, caso, id)),
  confirmarPlan: () => conSesion(get, set, (s) => engConfirmarPlan(s)),

  avanzar: () => {
    const { sesion, caso } = get();
    if (!sesion || !caso) return { ok: false };
    const copia = clonar(sesion);
    const r = engAvanzarFase(copia, caso);
    if (r.ok) {
      // Al entrar a revisión, calcular la nota.
      if (copia.fase === 'revision') evaluar(copia, caso);
      guardarSesionActiva(copia);
      set({ sesion: copia });
    }
    return r;
  },

  cuidar: (tipo) => conSesion(get, set, (s) => engCuidar(s, tipo)),
  espontaneo: (id) => conSesion(get, set, (s, caso) => engEspontaneo(s, caso, id)),
  mostrarPreguntaPaciente: () => conSesion(get, set, (s) => engMostrarPP(s)),
  responderPaciente: (opcion) =>
    conSesion(get, set, (s, caso) => engResponderPaciente(s, caso, opcion)),
  cerrarSesion: (tipo) => conSesion(get, set, (s) => engCerrarSesion(s, tipo)),
  escribirNotas: (texto) =>
    conSesion(get, set, (s) => {
      s.notasPropias = texto;
    }),

  responderReto: (opcion) =>
    conSesion(get, set, (s) => {
      s.retoRespondido = opcion;
    }),

  finalizar: () => {
    const { sesion, caso } = get();
    if (!sesion || !caso) return;
    const copia = clonar(sesion);
    evaluar(copia, caso);
    archivarSesion(copia);
    set({ sesion: null, caso: null });
  },
}));
