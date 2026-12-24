import type { Caso } from '@/cases/schema';
import { motivoCita } from '@/paciente/encuadre';
import { fotosPaciente } from '@/paciente/fotos';
import { t } from '@/i18n';
import { Nivel } from './ExpedienteCard';
import { Modal } from './Dialogos';

/** La carpeta del paciente, abierta en las manos: se lee antes de llamarlo. */
export function Carpeta({ caso, mejor, alCerrar, alLlamar }: { caso: Caso; /** Tu mejor nota con este paciente. */ mejor?: number; alCerrar: () => void; alLlamar: () => void }) {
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
        <button type="button" className="btn primary" onClick={alLlamar}>
          {t.centro.recepcion.llamar.replace('{nombre}', paciente.nombre)}
        </button>
        <button type="button" className="btn" onClick={alCerrar}>
          {t.centro.recepcion.ahoraNo}
        </button>
      </div>
    </Modal>
  );
}
