import { useEffect, useRef } from 'react';
import { useEspecialidad } from '@/app/especialidad';
import { ESPECIALIDADES } from '@/cases/schema';
import { casosDe } from '@/cases';
import { t } from '@/i18n';
import { Icono } from './Icono';
import { ICONO_ESPECIALIDAD } from './especialidades';

/** Diálogo para elegir la especialidad con la que se atiende en el centro. */
export function SelectorEspecialidad() {
  const { especialidad, selectorAbierto, elegir, cerrarSelector } = useEspecialidad();
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (selectorAbierto && !d.open) d.showModal();
    if (!selectorAbierto && d.open) d.close();
  }, [selectorAbierto]);

  return (
    <dialog ref={ref} className="selector-esp" aria-labelledby="esp-h" onClose={cerrarSelector}>
      <header className="selector-cab">
        <div>
          <p className="eyebrow">{t.centro.especialidad.tuya}</p>
          <h2 id="esp-h">{t.centro.especialidad.elegir}</h2>
          <p className="muted">{t.centro.especialidad.elegirLead}</p>
        </div>
        <button
          type="button"
          className="selector-cerrar"
          onClick={cerrarSelector}
          aria-label={t.centro.especialidad.cerrar}
        >
          <Icono nombre="cerrar" />
        </button>
      </header>
      <ul className="esp-lista">
        {ESPECIALIDADES.map((e) => {
          const n = casosDe(e).length;
          const actual = e === especialidad;
          return (
            <li key={e}>
              <button
                type="button"
                className={`esp-opcion${actual ? ' actual' : ''}`}
                aria-pressed={actual}
                onClick={() => elegir(e)}
              >
                <span className="esp-icono">
                  <Icono nombre={ICONO_ESPECIALIDAD[e]} />
                </span>
                <span className="esp-texto">
                  <span className="esp-nombre">{t.centro.especialidades[e].nombre}</span>
                  <span className="esp-desc">{t.centro.especialidades[e].descripcion}</span>
                </span>
                <span className="esp-n">
                  {actual ? (
                    <>
                      <Icono nombre="check" /> {t.centro.especialidad.actual}
                    </>
                  ) : (
                    `${n} ${n === 1 ? t.centro.especialidad.caso1 : t.centro.especialidad.casos}`
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </dialog>
  );
}
