import { atender, estadoServicio, guiones, instrucciones, turno, type Peticion } from '../../api/_persona';
import { casoPorId, casos } from '@/cases';
import { avanzarFase, hacerPregunta, sesionNueva } from '@/engine/engine';
import { cantidades, esFiel } from '@/paciente/fidelidad';
import { historial } from '@/paciente/ia';
import { entender, turnoDeGuion } from '@/paciente/turno';

const lucia = casoPorId('lucia-ansiedad-01')!;
const isabella = casoPorId('isabella-separacion-17')!;
const peticion = (x: Partial<Peticion> = {}): Peticion => ({
  caso: lucia.id,
  texto: '¿Cómo se llama su gato?',
  estado: { animo: 40, ansiedad: 65, confianza: 45 },
  contado: {},
  historial: [],
  ...x,
});

describe('cada persona, para la IA', () => {
  it('todas tienen su manera de hablar, y ninguna se repite', () => {
    const maneras = casos.map((c) => c.personalidad.caracter?.habla);
    expect(maneras.every(Boolean)).toBe(true);
    expect(new Set(maneras).size).toBe(casos.length);
  });

  it('la ficha no lleva la respuesta de la evaluación ni las preguntas inadecuadas', () => {
    for (const c of casos) {
      const s = instrucciones(c);
      expect(s, c.id).toContain(c.personalidad.caracter!.cuesta);
      expect(s, c.id).not.toContain(c.riesgo.derivacion);
      for (const q of c.entrevista.filter((x) => x.trampa)) expect(s, `${c.id} ${q.id}`).not.toContain(q.texto);
    }
  });

  it('el turno cambia con el estado, lo contado y lo que toca decir', () => {
    expect(turno(lucia, peticion({ estado: { animo: 10, ansiedad: 90, confianza: 10 } }))).toContain('Desconfía');
    expect(turno(lucia, peticion({ estado: { animo: 80, ansiedad: 10, confianza: 90 } }))).toContain('Confía');
    expect(turno(lucia, peticion({ contado: { q01: 1, q02: 0 } }))).toContain('Contestó a medias: q02');
    expect(turno(lucia, peticion({ base: 'Duermo mal.' }))).toContain('LO QUE CONTESTA ESTA VEZ: «Duermo mal.»');
  });

  it('nunca puede atribuir una pregunta inadecuada ni una ya hecha', () => {
    const g = guiones(lucia, peticion({ contado: { q01: 1 } }));
    expect(g).not.toContain('q01');
    expect(g).toContain('r01');
    const s = sesionNueva(lucia);
    avanzarFase(s, lucia);
    for (const q of lucia.entrevista.filter((x) => x.trampa)) {
      expect(g).not.toContain(q.id);
      expect(turnoDeGuion(q.id, lucia, s)).toBeNull();
    }
    expect(turnoDeGuion('r01', lucia, s)).toEqual({ tipo: 'riesgo', id: 'r01' });
    expect(turnoDeGuion('inventado', lucia, s)).toBeNull();
  });
});

describe('lo que redacta la IA se revisa antes de decirse', () => {
  const base = 'Cambié de empresa hace cuatro meses. El cargo es más exigente.';
  const guiada = (dice: string) => esFiel(lucia, dice, { base, dichoAntes: '' });
  const libre = (dice: string, caso = lucia) => esFiel(caso, dice, { dichoAntes: '' });

  it('acepta otras palabras con los mismos hechos', () => {
    expect(guiada('Es que... hace cuatro meses cambié de empresa, y este cargo me exige mucho más.')).toBe(true);
    expect(libre('Se llama Milo. Se me acuesta en el teclado.')).toBe(true);
  });

  it('rechaza fechas y cantidades perdidas o inventadas', () => {
    expect(guiada('Cambié de empresa hace poco.')).toBe(false);
    expect(guiada('Hace cuatro meses cambié de empresa, y ya van 47 errores.')).toBe(false);
    expect([...cantidades('hace dieciséis años y 30 días')]).toEqual([16, 30]);
  });

  it('rechaza una respuesta vaga: lo que cuenta el caso tiene que oírse', () => {
    const q03 = lucia.entrevista.find((q) => q.id === 'q03')!.respuesta;
    expect(esFiel(lucia, 'Me duele algo.', { base: q03, dichoAntes: '' })).toBe(false);
    expect(esFiel(lucia, 'Siento tensión en el cuello y los hombros, y por la noche... a veces el pecho apretado.', { base: q03, dichoAntes: '' })).toBe(true);
  });

  it('rechaza que hable de su propia muerte fuera del guion', () => {
    for (const x of ['A veces quisiera morirme.', 'Nunca he pensado en suicidarme.', 'Me cortaba los brazos.', 'Estaría mejor muerta.'])
      expect(libre(x), x).toBe(false);
    // La muerte de otra persona sí puede contarse.
    expect(libre('Mi abuela murió cuando yo era niña.')).toBe(true);
  });

  it('solo habla quien está en la sala, y sigue quien venía hablando', () => {
    expect(libre('(Madre) Ella es muy apegada.', isabella)).toBe(true);
    expect(libre('(Tío) Yo digo que es mimada.', isabella)).toBe(false);
    expect(esFiel(isabella, 'Quiero a mi mamá.', { base: '(Madre) Llora un rato.', dichoAntes: '' })).toBe(false);
  });
});

describe('función de servidor', () => {
  const leer = async (id: string) => casoPorId(id) ?? null;
  const pedir = (cuerpo: unknown, origen = 'https://sitio.test') =>
    new Request('https://sitio.test/api/paciente', { method: 'POST', headers: { host: 'sitio.test', origin: origen }, body: JSON.stringify(cuerpo) });
  const servicio = { clave: 'secreta' };

  afterEach(() => vi.unstubAllGlobals());

  it('dice a quién se envía lo escrito, sin mostrar la clave', async () => {
    expect(await estadoServicio({}).json()).toEqual({ servicio: null });
    const texto = await estadoServicio(servicio).text();
    expect(texto).toContain('xAI');
    expect(texto).not.toContain('secreta');
  });

  it('solo atiende a la propia aplicación y peticiones bien formadas', async () => {
    const red = vi.fn();
    vi.stubGlobal('fetch', red);
    expect((await atender(pedir(peticion()), {}, leer)).status).toBe(503);
    expect((await atender(pedir(peticion(), 'https://otro.test'), servicio, leer)).status).toBe(403);
    expect((await atender(pedir({ caso: '../../secreto' }), servicio, leer)).status).toBe(400);
    expect((await atender(pedir(peticion({ caso: 'no-existe' })), servicio, leer)).status).toBe(404);
    expect(red).not.toHaveBeenCalled();
  });

  it('devuelve lo que dice la persona, y un error si el servicio falla', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: '{"guion":null,"dice":"Milo.","gesto":"Sonríe."}' } }] }))));
    expect(await (await atender(pedir(peticion()), servicio, leer)).json()).toEqual({ guion: null, dice: 'Milo.', gesto: 'Sonríe.' });
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', vi.fn(async () => new Response('no', { status: 401 })));
    expect((await atender(pedir(peticion()), servicio, leer)).status).toBe(502);
  });
});

describe('lo que se envía de la sesión', () => {
  it('lleva lo ya hablado, sin el turno que se está contestando', () => {
    const s = sesionNueva(lucia);
    avanzarFase(s, lucia);
    hacerPregunta(s, lucia, 'q01', '¿Qué la trae?');
    const n = s.eventos.length;
    hacerPregunta(s, lucia, 'q02', '¿Cómo duerme?');
    const h = historial(lucia, s, n);
    expect(h.map((x) => x.yo)).toEqual([true, false]);
    expect(h[0].t).toBe('¿Qué la trae?');
  });

  it('deja a la IA las coincidencias débiles, no las claras ni las de riesgo', () => {
    const s = sesionNueva(lucia);
    avanzarFase(s, lucia);
    expect(entender('¿Cómo se llama su gato?', lucia, s)).toMatchObject({ dudosa: true });
    expect(entender('Cuénteme, ¿qué la trae por aquí?', lucia, s).dudosa).toBeUndefined();
    expect(entender('¿Ha pensado en quitarse la vida?', lucia, s).dudosa).toBeUndefined();
  });
});
