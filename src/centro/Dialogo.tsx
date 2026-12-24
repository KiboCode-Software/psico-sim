import { useEffect, useRef } from 'react';
import type { Caso } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { frasesEncuadre, hablante } from '@/paciente/encuadre';
import { useConversacion } from '@/paciente/conversacion';
import { fraseReserva } from '@/paciente/reserva';

interface Linea {
  clave: string;
  quien: 'tu' | 'paciente' | 'escena';
  /** Nombre visible: el paciente o quien lo acompaña. */
  nombre?: string;
  texto: string;
  gesto?: string;
}

const ACOTACION: Record<string, string> = {
  agua: 'Ofreces un vaso de agua.',
  panuelo: 'Acercas la caja de pañuelos.',
  silencio: 'Guardas silencio un momento.',
};

/** Reconstruye la conversación completa, en el orden en que ocurrió. */
export function lineasDialogo(caso: Caso, sesion: SesionEstado, gestoDe?: (id: string) => string): Linea[] {
  const r: Linea[] = [];
  const encuadre = frasesEncuadre(caso);
  sesion.eventos.forEach((ev, i) => {
    const tu = (texto: string) => r.push({ clave: `${i}t`, quien: 'tu', texto });
    const el = (dicho: string, gesto?: string) => {
      const h = hablante(caso, dicho);
      const suyo = h.quien === caso.paciente.nombre;
      r.push({ clave: `${i}p`, quien: 'paciente', nombre: h.quien, texto: h.texto, gesto: suyo ? gesto : undefined });
    };
    if (ev.tipo === 'encuadre') {
      const f = encuadre.find((x) => x.id === ev.id);
      if (f) (tu(f.texto), el(f.respuesta));
    } else if (ev.tipo === 'pregunta') {
      const q = caso.entrevista.find((x) => x.id === ev.id);
      if (q) (tu(ev.texto ?? q.texto), el(q.respuesta, gestoDe?.(q.id)));
    } else if (ev.tipo === 'reserva') {
      const q = caso.entrevista.find((x) => x.id === ev.id);
      if (q) (tu(ev.texto ?? q.texto), el(fraseReserva(caso), 'Baja la mirada antes de contestar.'));
    } else if (ev.tipo === 'riesgo') {
      const q = caso.riesgo.preguntas.find((x) => x.id === ev.id);
      if (q) (tu(q.texto), el(q.respuesta, gestoDe?.(q.id)));
    } else if (ev.tipo === 'cuidado') {
      r.push({ clave: `${i}e`, quien: 'escena', texto: ACOTACION[ev.id] ?? '' });
    } else if (ev.tipo === 'espontaneo') {
      const e = caso.espontaneos.find((x) => x.id === ev.id);
      if (e) el(e.texto, e.gesto);
    } else if (ev.tipo === 'respuesta') {
      const pp = caso.preguntaPaciente;
      const o = pp?.opciones.find((x) => x.id === ev.id);
      if (pp && o) {
        r.push({ clave: `${i}q`, quien: 'paciente', texto: pp.texto });
        tu(o.texto);
        el(o.reaccion);
      }
    }
  });
  return r;
}

/** La conversación, de arriba abajo, como ocurre en la consulta. */
export function Dialogo({
  caso,
  sesion,
  gestoDe,
}: {
  caso: Caso;
  sesion: SesionEstado;
  gestoDe?: (id: string) => string;
}) {
  const pensando = useConversacion((s) => s.pensando);
  const caja = useRef<HTMLDivElement>(null);
  const lineas = lineasDialogo(caso, sesion, gestoDe);

  useEffect(() => {
    const c = caja.current;
    if (c) c.scrollTop = c.scrollHeight;
  }, [lineas.length, pensando]);

  return (
    <div className="dialogo" ref={caja} tabIndex={0} role="log" aria-live="off" aria-label="Conversación">
      {lineas.length === 0 && (
        <p className="dialogo-vacio">
          {caso.paciente.nombre} espera a que empieces. Una pregunta abierta suele ser una buena forma.
        </p>
      )}
      {lineas.map((l, i) => {
        if (l.quien === 'escena')
          return (
            <p key={l.clave} className="linea-escena">
              {l.texto}
            </p>
          );
        const espera = pensando && l.quien === 'paciente' && i === lineas.length - 1;
        return (
          <div key={l.clave} className={`linea-voz linea-${l.quien}`}>
            <span className="linea-quien">{l.quien === 'tu' ? 'Tú' : l.nombre ?? caso.paciente.nombre}</span>
            {espera ? (
              <span className="puntos" aria-label={`${caso.paciente.nombre} está pensando`}>
                <i />
                <i />
                <i />
              </span>
            ) : (
              <>
                {l.gesto && <span className="gesto">{l.gesto}</span>}
                <p>{l.texto}</p>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
