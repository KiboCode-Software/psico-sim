import { describe, it, expect } from 'vitest';
import { casoPorDefecto } from '@/cases';
import {
  sesionNueva,
  hacerPregunta,
  hacerPreguntaRiesgo,
  avanzarFase,
  puedeAvanzar,
  elegirNivel,
  confirmarPlan,
  alternarMedida,
  avanzarReloj,
  tiempoRestante,
  relojAgotado,
  cerrarPorTiempo,
  riesgoEvaluado,
  costePlan,
} from '@/engine/engine';
import { RELOJ_MAX } from '@/engine/types';

const caso = casoPorDefecto();

describe('reloj', () => {
  it('empieza en 0 y no pasa del máximo', () => {
    const s = sesionNueva(caso);
    expect(s.reloj).toBe(0);
    avanzarReloj(s, 70);
    expect(s.reloj).toBe(RELOJ_MAX);
    expect(tiempoRestante(s)).toBe(0);
    expect(relojAgotado(s)).toBe(true);
  });

  it('cada pregunta de entrevista cuesta 1 minuto', () => {
    const s = sesionNueva(caso);
    avanzarFase(s, caso); // llegada -> entrevista
    hacerPregunta(s, caso, 'q01');
    hacerPregunta(s, caso, 'q02');
    expect(s.reloj).toBe(2);
  });

  it('cada pregunta de riesgo cuesta 2 minutos', () => {
    const s = sesionNueva(caso);
    s.fase = 'riesgo';
    hacerPreguntaRiesgo(s, caso, 'r01');
    hacerPreguntaRiesgo(s, caso, 'r03');
    expect(s.reloj).toBe(4);
  });
});

describe('entrevista', () => {
  it('no permite más del máximo de preguntas', () => {
    const s = sesionNueva(caso);
    s.fase = 'entrevista';
    for (const q of caso.entrevista) hacerPregunta(s, caso, q.id);
    const extra = hacerPregunta(s, caso, 'noexiste');
    expect(extra).toBe(false);
    expect(s.preguntasHechas.length).toBeLessThanOrEqual(caso.maxPreguntas);
  });

  it('ignora duplicados', () => {
    const s = sesionNueva(caso);
    s.fase = 'entrevista';
    expect(hacerPregunta(s, caso, 'q01')).toBe(true);
    expect(hacerPregunta(s, caso, 'q01')).toBe(false);
    expect(s.preguntasHechas.filter((x) => x === 'q01')).toHaveLength(1);
  });
});

describe('transiciones', () => {
  it('no deja pasar de riesgo a formulación sin evaluar el riesgo', () => {
    const s = sesionNueva(caso);
    s.fase = 'riesgo';
    const r = avanzarFase(s, caso);
    expect(r.ok).toBe(false);
    expect(r.motivo).toBe('riesgo_incompleto');
    expect(s.fase).toBe('riesgo');
  });

  it('deja pasar de riesgo una vez cubiertos dominios y nivel', () => {
    const s = sesionNueva(caso);
    s.fase = 'riesgo';
    for (const q of caso.riesgo.preguntas) hacerPreguntaRiesgo(s, caso, q.id);
    expect(riesgoEvaluado(s, caso)).toBe(true);
    // Aún falta el nivel.
    expect(avanzarFase(s, caso).ok).toBe(false);
    elegirNivel(s, 'medio');
    expect(avanzarFase(s, caso).ok).toBe(true);
    expect(s.fase).toBe('formulacion');
  });

  it('no deja pasar de plan a revisión sin confirmar el plan', () => {
    const s = sesionNueva(caso);
    s.fase = 'plan';
    expect(puedeAvanzar(s, caso).motivo).toBe('plan_sin_confirmar');
    confirmarPlan(s);
    expect(avanzarFase(s, caso).ok).toBe(true);
    expect(s.fase).toBe('revision');
  });
});

describe('plan', () => {
  it('alterna medidas y calcula coste', () => {
    const s = sesionNueva(caso);
    s.fase = 'plan';
    alternarMedida(s, caso, 'm01'); // 5 min
    alternarMedida(s, caso, 'm02'); // 10 min
    expect(costePlan(caso, s.planElegido)).toBe(15);
    alternarMedida(s, caso, 'm01'); // quitar
    expect(costePlan(caso, s.planElegido)).toBe(10);
  });
});

describe('cierre por tiempo', () => {
  it('salta a revisión cuando el reloj se agota', () => {
    const s = sesionNueva(caso);
    s.fase = 'entrevista';
    avanzarReloj(s, RELOJ_MAX);
    expect(cerrarPorTiempo(s)).toBe(true);
    expect(s.fase).toBe('revision');
  });
});
