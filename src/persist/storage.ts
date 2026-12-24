import type { SesionEstado } from '@/engine/types';

export const STORAGE_KEY = 'psico-sim:v1';

interface Almacen {
  sesionActiva: SesionEstado | null;
  historial: SesionEstado[]; // sesiones finalizadas, para el panel docente
}

function vacio(): Almacen {
  return { sesionActiva: null, historial: [] };
}

function leer(): Almacen {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return vacio();
    const data = JSON.parse(raw) as Almacen;
    return {
      sesionActiva: data.sesionActiva ?? null,
      historial: Array.isArray(data.historial) ? data.historial : [],
    };
  } catch {
    return vacio();
  }
}

function escribir(a: Almacen): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(a));
  } catch {
    // Silencioso: en modo privado puede fallar; el flujo no se rompe.
  }
}

export function cargarSesionActiva(): SesionEstado | null {
  return leer().sesionActiva;
}

/** Guarda (de inmediato) la sesión activa. */
export function guardarSesionActiva(sesion: SesionEstado | null): void {
  const a = leer();
  a.sesionActiva = sesion;
  escribir(a);
}

/** Mueve la sesión activa al historial (al finalizar) y limpia la activa. */
export function archivarSesion(sesion: SesionEstado): void {
  const a = leer();
  const resto = a.historial.filter((s) => s.sesionId !== sesion.sesionId);
  a.historial = [...resto, sesion];
  a.sesionActiva = null;
  escribir(a);
}

export function cargarHistorial(): SesionEstado[] {
  return leer().historial;
}

export function limpiarTodo(): void {
  escribir(vacio());
}
