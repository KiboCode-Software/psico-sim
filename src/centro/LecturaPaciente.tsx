import { useEffect, useMemo, useRef, useState } from 'react';
import { useAjustes } from '@/app/ajustes';
import type { Caso } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { useConversacion } from '@/paciente/conversacion';
import { elegirGesto, estadoAnimico, etiquetaAnimo, gestosDeCuidado, nivelTexto, textoReaccion } from '@/paciente/mood';
import { useCada, useVivo } from '@/paciente/vivo';

/** Lectura no verbal del paciente, en vivo. Vive en la columna lateral del consultorio. */
export function LecturaPaciente({
  caso,
  sesion,
  compacta = false,
}: {
  caso: Caso;
  sesion: SesionEstado;
  compacta?: boolean;
}) {
  const { estado, reaccion } = useMemo(() => estadoAnimico(caso, sesion), [caso, sesion]);
  const vivo = useVivo(estado);
  const { pensando, ultima } = useConversacion();
  const realista = useAjustes((s) => s.realista);
  const extras = gestosDeCuidado(caso, sesion);
  const seFue = sesion.fase === 'revision';
  const [gesto, setGesto] = useState(() => elegirGesto(caso, estado, extras));
  const [toast, setToast] = useState<string | null>(null);

  useCada(9000, () => setGesto((g) => elegirGesto(caso, estado, extras, g)));

  // Cuenta las intervenciones del terapeuta (no lo que el paciente dice solo).
  const total = sesion.eventos.filter((e) => e.tipo !== 'espontaneo' && e.tipo !== 'medida').length +
    sesion.preguntasHechas.length;
  const previo = useRef(total);
  const fasePrevia = useRef(sesion.fase);
  useEffect(() => {
    const cambio = total > previo.current || fasePrevia.current !== sesion.fase;
    previo.current = total;
    fasePrevia.current = sesion.fase;
    if (!cambio || !reaccion) return;
    setToast(textoReaccion(caso, reaccion));
    const id = window.setTimeout(() => setToast(null), 6000);
    return () => window.clearTimeout(id);
  }, [total, sesion.fase, reaccion, caso]);

  const gestoActual = pensando
    ? `${caso.paciente.nombre} piensa su respuesta…`
    : ultima
      ? ultima.gesto
      : gesto;

  if (seFue) return null;
  if (compacta) {
    return (
      <section className="lectura-flotante" aria-label="Observación del paciente">
        {!realista && <p className="lf-mood">{etiquetaAnimo(caso, vivo)}</p>}
        <p className="lf-gesto">{gestoActual}</p>
        {toast && !realista && (
          <p className="lf-reaccion" role="status">
            {toast}
          </p>
        )}
      </section>
    );
  }

  return (
      <section className="lectura" aria-label="Lectura no verbal">
        <p className="eyebrow">Lectura no verbal</p>
        <p className="lectura-mood">{etiquetaAnimo(caso, vivo)}</p>
        <p className="lectura-gesto">{pensando ? `${caso.paciente.nombre} piensa su respuesta…` : ultima ? ultima.gesto : gesto}</p>
        <dl className="lectura-barras">
          {(
            [
              ['Confianza', vivo.confianza, 'confianza'],
              ['Ansiedad', vivo.ansiedad, 'ansiedad'],
              ['Ánimo', vivo.animo, 'animo'],
            ] as const
          ).map(([nombre, v, k]) => (
            <div key={k} className={`barra-${k}`}>
              <dt>{nombre}</dt>
              <dd>
                <span className="lectura-barra" aria-hidden="true">
                  <span style={{ width: `${v}%` }} />
                </span>
                <span className="lectura-nivel">{nivelTexto(v)}</span>
              </dd>
            </div>
          ))}
        </dl>
        <ul className="rasgos">
          {caso.personalidad.rasgos.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        {caso.personalidad.acompanante && (
          <p className="acompana">Viene con {caso.personalidad.acompanante}.</p>
        )}
        {toast && (
          <p className="reaccion" role="status">
            {toast}
          </p>
        )}
      </section>
  );
}
