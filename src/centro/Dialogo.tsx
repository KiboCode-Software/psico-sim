import { useEffect, useRef } from 'react';
import type { Caso } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { useConversacion } from '@/paciente/conversacion';
import { destinatario, partes } from '@/paciente/partes';
import { intervencionDe, respuestaDe } from '@/paciente/respuesta';

export interface Linea {
  clave: string;
  quien: 'tu' | 'paciente' | 'escena';
  /** Nombre visible: el paciente, quien lo acompaña o «Tú, a la madre». */
  nombre?: string;
  texto: string;
  gesto?: string;
  /** Posición del evento en la sesión. */
  ev: number;
  /** Contesta al terapeuta: mientras piensa, todavía no se lee. */
  contesta?: boolean;
}

const ACOTACION: Record<string, string> = {
  agua: 'Ofreces un vaso de agua.',
  panuelo: 'Acercas la caja de pañuelos.',
  silencio: 'Guardas silencio un momento.',
};

/** Reconstruye la conversación completa, en el orden en que ocurrió. */
export function lineasDialogo(caso: Caso, sesion: SesionEstado): Linea[] {
  const r: Linea[] = [];
  sesion.eventos.forEach((ev, i) => {
    const el = (dicho: string, gesto: string | undefined, contesta: boolean, clave = 'p') =>
      partes(caso, dicho).forEach((p, n) => {
        // El gesto guardado es del paciente; si habla otra persona, solo cuenta su propia acotación.
        const suyo = p.quien === caso.paciente.nombre && n === 0 ? gesto : undefined;
        r.push({
          clave: `${i}${clave}${n}`,
          quien: p.texto ? 'paciente' : 'escena',
          nombre: p.quien,
          texto: p.texto || p.gesto!,
          ...(p.texto && (p.gesto ?? suyo) ? { gesto: p.gesto ?? suyo } : {}),
          ev: i,
          contesta,
        });
      });
    if (ev.tipo === 'cuidado') {
      r.push({ clave: `${i}e`, quien: 'escena', texto: ACOTACION[ev.id] ?? '', ev: i });
      return;
    }
    if (ev.tipo === 'respuesta' && caso.preguntaPaciente) el(caso.preguntaPaciente.texto, undefined, false, 'q');
    const mio = intervencionDe(caso, ev);
    if (mio) {
      const { a, texto } = destinatario(mio);
      r.push({ clave: `${i}t`, quien: 'tu', nombre: a ? `Tú, ${a}` : 'Tú', texto, ev: i });
    }
    const suyo = respuestaDe(caso, ev);
    if (suyo) el(suyo, ev.gesto, ev.tipo !== 'espontaneo');
  });
  return r;
}

/** Una línea de la conversación. */
export function LineaVoz({ linea, espera = false }: { linea: Linea; espera?: boolean }) {
  if (linea.quien === 'escena') return <p className="linea-escena">{linea.texto}</p>;
  return (
    <div className={`linea-voz linea-${linea.quien}`}>
      <span className="linea-quien">{linea.nombre}</span>
      {espera ? (
        <span className="puntos" aria-label={`${linea.nombre} está pensando`}>
          <i />
          <i />
          <i />
        </span>
      ) : (
        <>
          {linea.gesto && <span className="gesto">{linea.gesto}</span>}
          <p>{linea.texto}</p>
        </>
      )}
    </div>
  );
}

/** La conversación, de arriba abajo, como ocurre en la consulta. */
export function Dialogo({ caso, sesion, corto = false }: { caso: Caso; sesion: SesionEstado; corto?: boolean }) {
  const { pensando, diciendo } = useConversacion();
  const caja = useRef<HTMLDivElement>(null);
  const todas = lineasDialogo(caso, sesion);
  const ultimo = todas[todas.length - 1]?.ev;
  // Mientras piensa, lo que va a contestar son solo los puntos.
  const enCamino = (l: Linea) => pensando && !diciendo && !!l.contesta && l.ev === ultimo;
  const primera = todas.findIndex(enCamino);
  const lineas = todas.filter((l, i) => !enCamino(l) || i === primera);

  useEffect(() => {
    const c = caja.current;
    if (c) c.scrollTop = c.scrollHeight;
  }, [lineas.length, pensando, diciendo]);

  // Si la caja cambia de alto (aparece otro panel), lo último que se dijo sigue a la vista.
  useEffect(() => {
    const c = caja.current;
    if (!c) return;
    const o = new ResizeObserver(() => {
      c.scrollTop = c.scrollHeight;
    });
    o.observe(c);
    return () => o.disconnect();
  }, []);

  return (
    <div
      className={`dialogo${corto ? ' dialogo-corto' : ''}`}
      ref={caja}
      tabIndex={0}
      role="log"
      aria-live="off"
      aria-label="Conversación"
    >
      {lineas.length === 0 && !diciendo && (
        <p className="dialogo-vacio">
          {caso.paciente.nombre} espera a que empieces. Una pregunta abierta suele ser una buena forma.
        </p>
      )}
      {lineas.map((l) =>
        enCamino(l) ? (
          <LineaVoz key={l.clave} linea={{ ...l, quien: 'paciente' }} espera />
        ) : (
          <LineaVoz key={l.clave} linea={l} />
        ),
      )}
      {diciendo && (
        <>
          <LineaVoz linea={{ clave: 'digo', quien: 'tu', nombre: 'Tú', texto: diciendo, ev: -1 }} />
          <LineaVoz linea={{ clave: 'piensa', quien: 'paciente', nombre: caso.paciente.nombre, texto: '', ev: -1 }} espera />
        </>
      )}
    </div>
  );
}
