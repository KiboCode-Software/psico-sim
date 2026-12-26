import { casoDe, casoPorId, casos } from '@/cases';
import { nivelDeRiesgo, RUMBOS, seguimientoSchema } from '@/cases/seguimiento';
import { avanzarFase, costePlan, sesionDeSeguimiento, sesionNueva } from '@/engine/engine';
import { partes } from '@/paciente/partes';
import { entender } from '@/paciente/turno';
import { desenlaceDe, efectoDe, numeroDe, porContinuar, seguimientoDe } from '@/scoring/proceso';
import { proceso, type Manera } from './ayuda';

const lucia = casoPorId('lucia-ansiedad-01')!;
const rumbos = (id: string, m: Manera[]) => proceso(id, m).map((s) => s.seguimiento?.rumbo ?? 'inicio');
const siguiente = (id: string, m: Manera) => {
  const [previa] = proceso(id, [m]);
  const base = casoPorId(id)!;
  const s = sesionDeSeguimiento(base, seguimientoDe(previa, base)!, previa);
  return { s, caso: casoDe(s)!, previa };
};

describe('un proceso de tres sesiones', () => {
  it('todos los casos cuentan qué pasa después de cada decisión', () => {
    for (const c of casos) {
      const quienes = new Set([c.paciente.nombre, ...JSON.stringify(c.entrevista).matchAll(/"\((\p{Lu}[\p{L} ]*)\) /gu)].map((m) => (typeof m === 'string' ? m : m[1])));
      const textos: string[] = [];
      for (const m of c.plan.medidas) {
        expect(m.efecto, `${c.id} ${m.id}`).toBeTruthy();
        expect(!!m.falta, `${c.id} ${m.id}`).toBe(c.riesgo.medidasObligatorias.includes(m.id));
        textos.push(m.efecto!, m.falta ?? '');
      }
      for (const n of ['sesion2', 'sesion3'] as const) for (const r of RUMBOS) textos.push(...Object.values(c.evolucion![n][r]));
      // Solo habla quien está en la sala.
      for (const x of textos.filter(Boolean)) for (const p of partes(c, x)) expect(quienes.has(p.quien), `${c.id}: ${x}`).toBe(true);
      const sube = c.evolucion!.riesgoSiEmpeora;
      if (sube) expect(['bajo', 'medio', 'alto'].indexOf(sube), c.id).toBeGreaterThan(['bajo', 'medio', 'alto'].indexOf(c.riesgo.nivelEsperado));
      if (c.paciente.edad < 13) expect(sube, c.id).toBeUndefined();
    }
  });

  it('en todos los casos, lo que hace el estudiante decide cómo vuelve la persona', () => {
    for (const { id } of casos) {
      expect(rumbos(id, ['bien', 'bien', 'bien']), id).toEqual(['inicio', 'mejora', 'mejora']);
      expect(rumbos(id, ['mal', 'mal', 'mal']), id).toEqual(['inicio', 'empeora', 'empeora']);
      const fin = (m: Manera[]) => {
        const s = proceso(id, m)[2];
        return desenlaceDe(s, casoDe(s)!);
      };
      expect(fin(['bien', 'bien', 'bien']), id).toBe('mejora');
      expect(fin(['mal', 'mal', 'mal']), id).toBe('empeora');
      // Un error se puede reparar, y uno al final impide decir que sirvió.
      expect(fin(['mal', 'bien', 'bien']), id).toBe('mejora');
      expect(fin(['bien', 'bien', 'mal']), id).not.toBe('mejora');
    }
  });

  it('una nota perfecta sigue siendo posible en cada sesión', () => {
    for (const { id } of casos) for (const s of proceso(id, ['bien', 'bien', 'bien'])) expect(s.nota!.total, `${id} ${numeroDe(s)}`).toBeGreaterThan(80);
  });

  it('la persona cuenta la consecuencia de lo que se eligió y de lo que faltó', () => {
    const { caso } = siguiente(lucia.id, 'mal');
    const plan = caso.entrevista.find((q) => q.id === 'sg-plan')!.respuesta;
    expect(plan).toContain('usted me recetó');
    expect(plan).toContain('No quedamos en cuándo volver');
    expect(caso.entrevista.find((q) => q.id === 'sg-vinculo')!.respuesta).toContain('La vez pasada me dijo');
    const bien = siguiente(lucia.id, 'bien').caso;
    expect(bien.entrevista.find((q) => q.id === 'sg-plan')!.respuesta).toContain('Me levanto de la cama si no me duermo');
  });

  it('el riesgo baja o sube, y el plan que corresponde cambia con él', () => {
    expect(RUMBOS.map((r) => nivelDeRiesgo(lucia, r))).toEqual(['bajo', 'medio', 'alto']);
    const peor = siguiente(lucia.id, 'mal').caso;
    expect(peor.riesgo.medidasObligatorias).toContain('sg-urgencias');
    expect(peor.plan.medidas.find((m) => m.id === 'sg-urgencias')!.correcta).toBe(true);
    const mejor = siguiente(lucia.id, 'bien').caso;
    expect(mejor.plan.medidas.find((m) => m.id === 'sg-urgencias')!.correcta).toBe(false);
  });

  it('en la tercera sesión se decide si el proceso se cierra, sigue o cambia', () => {
    const correctas = (m: Manera[]) => {
      const s = proceso(lucia.id, m)[2];
      return casoDe(s)!.plan.medidas.filter((x) => x.correcta && ['sg-cerrar', 'sg-continuar', 'sg-supervision'].includes(x.id)).map((x) => x.id);
    };
    expect(correctas(['bien', 'bien', 'bien'])).toEqual(['sg-cerrar']);
    expect(correctas(['mal', 'mal', 'mal'])).toEqual(['sg-supervision']);
  });

  it('no repite el encuadre ni cobra lo que ya está en marcha, y trae la formulación anterior', () => {
    const { s, caso, previa } = siguiente(lucia.id, 'bien');
    expect(s.encuadre).toBeUndefined();
    expect(s.formulacion).toEqual(previa.formulacion);
    expect(s.planElegido.length).toBeGreaterThan(0);
    expect(costePlan(caso, s.planElegido)).toBe(0);
    // Un error grave no se arrastra: hay que volver a elegirlo.
    expect(siguiente(lucia.id, 'mal').s.planElegido).not.toContain('m07');
    expect(seguimientoSchema.parse(s.seguimiento)).toEqual(s.seguimiento);
  });

  it('entiende las preguntas con las que se abre un control', () => {
    const { s, caso } = siguiente(lucia.id, 'bien');
    avanzarFase(s, caso);
    for (const [x, id] of [
      ['¿Cómo le ha ido?', 'sg-como'],
      ['¿Cómo ha estado estas semanas?', 'sg-como'],
      ['¿Pudo hacer los ejercicios?', 'sg-plan'],
      ['¿Cómo le fue con lo que quedamos?', 'sg-plan'],
      ['¿Ha notado algún cambio?', 'sg-cambio'],
      ['¿Se siente cómoda aquí?', 'sg-vinculo'],
      ['¿Cómo está su familia?', 'sg-entorno'],
    ])
      expect(entender(x, caso, s), x).toMatchObject({ tipo: 'pregunta', id });
  });

  it('solo se puede continuar el último proceso mientras no llegue a la tercera sesión', () => {
    const p = proceso(lucia.id, ['bien', 'regular', 'bien']);
    expect(porContinuar(lucia, [])).toBeNull();
    expect(porContinuar(lucia, p.slice(0, 1))).toBe(p[0]);
    expect(porContinuar(lucia, p.slice(0, 2))).toBe(p[1]);
    expect(porContinuar(lucia, p)).toBeNull();
    expect(porContinuar(lucia, [sesionNueva(lucia)])).toBeNull();
    expect(p[2].seguimiento!.previas).toEqual([p[0].sesionId, p[1].sesionId]);
  });

  it('una sesión guardada antes de este cambio también puede continuar', () => {
    const [vieja] = proceso(lucia.id, ['regular']);
    const { seguimiento: _, ideas: __, ...guardada } = vieja;
    expect(seguimientoDe(JSON.parse(JSON.stringify(guardada)), lucia)!.numero).toBe(2);
    expect(efectoDe(guardada, lucia).razones.length).toBeGreaterThan(0);
  });
});
