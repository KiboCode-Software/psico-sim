import { motivoCita } from '@/paciente/encuadre';
import type { Caso } from '@/cases/schema';
import { Art } from '@/art/Art';
import { t } from '@/i18n';

export function nivelTexto(d: number): string {
  return t.centro.niveles[String(d) as keyof typeof t.centro.niveles] ?? '';
}

export function Nivel({ valor }: { valor: number }) {
  return (
    <span className="nivel" aria-label={`${t.centro.expediente.nivel}: ${nivelTexto(valor)}`}>
      <span className="nivel-puntos" aria-hidden="true">
        {[1, 2, 3].map((i) => (
          <i key={i} className={i <= valor ? 'on' : undefined} />
        ))}
      </span>
      <span aria-hidden="true">{nivelTexto(valor)}</span>
    </span>
  );
}

interface Props {
  caso: Caso;
  /** Número de la sesión que sigue, si hay un proceso abierto con esta persona. */
  sigue?: number;
  onAbrir: () => void;
  onContinuar?: () => void;
}

export function ExpedienteCard({ caso, sigue, onAbrir, onContinuar }: Props) {
  const { ficha, paciente } = caso;
  return (
    <article className="expediente">
      <span className="exp-pestana">{ficha.numero}</span>
      <div className="exp-foto">
        <Art ruta={caso.avatar} alt={`Retrato de ${paciente.nombre}`} className="exp-retrato" />
      </div>
      <div className="exp-cuerpo">
        <p className="exp-meta">
          <span className="area-etiqueta">{t.centro.areasClinicas[ficha.area]}</span>
          <Nivel valor={ficha.dificultad} />
          <span>
            {ficha.duracionMin} {t.centro.expediente.duracion}
          </span>
        </p>
        <h3 className="exp-titulo">{caso.titulo}</h3>
        <dl className="exp-ficha">
          <dt>{t.centro.expediente.paciente}</dt>
          <dd>
            {paciente.nombre}, {paciente.edad} años
          </dd>
          <dt>{t.centro.expediente.ocupacion}</dt>
          <dd>{paciente.ocupacion}</dd>
          <dt>{t.centro.expediente.ciudad}</dt>
          <dd>{caso.ciudad}</dd>
        </dl>
        <blockquote className="exp-motivo">{motivoCita(caso)}</blockquote>
        <div className="exp-pie">
          {ficha.etiquetas.length > 0 && (
            <ul className="etiquetas">
              {ficha.etiquetas.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          )}
          {sigue && (
            <button type="button" className="btn primary" onClick={onContinuar}>
              {t.proceso.continuar.replace('{n}', String(sigue))}
            </button>
          )}
          <button type="button" className={`btn${sigue ? '' : ' primary'}`} onClick={onAbrir}>
            {sigue ? t.proceso.deNuevo : t.inicio.nueva}
          </button>
        </div>
      </div>
    </article>
  );
}
