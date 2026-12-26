import { useMemo } from 'react';
import { casoDe, casoPorId } from '@/cases';
import type { Caso } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { cargarHistorial } from '@/persist/storage';
import { desenlaceDe, efectoDe, numeroDe, SESIONES, type Razon } from '@/scoring/proceso';
import { t } from '@/i18n';

/** Qué le pasó a la persona entre sesiones, y qué decisión tuvo que ver con eso. */
export function Evolucion({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const nombre = caso.paciente.nombre;
  const terminado = numeroDe(sesion) === SESIONES;
  const pasos = useMemo(() => {
    const historial = cargarHistorial();
    const previas = (sesion.seguimiento?.previas ?? []).flatMap((id) => historial.find((s) => s.sesionId === id) ?? []);
    return [...previas, sesion].map((s) => {
      const c = casoDe(s) ?? caso;
      return { s, caso: c, efecto: efectoDe(s, c) };
    });
  }, [sesion, caso]);
  const fin = terminado ? desenlaceDe(sesion, caso) : null;

  return (
    <div className="evolucion">
      {fin && (
        <div className={`desenlace desenlace-${fin}`}>
          <h3>{t.proceso.desenlace[fin]}</h3>
          <p>
            <strong>{t.proceso.seisMeses}</strong> {casoPorId(caso.id)?.evolucion?.final[fin]}
          </p>
        </div>
      )}
      {!terminado && <p className="muted">{t.proceso.enCurso.replace('{nombre}', nombre)}</p>}
      <ol className="evolucion-pasos">
        {pasos.map(({ s, caso: c, efecto }) => {
          const n = numeroDe(s);
          const actual = s === sesion;
          return (
            <li key={s.sesionId}>
              <h3>
                {t.proceso.sesion.replace('{n}', String(n))}
                <span className={`chip rumbo-${s.seguimiento?.rumbo ?? 'inicio'}`}>
                  {s.seguimiento ? t.proceso.llego[s.seguimiento.rumbo] : t.proceso.primera}
                </span>
              </h3>
              <p className="muted">
                {t.revision.nivelEsperado}: {t.riesgo.niveles[c.riesgo.nivelEsperado].toLowerCase()} · {t.revision.notaTotal}: {s.nota?.total ?? '—'}
              </p>
              {actual && !terminado ? <p>{t.proceso.pendiente}</p> : <Razones razones={efecto.razones} />}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Razones({ razones }: { razones: Razon[] }) {
  const mal = razones.filter((r) => r.puntos < 0).slice(0, 4);
  const bien = razones.filter((r) => r.puntos > 0).reverse();
  return (
    <ul className="momentos">
      {[...mal, ...bien].map((r) => (
        <li key={r.texto} className={`momento momento-${r.puntos > 0 ? 'bien' : 'mal'}`}>
          <span className="chip">{r.puntos > 0 ? t.proceso.ayudo : t.proceso.noAyudo}</span>
          <p className="momento-titulo">{r.texto}</p>
          {r.detalle && <p className="momento-detalle">{r.detalle}</p>}
        </li>
      ))}
    </ul>
  );
}
