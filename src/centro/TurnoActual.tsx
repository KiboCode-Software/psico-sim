import { useState } from 'react';
import { useStore } from '@/app/store';
import { ir } from '@/app/router';
import { casoPorId } from '@/cases';
import { cargarSesionActiva } from '@/persist/storage';
import { Art } from '@/art/Art';
import { t } from '@/i18n';
import { Icono } from './Icono';

/** Tarjeta de turno: paciente en consulta, sesión pendiente o consultorio libre. */
export function TurnoActual() {
  const sesion = useStore((s) => s.sesion);
  const caso = useStore((s) => s.caso);
  const cargarGuardada = useStore((s) => s.cargarGuardada);
  const descartar = useStore((s) => s.descartar);
  const [guardada, setGuardada] = useState(() => cargarSesionActiva());

  const enMemoria = sesion && caso && sesion.fase !== 'inicio';
  const sesionMostrar = enMemoria ? sesion : guardada;
  const casoMostrar = enMemoria ? caso : guardada ? casoPorId(guardada.casoId) : undefined;

  if (!sesionMostrar || !casoMostrar) {
    return (
      <section className="turno libre" aria-labelledby="turno-h">
        <p className="eyebrow">{t.centro.turno.titulo}</p>
        <h2 id="turno-h">{t.centro.turno.libre}</h2>
        <p className="muted">{t.centro.turno.libreTexto}</p>
        <button type="button" className="btn primary" onClick={() => ir('/')}>
          {t.centro.turno.irSala}
          <Icono nombre="flecha" />
        </button>
      </section>
    );
  }

  return (
    <section className="turno ocupado-turno" aria-labelledby="turno-h">
      <p className="eyebrow">{t.centro.turno.titulo}</p>
      <div className="turno-paciente">
        <Art ruta={casoMostrar.avatar} alt="" avatar />
        <div>
          <h2 id="turno-h">
            {enMemoria ? t.centro.turno.enCurso : t.centro.turno.pendiente}
          </h2>
          <p className="turno-nombre">
            {casoMostrar.paciente.nombre} · {casoMostrar.ficha.numero}
          </p>
          <p className="muted">
            {t.inicio.sesionGuardadaEn} <strong>{t.fases[sesionMostrar.fase]}</strong>
          </p>
        </div>
      </div>
      <div className="btn-row">
        {enMemoria ? (
          <button type="button" className="btn primary" onClick={() => ir('/consultorio')}>
            {t.centro.turno.volver}
          </button>
        ) : (
          <>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                if (cargarGuardada()) ir('/consultorio');
              }}
            >
              {t.inicio.continuar}
            </button>
            <button
              type="button"
              className="btn"
              onClick={() => {
                descartar();
                setGuardada(null);
              }}
            >
              {t.inicio.descartar}
            </button>
          </>
        )}
      </div>
    </section>
  );
}
