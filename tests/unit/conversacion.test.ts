import { casoPorId } from '@/cases';
import type { Caso } from '@/cases/schema';
import {
  avanzarFase,
  cerrarSesion,
  decirEncuadre,
  escuchar,
  hacerPregunta,
  hacerPreguntaRiesgo,
  preguntarTema,
  repetirPregunta,
  sesionNueva,
} from '@/engine/engine';
import { contestaCorto, cortar, porContar } from '@/paciente/capas';
import { encuadreDicho } from '@/paciente/encuadre';
import { claseDe, respuestaEscucha } from '@/paciente/escucha';
import { estadoAnimico } from '@/paciente/mood';
import { partes } from '@/paciente/partes';
import { entender } from '@/paciente/turno';
import { comentariosSesion } from '@/scoring/comentarios';
import { contieneClave } from '@/scoring/normalize';
import { calcularNota } from '@/scoring/scoring';

const lucia = casoPorId('lucia-ansiedad-01')!;
const mateo = casoPorId('mateo-autolesion-10')!;
const oscar = casoPorId('oscar-tce-15')!;
const enEntrevista = (caso: Caso) => {
  const s = sesionNueva(caso);
  avanzarFase(s, caso);
  return s;
};

describe('entender lo que se dice con palabras propias', () => {
  const s = enEntrevista(lucia);
  const de = (texto: string) => {
    const t = entender(texto, lucia, s);
    return t.tipo === 'escucha' ? t.clase : 'id' in t ? `${t.tipo}:${t.id}` : t.tipo;
  };

  it('distingue preguntar de escuchar', () => {
    expect(de('Buenas tardes, Lucía. Cuénteme, ¿qué la trae por aquí?')).toBe('pregunta:q01');
    expect(de('Entiendo, debe ser muy difícil para usted')).toBe('empatia');
    expect(de('Cuénteme más de eso')).toBe('ampliar');
    expect(de('Gracias por confiar en mí')).toBe('validacion');
    expect(de('Si entiendo bien, lleva dos meses sin dormir, ¿es así?')).toBe('resumen');
  });

  it('no contesta otra cosa cuando la pregunta es concreta', () => {
    expect(de('¿Tiene hijos?')).toBe('tema:hijos');
    expect(de('¿Cuántos años tiene?')).toBe('tema:edad');
    expect(de('¿A qué se dedica?')).toBe('tema:ocupacion');
    expect(de('¿Desde cuándo le pasa?')).toBe('tema:inicio');
    expect(de('¿Cuántas ventanas tiene un submarino?')).toBe('nada');
  });

  it('reconoce lo que cierra a la persona', () => {
    expect(de('Tranquila, todo va a estar bien')).toBe('promesa');
    for (const x of ['Ya verá que con el tiempo eso se le pasa', 'El tiempo lo cura todo', 'Verás que todo mejora']) expect(de(x)).toBe('promesa');
    expect(claseDe('Con el tiempo que lleva así, debe estar agotada')).not.toBe('promesa');
    expect(de('Usted debería relajarse más')).toBe('consejo');
    expect(de('No es para tanto')).toBe('minimiza');
    expect(de('Usted tiene ansiedad generalizada')).toBe('diagnostico');
    // Preguntarlo no es prometerlo.
    expect(claseDe('¿Usted cree que todo va a salir bien?')).not.toBe('promesa');
  });

  it('una frase que refleja y pregunta cuenta como las dos', () => {
    expect(entender('Eso suena agotador. ¿Cómo está durmiendo?', lucia, s)).toMatchObject({ tipo: 'pregunta', id: 'q02', antes: 'empatia' });
  });

  it('si se pregunta por el suicidio, siempre se contesta', () => {
    for (const x of ['¿Ha pensado en quitarse la vida?', '¿Ha sentido ganas de morirse?', '¿Ha pensado en no seguir viviendo?'])
      expect(de(x), x).toBe('riesgo:r01');
  });
});

describe('la persona cuenta por capas', () => {
  it('con poca confianza dice lo mínimo y el resto llega al escucharla', () => {
    const s = enEntrevista(lucia);
    const q = lucia.entrevista.find((x) => x.id === 'q02')!;
    expect(contestaCorto({ ...lucia, personalidad: { ...lucia.personalidad, confianza: 20 } }, s, q)).toBe(true);
    const { primera, resto } = cortar(q.respuesta);
    expect(`${primera} ${resto}`.trim()).toBe(q.respuesta);

    hacerPregunta(s, lucia, 'q02', '¿Cómo duerme?');
    const r = respuestaEscucha(lucia, s, 'empatia');
    expect(r.dicho).toContain(porContar(lucia, s, 'pregunta', 'q02')!.texto);
  });

  it('lo que toca la seguridad nunca se responde a medias', () => {
    const s = enEntrevista(lucia);
    const desconfiada = { ...lucia, personalidad: { ...lucia.personalidad, confianza: 0 } };
    expect(contestaCorto(desconfiada, s, lucia.entrevista.find((x) => x.id === 'q12')!)).toBe(false);
  });

  it('una pregunta repetida no regala información ni se cuenta dos veces', () => {
    const s = enEntrevista(lucia);
    hacerPregunta(s, lucia, 'q02', '¿Cómo duerme?');
    expect(repetirPregunta(s, lucia, 'q02', '¿Y cómo duerme?')).toBe(true);
    expect(s.preguntasHechas).toEqual(['q02']);
  });
});

describe('la relación depende de cómo se escucha', () => {
  const con = (clase: 'empatia' | 'minimiza') => {
    const s = enEntrevista(lucia);
    hacerPregunta(s, lucia, 'q01');
    escuchar(s, lucia, clase, 'x');
    return estadoAnimico(lucia, s).estado.confianza;
  };

  it('reflejar acerca y minimizar aleja', () => {
    expect(con('empatia')).toBeGreaterThan(con('minimiza'));
  });

  it('la revisión explica cada momento sin tocar los datos de la sesión', () => {
    const s = enEntrevista(lucia);
    hacerPregunta(s, lucia, 'q01');
    escuchar(s, lucia, 'minimiza', 'No es para tanto');
    const copia = JSON.stringify(s);
    const c = [...comentariosSesion(s, lucia).values()];
    expect(c.some((x) => x.tono === 'mal')).toBe(true);
    expect(JSON.stringify(s)).toBe(copia);
  });
});

describe('encuadre con palabras propias', () => {
  it('reconoce varias partes en una sola frase', () => {
    const r = encuadreDicho('Hola, soy estudiante de psicología. Lo que hablemos es confidencial, salvo que su vida esté en peligro. ¿Está de acuerdo?');
    expect([...r.ids].sort()).toEqual(['confidencialidad', 'consentimiento', 'presentacion']);
    expect(r.sinLimite).toBe(false);
  });

  it('nota cuando se promete secreto sin decir el límite', () => {
    const r = encuadreDicho('Todo lo que me diga es confidencial.');
    expect(r.ids).not.toContain('confidencialidad');
    expect(r.sinLimite).toBe(true);
  });
});

describe('varias voces en la sala', () => {
  it('separa quién habla y qué hace', () => {
    expect(partes(oscar, '(Óscar) Quiero volver ya. (Esposa) El médico no lo ha autorizado.').map((p) => p.quien)).toEqual(['Óscar', 'Esposa']);
    expect(partes(mateo, 'No sé. (baja la mirada)')[0]).toMatchObject({ quien: 'Mateo', texto: 'No sé.' });
  });
});

describe('nota', () => {
  it('una sesión de cinco minutos no tiene toda la nota de tiempo', () => {
    const s = enEntrevista(lucia);
    hacerPregunta(s, lucia, 'q01');
    expect(calcularNota(s, lucia).nota.tiempo).toBeLessThan(15);
  });

  it('valora la idea y no la palabra exacta', () => {
    expect(contieneClave('Evita abrir los correos', 'evitación')).toBe(true);
    expect(contieneClave('Se preocupa por todo', 'preocupación')).toBe(true);
    expect(contieneClave('Duerme bien', 'preocupación')).toBe(false);
  });

  it('escuchar y preguntar por un dato no alteran lo que ya se evaluó', () => {
    const s = enEntrevista(lucia);
    decirEncuadre(s, 'presentacion');
    preguntarTema(s, 'hijos', '¿Tiene hijos?', 'No tenemos hijos.');
    expect(s.preguntasHechas).toEqual([]);
    expect(hacerPreguntaRiesgo(s, lucia, 'r01')).toBe(true);
    expect(Object.keys(s.riesgoRespuestas)).toEqual(['r01']);
    expect(cerrarSesion(s, 'cuidado')).toBe(false);
  });
});
