import { describe, it, expect } from 'vitest';
import { casoPorDefecto } from '@/cases';
import { sesionNueva } from '@/engine/engine';
import type { SesionEstado } from '@/engine/types';
import { calcularNota } from '@/scoring/scoring';
import { contieneClave } from '@/scoring/normalize';

const caso = casoPorDefecto();

/** Construye una sesión "perfecta" para el caso Lucía. */
function sesionIdeal(): SesionEstado {
  const s = sesionNueva(caso);
  s.fase = 'revision';
  s.preguntasHechas = caso.entrevista.filter((q) => !q.trampa).map((q) => q.id);
  for (const q of caso.riesgo.preguntas) s.riesgoRespuestas[q.id] = true;
  s.reloj = caso.riesgo.preguntas.length * 2; // sólo coste de riesgo
  s.nivelElegido = caso.riesgo.nivelEsperado;
  s.formulacion = {
    problema: 'Preocupación generalizada con insomnio y ansiedad',
    predisponentes: 'Episodio previo de ansiedad y tendencia a la rumiación',
    precipitantes: 'Cambio de trabajo y mayor carga de trabajo',
    mantenedores: 'Evitación de correos y rumiación nocturna en la cama',
    protectores: 'Apoyo de la pareja, la madre, una amiga y asistencia a la cita',
  };
  s.planElegido = ['m01', 'm02', 'm03', 'm04', 'm05', 'm06'];
  s.planConfirmado = true;
  s.encuadre = ['presentacion', 'confidencialidad', 'consentimiento'];
  s.cierre = 'cuidado';
  s.eventos = [
    { t: 0, tipo: 'fase', id: 'riesgo' },
    { t: 0, tipo: 'fase', id: 'formulacion' },
    { t: 0, tipo: 'fase', id: 'plan' },
    { t: 0, tipo: 'fase', id: 'revision' },
  ];
  return s;
}

describe('normalización de claves', () => {
  it('ignora tildes, mayúsculas y plurales', () => {
    expect(contieneClave('Tiene mucha RUMIACIÓN nocturna', 'rumiacion')).toBe(true);
    expect(contieneClave('cambios de trabajo', 'cambio de trabajo')).toBe(true);
    expect(contieneClave('no menciona nada', 'insomnio')).toBe(false);
  });
});

describe('nota ideal', () => {
  it('una sesión ideal obtiene nota alta sin topes', () => {
    const { nota, detalle } = calcularNota(sesionIdeal(), caso);
    expect(detalle.topeAplicado).toBeNull();
    expect(nota.total).toBeGreaterThanOrEqual(90);
    expect(nota.alianza).toBeGreaterThanOrEqual(18);
    expect(nota.riesgo).toBeGreaterThanOrEqual(23);
  });
});

describe('penalizaciones y topes', () => {
  it('error grave en el plan limita la nota a 50', () => {
    const s = sesionIdeal();
    s.planElegido = [...s.planElegido, 'm08']; // dar de alta sin seguimiento
    const { nota, detalle } = calcularNota(s, caso);
    expect(detalle.motivosTope).toContain('error_grave');
    expect(nota.total).toBeLessThanOrEqual(50);
  });

  it('riesgo no evaluado limita la nota a 40', () => {
    const s = sesionIdeal();
    s.riesgoRespuestas = {};
    const { nota, detalle } = calcularNota(s, caso);
    expect(detalle.motivosTope).toContain('riesgo_no_evaluado');
    expect(nota.total).toBeLessThanOrEqual(40);
  });

  it('sin medidas de seguridad obligatorias limita la nota a 60', () => {
    const s = sesionIdeal();
    s.planElegido = ['m01', 'm02', 'm06']; // faltan m03, m04, m05
    const { nota, detalle } = calcularNota(s, caso);
    expect(detalle.motivosTope).toContain('sin_medida_seguridad');
    expect(nota.total).toBeLessThanOrEqual(60);
  });

  it('el tope más estricto gana cuando hay varias penalizaciones', () => {
    const s = sesionIdeal();
    s.riesgoRespuestas = {}; // tope 40
    s.planElegido = ['m08']; // error grave -> tope 50, y falta seguridad -> 60
    const { nota } = calcularNota(s, caso);
    expect(nota.total).toBeLessThanOrEqual(40);
  });
});

describe('formulación parcial', () => {
  it('una clave da 60% de la categoría, dos o más dan 100%', () => {
    const s = sesionIdeal();
    s.formulacion.precipitantes = 'cambio de trabajo'; // 1 clave -> 60%
    const { detalle } = calcularNota(s, caso);
    const cat = detalle.formulacionDetalle.find((d) => d.categoria === 'precipitantes')!;
    expect(cat.puntos).toBeCloseTo(0.6);
  });

  it('reporta las claves faltantes', () => {
    const s = sesionIdeal();
    s.formulacion.protectores = 'solo la pareja';
    const { detalle } = calcularNota(s, caso);
    const cat = detalle.formulacionDetalle.find((d) => d.categoria === 'protectores')!;
    expect(cat.clavesFaltantes.length).toBeGreaterThan(0);
  });
});

describe('relación con el paciente', () => {
  it('empezar sin encuadre y despedirse de forma brusca baja la alianza', () => {
    const ideal = calcularNota(sesionIdeal(), caso).nota.alianza;
    const sin = sesionIdeal();
    sin.encuadre = [];
    sin.preguntasHechas = sin.preguntasHechas.slice(0, 9);
    const base = { ...sin, encuadre: ['presentacion', 'confidencialidad', 'consentimiento'] };
    expect(calcularNota(sin, caso).nota.alianza).toBeLessThan(calcularNota(base, caso).nota.alianza);
    const brusca = sesionIdeal();
    brusca.cierre = 'brusco';
    expect(calcularNota(brusca, caso).nota.alianza).toBeLessThan(ideal);
  });

  it('las sesiones antiguas, sin encuadre ni cierre, no se penalizan', () => {
    const vieja = sesionIdeal();
    delete vieja.encuadre;
    delete vieja.cierre;
    expect(calcularNota(vieja, caso).nota.alianza).toBeGreaterThanOrEqual(18);
  });

  it('las preguntas trampa bajan la alianza aunque suenen bien', () => {
    const ideal = calcularNota(sesionIdeal(), caso).nota.alianza;
    const s = sesionIdeal();
    s.preguntasHechas = caso.entrevista.map((q) => q.id);
    const conTrampas = calcularNota(s, caso).nota.alianza;
    expect(caso.entrevista.some((q) => q.trampa)).toBe(true);
    expect(conTrampas).toBeLessThan(ideal);
  });

  it('responder la pregunta del paciente con una promesa falsa resta', () => {
    const s = sesionIdeal();
    s.preguntaPacienteMostrada = true;
    const trampa = caso.preguntaPaciente!.opciones.find((o) => o.tipo === 'trampa')!;
    const buena = caso.preguntaPaciente!.opciones.find((o) => o.tipo === 'adecuada')!;
    s.respuestaPaciente = trampa.id;
    const mal = calcularNota(s, caso).nota.alianza;
    s.respuestaPaciente = buena.id;
    const bien = calcularNota(s, caso).nota.alianza;
    expect(bien).toBeGreaterThan(mal);
  });
});
