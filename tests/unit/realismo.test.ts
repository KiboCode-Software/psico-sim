import { casoPorId, casos } from '@/cases';
import type { Caso } from '@/cases/schema';
import {
  avanzarFase,
  cerrarSesion,
  confirmarPlan,
  cuidar,
  decirEncuadre,
  hacerPregunta,
  sesionNueva,
} from '@/engine/engine';
import { opcionesCierre } from '@/paciente/cierre';
import { ENCUADRE_IDS, frasesEncuadre } from '@/paciente/encuadre';
import { hablaDeSiMismo, interpretar } from '@/paciente/interpretar';
import { estadoAnimico } from '@/paciente/mood';
import { estaAplazada, puedeRetomar, seReserva } from '@/paciente/reserva';
import { lineasDialogo } from '@/centro/Dialogo';

const lucia = casoPorId('lucia-ansiedad-01')!;
const mateo = casoPorId('mateo-autolesion-10')!;
const enEntrevista = (caso: Caso) => {
  const s = sesionNueva(caso);
  avanzarFase(s, caso);
  return s;
};

describe('encuadre', () => {
  it('sube la confianza y solo se dice una vez, antes de la entrevista', () => {
    const s = sesionNueva(mateo);
    const antes = estadoAnimico(mateo, s).estado.confianza;
    for (const id of ENCUADRE_IDS) expect(decirEncuadre(s, id)).toBe(true);
    expect(decirEncuadre(s, 'presentacion')).toBe(false);
    expect(estadoAnimico(mateo, s).estado.confianza).toBeGreaterThan(antes);
    avanzarFase(s, mateo);
    expect(decirEncuadre(s, 'consentimiento')).toBe(false);
  });

  it('dice la verdad sobre la reserva: en un peritaje lo contado llega al juzgado', () => {
    for (const c of casos) {
      const f = frasesEncuadre(c).find((x) => x.id === 'confidencialidad')!;
      const pericial = c.ficha.etiquetas.some((e) => e === 'peritaje' || e === 'responsabilidad penal');
      expect(f.texto.includes('juzgado'), c.id).toBe(pericial);
      expect(f.texto.startsWith('Lo que hablemos es confidencial'), c.id).toBe(!pericial && c.paciente.edad >= 13);
    }
  });
});

describe('temas aplazados', () => {
  it('un paciente sin confianza aplaza un tema delicado y lo responde después', () => {
    const s = enEntrevista(mateo);
    expect(seReserva(mateo, s, 'q07')).toBe(true);
    hacerPregunta(s, mateo, 'q07');
    expect(estaAplazada(s, 'q07')).toBe(true);
    expect(s.preguntasHechas).not.toContain('q07');

    // Insistir de inmediato no sirve.
    expect(hacerPregunta(s, mateo, 'q07')).toBe(false);
    cuidar(s, 'silencio');
    hacerPregunta(s, mateo, 'q02');
    expect(puedeRetomar(s, 'q07')).toBe(true);
    hacerPregunta(s, mateo, 'q07');
    expect(s.preguntasHechas).toContain('q07');
  });

  it('nunca se aplaza lo relacionado con la seguridad', () => {
    for (const c of casos) {
      const s = enEntrevista(c);
      s.eventos.push(...Array.from({ length: 12 }, () => ({ t: 0, tipo: 'cuidado' as const, id: 'panuelo' })));
      for (const q of c.entrevista)
        if (q.tags.some((x) => ['seguridad', 'riesgo', 'ideacion_pasiva'].includes(x)))
          expect(seReserva(c, s, q.id), `${c.id} ${q.id}`).toBe(false);
    }
  });

  it('en todos los casos se puede llegar a toda la información dentro del tiempo', () => {
    for (const c of casos) {
      const s = enEntrevista(c);
      const utiles = c.entrevista.filter((q) => !q.trampa).map((q) => q.id);
      for (let i = 0; i < 40 && utiles.some((id) => !s.preguntasHechas.includes(id)); i++) {
        const id = utiles.find((x) => !s.preguntasHechas.includes(x) && puedeRetomar(s, x));
        if (id) hacerPregunta(s, c, id);
        else cuidar(s, 'silencio');
      }
      expect(utiles.every((id) => s.preguntasHechas.includes(id)), c.id).toBe(true);
      expect(s.reloj, c.id).toBeLessThanOrEqual(25);
    }
  });
});

describe('preguntar con palabras propias', () => {
  const directa = (texto: string) => interpretar(texto, lucia.entrevista).directa?.id;

  it('entiende preguntas claras', () => {
    expect(directa('¿Cómo está durmiendo por las noches?')).toBe('q02');
    expect(directa('¿Qué siente en el cuerpo?')).toBe('q03');
    expect(directa('¿Toma alcohol o alguna otra sustancia?')).toBe('q09');
  });

  it('no adivina: ofrece opciones o admite que no entendió', () => {
    expect(directa('hola')).toBeUndefined();
    expect(interpretar('xyz qwerty', lucia.entrevista)).toEqual({ directa: null, parecidas: [] });
    expect(interpretar('¿Y su trabajo?', lucia.entrevista).parecidas.length).toBeGreaterThan(1);
  });

  it('nunca atribuye una pregunta trampa sin que el estudiante la elija', () => {
    for (const c of casos)
      for (const q of c.entrevista.filter((x) => x.trampa))
        expect(interpretar(q.texto, c.entrevista).directa?.trampa, c.id).toBeUndefined();
  });

  it('la conversación conserva las palabras del estudiante', () => {
    const s = enEntrevista(lucia);
    hacerPregunta(s, lucia, 'q02', '¿Cómo duerme?');
    expect(lineasDialogo(lucia, s)[0].texto).toBe('¿Cómo duerme?');
  });
});

describe('cuidado de quien usa el simulador', () => {
  it('reconoce cuando el texto habla del propio estudiante', () => {
    for (const x of ['me quiero morir', 'Ya no quiero vivir', 'he pensado en suicidarme', 'quiero hacerme daño'])
      expect(hablaDeSiMismo(x), x).toBe(true);
  });

  it('no confunde una pregunta clínica con una crisis propia', () => {
    for (const x of ['¿Ha pensado en quitarse la vida?', '¿Alguna vez ha querido morir?', '¿Qué quiere hacer?'])
      expect(hablaDeSiMismo(x), x).toBe(false);
    for (const c of casos)
      for (const q of [...c.entrevista, ...c.riesgo.preguntas]) expect(hablaDeSiMismo(q.texto), q.texto).toBe(false);
  });
});

describe('despedida', () => {
  it('ocurre una vez, después de confirmar el plan', () => {
    const s = sesionNueva(lucia);
    s.fase = 'plan';
    expect(cerrarSesion(s, 'cuidado')).toBe(false);
    confirmarPlan(s);
    expect(cerrarSesion(s, 'cuidado')).toBe(true);
    expect(cerrarSesion(s, 'brusco')).toBe(false);
  });

  it('la despedida recomendada deja a quién acudir', () => {
    for (const c of casos) {
      const o = opcionesCierre(c).find((x) => x.id === 'cuidado')!;
      expect(o.texto).toContain('Línea 106');
      expect(o.texto).toContain('123');
    }
  });
});
