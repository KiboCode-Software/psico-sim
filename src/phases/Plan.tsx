import { useMemo } from 'react';
import { useStore } from '@/app/store';
import type { Caso } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { costePlan } from '@/engine/engine';
import { RELOJ_MAX } from '@/engine/types';
import { t } from '@/i18n';
import { opcionesCierre, type OpcionCierre } from '@/paciente/cierre';
import { useConversacion } from '@/paciente/conversacion';
import { barajar } from '@/util/barajar';

export function Plan({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  return sesion.planConfirmado ? (
    <Cierre caso={caso} sesion={sesion} />
  ) : (
    <Medidas caso={caso} sesion={sesion} />
  );
}

function Medidas({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const alternarMedida = useStore((s) => s.alternarMedida);
  const confirmarPlan = useStore((s) => s.confirmarPlan);
  const medidas = useMemo(() => barajar(caso.plan.medidas, sesion.sesionId), [caso, sesion.sesionId]);

  const coste = costePlan(caso, sesion.planElegido);
  const restanteTrasPlan = RELOJ_MAX - sesion.reloj - coste;

  return (
    <section className="card">
      <h2>{t.plan.titulo}</h2>
      <p className="muted">{t.plan.intro}</p>

      <div className="medidas-grid">
        {medidas.map((m) => {
          const elegida = sesion.planElegido.includes(m.id);
          return (
            <label key={m.id} className={`medida ${elegida ? 'elegida' : ''}`}>
              <input type="checkbox" checked={elegida} onChange={() => alternarMedida(m.id)} />
              <div className="medida-cuerpo">
                <div className="nombre">{m.nombre}</div>
                <div className="muted">
                  {m.coste === 0 ? t.plan.sinCoste : `${m.coste} ${t.reloj.minutos}`}
                </div>
              </div>
            </label>
          );
        })}
      </div>

      <div className="plan-resumen">
        <div>
          <span className="muted">{t.plan.costeTotal}: </span>
          <strong>
            {coste} {t.reloj.minutos}
          </strong>
        </div>
        <div>
          <span className="muted">{t.plan.tiempoRestante}: </span>
          <strong className={restanteTrasPlan < 0 ? 'excedido' : undefined}>
            {restanteTrasPlan} {t.reloj.minutos}
          </strong>
        </div>
      </div>

      {sesion.nivelElegido && (
        <p className="plan-recordatorio">
          {t.plan.recordatorio.replace('{nivel}', t.riesgo.niveles[sesion.nivelElegido].toLowerCase())}
        </p>
      )}

      <div className="btn-row">
        <button
          type="button"
          className="btn primary"
          disabled={sesion.planElegido.length === 0}
          onClick={() => confirmarPlan()}
        >
          {t.plan.confirmar}
        </button>
      </div>
    </section>
  );
}

/** La despedida: lo último que la persona se lleva de la sesión. */
function Cierre({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const cerrarSesion = useStore((s) => s.cerrarSesion);
  const avanzar = useStore((s) => s.avanzar);
  const pensando = useConversacion((s) => s.pensando);
  const opciones = useMemo(() => barajar(opcionesCierre(caso), `${sesion.sesionId}c`), [caso, sesion.sesionId]);
  const elegida = opciones.find((o) => o.id === sesion.cierre);

  const decir = (o: OpcionCierre) => {
    cerrarSesion(o.id);
    const conv = useConversacion.getState();
    conv.pensar();
    window.setTimeout(() => conv.responder({ texto: o.respuesta, gesto: 'Se prepara para irse.' }), 1100);
  };

  return (
    <section className="card">
      <h2>{t.cierre.titulo}</h2>
      <p className="muted">{t.cierre.intro.replace('{nombre}', caso.paciente.nombre)}</p>
      {elegida ? (
        <div className="dialogo dialogo-corto">
          <div className="linea-voz linea-tu">
            <span className="linea-quien">Tú</span>
            <p>{elegida.texto}</p>
          </div>
          <div className="linea-voz linea-paciente">
            <span className="linea-quien">{caso.paciente.nombre}</span>
            {pensando ? (
              <span className="puntos">
                <i />
                <i />
                <i />
              </span>
            ) : (
              <p>{elegida.respuesta}</p>
            )}
          </div>
        </div>
      ) : (
        <div className="frases">
          {opciones.map((o) => (
            <button key={o.id} type="button" className="frase" onClick={() => decir(o)}>
              <span>{o.texto}</span>
            </button>
          ))}
        </div>
      )}
      <div className="btn-row">
        <button type="button" className="btn primary" disabled={!elegida || pensando} onClick={() => avanzar()}>
          {t.cierre.continuar}
        </button>
      </div>
    </section>
  );
}
