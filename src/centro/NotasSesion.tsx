import type { Caso } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { t } from '@/i18n';

interface Nota {
  id: string;
  tipo: string;
  texto: string;
  riesgo: boolean;
}

/** Lo que el paciente ha dicho, en el orden en que queda anotado. */
export function notasDe(caso: Caso, sesion: SesionEstado): Nota[] {
  const notas: Nota[] = [];
  for (const id of sesion.preguntasHechas) {
    const q = caso.entrevista.find((p) => p.id === id);
    if (q) notas.push({ id, tipo: t.entrevista.grupos[q.grupo], texto: q.respuesta, riesgo: false });
  }
  for (const q of caso.riesgo.preguntas) {
    if (sesion.riesgoRespuestas[q.id]) {
      notas.push({
        id: q.id,
        tipo: `${t.centro.consulta.riesgo} · ${t.centro.dominios[q.dominio]}`,
        texto: q.respuesta,
        riesgo: true,
      });
    }
  }

  for (const id of sesion.espontaneos ?? []) {
    const e = caso.espontaneos.find((x) => x.id === id);
    if (e) notas.push({ id: `esp-${id}`, tipo: 'Por iniciativa propia', texto: e.texto, riesgo: e.cuando === 'riesgo' });
  }
  const pp = caso.preguntaPaciente;
  if (pp && sesion.preguntaPacienteMostrada) {
    const o = pp.opciones.find((x) => x.id === sesion.respuestaPaciente);
    notas.push({
      id: 'pp',
      tipo: 'Te preguntó',
      texto: `«${pp.texto}» ${o ? `— Respondiste: ${o.texto}` : '— Sin responder todavía.'}`,
      riesgo: false,
    });
  }

  return notas;
}

/** Libreta del terapeuta: se llena sola con lo que el paciente responde. */
export function NotasSesion({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const notas = notasDe(caso, sesion);
  return (
    <section className="libreta" aria-labelledby="notas-h">
      <header className="libreta-cab">
        <h2 id="notas-h" className="lateral-titulo">
          {t.centro.consulta.notas}
        </h2>
        <span className="libreta-cuenta">
          {notas.length} {t.centro.consulta.registros}
        </span>
      </header>
      {notas.length === 0 ? (
        <p className="libreta-vacia">{t.centro.consulta.notasVacio}</p>
      ) : (
        <ol className="libreta-lista">
          {notas.map((n) => (
            <li key={n.id} className={n.riesgo ? 'nota nota-riesgo' : 'nota'}>
              <span className="nota-tipo">{n.tipo}</span>
              <span className="nota-texto">{n.texto}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
