import { useStore } from '@/app/store';
import type { Caso } from '@/cases/schema';
import type { SesionEstado, FormulacionEstudiante } from '@/engine/types';
import { t } from '@/i18n';

const CAMPOS: Array<keyof FormulacionEstudiante> = [
  'problema',
  'predisponentes',
  'precipitantes',
  'mantenedores',
  'protectores',
];

export function Formulacion({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const actualizar = useStore((s) => s.actualizarFormulacion);
  const avanzar = useStore((s) => s.avanzar);

  return (
    <section className="card">
      <h2>{t.formulacion.titulo}</h2>
      <p className="muted">
        {t.formulacion.momento.replace('{nombre}', caso.paciente.nombre)} {t.formulacion.intro}
      </p>

      {CAMPOS.map((campo) => (
        <div className="campo" key={campo}>
          <label htmlFor={`form-${campo}`}>{t.formulacion[campo]}</label>
          <div className="ayuda" id={`ayuda-${campo}`}>
            {t.formulacion.ayuda[campo]}
          </div>
          <textarea
            id={`form-${campo}`}
            aria-describedby={`ayuda-${campo}`}
            value={sesion.formulacion[campo]}
            onChange={(e) => actualizar(campo, e.target.value)}
          />
        </div>
      ))}

      <div className="btn-row">
        <button className="btn primary" onClick={() => avanzar()}>
          {t.formulacion.continuar}
        </button>
      </div>
    </section>
  );
}
