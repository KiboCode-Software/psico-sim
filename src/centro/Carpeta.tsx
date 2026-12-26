import type { Caso } from '@/cases/schema';
import { motivoCita } from '@/paciente/encuadre';
import { fotosPaciente } from '@/paciente/fotos';
import type { SesionEstado } from '@/engine/types';
import { t } from '@/i18n';
import { numeroDe } from '@/scoring/proceso';
import { Nivel } from './ExpedienteCard';
import { Modal } from './Dialogos';

/** La carpeta del paciente, abierta en las manos: se lee antes de llamarlo. */
interface Props {
  caso: Caso;
  /** Tu mejor nota con este paciente. */
  mejor?: number;
  /** Última sesión de un proceso que no ha terminado. */
  previa: SesionEstado | null;
  alCerrar: () => void;
  /** Con `previa`, sigue el proceso; sin ella, empieza de cero. */
  alLlamar: (previa?: string) => void;
}

export function Carpeta({ caso, mejor, previa, alCerrar, alLlamar }: Props) {
  const { ficha, paciente } = caso;
  const foto = fotosPaciente(caso).neutral;
  return (
    <Modal titulo={caso.titulo} alCerrar={alCerrar} className="carpeta">
      <p className="carpeta-numero">{ficha.numero}</p>
      <div className="carpeta-datos">
        {foto && (
          <span className={`carpeta-foto${paciente.edad < 13 ? ' nino' : ''}`} aria-hidden="true">
            <img src={foto} alt="" draggable={false} />
          </span>
        )}
        <dl className="ficha-datos">
          <dt>{t.centro.expediente.paciente}</dt>
          <dd>
            {paciente.nombre}, {paciente.edad} años
          </dd>
          <dt>{t.centro.expediente.ocupacion}</dt>
          <dd>{paciente.ocupacion}</dd>
          <dt>{t.centro.expediente.ciudad}</dt>
          <dd>{caso.ciudad}</dd>
          <dt>{t.centro.expediente.nivel}</dt>
          <dd>
            <Nivel valor={ficha.dificultad} /> · {ficha.duracionMin} {t.centro.expediente.duracion}
          </dd>
        </dl>
      </div>
      <blockquote className="carpeta-motivo">{motivoCita(caso)}</blockquote>
      {mejor !== undefined && (
        <p className="carpeta-mejor">
          {t.progreso.mejor.replace('{nombre}', paciente.nombre).replace('{nota}', String(Math.round(mejor)))}
        </p>
      )}
      <div className="btn-row">
        {previa && (
          <button type="button" className="btn primary" onClick={() => alLlamar(previa.sesionId)}>
            {t.proceso.continuar.replace('{n}', String(numeroDe(previa) + 1))}
          </button>
        )}
        <button type="button" className={`btn${previa ? '' : ' primary'}`} onClick={() => alLlamar()}>
          {previa ? t.proceso.deNuevo : t.centro.recepcion.llamar.replace('{nombre}', paciente.nombre)}
        </button>
        <button type="button" className="btn" onClick={alCerrar}>
          {t.centro.recepcion.ahoraNo}
        </button>
      </div>
    </Modal>
  );
}
