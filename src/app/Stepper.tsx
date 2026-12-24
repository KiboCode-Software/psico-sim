import { t } from '@/i18n';
import { FASES_CLINICAS, type Fase } from '@/engine/types';

/** Recorrido de la sesión. El orden es clínico, por eso las fases van numeradas. */
export function Stepper({ fase }: { fase: Fase }) {
  const idxActual = FASES_CLINICAS.indexOf(fase);
  return (
    <nav className="ruta" aria-label={t.centro.consulta.hojaRuta}>
      <ol>
        {FASES_CLINICAS.map((f, i) => {
          const estado = i < idxActual ? 'hecha' : i === idxActual ? 'activa' : '';
          return (
            <li
              key={f}
              className={`paso ${estado}`}
              aria-current={i === idxActual ? 'step' : undefined}
              title={t.fases[f]}
            >
              <span className="paso-n" aria-hidden="true">
                {i < idxActual ? '✓' : i + 1}
              </span>
              <span className="paso-nombre">{t.fases[f]}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
