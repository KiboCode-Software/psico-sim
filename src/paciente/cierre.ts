import type { Caso } from '@/cases/schema';
import { esMenor, esNino, esPericial } from './encuadre';

/** Cómo se despide el terapeuta. La sesión no termina en el plan: termina con la persona. */
export type TipoCierre = 'cuidado' | 'promesa' | 'brusco';

export interface OpcionCierre {
  id: TipoCierre;
  texto: string;
  respuesta: string;
  porque: string;
}

/** Cómo se va después de una buena despedida. Nadie sale curado de la primera sesión. */
function comoSeVa(caso: Caso): string {
  if (esNino(caso)) return 'Bien. ¿Voy a volver?';
  const g = (f: string, m: string) => (caso.paciente.sexo === 'F' ? f : m);
  if (esPericial(caso)) return 'Más o menos. Pero al menos ya sé qué sigue. Gracias por explicarme.';
  if (caso.riesgo.nivelEsperado === 'alto')
    return esMenor(caso)
      ? 'Cansad' + g('a', 'o') + '... pero ya no soy ' + g('la única', 'el único') + ' que sabe. Guardo el número.'
      : 'Con cansancio. Pero ya no lo cargo a solas. Voy a guardar ese número.';
  if (esMenor(caso)) return 'Un poquito mejor que cuando llegué.';
  switch (caso.personalidad.estilo) {
    case 'defensivo':
      return 'Mejor de lo que pensaba, la verdad. Nos vemos.';
    case 'abatido':
      return 'Igual de cansad' + g('a', 'o') + ', pero con algo claro para esta semana. Gracias.';
    case 'reservado':
      return 'Más tranquil' + g('a', 'o') + '. Gracias por no apurarme.';
    case 'ansioso':
      return 'Con menos nervios que cuando llegué. Gracias por escucharme.';
    default:
      return 'Más tranquil' + g('a', 'o') + ' que cuando llegué. Gracias por escucharme.';
  }
}

export function opcionesCierre(caso: Caso): OpcionCierre[] {
  const menor = esMenor(caso);
  return [
    {
      id: 'cuidado',
      texto: menor
        ? 'Antes de terminar te cuento, a ti y a quien te cuida, lo que entendí y los pasos que siguen. Dime si me faltó algo. Si te sientes peor, pueden llamar a la Línea 106 a cualquier hora, o al 123 si hay peligro. ¿Cómo te vas hoy?'
        : 'Antes de terminar le resumo lo que entendí y los pasos que siguen. Dígame si me faltó algo. Si se siente peor, puede llamar a la Línea 106 a cualquier hora, o al 123 si hay peligro. ¿Cómo se va hoy?',
      respuesta: comoSeVa(caso),
      porque:
        'Resumes, compruebas que entendiste bien, dejas claros los pasos y a quién acudir, y preguntas cómo se va la persona.',
    },
    {
      id: 'promesa',
      texto: menor
        ? 'No te preocupes, que esto se te pasa. En unos días vas a estar como si nada.'
        : 'No se preocupe, que esto se le pasa. En unos días va a estar como si nada.',
      respuesta: 'Ojalá...',
      porque:
        'Prometer un resultado calma por un momento, pero no depende de ti. Si no se cumple, la persona puede sentir que falló o dejar de pedir ayuda.',
    },
    {
      id: 'brusco',
      texto: menor
        ? 'Bueno, se nos acabó el tiempo. Si necesitas algo, pide otra cita.'
        : 'Bueno, se nos acabó el tiempo. Si necesita algo, pida otra cita.',
      respuesta: 'Ah... bueno. Gracias.',
      porque:
        'La persona acaba de hablar de temas difíciles y se va sin un resumen, sin pasos claros y sin saber a quién acudir.',
    },
  ];
}
