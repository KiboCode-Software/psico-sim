import { useState } from 'react';
import { useStore } from '@/app/store';
import type { Caso, NivelRiesgo } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { riesgoEvaluado } from '@/engine/engine';
import { t } from '@/i18n';
import { useConversacion, useRespuestas } from '@/paciente/conversacion';
import { hablante } from '@/paciente/encuadre';
import { PreguntaPaciente } from '@/centro/PreguntaPaciente';

const NIVELES: NivelRiesgo[] = ['bajo', 'medio', 'alto'];

export function Riesgo({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const hacerPreguntaRiesgo = useStore((s) => s.hacerPreguntaRiesgo);
  const elegirNivel = useStore((s) => s.elegirNivel);
  const avanzar = useStore((s) => s.avanzar);
  const [aviso, setAviso] = useState<string | null>(null);
  const pensando = useConversacion((s) => s.pensando);
  const { pendientes, preguntar, gestoDe } = useRespuestas(caso, sesion);
  // Si el paciente te hizo una pregunta, primero hay que responderle.
  const esperaRespuesta = !!caso.preguntaPaciente && !!sesion.preguntaPacienteMostrada && !sesion.respuestaPaciente;

  const dominiosOk = riesgoEvaluado(sesion, caso);
  const nivelOk = sesion.nivelElegido !== null;
  const puedeContinuar = dominiosOk && nivelOk;

  // Pista persistente de lo que falta (se mantiene el estado `aviso` por si se
  // quiere reforzar tras un intento, pero el motivo se muestra siempre).
  const motivoFalta = !dominiosOk
    ? t.riesgo.faltaDominios
    : !nivelOk
      ? t.riesgo.faltaNivel
      : null;

  const intentarAvanzar = () => {
    const r = avanzar();
    if (!r.ok) {
      if (r.motivo === 'riesgo_incompleto') setAviso(t.riesgo.faltaDominios);
      else if (r.motivo === 'nivel_sin_elegir') setAviso(t.riesgo.faltaNivel);
    } else {
      setAviso(null);
    }
  };

  return (
    <section className="card">
      <h2>{t.riesgo.titulo}</h2>
      <p className="muted">{t.riesgo.intro}</p>

        <PreguntaPaciente caso={caso} sesion={sesion} />
        {!esperaRespuesta && (
        <>
      <div className="preguntas-lista">
        {caso.riesgo.preguntas.map((q) => {
          const hecha = sesion.riesgoRespuestas[q.id];
          return (
            <div key={q.id} className={`pregunta ${hecha ? 'hecha' : ''}`}>
              <div className="texto">{q.texto}</div>
              {hecha ? (
                <div className="respuesta">
                  <span className="chip">{t.riesgo.hecha}</span>
                  {pendientes[q.id] ? (
                    <div className="respuesta-riesgo" aria-label="El paciente está pensando">
                      <span className="puntos"><i /><i /><i /></span>
                    </div>
                  ) : (
                    <div className="respuesta-riesgo">
                      <span className="gesto">{gestoDe(q.id)}</span>«{hablante(caso, q.respuesta).texto}»
                    </div>
                  )}
                </div>
              ) : (
                <button
                  className="btn primary"
                  disabled={pensando}
                  onClick={() => preguntar(q.id, q.respuesta, () => hacerPreguntaRiesgo(q.id))}
                >
                  {t.riesgo.preguntar}
                </button>
              )}
            </div>
          );
        })}
      </div>

        </>
        )}
      <fieldset className="riesgo-niveles">
        <legend>{t.riesgo.nivel}</legend>
        <div>
          {NIVELES.map((n) => (
            <label key={n} className={`medida${sesion.nivelElegido === n ? ' elegida' : ''}`}>
              <input
                type="radio"
                name="nivel"
                value={n}
                checked={sesion.nivelElegido === n}
                onChange={() => elegirNivel(n)}
              />
              <div>
                <div className="nombre">{t.riesgo.niveles[n]}</div>
                <div className="muted">{t.riesgo.nivelesDesc[n]}</div>
              </div>
            </label>
          ))}
        </div>
      </fieldset>

      {(aviso || motivoFalta) && (
        <p role="alert" className="aviso-alerta">
          {aviso ?? motivoFalta}
        </p>
      )}

      <div className="btn-row">
        <button
          className="btn primary"
          onClick={intentarAvanzar}
          disabled={!puedeContinuar}
        >
          {t.riesgo.continuar}
        </button>
      </div>
    </section>
  );
}
