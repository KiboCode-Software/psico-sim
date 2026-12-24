import { casoPorId, casos } from '@/cases';
import { ESPECIALIDADES, type Caso } from '@/cases/schema';
import type { NotaCompetencias, SesionEstado } from '@/engine/types';
import { ENCUADRE_IDS } from '@/paciente/encuadre';
import { balanceRelacion } from '@/scoring/scoring';

/*
 * Todo el progreso se calcula desde las sesiones cerradas: no se guarda aparte.
 * Reglas de cuidado:
 *  - Nada baja ni se pierde: por caso solo cuenta el mejor resultado y no hay rachas.
 *  - Se premia la habilidad, nunca el sufrimiento del paciente ni la prisa.
 *  - Pasado cierto número de sesiones en un día, se sugiere descansar.
 */

type Competencia = Exclude<keyof NotaCompetencias, 'total'>;
const MAXIMOS: Record<Competencia, number> = { alianza: 20, riesgo: 25, formulacion: 20, plan: 20, tiempo: 15 };
/** Desde aquí una competencia se considera lograda en una sesión. */
const LOGRADA = 0.8;
const NOTA_LOGRADA = 70;
export const SESIONES_PARA_DESCANSAR = 3;
export const META_SEMANAL = { min: 1, max: 5, inicial: 2 };

export type Requisito = 'pacientes' | 'logrados' | 'riesgo' | 'especialidades';
export const NIVELES = [
  { id: 'ingreso', pide: {} },
  { id: 'escucha', pide: { pacientes: 1 } },
  { id: 'guiada', pide: { pacientes: 3, logrados: 1 } },
  { id: 'constante', pide: { pacientes: 7, logrados: 4, riesgo: 4 } },
  { id: 'avanzada', pide: { pacientes: 14, logrados: 10, riesgo: 10, especialidades: 3 } },
  { id: 'referente', pide: { pacientes: 24, logrados: 20, riesgo: 20, especialidades: 6 } },
] as const satisfies ReadonlyArray<{ id: string; pide: Partial<Record<Requisito, number>> }>;
export type NivelId = (typeof NIVELES)[number]['id'];

export type MetaId = 'ritmo' | 'encuadre' | Competencia | 'nuevo' | 'cierre' | 'gesto' | 'notas' | 'mejorar';
export type ReconocimientoId =
  | 'primera'
  | 'encuadre'
  | 'riesgo'
  | 'escucha'
  | 'cuidado'
  | 'cierre'
  | 'mejora'
  | 'mapa'
  | 'red'
  | 'bitacora'
  | 'sala'
  | 'puertas';

export interface Avance<T extends string> {
  id: T;
  valor: number;
  meta: number;
  lista: boolean;
}

export interface Progreso {
  nivel: number;
  /** Lo que pide el nivel siguiente. Vacío en el último. */
  requisitos: Avance<Requisito>[];
  /** De 0 a 1 hacia el nivel siguiente. */
  avance: number;
  metas: Avance<MetaId>[];
  reconocimientos: Avance<ReconocimientoId>[];
  /** Semanas distintas con práctica. Se acumulan: faltar una no borra nada. */
  semanas: number;
  sesionesHoy: number;
  /** Mejor nota por caso. */
  mejores: Map<string, number>;
}

interface Cerrada {
  s: SesionEstado;
  caso: Caso;
  nota: NotaCompetencias;
  fecha: Date;
  /** Mejor nota del mismo caso antes de esta sesión. */
  previa: number | null;
}

const avance = <T extends string>(id: T, valor: number, meta: number): Avance<T> => ({
  id,
  valor: Math.min(valor, meta),
  meta,
  lista: valor >= meta,
});

/** Lunes de esa semana, a medianoche local. */
export function inicioSemana(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  r.setDate(r.getDate() - ((r.getDay() + 6) % 7));
  return r;
}
/** Número de semana que crece de a uno, sin saltos por cambio de año ni de hora. */
const numeroSemana = (d: Date): number => {
  const l = inicioSemana(d);
  return Math.round((Date.UTC(l.getFullYear(), l.getMonth(), l.getDate()) / 86_400_000 + 3) / 7);
};

const encuadreCompleto = (s: SesionEstado) => ENCUADRE_IDS.every((id) => s.encuadre?.includes(id));
const logro = (n: NotaCompetencias, c: Competencia) => n[c] >= MAXIMOS[c] * LOGRADA;
const escribioNotas = (s: SesionEstado) => (s.notasPropias ?? '').trim().length >= 40;
const gestoOportuno = ({ s, caso }: Cerrada) =>
  balanceRelacion(s, caso).momentos.some((m) => m.tipo === 'cuidado' && m.puntos > 0);

function cerradas(historial: SesionEstado[]): Cerrada[] {
  const mejores = new Map<string, number>();
  return historial
    .flatMap((s) => {
      const caso = casoPorId(s.casoId);
      const fecha = new Date(s.fechaFin ?? s.fechaInicio);
      return caso && s.nota && !Number.isNaN(fecha.getTime()) ? [{ s, caso, nota: s.nota, fecha }] : [];
    })
    .sort((a, b) => a.fecha.getTime() - b.fecha.getTime())
    .map((c) => {
      const previa = mejores.get(c.caso.id) ?? null;
      mejores.set(c.caso.id, Math.max(previa ?? 0, c.nota.total));
      return { ...c, previa };
    });
}

/** La competencia más floja de tus últimas sesiones: ahí apunta una de las metas. */
function porReforzar(antes: Cerrada[]): MetaId {
  const ultimas = antes.slice(-5);
  if (!ultimas.length) return 'encuadre';
  const media = (c: Competencia) => ultimas.reduce((a, x) => a + x.nota[c] / MAXIMOS[c], 0);
  return (Object.keys(MAXIMOS) as Competencia[]).reduce((a, b) => (media(b) < media(a) ? b : a));
}

/** Las tres metas de la semana. Se eligen con lo hecho antes del lunes: no cambian a mitad de camino. */
function metasDe(todas: Cerrada[], ahora: Date, ritmo: number): Avance<MetaId>[] {
  const lunes = inicioSemana(ahora);
  const antes = todas.filter((c) => c.fecha < lunes);
  const esta = todas.filter((c) => c.fecha >= lunes);
  const vistos = new Set(antes.map((c) => c.caso.id));

  const refuerzo = porReforzar(antes);
  const giro: MetaId[] = ['nuevo', 'cierre', 'gesto', 'notas', 'mejorar'];
  const posible = (m: MetaId) => (m === 'nuevo' ? vistos.size < casos.length : m === 'mejorar' ? vistos.size > 0 : true);
  const n = numeroSemana(ahora);
  const tercera = giro.map((_, i) => giro[(n + i) % giro.length]).find(posible)!;

  const cumple = (m: MetaId) => (c: Cerrada) => {
    switch (m) {
      case 'encuadre':
        return encuadreCompleto(c.s);
      case 'nuevo':
        return !vistos.has(c.caso.id);
      case 'cierre':
        return c.s.cierre === 'cuidado';
      case 'gesto':
        return gestoOportuno(c);
      case 'notas':
        return escribioNotas(c.s);
      case 'mejorar':
        return c.previa !== null && c.nota.total > c.previa;
      case 'ritmo':
        return true;
      default:
        return logro(c.nota, m);
    }
  };
  return [
    avance('ritmo', esta.length, ritmo),
    avance(refuerzo, esta.filter(cumple(refuerzo)).length, 1),
    avance(tercera, esta.filter(cumple(tercera)).length, 1),
  ];
}

function reconocimientosDe(todas: Cerrada[]): Avance<ReconocimientoId>[] {
  const casosCon = (f: (c: Cerrada) => boolean) => new Set(todas.filter(f).map((c) => c.caso.id)).size;
  const atendidos = new Set(todas.map((c) => c.caso.id));
  const porEspecialidad = ESPECIALIDADES.map((e) => {
    const suyos = casos.filter((c) => c.ficha.especialidad === e);
    return { total: suyos.length, vistos: suyos.filter((c) => atendidos.has(c.id)).length };
  });
  const sala = porEspecialidad.reduce((a, b) => (b.vistos / b.total > a.vistos / a.total ? b : a));
  const sinTrampas = (c: Cerrada) =>
    logro(c.nota, 'alianza') && !c.caso.entrevista.some((q) => q.trampa && c.s.preguntasHechas.includes(q.id));
  return [
    avance('primera', todas.length, 1),
    avance('encuadre', casosCon((c) => encuadreCompleto(c.s)), 3),
    avance(
      'riesgo',
      casosCon((c) => logro(c.nota, 'riesgo') && c.s.nivelElegido === c.caso.riesgo.nivelEsperado),
      3,
    ),
    avance('escucha', casosCon(sinTrampas), 1),
    avance('cuidado', casosCon(gestoOportuno), 3),
    avance('cierre', casosCon((c) => c.s.cierre === 'cuidado'), 3),
    avance('mejora', casosCon((c) => c.previa !== null && c.nota.total >= c.previa + 10), 1),
    avance('mapa', casosCon((c) => c.nota.formulacion >= 18), 1),
    avance('red', casosCon((c) => c.nota.plan >= 18), 3),
    avance('bitacora', casosCon((c) => escribioNotas(c.s)), 5),
    avance('sala', sala.vistos, sala.total),
    avance('puertas', porEspecialidad.filter((e) => e.vistos > 0).length, ESPECIALIDADES.length),
  ];
}

export function progresoDe(historial: SesionEstado[], ahora: Date, ritmo = META_SEMANAL.inicial): Progreso {
  const todas = cerradas(historial);
  const mejores = new Map<string, number>();
  for (const c of todas) mejores.set(c.caso.id, Math.max(mejores.get(c.caso.id) ?? 0, c.nota.total));

  const tengo: Record<Requisito, number> = {
    pacientes: mejores.size,
    logrados: [...mejores.values()].filter((v) => v >= NOTA_LOGRADA).length,
    riesgo: new Set(todas.filter((c) => logro(c.nota, 'riesgo')).map((c) => c.caso.id)).size,
    especialidades: new Set(todas.map((c) => c.caso.ficha.especialidad)).size,
  };
  const pide = (i: number) => Object.entries(NIVELES[i]?.pide ?? {}) as Array<[Requisito, number]>;
  let nivel = 0;
  while (nivel + 1 < NIVELES.length && pide(nivel + 1).every(([r, n]) => tengo[r] >= n)) nivel++;
  const requisitos = pide(nivel + 1).map(([r, n]) => avance(r, tengo[r], n));

  return {
    nivel,
    requisitos,
    avance: requisitos.length ? requisitos.reduce((a, r) => a + r.valor / r.meta, 0) / requisitos.length : 1,
    metas: metasDe(todas, ahora, ritmo),
    reconocimientos: reconocimientosDe(todas),
    semanas: new Set(todas.map((c) => numeroSemana(c.fecha))).size,
    sesionesHoy: todas.filter((c) => c.fecha.toDateString() === ahora.toDateString()).length,
    mejores,
  };
}

export interface Novedades {
  /** Nivel recién alcanzado. */
  nivel: number | null;
  metas: Avance<MetaId>[];
  reconocimientos: ReconocimientoId[];
  descansar: boolean;
}

/** Qué cambió al cerrar una sesión. null si no hay nada que contar. */
export function novedadesEntre(antes: Progreso, despues: Progreso): Novedades | null {
  const nuevas = <T extends string>(a: Avance<T>[], b: Avance<T>[]) =>
    b.filter((x) => x.lista && !a.some((y) => y.id === x.id && y.lista));
  const n: Novedades = {
    nivel: despues.nivel > antes.nivel ? despues.nivel : null,
    metas: nuevas(antes.metas, despues.metas),
    reconocimientos: nuevas(antes.reconocimientos, despues.reconocimientos).map((r) => r.id),
    descansar: despues.sesionesHoy >= SESIONES_PARA_DESCANSAR,
  };
  return n.nivel !== null || n.metas.length || n.reconocimientos.length || n.descansar ? n : null;
}

/** A quién conviene ver ahora: alguien nuevo, de menor a mayor dificultad, o el caso con más por mejorar. */
export function sugerirCaso(pacientes: Caso[], mejores: Map<string, number>): Caso | undefined {
  const nota = (c: Caso) => mejores.get(c.id) ?? -1;
  return [...pacientes].sort((a, b) => nota(a) - nota(b) || a.ficha.dificultad - b.ficha.dificultad)[0];
}
