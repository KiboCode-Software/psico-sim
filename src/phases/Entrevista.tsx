import { useMemo, useState } from 'react';
import { useAjustes } from '@/app/ajustes';
import { useStore } from '@/app/store';
import type { Caso, GrupoEntrevista } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { t } from '@/i18n';
import { Decir, FraseSugerida } from '@/centro/Decir';
import { Dialogo } from '@/centro/Dialogo';
import { esperaRespuesta, PreguntaPaciente } from '@/centro/PreguntaPaciente';
import { conversar } from '@/paciente/conversacion';
import { estaAplazada, puedeRetomar } from '@/paciente/reserva';
import { barajar } from '@/util/barajar';

const GRUPOS: GrupoEntrevista[] = ['motivo', 'historia', 'contexto', 'bienestar'];

export function Entrevista({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const hacerPregunta = useStore((s) => s.hacerPregunta);
  const avanzar = useStore((s) => s.avanzar);
  const realista = useAjustes((s) => s.realista);
  const [grupo, setGrupo] = useState<GrupoEntrevista>('motivo');

  // El orden cambia en cada sesión: así ninguna posición delata qué pregunta conviene.
  const orden = useMemo(() => barajar(caso.entrevista, sesion.sesionId), [caso, sesion.sesionId]);
  const delGrupo = orden.filter((q) => !sesion.preguntasHechas.includes(q.id) && q.grupo === grupo);

  return (
    <section className="card entrevista">
      <header className="fase-cab fase-cab-fila">
        <h2>{t.fases.entrevista}</h2>
        {!realista && (
          <p className="contador">
            {t.entrevista.preguntasHechas}: <strong>{sesion.preguntasHechas.length}</strong> · {t.entrevista.coste}
          </p>
        )}
      </header>

      <Dialogo caso={caso} sesion={sesion} />

      <PreguntaPaciente caso={caso} sesion={sesion} />

      {!esperaRespuesta(caso, sesion) && (
        <Decir caso={caso} sesion={sesion}>
          <div className="grupo-tabs" role="tablist" aria-label="Temas de la entrevista">
            {GRUPOS.map((g) => (
              <button
                key={g}
                type="button"
                role="tab"
                aria-selected={grupo === g}
                className={`grupo-tab ${grupo === g ? 'activa' : ''}`}
                onClick={() => setGrupo(g)}
              >
                {t.entrevista.grupos[g]}
              </button>
            ))}
          </div>
          <div className="frases" role="tabpanel" aria-label={t.entrevista.grupos[grupo]}>
            {delGrupo.length === 0 ? (
              <p className="muted">{t.entrevista.temaCompleto}</p>
            ) : (
              delGrupo.map((q) => {
                const aplazada = estaAplazada(sesion, q.id);
                const lista = puedeRetomar(sesion, q.id);
                return (
                  <FraseSugerida
                    key={q.id}
                    texto={q.texto}
                    aplazada={aplazada}
                    disponible={lista}
                    nota={aplazada ? (lista ? t.entrevista.retomar : t.entrevista.aplazada) : undefined}
                    onDecir={() => conversar(caso, () => hacerPregunta(q.id))}
                  />
                );
              })
            )}
          </div>
        </Decir>
      )}

      <div className="btn-row">
        <button type="button" className="btn primary" onClick={() => avanzar()}>
          {t.entrevista.continuar}
        </button>
      </div>
    </section>
  );
}
