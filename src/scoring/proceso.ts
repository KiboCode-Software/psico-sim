import type { Caso } from '@/cases/schema';
import type { Rumbo, Seguimiento } from '@/cases/seguimiento';
import type { SesionEstado } from '@/engine/types';
import { cierra } from '@/paciente/escucha';
import { estadoAnimico } from '@/paciente/mood';
import { calcularNota } from './scoring';

/** Un proceso tiene tres sesiones: la tercera muestra si la intervención sirvió. */
export const SESIONES = 3;
export const numeroDe = (s: SesionEstado): number => s.seguimiento?.numero ?? 1;

export interface Razon {
  texto: string;
  /** Lo que cuenta la persona sobre esa decisión. */
  detalle?: string;
  puntos: number;
}

export interface Efecto {
  /** Cuánto le ayudó (positivo) o le quitó (negativo) esta sesión. */
  puntos: number;
  razones: Razon[];
  /** Con un error grave o sin las medidas de seguridad, nadie mejora por suerte. */
  tope: boolean;
}

const MEJORA = 12;
const EMPEORA = -8;
const LIMITE = 60;

/** Qué dejó la sesión en la vida de la persona. No es la nota: aquí pesa lo que se lleva a su casa. */
export function efectoDe(s: SesionEstado, caso: Caso): Efecto {
  const nota = s.nota ?? calcularNota(s, caso).nota;
  const n = caso.paciente.nombre;
  const elegidas = caso.plan.medidas.filter((m) => s.planElegido.includes(m.id));
  const correctas = caso.plan.medidas.filter((m) => m.correcta);
  const bien = elegidas.filter((m) => m.correcta);
  const faltan = caso.plan.medidas.filter((m) => caso.riesgo.medidasObligatorias.includes(m.id) && !s.planElegido.includes(m.id));
  const graves = elegidas.filter((m) => m.tipo === 'error_grave');
  const razones: Razon[] = [];
  const pon = (puntos: number, texto: string, detalle?: string) => razones.push({ puntos: Math.round(puntos), texto, ...(detalle ? { detalle } : {}) });

  for (const m of graves) pon(-40, m.nombre, m.efecto ?? m.descripcion);
  for (const m of faltan) pon(-20, `Faltó: ${enMinuscula(m.nombre)}`, m.falta ?? m.descripcion);
  for (const m of elegidas) if (!m.correcta && m.tipo !== 'error_grave') pon(-8, m.nombre, m.efecto ?? m.descripcion);
  if (correctas.length > 0)
    pon((bien.length / correctas.length - 0.5) * 50, `El plan incluyó ${bien.length} de las ${correctas.length} medidas que le convenían`, bien.map((m) => m.nombre).join(' · '));

  pon(
    (nota.alianza / 20 - 0.55) * 50,
    nota.alianza >= 14 ? `${n} se sintió en confianza` : nota.alianza >= 9 ? `${n} contó una parte y se guardó otra` : `${n} no alcanzó a confiar`,
  );
  if (caso.riesgo.preguntas.length > 0 && !Object.values(s.riesgoRespuestas).some(Boolean)) pon(-15, 'No se le preguntó por el riesgo');
  pon((nota.formulacion / 20 - 0.5) * 10, nota.formulacion >= 10 ? 'Entendiste qué sostiene el problema' : 'Quedó sin entender qué sostiene el problema');
  if (s.cierre === 'cuidado') pon(5, 'Se fue con un resumen y pasos claros');
  else if (s.cierre === 'promesa') pon(-6, 'Se fue con una promesa que no dependía de ti');
  else pon(-8, s.cierre === 'brusco' ? 'La sesión terminó de golpe' : 'Se fue sin despedida ni pasos claros');

  return {
    // Con límite: por mucho que se falle en una sesión, las siguientes pueden repararlo.
    puntos: Math.max(-LIMITE, Math.min(LIMITE, razones.reduce((a, r) => a + r.puntos, 0))),
    razones: razones.filter((r) => r.puntos !== 0).sort((a, b) => a.puntos - b.puntos),
    tope: graves.length > 0 || faltan.length > 0,
  };
}

const enMinuscula = (x: string) => (/^(Línea|\p{Lu}{2})/u.test(x) ? x : x.charAt(0).toLowerCase() + x.slice(1));

export function rumboDe(puntos: number, tope: boolean): Rumbo {
  if (puntos <= EMPEORA) return 'empeora';
  return puntos >= MEJORA && !tope ? 'mejora' : 'igual';
}

/** Pesa más lo reciente: un error de la primera sesión se puede corregir en la segunda. */
const PESOS: Record<number, number[]> = { 1: [1], 2: [0.4, 0.6], 3: [0.25, 0.35, 0.4] };
const acumulado = (efectos: number[]): number => {
  const pesos = PESOS[efectos.length];
  return efectos.reduce((a, e, i) => a + e * pesos[i], 0);
};

const acotar = (n: number) => Math.max(5, Math.min(95, Math.round(n)));

/** Lo que el estudiante dijo y la persona se llevó: primero lo que dolió, si lo hubo. */
function loQueRecuerda(s: SesionEstado, caso: Caso): Seguimiento['recuerda'] {
  const dolio = [...s.eventos].reverse().find((e) => e.tipo === 'escucha' && cierra(e.id) && e.texto)?.texto;
  const trampa = caso.entrevista.find((q) => q.trampa && s.preguntasHechas.includes(q.id));
  const hizoBien = [...s.eventos].reverse().find((e) => e.tipo === 'escucha' && (e.id === 'validacion' || e.id === 'empatia') && e.texto)?.texto;
  const frase = dolio ?? trampa?.texto.replace(/^\([^)]*\)\s*/, '') ?? hizoBien;
  if (!frase) return undefined;
  const texto = frase.trim().replace(/[«»"]/g, '').replace(/\.+$/, '');
  return texto.length > 140 ? undefined : { texto, bien: !dolio && !trampa };
}

/** Prepara la sesión siguiente a partir de la que se acaba de cerrar. */
export function seguimientoDe(previa: SesionEstado, caso: Caso): Seguimiento | null {
  const numero = numeroDe(previa) + 1;
  if (numero > SESIONES || !caso.evolucion) return null;
  const efecto = efectoDe(previa, caso);
  const efectos = [...(previa.seguimiento?.efectos ?? []), efecto.puntos];
  const rumbo = rumboDe(acumulado(efectos), efecto.tope);
  const { estado } = estadoAnimico(caso, previa);
  const p = caso.personalidad;
  const nota = previa.nota ?? calcularNota(previa, caso).nota;
  const recuerda = loQueRecuerda(previa, caso);
  const cambio = { mejora: [15, -15, 5], igual: [0, 0, 0], empeora: [-10, 12, -8] }[rumbo];
  return {
    numero: numero as 2 | 3,
    rumbo,
    inicio: {
      animo: acotar(p.animo + cambio[0]),
      ansiedad: acotar(p.ansiedad + cambio[1]),
      confianza: acotar(0.6 * estado.confianza + 0.4 * p.confianza + cambio[2]),
    },
    plan: previa.planElegido,
    nuevas: previa.planElegido.filter((id) => !previa.seguimiento?.plan.includes(id)),
    vinculo: nota.alianza >= 14 ? 'fuerte' : nota.alianza >= 9 ? 'medio' : 'fragil',
    ...(recuerda ? { recuerda } : {}),
    contadas: [...new Set([...(previa.seguimiento?.contadas ?? []), ...previa.preguntasHechas])].filter((id) => !id.startsWith('sg-')),
    previas: [...(previa.seguimiento?.previas ?? []), previa.sesionId],
    efectos,
  };
}

/** La sesión desde la que se puede seguir con este paciente, si su último proceso no ha terminado. */
export function porContinuar(caso: Caso, historial: SesionEstado[]): SesionEstado | null {
  const suyas = historial.filter((s) => s.casoId === caso.id && s.nota);
  const ultima = suyas[suyas.length - 1];
  return ultima && caso.evolucion && numeroDe(ultima) < SESIONES ? ultima : null;
}

/** Cómo terminó el proceso, después de la tercera sesión. */
export function desenlaceDe(s: SesionEstado, caso: Caso): Rumbo {
  const e = efectoDe(s, caso);
  return rumboDe(acumulado([...(s.seguimiento?.efectos ?? []), e.puntos]), e.tope);
}
