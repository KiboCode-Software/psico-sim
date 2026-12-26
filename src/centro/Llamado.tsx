import { useStore } from '@/app/store';
import { ir } from '@/app/router';
import { casoPorId } from '@/cases';
import { t } from '@/i18n';
import { cargarSesionActiva } from '@/persist/storage';
import { Modal } from './Dialogos';
import { useLlamado } from './estadoLlamado';

/** Pantalla de turno a pantalla completa mientras se llama al paciente. */
export function Llamado({ enRecepcion }: { enRecepcion: boolean }) {
  const { caso, enEspera, previa, llamar, cancelar } = useLlamado();
  if (enEspera) {
    const abierta = casoPorId(cargarSesionActiva()?.casoId ?? '');
    const retomar = () => {
      cancelar();
      if (useStore.getState().cargarGuardada()) ir('/consultorio');
    };
    return (
      <Modal titulo={t.centro.sesionAbierta.titulo} alCerrar={cancelar}>
        <p>
          {t.centro.sesionAbierta.texto
            .replace('{abierta}', abierta?.paciente.nombre ?? '')
            .replace('{nuevo}', enEspera.paciente.nombre)}
        </p>
        <div className="btn-row">
          <button type="button" className="btn primary" onClick={retomar}>
            {t.centro.sesionAbierta.retomar}
          </button>
          <button type="button" className="btn" onClick={() => llamar(enEspera, { descartarActual: true, previa })}>
            {t.centro.sesionAbierta.descartar}
          </button>
          <button type="button" className="btn" onClick={cancelar}>
            {t.centro.sesionAbierta.cancelar}
          </button>
        </div>
      </Modal>
    );
  }
  // En la recepción el turno aparece en la pantalla de la pared.
  if (!caso || enRecepcion) return null;
  return (
    <div className="llamado" role="status" aria-live="assertive">
      <div className="llamado-pantalla">
        <span className="llamado-etiqueta">Turno</span>
        <strong className="llamado-numero">{caso.ficha.numero}</strong>
        <p className="llamado-texto">
          {caso.paciente.nombre}, por favor pase al <b>Consultorio 1</b>
        </p>
      </div>
    </div>
  );
}
