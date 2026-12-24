import type { Especialidad } from '@/cases/schema';
import type { IconoNombre } from './Icono';

/** Icono de cada especialidad. Una especialidad nueva necesita su entrada aquí y en es.json. */
export const ICONO_ESPECIALIDAD: Record<Especialidad, IconoNombre> = {
  general: 'hoja',
  clinica: 'consultorio',
  neuropsicologia: 'cerebro',
  educativa: 'biblioteca',
  organizacional: 'maletin',
  juridica: 'balanza',
  social: 'comunidad',
};
