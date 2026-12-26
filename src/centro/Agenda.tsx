import { useMemo, useState } from 'react';
import { useStore } from '@/app/store';
import { useEspecialidad } from '@/app/especialidad';
import type { Caso } from '@/cases/schema';
import { casoPorId } from '@/cases';
import { cargarHistorial, cargarSesionActiva } from '@/persist/storage';
import { numeroDe, porContinuar } from '@/scoring/proceso';
import { t } from '@/i18n';
import { Modal } from './Dialogos';

interface Props {
  pacientes: Caso[];
  alCerrar: () => void;
  alElegir: (c: Caso) => void;
  alRetomar: () => void;
  alVerTodos: () => void;
  alVerLibreta: () => void;
}

/** La agenda del mostrador: citas de hoy a un lado, tu práctica al otro. */
export function Agenda({ pacientes, alCerrar, alElegir, alRetomar, alVerTodos, alVerLibreta }: Props) {
  const { especialidad, abrirSelector } = useEspecialidad();
  const descartar = useStore((s) => s.descartar);
  const [abierta, setAbierta] = useState(() => cargarSesionActiva());
  const casoAbierto = abierta ? casoPorId(abierta.casoId) : undefined;
  const historial = useMemo(() => cargarHistorial(), []);
  const atendidos = new Set(historial.map((s) => s.casoId));
  const conNota = historial.filter((s) => s.nota);
  const promedio = conNota.length
    ? Math.round(conNota.reduce((acc, s) => acc + (s.nota?.total ?? 0), 0) / conNota.length)
    : null;
  const ultima = casoPorId(historial[historial.length - 1]?.casoId ?? '');
  const fecha = new Date().toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });

  return (
    <Modal titulo={t.centro.recepcion.agenda} alCerrar={alCerrar} className="agenda">
      <div className="agenda-hojas">
        <section aria-labelledby="citas-h">
          <h3 id="citas-h" className="agenda-fecha">
            {fecha}
          </h3>
          <p className="agenda-servicio">
            {t.centro.especialidades[especialidad].nombre}{' '}
            <button type="button" className="enlace" onClick={abrirSelector}>
              {t.centro.especialidad.cambiar}
            </button>
          </p>
          <ol className="agenda-citas">
            {pacientes.map((c) => {
              const previa = porContinuar(c, historial);
              return (
                <li key={c.id}>
                  <button type="button" onClick={() => alElegir(c)}>
                    <strong>
                      {c.paciente.nombre}, {c.paciente.edad}
                    </strong>
                    <span>{c.titulo}</span>
                    {previa ? (
                      <em>{t.proceso.control.replace('{n}', String(numeroDe(previa) + 1))}</em>
                    ) : (
                      atendidos.has(c.id) && <em>{t.centro.recepcion.yaAtendido}</em>
                    )}
                  </button>
                </li>
              );
            })}
          </ol>
          <button type="button" className="enlace" onClick={alVerTodos}>
            {t.centro.recepcion.verTodos}
          </button>
        </section>

        <section aria-labelledby="practica-h">
          <h3 id="practica-h">{t.centro.recepcion.tuPractica}</h3>
          <dl className="agenda-cifras">
            <dt>{t.centro.recepcion.atendidos}</dt>
            <dd>{historial.length}</dd>
            <dt>{t.centro.recepcion.promedio}</dt>
            <dd>{promedio ?? '—'}</dd>
            <dt>{t.centro.recepcion.ultima}</dt>
            <dd>{ultima?.paciente.nombre ?? '—'}</dd>
          </dl>
          <button type="button" className="enlace" onClick={alVerLibreta}>
            {t.progreso.abrir}
          </button>
          {abierta && casoAbierto && (
            <div className="agenda-pendiente">
              <h3>{t.centro.turno.pendiente}</h3>
              <p>
                {casoAbierto.paciente.nombre} · {t.fases[abierta.fase]}
              </p>
              <div className="btn-row">
                <button type="button" className="btn primary" onClick={alRetomar}>
                  {t.inicio.continuar}
                </button>
                <button
                  type="button"
                  className="btn"
                  onClick={() => {
                    descartar();
                    setAbierta(null);
                  }}
                >
                  {t.inicio.descartar}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
      <div className="btn-row">
        <button type="button" className="btn" onClick={alCerrar}>
          {t.centro.recepcion.cerrarAgenda}
        </button>
      </div>
    </Modal>
  );
}
