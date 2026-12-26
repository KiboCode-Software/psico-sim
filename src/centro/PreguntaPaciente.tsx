import { useMemo } from 'react';
import { useStore } from '@/app/store';
import type { Caso } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { conversar } from '@/paciente/conversacion';
import { barajar } from '@/util/barajar';

/** ¿Quedó una pregunta del paciente sin responder? Primero se le contesta. */
export const esperaRespuesta = (caso: Caso, sesion: SesionEstado): boolean =>
  !!caso.preguntaPaciente && !!sesion.preguntaPacienteMostrada && !sesion.respuestaPaciente;

/** Cuando el paciente le pregunta algo al terapeuta: hay que responderle. */
export function PreguntaPaciente({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const responder = useStore((s) => s.responderPaciente);
  const pp = caso.preguntaPaciente;
  const opciones = useMemo(
    () => (pp ? barajar(pp.opciones, sesion.sesionId) : []),
    [pp, sesion.sesionId],
  );
  if (!pp || !esperaRespuesta(caso, sesion)) return null;

  return (
    <section className="pregunta-paciente" role="group" aria-labelledby="pp-h">
      <p className="eyebrow" id="pp-h">
        {caso.paciente.nombre} te pregunta
      </p>
      <blockquote>«{pp.texto}»</blockquote>
      <div className="pp-opciones">
        {opciones.map((o) => (
          <button key={o.id} type="button" className="pp-opcion" onClick={() => conversar(caso, () => responder(o.id))}>
            {o.texto}
          </button>
        ))}
      </div>
    </section>
  );
}
