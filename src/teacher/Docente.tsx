import { useState } from 'react';
import { cargarHistorial, limpiarTodo } from '@/persist/storage';
import { descargarCsv } from './csv';
import { casoDe } from '@/cases';
import { numeroDe } from '@/scoring/proceso';
import { t } from '@/i18n';

export function Docente({ volver }: { volver: () => void }) {
  const [sesiones, setSesiones] = useState(() => cargarHistorial());

  const fmtFecha = (iso: string | null) =>
    iso
      ? new Date(iso).toLocaleString('es-CO', {
          dateStyle: 'short',
          timeStyle: 'short',
        })
      : '—';

  return (
    <div className="vista">
      <header className="vista-cab">
        <h1>{t.docente.titulo}</h1>
        <p className="lead">{t.docente.intro}</p>
      </header>

      <section className="panel">
        {sesiones.length === 0 ? (
          <p className="muted">{t.docente.vacio}</p>
        ) : (
          <div className="tabla-scroll">
            <table className="tabla-docente">
              <thead>
                <tr>
                  <th scope="col">{t.docente.sesion}</th>
                  <th scope="col">{t.docente.caso}</th>
                  <th scope="col">{t.docente.fecha}</th>
                  <th scope="col">{t.docente.total}</th>
                  <th scope="col">{t.docente.nivelElegido}</th>
                  <th scope="col">{t.docente.nivelEsperado}</th>
                </tr>
              </thead>
              <tbody>
                {sesiones.map((s) => {
                  const caso = casoDe(s);
                  return (
                    <tr key={s.sesionId}>
                      <td title={s.sesionId}>{s.sesionId.slice(0, 8)}…</td>
                      <td>
                        {caso?.titulo ?? s.casoId}
                        {s.seguimiento && ` · ${t.proceso.sesion.replace('{n}', String(numeroDe(s)))}`}
                      </td>
                      <td>{fmtFecha(s.fechaFin ?? s.fechaInicio)}</td>
                      <td>
                        <strong>{s.nota?.total ?? '—'}</strong>
                      </td>
                      <td>{s.nivelElegido ? t.riesgo.niveles[s.nivelElegido] : '—'}</td>
                      <td>
                        {caso ? t.riesgo.niveles[caso.riesgo.nivelEsperado] : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="btn-row">
          <button
            className="btn primary"
            disabled={sesiones.length === 0}
            onClick={() => descargarCsv(sesiones)}
          >
            {t.docente.exportar}
          </button>
          <button className="btn" onClick={volver}>
            {t.docente.volver}
          </button>
          {sesiones.length > 0 && (
            <button
              className="btn"
              onClick={() => {
                if (
                  window.confirm(
                    '¿Borrar todo el historial guardado en este navegador? También se reinician el nivel, las metas y los reconocimientos.',
                  )
                ) {
                  limpiarTodo();
                  setSesiones([]);
                }
              }}
            >
              {t.docente.limpiar}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
