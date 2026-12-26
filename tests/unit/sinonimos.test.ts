import { casoPorId, casos } from '@/cases';
import { sesionNueva } from '@/engine/engine';
import { buscarIdea, contieneClave, normalizar } from '@/scoring/normalize';
import { puntuarFormulacion } from '@/scoring/scoring';
import { SINONIMOS } from '@/scoring/sinonimos';

const mateo = casoPorId('mateo-autolesion-10')!;

describe('la formulación evalúa la idea, no la palabra', () => {
  it('reconoce otras maneras de decir lo mismo', () => {
    for (const [texto, clave] of [
      ['termino con su novia', 'ruptura'],
      ['Terminó con su novia hace un mes', 'ruptura'],
      ['La novia lo dejó', 'ruptura'],
      ['Se acabó la relación', 'ruptura'],
      ['Se separaron, él y su pareja', 'ruptura'],
      ['no pega el ojo en toda la noche', 'insomnio'],
      ['Duerme mal', 'insomnio'],
      ['Le hacen bullying en el salón', 'acoso escolar'],
      ['Bebe mucho desde entonces', 'alcohol'],
      ['Se encierra en el cuarto y no habla con nadie', 'aislamiento'],
      ['Falleció su papá', 'muerte del padre'],
      ['piensa en morirse', 'ideación suicida'],
      ['Burnout', 'agotamiento'],
      ['Tiene TEPT', 'estrés postraumático'],
      ['Su mujer lo apoya', 'esposa'],
      ['La devuelve a la casa cuando llora', 'regresarla a casa'],
      ['Le quitaron sus tareas', 'retiro de funciones'],
      ['Da muchas vueltas a las cosas de noche', 'rumiación'],
    ])
      expect(buscarIdea(texto, clave), `${texto} → ${clave}`).not.toBeNull();
  });

  it('no confunde ideas que solo comparten una palabra', () => {
    for (const [texto, clave] of [
      ['La novia lo apoya. Terminó el semestre', 'ruptura'],
      ['Vive con su novia', 'ruptura'],
      ['Duerme bien', 'insomnio'],
      ['Tiene un trabajo estable', 'cambio de trabajo'],
      ['Su papá trabaja mucho', 'muerte del padre'],
      ['Sale con sus amigos', 'aislamiento'],
      ['', 'ruptura'],
    ])
      expect(buscarIdea(texto, clave), `${texto} → ${clave}`).toBeNull();
  });

  it('todas las ideas tienen sinónimos, y ninguna se confunde con otra del mismo apartado', () => {
    for (const c of casos)
      for (const claves of Object.values(c.formulacion))
        for (const a of claves) {
          expect(SINONIMOS[normalizar(a)], `${c.id}: ${a}`).toBeTruthy();
          for (const b of claves) if (a !== b && !contieneClave(a, b)) expect(buscarIdea(a, b), `${c.id}: «${a}» → ${b}`).toBeNull();
        }
  });

  it('muestra lo que el estudiante escribió', () => {
    const s = sesionNueva(mateo);
    s.formulacion.precipitantes = 'termino con su novia. Lo molestan por WhatsApp';
    const d = puntuarFormulacion(s, mateo).detalle.find((x) => x.categoria === 'precipitantes')!;
    expect(d.clavesFaltantes).toEqual([]);
    expect(d.citas.ruptura).toBe('termino con su novia');
    expect(d.puntos).toBe(1);
  });

  it('lo que reconoce la IA solo cuenta si la frase está escrita', () => {
    const s = sesionNueva(mateo);
    s.formulacion.precipitantes = 'Quedó con el corazón roto';
    const puntos = () => puntuarFormulacion(s, mateo).detalle[2].puntos;
    expect(puntos()).toBe(0);
    s.ideas = [{ categoria: 'precipitantes', clave: 'ruptura', cita: 'el corazón roto' }];
    expect(puntos()).toBe(0.6);
    s.ideas = [{ categoria: 'precipitantes', clave: 'ruptura', cita: 'terminó con la novia' }];
    expect(puntos()).toBe(0);
  });
});
