import { useMemo } from 'react';
import { useStore } from '@/app/store';
import type { Caso } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { useConversacion } from '@/paciente/conversacion';
import { barajar } from '@/util/barajar';

/** Cuando el paciente le pregunta algo al terapeuta: hay que responderle. */
export function PreguntaPaciente({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const responder = useStore((s) => s.responderPaciente);
  const pp = caso.preguntaPaciente;
  const opciones = useMemo(
    () => (pp ? barajar(pp.opciones, sesion.sesionId) : []),
    [pp, sesion.sesionId],
  );
  if (!pp || !sesion.preguntaPacienteMostrada || sesion.respuestaPaciente) return null;

  const elegir = (id: string) => {
    const o = pp.opciones.find((x) => x.id === id);
    if (!o) return;
    responder(id);
    const conv = useConversacion.getState();
    conv.marcar();
    conv.pensar();
    window.setTimeout(() => conv.responder({ texto: o.reaccion, gesto: 'Escucha tu respuesta con atención.' }), 1300);
  };

  return (
    <section className="pregunta-paciente" role="group" aria-labelledby="pp-h">
      <p className="eyebrow" id="pp-h">
        {caso.paciente.nombre} te pregunta
      </p>
      <blockquote>«{pp.texto}»</blockquote>
      <div className="pp-opciones">
        {opciones.map((o) => (
          <button key={o.id} type="button" className="pp-opcion" onClick={() => elegir(o.id)}>
            {o.texto}
          </button>
        ))}
      </div>
    </section>
  );
}
