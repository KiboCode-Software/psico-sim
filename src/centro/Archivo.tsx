import { useMemo } from 'react';
import { ir } from '@/app/router';
import { casoDe } from '@/cases';
import { numeroDe, porContinuar } from '@/scoring/proceso';
import { useLlamado } from './estadoLlamado';
import { cargarHistorial } from '@/persist/storage';
import { t } from '@/i18n';
import { Icono } from './Icono';

const COMPETENCIAS = [
  { clave: 'alianza', max: 20 },
  { clave: 'riesgo', max: 25 },
  { clave: 'formulacion', max: 20 },
  { clave: 'plan', max: 20 },
  { clave: 'tiempo', max: 15 },
] as const;

export function Archivo() {
  const guardadas = useMemo(() => cargarHistorial(), []);
  const historial = useMemo(() => guardadas.slice().reverse(), [guardadas]);
  const llamar = useLlamado((s) => s.llamar);

  return (
    <div className="vista">
      <header className="vista-cab">
        <h1>{t.centro.areas.archivo.nombre}</h1>
        <p className="lead">{t.centro.archivo.lead}</p>
      </header>

      {historial.length === 0 ? (
        <div className="vacio">
          <Icono nombre="archivo" />
          <p>{t.centro.archivo.vacio}</p>
          <button type="button" className="btn primary" onClick={() => ir('/')}>
            {t.centro.turno.irSala}
          </button>
        </div>
      ) : (
        <ol className="archivo-lista">
          {historial.map((s) => {
            const caso = casoDe(s);
            const sigue = caso && porContinuar(caso, guardadas)?.sesionId === s.sesionId;
            const fecha = new Date(s.fechaFin ?? s.fechaInicio).toLocaleString('es-CO', {
              dateStyle: 'medium',
              timeStyle: 'short',
            });
            return (
              <li key={s.sesionId} className="archivo-item">
                <span className="exp-pestana">{caso?.ficha.numero ?? s.casoId}</span>
                <div className="archivo-cuerpo">
                  <p className="exp-meta">
                    {fecha}
                    {caso && (
                      <span className="area-etiqueta">
                        {t.centro.especialidades[caso.ficha.especialidad].nombre}
                      </span>
                    )}
                  </p>
                  <h2 className="archivo-titulo">{caso?.titulo ?? s.casoId}</h2>
                  {(s.seguimiento || sigue) && (
                    <p className="archivo-proceso">
                      {t.proceso.sesion.replace('{n}', String(numeroDe(s)))}
                      {s.seguimiento && ` · ${t.proceso.llego[s.seguimiento.rumbo]}`}
                      {sigue && (
                        <button type="button" className="enlace" onClick={() => llamar(caso, { previa: s.sesionId })}>
                          {t.proceso.continuar.replace('{n}', String(numeroDe(s) + 1))}
                        </button>
                      )}
                    </p>
                  )}
                  <p className="muted">
                    {caso?.paciente.nombre}
                    {s.nivelElegido &&
                      ` · ${t.revision.nivelElegido}: ${t.riesgo.niveles[s.nivelElegido]}`}
                    {caso && ` · ${t.revision.nivelEsperado}: ${t.riesgo.niveles[caso.riesgo.nivelEsperado]}`}
                  </p>
                  {s.nota && (
                    <ul className="mini-comp">
                      {COMPETENCIAS.map(({ clave, max }) => (
                        <li key={clave}>
                          <span>{t.revision.competenciaNombres[clave]}</span>
                          <span className="mini-barra" aria-hidden="true">
                            <span style={{ width: `${((s.nota?.[clave] ?? 0) / max) * 100}%` }} />
                          </span>
                          <span className="cifra">
                            {s.nota?.[clave]}/{max}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div className="archivo-nota">
                  <span className="archivo-nota-cifra">{s.nota?.total ?? '—'}</span>
                  <span className="muted">/ 100</span>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
}
