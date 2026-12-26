import { atender, conVoz, estadoServicio, guiones, instrucciones, turno, voces, type Peticion } from '../../api/_persona';
import { casoPorId, casos } from '@/cases';
import { avanzarFase, hacerPregunta, sesionNueva } from '@/engine/engine';
import { cantidades, esFiel } from '@/paciente/fidelidad';
import { historial } from '@/paciente/ia';
import { entender, turnoDeGuion } from '@/paciente/turno';
import { proceso } from './ayuda';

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
    expect(instrucciones(lucia, true)).not.toContain(lucia.riesgo.preguntas[0].respuesta);
    expect(instrucciones(lucia, true)).toContain(lucia.personalidad.caracter!.habla);
    expect(turno(lucia, peticion({ base: 'Duermo mal.' }))).toContain('LO QUE CONTESTA ESTA VEZ: «Duermo mal.»');
  });

  it('nunca puede atribuir una pregunta inadecuada', () => {
    const g = guiones(lucia, peticion({ contado: { q01: 1 } }));
    // Lo ya contado sigue en la lista: si la IA lo señala y no está, el servicio rechaza la respuesta.
    expect(g).toContain('q01');
    expect(g).toContain('r01');
    const s = sesionNueva(lucia);
    avanzarFase(s, lucia);
    for (const q of lucia.entrevista.filter((x) => x.trampa)) {
      expect(g).not.toContain(q.id);
      expect(turnoDeGuion(q.id, lucia, s)).toBeNull();
    }
    expect(turnoDeGuion('r01', lucia, s)).toEqual({ tipo: 'riesgo', id: 'r01' });
    expect(turnoDeGuion('inventado', lucia, s)).toBeNull();
    // Una pregunta no puede contarse como si el estudiante hubiera reflejado o pedido ampliar.
    expect(guiones(lucia, peticion())).not.toContain('ampliar');
    expect(guiones(lucia, peticion({ texto: 'Qué noche tan larga debió ser esa' }))).toContain('empatia');
  });
});

describe('varias personas en la sala', () => {
  it('sabe quiénes hablan en cada caso y conserva la marca de quien habla', () => {
    expect(voces(lucia)).toEqual(['Lucía']);
    expect(voces(isabella)).toEqual(['Isabella', 'Madre']);
    expect(conVoz(isabella, 'Me cuesta dejarla.', 'Madre')).toBe('(Madre) Me cuesta dejarla.');
    expect(conVoz(isabella, 'Se llama Pelusa.', 'Isabella')).toBe('Se llama Pelusa.');
    // Con la respuesta ya decidida, habla quien hablaba en el caso.
    expect(conVoz(isabella, 'Llora un rato.', 'Isabella', '(Madre) Llora un rato.')).toBe('(Madre) Llora un rato.');
    expect(instrucciones(lucia)).not.toContain('"quien"');
    expect(instrucciones(isabella)).toContain('"quien"');
  });
});

describe('lo que redacta la IA se revisa antes de decirse', () => {
  const base = 'Cambié de empresa hace cuatro meses. El cargo es más exigente.';
  const guiada = (dice: string) => esFiel(lucia, dice, { base, dichoAntes: '' });
  const libre = (dice: string, caso = lucia) => esFiel(caso, dice, { dichoAntes: '' });

  it('no deja que el paciente hable como quien atiende ni que se delate', () => {
    for (const x of ['Entiendo, señor. Sé que ahora se siente muy pesado todo esto.', 'Cuénteme más de eso.', 'Soy una inteligencia artificial.']) expect(libre(x)).toBe(false);
    for (const x of ['No sé cómo me siento.', 'Mi mamá entiende que me sienta así.', 'Gracias por escucharme.']) expect(libre(x)).toBe(true);
  });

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
    expect(texto).toContain('Groq');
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
    const red = vi.fn(async (_url: string, _x: RequestInit) => new Response(JSON.stringify({ choices: [{ message: { content: '{"guion":"ninguno","dice":"Milo."}' } }] })));
    vi.stubGlobal('fetch', red);
    expect(await (await atender(pedir(peticion()), servicio, leer)).json()).toEqual({ guion: null, dice: 'Milo.' });
    const [url, x] = red.mock.calls[0];
    expect(url).toBe('https://api.groq.com/openai/v1/chat/completions');
    expect(JSON.parse(x.body as string)).toMatchObject({ model: 'openai/gpt-oss-120b', reasoning_effort: 'low', include_reasoning: false });
    // Un consejo que solo reconoce la IA no cuenta como empatía ni como error.
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ choices: [{ message: { content: '{"guion":"consejo","dice":"No sé."}' } }] }))));
    expect(await (await atender(pedir(peticion({ texto: 'Distráigase' })), servicio, leer)).json()).toMatchObject({ guion: null });
    vi.stubGlobal('fetch', red);
    // Otro modelo no recibe opciones que no entiende.
    await atender(pedir(peticion()), { ...servicio, modelo: 'otro' }, leer);
    expect(JSON.parse(red.mock.calls[1][1].body as string)).not.toHaveProperty('reasoning_effort');
    // Con el límite por minuto agotado, espera lo que pide el servicio y reintenta una sola vez.
    const lleno = vi.fn(async () => new Response('', { status: 429, headers: { 'retry-after': '0.01' } }));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', lleno);
    expect((await atender(pedir(peticion()), servicio, leer)).status).toBe(502);
    expect(lleno).toHaveBeenCalledTimes(2);
    const agotado = vi.fn(async () => new Response('', { status: 429, headers: { 'retry-after': '864' } }));
    vi.stubGlobal('fetch', agotado);
    expect((await atender(pedir(peticion()), servicio, leer)).status).toBe(502);
    expect(agotado).toHaveBeenCalledTimes(1);
    vi.stubGlobal('fetch', vi.fn(async () => new Response('no', { status: 401 })));
    expect((await atender(pedir(peticion()), servicio, leer)).status).toBe(502);
  });

  describe('con un servicio de respaldo', () => {
    const conRespaldo = { ...servicio, respaldo: { clave: 'otra', url: 'https://api.x.ai/v1', modelo: 'grok-4.3' } };
    const bien = () => new Response(JSON.stringify({ choices: [{ message: { content: '{"guion":"ninguno","dice":"Milo."}' } }] }));
    const sinCuota = (espera: string) => new Response('', { status: 429, headers: { 'retry-after': espera } });
    const conectar = (principal: () => Response, respaldo = bien) => {
      const red = vi.fn(async (url: string, _x: RequestInit) => (url.startsWith('https://api.x.ai/') ? respaldo() : principal()));
      vi.stubGlobal('fetch', red);
      vi.spyOn(console, 'error').mockImplementation(() => {});
      return red;
    };
    const destinos = (red: ReturnType<typeof conectar>) => red.mock.calls.map(([url]) => new URL(url).host);

    it('nombra a los dos antes de enviar nada, y solo si el respaldo tiene clave', async () => {
      expect(await estadoServicio(conRespaldo).json()).toEqual({ servicio: 'Groq y, si se agota su cuota, a xAI' });
      expect(await estadoServicio({ ...servicio, respaldo: { url: 'https://api.x.ai/v1' } }).json()).toEqual({ servicio: 'Groq' });
    });

    it('no lo usa mientras el principal conteste', async () => {
      const red = conectar(bien);
      expect((await atender(pedir(peticion()), conRespaldo, leer)).status).toBe(200);
      expect(destinos(red)).toEqual(['api.groq.com']);
    });

    it('contesta cuando el principal agota su cuota, cada uno con su clave y su modelo', async () => {
      const red = conectar(() => sinCuota('864'));
      expect(await (await atender(pedir(peticion()), conRespaldo, leer)).json()).toEqual({ guion: null, dice: 'Milo.' });
      expect(destinos(red)).toEqual(['api.groq.com', 'api.x.ai']);
      const [antes, despues] = red.mock.calls.map(([, x]) => ({ clave: (x.headers as Record<string, string>).authorization, ...JSON.parse(x.body as string) }));
      expect(antes).toMatchObject({ clave: 'Bearer secreta', model: 'openai/gpt-oss-120b' });
      expect(despues).toMatchObject({ clave: 'Bearer otra', model: 'grok-4.3', reasoning_effort: 'none' });
      expect(despues).not.toHaveProperty('include_reasoning');
      expect(despues.messages).toEqual(antes.messages);
    });

    it('si el límite es corto espera, y solo después lo usa', async () => {
      let veces = 0;
      const seRecupera = conectar(() => (veces++ ? bien() : sinCuota('0.01')));
      expect((await atender(pedir(peticion()), conRespaldo, leer)).status).toBe(200);
      expect(destinos(seRecupera)).toEqual(['api.groq.com', 'api.groq.com']);
      const sigueLleno = conectar(() => sinCuota('0.01'));
      expect((await atender(pedir(peticion()), conRespaldo, leer)).status).toBe(200);
      expect(destinos(sigueLleno)).toEqual(['api.groq.com', 'api.groq.com', 'api.x.ai']);
    });

    it('otros fallos no gastan el respaldo, y si también falla sigue el caso', async () => {
      const red = conectar(() => new Response('no', { status: 401 }));
      expect((await atender(pedir(peticion()), conRespaldo, leer)).status).toBe(502);
      expect(destinos(red)).toEqual(['api.groq.com']);
      conectar(() => sinCuota('864'), () => new Response('sin créditos', { status: 403 }));
      expect((await atender(pedir(peticion()), conRespaldo, leer)).status).toBe(502);
      expect(console.error).toHaveBeenLastCalledWith('IA: xAI respondió 403');
    });
  });
});

describe('formulación y seguimiento en el servidor', () => {
  const leer = async (id: string) => casoPorId(id) ?? null;
  const pedir = (cuerpo: unknown) =>
    atender(new Request('https://sitio.test/api/paciente', { method: 'POST', headers: { host: 'sitio.test', origin: 'https://sitio.test' }, body: JSON.stringify(cuerpo) }), { clave: 'secreta' }, leer);
  const contesta = (contenido: unknown) => {
    const red = vi.fn(async (_url: string, _x: RequestInit) => new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify(contenido) } }] })));
    vi.stubGlobal('fetch', red);
    return red;
  };
  afterEach(() => vi.unstubAllGlobals());

  it('volver sobre algo ya contado vale por lo que acaba de decir', async () => {
    contesta({ guion: 'q01', dice: 'Peor los domingos.' });
    expect(await (await pedir(peticion({ contado: { q01: 1 } }))).json()).toEqual({ guion: null, dice: 'Peor los domingos.' });
    contesta({ guion: 'q01', dice: 'No duermo.' });
    expect(await (await pedir(peticion({ contado: {} }))).json()).toMatchObject({ guion: 'q01' });
  });

  it('busca solo ideas del caso y devuelve dónde están escritas', async () => {
    const red = contesta({ ideas: [{ numero: 1, cita: 'corazón roto' }, { numero: 9, cita: 'nada' }] });
    const cuerpo = { caso: 'mateo-autolesion-10', formulacion: [{ categoria: 'precipitantes', texto: 'Quedó con el corazón roto', faltan: ['ruptura', 'una idea inventada'] }] };
    expect(await (await pedir(cuerpo)).json()).toEqual({ ideas: [{ categoria: 'precipitantes', clave: 'ruptura', cita: 'corazón roto' }] });
    expect(red.mock.calls[0][1].body).not.toContain('una idea inventada');
    expect((await pedir({ ...cuerpo, formulacion: [] })).status).toBe(400);
    expect(await (await pedir({ ...cuerpo, formulacion: [{ ...cuerpo.formulacion[0], faltan: ['otra'] }] })).json()).toEqual({ ideas: [] });
  });

  it('en un control, la persona sabe lo que pasó desde la sesión anterior', async () => {
    const red = contesta({ guion: 'ninguno', dice: 'Mejor.' });
    const [, s] = proceso(lucia.id, ['mal', 'regular']);
    expect((await pedir(peticion({ seguimiento: s.seguimiento }))).status).toBe(200);
    const sistema = JSON.parse(red.mock.calls[0][1].body as string).messages[0].content as string;
    expect(sistema).toContain('Es la sesión 2');
    expect(sistema).toContain('usted me recetó');
    // Lo que contó la primera vez sigue siendo parte de su historia.
    expect(sistema).toContain(lucia.entrevista[0].respuesta);
    expect((await pedir(peticion({ seguimiento: { ...s.seguimiento!, rumbo: 'otro' as never } }))).status).toBe(400);
  });
});

describe('permiso para enviar lo que escribe', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    localStorage.clear();
  });
  const alConsultar = async (servicio: string) => {
    localStorage.setItem('psico-sim:ajustes', JSON.stringify({ ia: true, iaServicio: 'Groq' }));
    vi.resetModules();
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ servicio }))));
    const { iaActiva, useIA } = await import('@/paciente/ia');
    const { useAjustes } = await import('@/app/ajustes');
    await useIA.getState().consultar();
    return { activa: iaActiva(), ia: useAjustes.getState().ia };
  };

  it('vale para el destino que se le dijo; si cambia, se le vuelve a preguntar', async () => {
    expect(await alConsultar('Groq')).toEqual({ activa: true, ia: true });
    expect(await alConsultar('Groq y, si se agota su cuota, a xAI')).toEqual({ activa: false, ia: null });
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
