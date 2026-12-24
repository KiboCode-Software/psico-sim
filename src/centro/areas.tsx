import type { ComponentType } from 'react';
import { t } from '@/i18n';
import type { IconoNombre } from './Icono';
import { Recepcion } from './Recepcion';
import { SalaEspera } from './SalaEspera';
import { Consultorio } from './Consultorio';
import { Archivo } from './Archivo';
import { Biblioteca } from './Biblioteca';
import { Supervision } from './Supervision';

export type AreaId = keyof typeof t.centro.areas;

export interface Area {
  id: AreaId;
  ruta: string;
  icono: IconoNombre;
  componente: ComponentType;
  nombre: string;
  descripcion: string;
}

function area(id: AreaId, ruta: string, icono: IconoNombre, componente: ComponentType): Area {
  return { id, ruta, icono, componente, ...t.centro.areas[id] };
}

/**
 * Áreas del centro. Cada una es una ruta con su vista.
 * Para añadir una funcionalidad nueva: crea la vista, añade sus textos en
 * es.json (centro.areas), regístrala aquí y ponle un objeto en Recepcion.tsx.
 */
export const AREAS: Area[] = [
  area('recepcion', '/', 'recepcion', Recepcion),
  area('sala', '/sala-espera', 'sala', SalaEspera),
  area('consultorio', '/consultorio', 'consultorio', Consultorio),
  area('archivo', '/archivo', 'archivo', Archivo),
  area('biblioteca', '/biblioteca', 'biblioteca', Biblioteca),
  area('supervision', '/supervision', 'supervision', Supervision),
];

export const areaPorRuta = (ruta: string): Area =>
  AREAS.find((a) => a.ruta === ruta) ?? AREAS[0];
