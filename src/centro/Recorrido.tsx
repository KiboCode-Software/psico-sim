import { useEffect, useRef, useState } from 'react';
import { t } from '@/i18n';

export interface Paso {
  titulo: string;
  texto: string;
  /** Selector de lo que se ilumina. Sin él, la luz abarca todo el cuarto. */
  luz?: string;
  /** Cuánto se abre la luz a lo alto, si el objeto es parte de algo mayor. */
  alto?: number;
  /** Dónde va el texto para no tapar lo iluminado. */
  lado: 'arriba' | 'abajo';
  /** Hacia dónde mirar en la recepción (0 a 100 del ancho del cuarto). */
  x?: number;
  /** El cuarto queda libre: ya se puede tocar todo. */
  libre?: boolean;
}

interface RecorridoProps {
  pasos: Paso[];
  /** Selector de lo que queda quieto mientras dura el recorrido. */
  quieto: string;
  /** Con esto, el primer paso ofrece no hacer el recorrido. */
  alRechazar?: () => void;
  alCerrar: () => void;
  alMirar?: (p: Paso) => void;
}

const reducido = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Una luz que va de un objeto a otro mientras alguien te muestra el lugar. */
export function Recorrido({ pasos, quieto, alRechazar, alCerrar, alMirar }: RecorridoProps) {
  const [i, setI] = useState(0);
  const paso = pasos[i];
  const ultimo = i === pasos.length - 1;
  const capa = useRef<HTMLDivElement>(null);
  const seguir = useRef<HTMLButtonElement>(null);
  const ver = useRef({ alMirar, alCerrar });
  ver.current = { alMirar, alCerrar };

  const mover = (n: number) => setI((v) => Math.max(0, Math.min(pasos.length - 1, v + n)));
  const avanzar = () => (ultimo ? alCerrar() : mover(1));

  useEffect(() => {
    ver.current.alMirar?.(paso);
    seguir.current?.focus({ preventScroll: true });
  }, [paso]);

  // Lo de atrás no recibe foco ni toques hasta que el cuarto queda libre.
  const libre = Boolean(paso.libre);
  useEffect(() => {
    if (libre) return;
    const cosas = [...document.querySelectorAll<HTMLElement>(quieto)];
    cosas.forEach((c) => c.setAttribute('inert', ''));
    return () => cosas.forEach((c) => c.removeAttribute('inert'));
  }, [quieto, libre]);

  // La luz sigue al objeto aunque la vista se esté moviendo.
  useEffect(() => {
    let cuadro = 0;
    let previo = '';
    const luz = capa.current?.dataset.luz?.split(' ').map(Number);
    let ahora = luz?.length === 4 ? luz : null;
    const seguirLuz = () => {
      const cajas = paso.luz ? [...document.querySelectorAll(paso.luz)].map((e) => e.getBoundingClientRect()) : [];
      const w = window.innerWidth;
      const h = window.innerHeight;
      let meta = [w / 2, h / 2, w * 0.85, h * 0.85];
      if (cajas.length) {
        const x0 = Math.min(...cajas.map((c) => c.left));
        const y0 = Math.min(...cajas.map((c) => c.top));
        const x1 = Math.max(...cajas.map((c) => c.right));
        const y1 = Math.max(...cajas.map((c) => c.bottom));
        // 0.8: la elipse pasa por fuera de las esquinas del objeto.
        meta = [(x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) * 0.8 + 36, (y1 - y0) * 0.8 * (paso.alto ?? 1) + 36];
      }
      const de = ahora;
      ahora = !de || reducido() ? meta : de.map((v, k) => v + (meta[k] - v) * 0.11);
      const texto = ahora.map((v) => v.toFixed(1)).join(' ');
      if (texto !== previo && capa.current) {
        previo = texto;
        const [x, y, rx, ry] = ahora;
        capa.current.dataset.luz = texto;
        capa.current.style.setProperty('--luz', `${rx.toFixed(1)}px ${ry.toFixed(1)}px at ${x.toFixed(1)}px ${y.toFixed(1)}px`);
      }
      cuadro = requestAnimationFrame(seguirLuz);
    };
    seguirLuz();
    return () => cancelAnimationFrame(cuadro);
  }, [paso]);

  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (document.querySelector('dialog[open], .ajustes-panel')) return;
      if (e.key === 'Escape') ver.current.alCerrar();
      else if (e.key === 'ArrowRight') mover(1);
      else if (e.key === 'ArrowLeft') mover(-1);
    };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  });

  const r = t.recorrido;
  return (
    <div ref={capa} className={`recorrido ${paso.lado}${libre ? ' libre' : ''}`}>
      <section className="recorrido-voz" role="dialog" aria-label={r.nombre}>
        <div aria-live="polite">
          <h2>{paso.titulo}</h2>
          <p>{paso.texto}</p>
        </div>
        <div className="recorrido-pie">
          <button ref={seguir} type="button" className="btn primary" onClick={avanzar}>
            {ultimo ? r.terminar : i === 0 && alRechazar ? r.empezar : r.siguiente}
          </button>
          {i === 0 && alRechazar && (
            <button type="button" className="recorrido-salto" onClick={alRechazar}>
              {r.rechazar}
            </button>
          )}
          {i > 0 && (
            <button type="button" className="recorrido-salto" onClick={() => mover(-1)}>
              {r.atras}
            </button>
          )}
          {!ultimo && !(i === 0 && alRechazar) && (
            <button type="button" className="recorrido-salto" onClick={alCerrar}>
              {r.saltar}
            </button>
          )}
          <span className="recorrido-cuenta">
            {i + 1} {r.de} {pasos.length}
          </span>
        </div>
      </section>
    </div>
  );
}
