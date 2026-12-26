import { useAjustes } from '@/app/ajustes';
import { useStore } from '@/app/store';
import type { Caso, NivelRiesgo } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { dominiosFaltantes } from '@/engine/engine';
import { t } from '@/i18n';
import { Decir, FraseSugerida } from '@/centro/Decir';
import { Dialogo } from '@/centro/Dialogo';
import { esperaRespuesta, PreguntaPaciente } from '@/centro/PreguntaPaciente';
import { conversar, useConversacion } from '@/paciente/conversacion';

const NIVELES: NivelRiesgo[] = ['bajo', 'medio', 'alto'];

/**
 * La evaluación del riesgo es la misma conversación, más directa. El nivel se clasifica
 * cuando ya se preguntó lo mínimo para poder hacerlo.
 */
export function Riesgo({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const hacerPreguntaRiesgo = useStore((s) => s.hacerPreguntaRiesgo);
  const elegirNivel = useStore((s) => s.elegirNivel);
  const avanzar = useStore((s) => s.avanzar);
  const realista = useAjustes((s) => s.realista);
  const pensando = useConversacion((s) => s.pensando);

  const faltan = dominiosFaltantes(sesion, caso);
  const pendientes = caso.riesgo.preguntas.filter((q) => !sesion.riesgoRespuestas[q.id]);
  const motivoFalta =
    faltan.length > 0
      ? realista
        ? t.riesgo.faltaInformacion
        : t.riesgo.faltaPreguntar.replace('{dominios}', faltan.map((d) => t.riesgo.dominios[d]).join(', '))
      : sesion.nivelElegido === null
        ? t.riesgo.faltaNivel
        : null;

  return (
    <section className="card entrevista">
      <header className="fase-cab">
        <h2>{t.riesgo.titulo}</h2>
        <p className="muted">{t.riesgo.intro}</p>
      </header>

      <Dialogo caso={caso} sesion={sesion} />

      <PreguntaPaciente caso={caso} sesion={sesion} />

      {!esperaRespuesta(caso, sesion) && (
        <Decir caso={caso} sesion={sesion}>
          <div className="frases" role="group" aria-label={t.riesgo.titulo}>
            {pendientes.length === 0 ? (
              <p className="muted">{t.riesgo.completo}</p>
            ) : (
              pendientes.map((q) => (
                <FraseSugerida
                  key={q.id}
                  texto={q.texto}
                  onDecir={() => conversar(caso, () => hacerPreguntaRiesgo(q.id))}
                />
              ))
            )}
          </div>
        </Decir>
      )}

      {faltan.length === 0 && (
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
      )}

      <div className="btn-row riesgo-pie">
        {motivoFalta && (
          <p className="riesgo-falta" role="status">
            {motivoFalta}
          </p>
        )}
        <button type="button" className="btn primary" onClick={() => avanzar()} disabled={motivoFalta !== null || pensando}>
          {t.riesgo.continuar}
        </button>
      </div>
    </section>
  );
}
