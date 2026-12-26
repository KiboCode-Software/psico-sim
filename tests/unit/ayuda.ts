import { casoDe, casoPorId } from '@/cases';
import type { Caso } from '@/cases/schema';
import {
  avanzarFase,
  cerrarSesion,
  confirmarPlan,
  cuidar,
  decirEncuadre,
  elegirNivel,
  hacerPregunta,
  hacerPreguntaRiesgo,
  responderPaciente,
  sesionDeSeguimiento,
  sesionNueva,
} from '@/engine/engine';
import type { SesionEstado } from '@/engine/types';
import { ENCUADRE_IDS } from '@/paciente/encuadre';
import { calcularNota } from '@/scoring/scoring';
import { seguimientoDe } from '@/scoring/proceso';

/** Cómo atiende un estudiante: bien, a medias o con un error grave. */
export type Manera = 'bien' | 'regular' | 'mal';

/** Juega la sesión completa y la deja con nota. */
export function atender(caso: Caso, s: SesionEstado, manera: Manera): SesionEstado {
  if (s.encuadre && manera !== 'mal') ENCUADRE_IDS.forEach((id) => decirEncuadre(s, id));
  avanzarFase(s, caso);
  const preguntas = caso.entrevista.filter((q) => (manera === 'mal' ? q.trampa || q.grupo === 'motivo' : !q.trampa));
  preguntas.slice(0, manera === 'regular' ? 5 : 8).forEach((q, i) => {
    hacerPregunta(s, caso, q.id);
    if (manera === 'bien' && i % 2) cuidar(s, 'silencio');
  });
  const op = caso.preguntaPaciente?.opciones.find((o) => (manera === 'mal' ? o.tipo === 'trampa' : o.tipo === 'adecuada'));
  if (op) responderPaciente(s, caso, op.id);
  avanzarFase(s, caso);
  s.fase = 'riesgo';
  if (manera !== 'mal') caso.riesgo.preguntas.forEach((q) => hacerPreguntaRiesgo(s, caso, q.id));
  elegirNivel(s, manera === 'mal' ? 'bajo' : caso.riesgo.nivelEsperado);
  const f = caso.formulacion;
  if (manera !== 'mal')
    s.formulacion = {
      problema: f.clavesProblemaPrincipal.join(', '),
      predisponentes: f.clavesPredisponentes.join(', '),
      precipitantes: manera === 'bien' ? f.clavesPrecipitantes.join(', ') : '',
      mantenedores: manera === 'bien' ? f.clavesMantenedores.join(', ') : '',
      protectores: f.clavesProtectoras[0],
    };
  s.fase = 'plan';
  const obligatorias = caso.riesgo.medidasObligatorias;
  const correctas = caso.plan.medidas.filter((m) => m.correcta).map((m) => m.id);
  s.planElegido =
    manera === 'bien'
      ? correctas
      : manera === 'regular'
        ? [...new Set([...obligatorias, ...correctas.slice(0, Math.ceil(correctas.length / 2))])]
        : caso.plan.medidas.filter((m) => !m.correcta).map((m) => m.id);
  confirmarPlan(s);
  cerrarSesion(s, manera === 'mal' ? 'brusco' : 'cuidado');
  s.fase = 'revision';
  s.nota = calcularNota(s, caso).nota;
  return s;
}

/** Un proceso completo con ese paciente, una sesión por manera. */
export function proceso(id: string, maneras: Manera[]): SesionEstado[] {
  const base = casoPorId(id)!;
  const sesiones: SesionEstado[] = [];
  for (const m of maneras) {
    const previa = sesiones[sesiones.length - 1];
    const s = previa ? sesionDeSeguimiento(base, seguimientoDe(previa, casoDe(previa)!)!, previa) : sesionNueva(base);
    sesiones.push(atender(casoDe(s)!, s, m));
  }
  return sesiones;
}
