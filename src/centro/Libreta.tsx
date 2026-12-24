import type { Caso } from '@/cases/schema';
import { META_SEMANAL, NIVELES, SESIONES_PARA_DESCANSAR, sugerirCaso, type Avance, type MetaId, type Progreso, type ReconocimientoId } from '@/progreso/progreso';
import { useProgreso } from '@/progreso/estado';
import { t } from '@/i18n';
import { Icono, type IconoNombre } from './Icono';
import { Modal } from './Dialogos';

const P = t.progreso;

export const SELLOS: Record<ReconocimientoId, IconoNombre> = {
  primera: 'consultorio',
  encuadre: 'documento',
  riesgo: 'alerta',
  escucha: 'hoja',
  cuidado: 'panuelo',
  cierre: 'check',
  mejora: 'sol',
  mapa: 'cerebro',
  red: 'comunidad',
  bitacora: 'biblioteca',
  sala: 'sala',
  puertas: 'recepcion',
};

export const textoMeta = (m: Avance<MetaId>): string =>
  m.id === 'ritmo' && m.meta === 1 ? P.ritmoUna : P.metas[m.id].replace('{meta}', String(m.meta));

export function Barra({ valor }: { valor: number }) {
  return (
    <span className="lib-barra" aria-hidden="true">
      <span style={{ width: `${Math.round(valor * 100)}%` }} />
    </span>
  );
}

/** Carnet de practicante, colgado con su cinta: tu nivel y las metas, siempre a la vista. */
export function Carnet({ progreso, alAbrir }: { progreso: Progreso; alAbrir: () => void }) {
  const nivel = P.niveles[NIVELES[progreso.nivel].id].nombre;
  const metas = P.metasCarnet
    .replace('{n}', String(progreso.metas.filter((m) => m.lista).length))
    .replace('{total}', String(progreso.metas.length));
  return (
    <button type="button" className="rec-carnet" onClick={alAbrir} aria-label={`${P.carnet}: ${nivel}. ${metas}`}>
      <span className="carnet-tarjeta">
        <span className="carnet-cab">
          <Icono nombre="hoja" />
          {P.carnet}
        </span>
        <strong>{nivel}</strong>
        <Barra valor={progreso.avance} />
        <span className="carnet-metas">{metas}</span>
      </span>
    </button>
  );
}

interface LibretaProps {
  progreso: Progreso;
  pacientes: Caso[];
  alElegir: (c: Caso) => void;
  alCerrar: () => void;
}

/** La libreta del practicante: a un lado el nivel, al otro las metas, y abajo los sellos. */
export function Libreta({ progreso, pacientes, alElegir, alCerrar }: LibretaProps) {
  const { ritmo, cambiarRitmo } = useProgreso();
  const { nivel, requisitos, metas, reconocimientos, semanas, sesionesHoy, mejores } = progreso;
  const actual = P.niveles[NIVELES[nivel].id];
  const siguiente = NIVELES[nivel + 1];
  const cansado = sesionesHoy >= SESIONES_PARA_DESCANSAR;
  const sugerido = cansado ? undefined : sugerirCaso(pacientes, mejores);
  const ganados = reconocimientos.filter((r) => r.lista).length;

  return (
    <Modal titulo={P.libreta} alCerrar={alCerrar} className="agenda libreta-practica">
      <div className="agenda-hojas">
        <section aria-labelledby="lib-nivel">
          <h3 id="lib-nivel">
            <small>{P.nivel}</small> {actual.nombre}
          </h3>
          <p>{actual.texto}</p>
          <ol className="lib-escalera" aria-hidden="true">
            {NIVELES.map((n, i) => (
              <li key={n.id} className={i <= nivel ? 'hecho' : ''} />
            ))}
          </ol>
          {siguiente ? (
            <>
              <h4>{P.falta.replace('{nivel}', P.niveles[siguiente.id].nombre)}</h4>
              <ul className="lib-requisitos">
                {requisitos.map((r) => (
                  <li key={r.id} className={r.lista ? 'lista' : ''}>
                    <span>{P.requisitos[r.id]}</span>
                    <span className="cifra">
                      {r.valor} {P.de} {r.meta}
                    </span>
                    <Barra valor={r.valor / r.meta} />
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p>{P.cumbre}</p>
          )}
          {cansado && <p className="lib-descanso">{P.descansar}</p>}
          {sugerido && (
            <div className="lib-sugerencia">
              <h4>{P.sugerencia}</h4>
              <button type="button" className="btn primary" onClick={() => alElegir(sugerido)}>
                {(mejores.has(sugerido.id) ? P.sugerirRepetir : P.sugerirNuevo).replace('{nombre}', sugerido.paciente.nombre)}
              </button>
            </div>
          )}
        </section>

        <section aria-labelledby="lib-metas">
          <h3 id="lib-metas">{P.metasTitulo}</h3>
          <ul className="lib-metas">
            {metas.map((m) => (
              <li key={m.id} className={m.lista ? 'lista' : ''}>
                <span className="lib-casilla" aria-hidden="true">
                  {m.lista && <Icono nombre="check" />}
                </span>
                <span>{textoMeta(m)}</span>
                <span className="cifra">
                  {m.lista ? P.metaLista : `${m.valor} ${P.de} ${m.meta}`}
                </span>
              </li>
            ))}
          </ul>
          <div className="lib-ritmo" role="group" aria-label={P.ritmo}>
            <span>{P.ritmo}</span>
            <button type="button" disabled={ritmo <= META_SEMANAL.min} onClick={() => cambiarRitmo(ritmo - 1)} aria-label={P.menos}>
              −
            </button>
            <strong aria-live="polite">{ritmo}</strong>
            <button type="button" disabled={ritmo >= META_SEMANAL.max} onClick={() => cambiarRitmo(ritmo + 1)} aria-label={P.mas}>
              +
            </button>
          </div>
          <p className="muted">
            {P.ritmoNota}
            {semanas > 0 && ` ${(semanas === 1 ? P.semanas1 : P.semanas).replace('{n}', String(semanas))}.`}
          </p>
        </section>
      </div>

      <section aria-labelledby="lib-sellos" className="lib-reconocimientos">
        <h3 id="lib-sellos">
          {P.reconocimientosTitulo}{' '}
          <small>
            {P.reconocimientosCuenta.replace('{n}', String(ganados)).replace('{total}', String(reconocimientos.length))}
          </small>
        </h3>
        <ul>
          {reconocimientos.map((r) => (
            <li key={r.id} className={r.lista ? 'ganado' : ''}>
              <span className="sello" aria-hidden="true">
                <Icono nombre={SELLOS[r.id]} />
              </span>
              <span>
                <strong>{P.reconocimientos[r.id].nombre}</strong>
                <span className="lib-como">{P.reconocimientos[r.id].texto}</span>
                {!r.lista && r.meta > 1 && (
                  <span className="cifra">
                    {r.valor} {P.de} {r.meta}
                  </span>
                )}
                {r.lista && <span className="visually-hidden">{P.metaLista}</span>}
              </span>
            </li>
          ))}
        </ul>
        <p className="lib-aviso">{P.aviso}</p>
        <div className="btn-row">
          <button type="button" className="btn" onClick={alCerrar}>
            {P.cerrar}
          </button>
        </div>
      </section>
    </Modal>
  );
}

/** Al cerrar una sesión: lo que cambió con ella, en una hoja con sus sellos. */
export function Logros() {
  const { novedades, olvidar } = useProgreso();
  if (!novedades) return null;
  const { nivel, metas, reconocimientos, descansar } = novedades;
  const algo = nivel !== null || metas.length > 0 || reconocimientos.length > 0;
  const alcanzado = nivel === null ? null : P.niveles[NIVELES[nivel].id];
  return (
    <Modal titulo={algo ? P.logroTitulo : P.descansoTitulo} alCerrar={olvidar} className="carpeta logros">
      {alcanzado && (
        <div className="logro-nivel">
          <small>{P.logroNivel}</small>
          <strong>{alcanzado.nombre}</strong>
          <p>{alcanzado.texto}</p>
        </div>
      )}
      {(reconocimientos.length > 0 || metas.length > 0) && (
        <ul className="logro-lista">
          {reconocimientos.map((id, i) => (
            <li key={id} className="ganado" style={{ animationDelay: `${0.35 + i * 0.18}s` }}>
              <span className="sello" aria-hidden="true">
                <Icono nombre={SELLOS[id]} />
              </span>
              <span>
                <small>{P.logroReconocimiento}</small>
                <strong>{P.reconocimientos[id].nombre}</strong>
              </span>
            </li>
          ))}
          {metas.map((m, i) => (
            <li key={`meta-${m.id}`} style={{ animationDelay: `${0.35 + (reconocimientos.length + i) * 0.18}s` }}>
              <span className="sello sello-meta" aria-hidden="true">
                <Icono nombre="check" />
              </span>
              <span>
                <small>{P.logroMeta}</small>
                <strong>{textoMeta(m)}</strong>
              </span>
            </li>
          ))}
        </ul>
      )}
      {descansar && <p className="lib-descanso">{P.descansar}</p>}
      {alcanzado && <p className="lib-aviso">{P.aviso}</p>}
      <div className="btn-row">
        <button type="button" className="btn primary" onClick={olvidar}>
          {P.seguir}
        </button>
      </div>
    </Modal>
  );
}
