import type { Caso, NivelRiesgo } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';

/**
 * Regla de nivel de riesgo, configurable. No existe una escala oficial
 * codificable; esta regla operacionaliza la descripción de la especificación.
 *
 * Alto: plan elaborado, intención persistente, o conducta autoagresiva reciente.
 * Medio: ideación frecuente/persistente sin plan, o factores de riesgo con apoyo parcial.
 * Bajo: ideación ausente/remota, apoyo efectivo, alianza y aceptación del tratamiento.
 *
 * En el MVP el nivel "real" del caso se toma de `caso.riesgo.nivelEsperado`.
 * Esta función queda disponible para casos que quieran derivar el nivel de señales.
 */
export interface SenalesRiesgo {
  ideacionPresente: boolean;
  ideacionFrecuente: boolean;
  planPresente: boolean;
  intencionPersistente: boolean;
  conductaReciente: boolean;
  apoyoEfectivo: boolean;
}

export function clasificarNivel(s: SenalesRiesgo): NivelRiesgo {
  if (s.planPresente || s.intencionPersistente || s.conductaReciente) {
    return 'alto';
  }
  if (s.ideacionFrecuente || (s.ideacionPresente && !s.apoyoEfectivo)) {
    return 'medio';
  }
  return 'bajo';
}

/** Nivel esperado del caso (fuente de verdad en el MVP). */
export function nivelEsperado(caso: Caso): NivelRiesgo {
  return caso.riesgo.nivelEsperado;
}

/** ¿El estudiante clasificó correctamente? */
export function nivelAcertado(estado: SesionEstado, caso: Caso): boolean {
  return estado.nivelElegido === caso.riesgo.nivelEsperado;
}
