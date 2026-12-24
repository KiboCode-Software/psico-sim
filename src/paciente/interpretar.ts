import type { PreguntaEntrevista } from '@/cases/schema';

/**
 * Entiende lo que el estudiante escribe con sus palabras y lo relaciona con las
 * preguntas del caso. Todo ocurre en el navegador: el texto no sale del equipo.
 */
const VACIAS = new Set(
  ('a al algo ante aunque bien bueno cada como con cual cuando cuanto de del desde donde e el ella en entonces era es ese eso ' +
    'esta estar este esto estos ha hace hacer han has hasta hay he la las le les lo los mas me mi muy no nos o para pero por ' +
    'porque pues que quien se ser si sin sobre son su sus tan te tiene todo tu un una uno usted ustedes va y ya yo podria puede ' +
    'alguna alguno algun otra otro otras otros vez quiero quisiera gustaria favor cosas cosa dia dias').split(' '),
);

/** Palabras distintas que apuntan al mismo tema. Se comparan por su raíz. */
const TEMAS: Record<string, string> = {
  sueno: 'dormir duerme duermo durmiendo dormido noche noches insomnio sueno suenos descansa descansar acuesta acostarse madrugada desvela',
  cuerpo: 'cuerpo fisico fisica sintoma sintomas somatico dolor pecho corazon tension musculos cabeza respiracion',
  familia: 'familia familiar familiares mama papa madre padre padres hijo hija hijos hermano hermana esposo esposa pareja casa hogar vive convive',
  apoyo: 'apoyo apoya red amigo amiga amigos acompana confia confiar cuenta contar hablar ayuda ayudan compania',
  trabajo: 'trabajo trabaja laboral empleo empresa jefe oficina turno turnos companeros colegas cargo',
  estudio: 'estudio estudia colegio escuela universidad clase clases profesor profesora notas tareas semestre',
  consumo: 'consumo consume alcohol trago licor cerveza cigarrillo fuma fumar droga drogas marihuana cafe sustancia sustancias pastillas medicamento medicamentos',
  antes: 'antes previo previa pasado anterior antecedente antecedentes historia primera epoca',
  inicio: 'inicio empezo empezaron comenzo comenzaron cambio cambiado precipitante desencadeno origen paso ocurrio sucedio',
  animo: 'animo humor triste tristeza emocion emociones llora llorar emocional',
  sentir: 'siente siento sentir sientes sentido',
  recursos: 'gusta disfruta disfrutar hobby pasatiempo sostiene fuerza motiva protector valora orgullo',
  evitar: 'evita evitar evitacion dejado dejo huye aleja',
  frecuencia: 'frecuencia seguido frecuente veces semana mes duracion dura tiempo',
  preocupa: 'preocupa preocupacion preocupada preocupado angustia angustiado ansiedad ansiosa ansioso nervios miedo temor',
  motivo: 'motivo trae trajo consulta viene vino pasando pasa sucede cuenteme cuentame ayudarle ayudarte',
};

const limpiar = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9_ ]/g, ' ')
    .replace(/_/g, ' ');

const raiz = (p: string) => p.slice(0, 5);
const TEMA_DE = new Map<string, string>();
for (const [tema, palabras] of Object.entries(TEMAS))
  for (const p of palabras.split(' ')) if (!TEMA_DE.has(raiz(p))) TEMA_DE.set(raiz(p), `#${tema}`);

/** Términos del texto y cuántas veces aparece cada uno: insistir en un tema lo vuelve central. */
function terminos(texto: string): Map<string, number> {
  const r = new Map<string, number>();
  for (const p of limpiar(texto).split(/\s+/)) {
    if (p.length < 3 || VACIAS.has(p)) continue;
    const x = TEMA_DE.get(raiz(p)) ?? raiz(p);
    r.set(x, (r.get(x) ?? 0) + 1);
  }
  return r;
}

export interface Coincidencia {
  pregunta: PreguntaEntrevista;
  puntaje: number;
}

export interface Interpretacion {
  /** Pregunta que se entiende sin duda. */
  directa: PreguntaEntrevista | null;
  /** Las más parecidas, para que el estudiante elija. */
  parecidas: PreguntaEntrevista[];
}

export function interpretar(texto: string, disponibles: PreguntaEntrevista[]): Interpretacion {
  let dicho = [...terminos(texto).keys()];
  // "Sentir" acompaña a cualquier tema; solo cuando va solo pregunta por el ánimo.
  dicho = dicho.length > 1 ? dicho.filter((x) => x !== '#sentir') : dicho.map((x) => (x === '#sentir' ? '#animo' : x));
  if (dicho.length === 0 || disponibles.length === 0) return { directa: null, parecidas: [] };

  const primeraMotivo = disponibles.find((q) => q.grupo === 'motivo' && !q.trampa)?.id;
  const docs = disponibles.map((q) => {
    const fuerte = terminos(`${q.texto} ${q.tags.join(' ')}`);
    if (q.id === primeraMotivo) fuerte.set('#motivo', 2);
    return { q, fuerte, debil: terminos(q.respuesta) };
  });
  // Una palabra que está en muchas preguntas dice poco sobre cuál es.
  const peso = (x: string) => {
    const n = docs.filter((d) => d.fuerte.has(x)).length;
    // Una palabra ajena al caso resta algo de certeza, pero no la decide.
    if (n === 0 && !docs.some((d) => d.debil.has(x))) return 0.6;
    return Math.log(1 + docs.length / (1 + n));
  };
  const centralidad = (n: number) => 1 + 0.25 * Math.min(n - 1, 2);
  const total = dicho.reduce((a, x) => a + peso(x), 0) || 1;
  const orden: Coincidencia[] = docs
    .map(({ q, fuerte, debil }) => ({
      pregunta: q,
      puntaje: dicho.reduce((a, x) => a + peso(x) * (fuerte.has(x) ? centralidad(fuerte.get(x)!) : debil.has(x) ? 0.35 : 0), 0) / total,
    }))
    .sort((a, b) => b.puntaje - a.puntaje);

  const [a, b] = orden;
  // Una pregunta trampa nunca se atribuye sin confirmar: no fue lo que escribió.
  const directa = a.puntaje >= 0.55 && a.puntaje >= (b?.puntaje ?? 0) * 1.35 && !a.pregunta.trampa ? a.pregunta : null;
  return {
    directa,
    parecidas: directa ? [] : orden.filter((x) => x.puntaje >= 0.18).slice(0, 3).map((x) => x.pregunta),
  };
}

/** ¿Está preguntando por el suicidio? Tiene su propio momento en la sesión. */
export const preguntaPorRiesgo = (texto: string): boolean =>
  /suicid|matarse|matarte|quitar(se|te) la vida|hacerse dano|hacerte dano|morir/.test(limpiar(texto));

/**
 * ¿El texto parece hablar de quien escribe y no del paciente? Ante la duda se muestra
 * ayuda real: es mejor un aviso de más que uno de menos.
 */
export const hablaDeSiMismo = (texto: string): boolean =>
  /(me quiero|quiero|voy a|pienso en|he pensado en) (morir(me)?|matarme|suicidarme|quitarme la vida|hacerme dano)|me quiero matar|no quiero (seguir )?vivi(r|endo)|ya no quiero vivir/.test(
    limpiar(texto).replace(/\s+/g, ' '),
  );
