import type { CSSProperties } from 'react';
import { momentoDelDia, llueveEn } from '@/paciente/vivo';
import datos from './lugar.json';

/** [izquierda, arriba, ancho, alto] en porcentaje de la foto. */
type Rect = [number, number, number, number];
export interface Punto {
  x: number;
  y: number;
}
export type Luz = 'manana' | 'tarde' | 'noche' | 'lluvia';

const FOTOS = import.meta.glob('../art/recepcion/*.webp', { eager: true, import: 'default' }) as Record<string, string>;
export const fotoRecepcion = (luz: Luz): string => FOTOS[`../art/recepcion/${luz}.webp`];

/** La misma hora y el mismo clima que verás por la ventana del consultorio. */
export function luzDe(d: Date): Luz {
  const m = momentoDelDia(d);
  return m !== 'noche' && llueveEn(d) ? 'lluvia' : m;
}

const centro = ([x, y, w, h]: Rect): Punto => ({ x: x + w / 2, y: y + h / 2 });
const r = (v: number[]) => v as Rect;

/**
 * Dónde está cada cosa en la foto de la recepción. Las medidas salen del modelo
 * 3D (scripts/recepcion_3d.py): si lo cambias, vuelve a generar lugar.json.
 */
export const LUGAR = {
  archivo: r(datos.archivo),
  afiche: r(datos.afiche),
  servicio: r(datos.servicio),
  puerta: r(datos.puerta),
  biblioteca: r(datos.biblioteca),
  supervision: r(datos.supervision),
  agenda: r(datos.agenda),
  tv: r(datos.tv),
  reloj: r(datos.reloj),
  vano: datos.vano,
  ventana: datos.ventana,
  sillas: datos.sillas,
  metro: datos.metro,
  inicio: 46,
  pasos: {
    puerta: centro(r(datos.puerta)),
    archivo: centro(r(datos.archivo)),
    biblioteca: centro(r(datos.biblioteca)),
    supervision: centro(r(datos.supervision)),
  },
};

export const caja = ([left, top, width, height]: Rect): CSSProperties => ({
  left: `${left}%`,
  top: `${top}%`,
  width: `${width}%`,
  height: `${height}%`,
});

export const contorno = (puntos: number[][]): string =>
  `polygon(${puntos.map(([x, y]) => `${x}% ${y}%`).join(', ')})`;
