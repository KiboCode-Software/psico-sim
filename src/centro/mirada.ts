import { useCallback, useEffect, useRef, type RefObject } from 'react';

const reducido = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/**
 * Mirar alrededor: con el mouse la vista gira hacia donde apuntas; con el dedo
 * se arrastra (scroll nativo) y con el teclado sigue al foco.
 */
export function useMirada(caja: RefObject<HTMLDivElement>, inicio: number) {
  const destino = useRef(0);
  const cuadro = useRef(0);

  const mirar = useCallback(
    (px: number, suavidad = 0.06) => {
      const el = caja.current;
      if (!el) return;
      const max = el.scrollWidth - el.clientWidth;
      destino.current = Math.max(0, Math.min(max, px));
      if (reducido()) {
        el.scrollLeft = destino.current;
        return;
      }
      cancelAnimationFrame(cuadro.current);
      let x = el.scrollLeft;
      const paso = () => {
        x += (destino.current - x) * suavidad;
        el.scrollLeft = x;
        if (Math.abs(destino.current - x) > 0.5) cuadro.current = requestAnimationFrame(paso);
      };
      cuadro.current = requestAnimationFrame(paso);
    },
    [caja],
  );

  /** Lleva la vista a un punto del cuarto (0 a 100 de su ancho). */
  const centrar = useCallback(
    (x: number, suavidad?: number) => {
      const el = caja.current;
      if (el) mirar((x / 100) * el.scrollWidth - el.clientWidth / 2, suavidad);
    },
    [caja, mirar],
  );

  useEffect(() => {
    const el = caja.current;
    if (!el) return;
    el.scrollLeft = (inicio / 100) * el.scrollWidth - el.clientWidth / 2;
    const mover = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || reducido()) return;
      // En el centro la mirada casi no se mueve: así es fácil apuntar.
      const u = (e.clientX / window.innerWidth) * 2 - 1;
      const v = Math.sign(u) * Math.abs(u) ** 1.5;
      mirar(((v + 1) / 2) * (el.scrollWidth - el.clientWidth));
    };
    const soltar = () => cancelAnimationFrame(cuadro.current);
    const rueda = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX)) return;
      mirar(el.scrollLeft + e.deltaY * 1.5, 0.12);
    };
    el.addEventListener('pointermove', mover);
    el.addEventListener('touchstart', soltar, { passive: true });
    el.addEventListener('focusin', soltar);
    el.addEventListener('wheel', rueda, { passive: true });
    return () => {
      soltar();
      el.removeEventListener('pointermove', mover);
      el.removeEventListener('touchstart', soltar);
      el.removeEventListener('focusin', soltar);
      el.removeEventListener('wheel', rueda);
    };
  }, [caja, inicio, mirar]);

  return { centrar };
}
