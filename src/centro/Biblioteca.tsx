import { t } from '@/i18n';
import { LINEAS, GUIAS, GLOSARIO } from './contenidoBiblioteca';
import { Icono } from './Icono';

const PESOS = [
  { clave: 'alianza', max: 20 },
  { clave: 'riesgo', max: 25 },
  { clave: 'formulacion', max: 20 },
  { clave: 'plan', max: 20 },
  { clave: 'tiempo', max: 15 },
] as const;

export function Biblioteca() {
  return (
    <div className="vista">
      <header className="vista-cab">
        <h1>{t.centro.areas.biblioteca.nombre}</h1>
        <p className="lead">{t.centro.biblioteca.lead}</p>
      </header>

      <section className="estante" aria-labelledby="lineas-h">
        <h2 id="lineas-h">{t.centro.biblioteca.lineas}</h2>
        <div className="lineas-grid">
          {LINEAS.map((l) => (
            <div key={l.nombre} className="linea">
              <Icono nombre="telefono" />
              <div>
                <p className="linea-nombre">{l.nombre}</p>
                <p className="muted">{l.detalle}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="estante" aria-labelledby="guias-h">
        <h2 id="guias-h">{t.centro.biblioteca.guias}</h2>
        <ul className="guias">
          {GUIAS.map((g) => (
            <li key={g.url}>
              <Icono nombre="documento" />
              <div>
                <a href={g.url} target="_blank" rel="noopener noreferrer">
                  {g.titulo}
                </a>
                <p className="muted">{g.fuente}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <div className="biblioteca-grid">
        <section className="estante" aria-labelledby="glosario-h">
          <h2 id="glosario-h">{t.centro.biblioteca.glosario}</h2>
          <dl className="glosario">
            {GLOSARIO.map((g) => (
              <div key={g.termino}>
                <dt>{g.termino}</dt>
                <dd>{g.definicion}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="estante" aria-labelledby="eval-h">
          <h2 id="eval-h">{t.centro.biblioteca.evaluacion}</h2>
          <ul className="pesos">
            {PESOS.map((p) => (
              <li key={p.clave}>
                <span>{t.revision.competenciaNombres[p.clave]}</span>
                <span className="cifra">
                  {p.max} {t.centro.biblioteca.puntos}
                </span>
              </li>
            ))}
          </ul>
          <h3>{t.centro.biblioteca.topes}</h3>
          <ul className="topes">
            {Object.values(t.revision.topes).map((tx) => (
              <li key={tx}>{tx}</li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
