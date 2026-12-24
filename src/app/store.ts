import { create } from 'zustand';
import type { Caso, NivelRiesgo } from '@/cases/schema';
import { casoPorId, casoPorDefecto } from '@/cases';
import type { Cuidado, SesionEstado } from '@/engine/types';
import {
  sesionNueva,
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
  cerrarSesion as engCerrarSesion,
} from '@/engine/engine';
import { calcularNota } from '@/scoring/scoring';
import {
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
  descartar: () => void;
  decirEncuadre: (id: string) => void;
  hacerPregunta: (id: string, texto?: string) => void;
  hacerPreguntaRiesgo: (id: string) => void;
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
  cerrarPorTiempo(copia);
  guardarSesionActiva(copia);
  set({ sesion: copia });
}

export const useStore = create<StoreState>((set, get) => ({
  sesion: null,
  caso: null,

  cargarGuardada: () => {
    const guardada = cargarSesionActiva();
    if (!guardada) return false;
    const caso = casoPorId(guardada.casoId) ?? null;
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

  descartar: () => {
    guardarSesionActiva(null);
    set({ sesion: null, caso: null });
  },

  decirEncuadre: (id) => conSesion(get, set, (s) => engDecirEncuadre(s, id)),
  hacerPregunta: (id, texto) => conSesion(get, set, (s, caso) => engHacerPregunta(s, caso, id, texto)),
  hacerPreguntaRiesgo: (id) =>
    conSesion(get, set, (s, caso) => engHacerPreguntaRiesgo(s, caso, id)),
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
      if (copia.fase === 'revision' && copia.nota === null) {
        copia.nota = calcularNota(copia, caso).nota;
        copia.fechaFin = new Date().toISOString();
      }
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
    if (copia.nota === null) {
      copia.nota = calcularNota(copia, caso).nota;
    }
    if (!copia.fechaFin) copia.fechaFin = new Date().toISOString();
    archivarSesion(copia);
    set({ sesion: null, caso: null });
  },
}));
