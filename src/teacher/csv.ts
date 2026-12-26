import type { SesionEstado } from '@/engine/types';
import { casoDe } from '@/cases';
import { numeroDe } from '@/scoring/proceso';

const CABECERAS = [
  'sesion',
  'casoId',
  'fecha',
  'nota_alianza',
  'nota_riesgo',
  'nota_formulacion',
  'nota_plan',
  'nota_tiempo',
  'nota_total',
  'nivel_elegido',
  'nivel_esperado',
  'numero_sesion',
  'como_llego',
] as const;

function escapar(valor: string | number | null | undefined): string {
  const s = valor === null || valor === undefined ? '' : String(valor);
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

/** Construye el CSV de las sesiones (sección 12: columnas exigidas). */
export function construirCsv(sesiones: SesionEstado[]): string {
  const filas = sesiones.map((s) => {
    const caso = casoDe(s);
    const n = s.nota;
    return [
      s.sesionId,
      s.casoId,
      s.fechaFin ?? s.fechaInicio,
      n?.alianza ?? '',
      n?.riesgo ?? '',
      n?.formulacion ?? '',
      n?.plan ?? '',
      n?.tiempo ?? '',
      n?.total ?? '',
      s.nivelElegido ?? '',
      caso?.riesgo.nivelEsperado ?? '',
      numeroDe(s),
      s.seguimiento?.rumbo ?? '',
    ]
      .map(escapar)
      .join(',');
  });
  return [CABECERAS.join(','), ...filas].join('\n');
}

/** Dispara la descarga del CSV en el navegador. */
export function descargarCsv(sesiones: SesionEstado[], nombre = 'sesiones-psico-sim.csv'): void {
  const csv = construirCsv(sesiones);
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
