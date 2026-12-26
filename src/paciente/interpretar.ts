import type { Caso, PreguntaEntrevista, PreguntaRiesgo, TemaBiografia } from '@/cases/schema';
import { quitarSaludo, sinTildes } from './escucha';

/**
 * Entiende lo que el estudiante escribe con sus palabras y lo relaciona con las
 * preguntas del caso. Todo ocurre en el navegador: el texto no sale del equipo.
 */
const VACIAS = new Set(
  ('a al algo ante aunque bien bueno cada como con cual cuando cuanto de del desde donde e el ella en entonces era es ese eso ' +
    'esta estas estan estoy estar este esto estos ido ha hace hacer han has hasta hay he la las le les lo los mas me mi muy no nos o para pero por ' +
    'porque pues que quien se ser si sin sobre son su sus tan te tiene todo tu un una uno usted ustedes va y ya yo podria puede ' +
    'alguna alguno algun otra otro otras otros vez quiero quisiera gustaria favor cosas cosa dia dias asi aqui hoy ahora ' +
    'actualmente ultimamente mucho mucha poco don dona senor senora doctor doctora verdad cierto todo toda todos').split(' '),
);

/** Palabras distintas que apuntan al mismo tema. Se comparan por su raíz. */
const TEMAS: Record<string, string> = {
  sueno: 'dormir duerme duermo durmiendo dormido noche noches insomnio sueno suenos descansa descansar acuesta acostarse madrugada desvela',
  cuerpo: 'cuerpo fisico fisica sintoma sintomas somatico dolor pecho corazon tension musculos cabeza respiracion',
  familia: 'familia familiar familiares mama papa madre padre padres hijo hija hijos hermano hermana esposo esposa pareja casa hogar vive vives viven vivir viviendo convive',
  apoyo: 'apoyo apoya apoyan apoyado apoyada red acompana acompanan acompanado confia confiar hablar ayuda ayudan compania',
  amistad: 'amigo amiga amigos amigas amistad amistades',
  comida: 'come comes comer comiendo comido comida comidas apetito hambre peso kilos alimentacion alimenta',
  fe: 'dios iglesia misa religion religiosa religioso rezar creyente',
  trabajo: 'trabajo trabaja laboral empleo empresa jefe oficina turno turnos companeros colegas cargo',
  estudio: 'estudio estudia colegio escuela universidad clase clases profesor profesora notas tareas semestre',
  consumo: 'consumo consume alcohol trago licor cerveza cigarrillo fuma fumas fumar fumando toma tomas tomar tomando vicio droga drogas marihuana cafe sustancia sustancias pastillas medicamento medicamentos',
  antes: 'antes previo previa pasado anterior antecedente antecedentes historia primera epoca',
  inicio: 'inicio empezo empezaron comenzo comenzaron cambio cambiado precipitante desencadeno origen paso ocurrio sucedio',
  animo: 'animo humor triste tristeza emocion emociones llora llorar emocional',
  sentir: 'siente siento sentir sientes sentido',
  recursos: 'gusta disfruta disfrutar hobby pasatiempo sostiene fuerza motiva protector valora orgullo',
  evitar: 'evita evitar evitacion dejado dejo huye aleja',
  frecuencia: 'frecuencia seguido frecuente veces semana mes duracion dura tiempo',
  preocupa: 'preocupa preocupacion preocupada preocupado angustia angustiado ansiedad ansiosa ansioso nervios miedo temor',
  motivo: 'motivo trae trajo consulta viene vino pasando pasa sucede cuenteme cuentame ayudarle ayudarte',
  futuro: 'futuro suena suenas meta metas planes proyecto proyectos adelante',
};

/** Expresiones que preguntan por algo aunque cada palabra suelta no diga nada. */
const EXPRESIONES: Array<[RegExp, string]> = [
  [/desde cuando|hace cuanto|cuanto (tiempo )?(hace|lleva|llevas)|cuando (le |te )?(empezo|empezaron|comenzo|comenzaron)/g, '#desde'],
  [/que (quiere|quieres|quisiera|quisieras|le gustaria|te gustaria) (ser|hacer|estudiar)|cuando seas grande|en un ano/g, '#futuro'],
  [/con quien(es)? (mas )?(cuenta|cuentas|habla|hablas|puede hablar|puedes hablar)|quien(es)? (lo|la|le|te) (apoyan?|ayudan?|acompanan?|escuchan?)/g, '#apoyo'],
  [/^ ?(y )?que (le |te )?(esta pasando|pasa|sucede|ocurre) ?$/g, '#motivo'],
];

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
  let plano = limpiar(texto).replace(/\s+/g, ' ');
  for (const [patron, tema] of EXPRESIONES) {
    const veces = plano.match(patron)?.length ?? 0;
    if (!veces) continue;
    r.set(tema, veces);
    plano = plano.replace(patron, ' ');
  }
  for (const p of plano.split(' ')) {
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
  /** Cuántas ideas de las que escribió están en esa pregunta. */
  firme?: number;
  /** Las más parecidas, para que el estudiante elija. */
  parecidas: PreguntaEntrevista[];
}

/** Fórmulas para empezar a preguntar: no dicen nada sobre el tema. */
const FORMULAS =
  /\b(cuent[ea]me|h[aá]bl[ea]me|d[ií]game|dime|expl[ií](queme|came)|(quisiera|quiero|quer[ií]a|necesito) saber|me (interesa|gustar[ií]a) (saber|entender|conocer)|me gustar[ií]a (preguntarle|preguntarte|que me contara|que me contaras)|(me )?(puede|puedes|podr[ií]a|podr[ií]as) (contar|decir|hablar|explicar)(me)?|le (puedo|quiero) preguntar)\b/gi;

/** Deja solo lo que se está preguntando: sin saludo, sin el nombre y sin fórmulas de inicio. */
export const despejar = (texto: string, nombre = ''): string => {
  const sinNombre = nombre
    ? texto.replace(new RegExp(`(^|[\\s,¿¡])(don |doña |señora? )?${nombre}(?=[\\s,.:;!?]|$)`, 'gi'), '$1')
    : texto;
  return quitarSaludo(sinNombre.replace(/\s+/g, ' ').replace(/^[\s,]+/, '')).replace(FORMULAS, ' ');
};

export function interpretar(texto: string, disponibles: PreguntaEntrevista[], nombre = ''): Interpretacion {
  let dicho = [...terminos(despejar(texto, nombre)).keys()];
  // "Sentir" acompaña a cualquier tema; solo cuando va solo pregunta por el ánimo.
  dicho = dicho.length > 1 ? dicho.filter((x) => x !== '#sentir') : dicho.map((x) => (x === '#sentir' ? '#animo' : x));
  if (dicho.length === 0 || disponibles.length === 0) return { directa: null, parecidas: [] };

  const primeraMotivo = disponibles.find((q) => q.grupo === 'motivo' && !q.trampa)?.id;
  // «¿Qué la trae por aquí?» abre la entrevista: no compite con las demás preguntas.
  if (primeraMotivo && dicho.length === 1 && dicho[0] === '#motivo')
    return { directa: disponibles.find((q) => q.id === primeraMotivo)!, firme: 2, parecidas: [] };
  const docs = disponibles.map((q) => {
    const fuerte = terminos(`${despejar(q.texto, nombre)} ${q.tags.join(' ')}`);
    if (q.id === primeraMotivo) fuerte.set('#motivo', 3);
    return { q, fuerte, debil: terminos(q.respuesta) };
  });
  // Una palabra que está en muchas preguntas dice poco sobre cuál es.
  const peso = (x: string): number => {
    const n = docs.filter((d) => d.fuerte.has(x)).length;
    // Una palabra ajena al caso resta algo de certeza, pero no la decide.
    if (n === 0 && !docs.some((d) => d.debil.has(x))) return 0.6;
    return Math.log(1 + docs.length / (1 + n)) ** 1.5;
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
  const parecidas = orden.filter((x) => x.puntaje >= 0.18).slice(0, 3).map((x) => x.pregunta);
  const clara = a.puntaje >= 0.55 && a.puntaje >= (b?.puntaje ?? 0) * 1.35;
  const unica = parecidas.length === 1 && a.puntaje >= 0.3;
  if ((clara || unica) && !a.pregunta.trampa) {
    const { fuerte } = docs.find((d) => d.q.id === a.pregunta.id)!;
    return { directa: a.pregunta, firme: dicho.filter((x) => fuerte.has(x)).length, parecidas: [] };
  }
  return { directa: null, parecidas };
}

const DEL_INICIO = new Set(['#desde', '#motivo', '#inicio', '#sentir', '#preocupa', '#sueno', '#animo', '#frecuencia']);

/** ¿Pregunta desde cuándo le pasa lo que la trae, y no desde cuándo hace otra cosa? */
const preguntaInicio = (texto: string): boolean => {
  const xs = [...terminos(despejar(texto)).keys()];
  return xs.includes('#desde') && xs.every((x) => DEL_INICIO.has(x));
};

/** ¿Está preguntando por el suicidio o por hacerse daño? Se contesta en cualquier momento de la sesión. */
export const preguntaPorRiesgo = (texto: string): boolean =>
  /suicid|matar(se|te)\b|(quitar(se|te)|acabar con|terminar con) (la|su|tu) vida|(hacer|causar)(se|te|le)? (algun |algo de )?dano|lastimar(se|te)|\bmori(r|rse|rte)\b|\bmuert[oa]\b|no (querer )?(seguir )?viv(ir|iendo|iera)|(vale|valia|valga) la pena (seguir )?viv|vida no vale|no despertar|mejor no (estar|existir)|sin existir|desaparecer/.test(
    limpiar(texto).replace(/\s+/g, ' '),
  );

/** Pistas de qué parte de la evaluación del riesgo se está preguntando, de la más específica a la más general. */
const DOMINIOS: Array<[PreguntaRiesgo['dominio'], RegExp]> = [
  ['protectores', /detien|detenid|sostien|sostenid|mantien|en pie|a salvo|razon(es)? para|motivos? para|que (lo|la|te) ayuda|quien (lo|la|te) ayuda|aferr|(lo|la|te) (ha )?(apoya|frena|anima)|quien(es)? .*(apoya|acompan|cuent)|sentirse mejor|sentirte mejor/],
  ['medios', /medicament|pastilla|remedio|veneno|\barmas?\b|cuchill|navaja|\bcuerda|objetos?|al alcance|a la mano|a su alcance|a tu alcance|acceso a|tiene(s)? (algo |cosas )?(en (la|su|tu) casa )?con (que|lo que|las que)/],
  ['frecuencia', /cada cuanto|frecuen|seguido|cuantas veces|cuantas noches|cuanto (le |te )?dura|todos los dias|desde cuando|en que momentos?|a que horas?/],
  ['intencion', /intencion|(podria|podrias) (llegar a )?(hacerlo|actuar|hacerse|hacerte)|capaz de|llevar(lo|la)? a cabo|(piensa|piensas|va|vas|quiere|quieres) (a )?hacerlo|(lo haria|lo harias)|ganas de (hacer|matar|quitar)|(ha|has) intentado|algun intento|preparar(se|te)?|decidid[oa]/],
  ['plan', /\bplan\b|plane(ad|ar|o)|(que|alguna|una|otra|la) (forma|manera)|\bmetodo|como lo (haria|harias|hari)|\bcomo hacerlo|forma concreta|imaginado como|pensado (en )?como/],
];

/**
 * Relaciona lo escrito con una pregunta de la evaluación del riesgo. Fuera de esa fase solo
 * cuenta si habla claramente de morir o hacerse daño, o si ya se venía hablando de eso.
 */
export function interpretarRiesgo(texto: string, caso: Caso, enTema: boolean): PreguntaRiesgo | null {
  const s = sinTildes(texto);
  const directa = preguntaPorRiesgo(texto);
  if (!directa && !enTema) return null;
  const de = (d: PreguntaRiesgo['dominio']) => caso.riesgo.preguntas.find((q) => q.dominio === d) ?? null;
  for (const [dominio, patron] of DOMINIOS) if (patron.test(s) && de(dominio)) return de(dominio);
  return directa ? de('ideacion') : null;
}

/** Asuntos que cualquiera preguntaría aunque el caso no los tenga en su guion. */
const BIOGRAFIA: Array<[TemaBiografia, RegExp]> = [
  ['medicamentos', /medicament|medicina|pastilla|remedio|formulad|(toma|tomas|tomando) (algo|alguna cosa) para/],
  ['tratamiento', /psicolog|psiquiatr|terapia|tratamiento|consultad|ayuda profesional|venido antes/],
  ['expectativa', /espera(s|ba|bas)? de (este|esta|la|estas|mi|venir|aqui)|expectativ|como (le|te) (puedo|podria|podemos) ayudar|que (le|te) gustaria (lograr|cambiar|que pasara)|en que (le|te) (puedo|podemos)|objetivo|que (quiere|quieres) lograr/],
  ['pareja', /pareja|espos[oa]|novi[oa]|casad[oa]|marido|solter[oa]|relacion sentimental|vida amorosa|\bsexual/],
  ['hijos', /\bhij[oa]s?\b|niet[oa]s?\b/],
  ['convive', /quien(es)? (mas )?viv|(vive|vives) (sol[oa]|con (alguien|quien|su|tu))/],
  ['estadoCivil', /(tiene|tienes|hay) (pareja|novi|espos|marido)|casad[oa]|solter[oa]|separad[oa]/],
  ['tieneHijos', /(tiene|tienes|cuantos) hij/],
  ['apoyo', /quien(es)? (mas )?(lo|la|le|te|los) (apoy|ayud|acompan|escuch)|(cuenta|cuentas) con (alguien|quien)|con quien(es)? (cuenta|cuentas)|se siente apoyad|te sientes apoyad/],
  ['sueno', /duerm|durm|dorm|sueno|insomnio|pesadill|descans/],
  ['apetito', /\bcom(e|es|er|iendo|ido|ida|idas)\b|apetito|hambre|\bpeso\b|aliment/],
  ['consumo', /alcohol|\btrago|licor|cerveza|\bfum(a|as|ar|o)\b|cigarr|droga|marihuana|sustancia|\bcafe\b|\bvicio|\bconsum/],
  ['dinero', /\bplata\b|dinero|econom|arriendo|deuda|sueldo|gastos|ingresos/],
  ['infancia', /infancia|\bninez|de (pequen|nin|chiquit)|creci(o|ste)|cuando era(s)? (mas )?(nin|pequen|chiquit)|juventud/],
  ['fe', /\bdios\b|\bfe\b|iglesia|relig|\brez(a|as|ar)\b|\bmisa\b|espiritual|creyente/],
  ['gustos', /\b(que|cual(es)?) (mas )?(cosas )?(le|te|les) gusta|hobb|pasatiempo|(tiempo|ratos?) libre|disfrut|divert|fin(es)? de semana|deporte|ejercicio|musica|juguete|\bjug(ar|as|ando)/],
  ['amistades', /amig[oa]s?|amistad|vida social|sale(s)? con|vecin|companer/],
  ['familia', /famili|\bpapas?\b|\bmamas?\b|\bpadres?\b|\bmadres?\b|herman[oa]|abuel[oa]|(vive|vives|viven) (con|en la casa)|(con )?quien(es)? viv|\bhogar\b|en (la|su|tu) casa/],
  ['estudio', /estudi|colegio|universidad|carrera|\bclases?\b|materias?|\bnotas\b|profesor|escuela/],
  ['ocupacion', /trabaj|laboral|empleo|\boficio|se dedica|te dedicas|profesion|\bjefe/],
  ['salud', /enferm|\bsalud\b|medic[oa]\b|operaci|operad|dolor|dolencia|hospital|\beps\b|fisic[oa]|alergi|diagnostic/],
  ['animo', /\banimo\b|triste|\bllor|(se|te) (ha|has) sentido|como (se |te )?(siente|sientes)|emocion|feliz|\brabia|\bmiedo|asust|nervios/],
];

/** Temas que aparecen en el texto, del más específico al más general. */
export const temasDe = (texto: string): TemaBiografia[] => {
  const s = sinTildes(texto);
  const temas = BIOGRAFIA.filter(([, patron]) => patron.test(s)).map(([tema]) => tema);
  return preguntaInicio(texto) ? ['inicio', ...temas] : temas;
};

/**
 * ¿El texto parece hablar de quien escribe y no del paciente? Ante la duda se muestra
 * ayuda real: es mejor un aviso de más que uno de menos.
 */
export const hablaDeSiMismo = (texto: string): boolean =>
  /(me quiero|quiero|voy a|pienso en|he pensado en) (morir(me)?|matarme|suicidarme|quitarme la vida|hacerme dano)|me quiero matar|no quiero (seguir )?vivi(r|endo)|ya no quiero vivir/.test(
    limpiar(texto).replace(/\s+/g, ' '),
  );
