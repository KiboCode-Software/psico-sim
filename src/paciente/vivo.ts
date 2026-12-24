import { useEffect, useState } from 'react';
import type { EstadoAnimo } from './mood';

const reducido = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Variación en vivo: el estado oscila suavemente alrededor de su valor base. */
export function useVivo(base: EstadoAnimo): EstadoAnimo {
  const [d, setD] = useState({ a: 0, x: 0, c: 0 });
  useEffect(() => {
    if (reducido()) return;
    const paso = (v: number, r: number) => Math.max(-8, Math.min(8, v + (Math.random() * 2 - 1) * r));
    const id = window.setInterval(
      () => setD((p) => ({ a: paso(p.a, 2), x: paso(p.x, 3), c: paso(p.c, 1.5) })),
      2500,
    );
    return () => window.clearInterval(id);
  }, []);
  const lim = (n: number) => Math.max(0, Math.min(100, n));
  return {
    animo: lim(base.animo + d.a),
    ansiedad: lim(base.ansiedad + d.x),
    confianza: lim(base.confianza + d.c),
  };
}

/** Hora actual, refrescada cada `ms`. */
export function useAhora(ms = 1000): Date {
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setAhora(new Date()), ms);
    return () => window.clearInterval(id);
  }, [ms]);
  return ahora;
}

export type Momento = 'manana' | 'tarde' | 'noche';
export function momentoDelDia(d: Date): Momento {
  const h = d.getHours();
  if (h >= 5 && h < 12) return 'manana';
  if (h >= 12 && h < 18) return 'tarde';
  return 'noche';
}

/** Lluvia ocasional: cambia con la hora, igual en la escena y en el sonido. */
export const llueveEn = (d: Date): boolean => (d.getDate() + d.getHours()) % 3 === 0;

/** Ejecuta `fn` cada `ms` (con un desfase aleatorio para que no todo cambie a la vez). */
export function useCada(ms: number, fn: () => void): void {
  useEffect(() => {
    const id = window.setInterval(fn, ms + Math.random() * 1500);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ms]);
}
