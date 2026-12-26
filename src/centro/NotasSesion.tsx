import { useAjustes } from '@/app/ajustes';
import type { Caso } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { t } from '@/i18n';
import { loContado } from '@/paciente/capas';

interface Nota {
  id: string;
  tipo: string;
  texto: string;
  riesgo: boolean;
}

/**
 * Lo que la persona ha contado, en el orden en que ocurrió. Si contestó corto, la nota
 * también es corta: solo queda lo que de verdad se escuchó.
 */
export function notasDe(caso: Caso, sesion: SesionEstado): Nota[] {
  const notas: Nota[] = [];
  const pregunta = (id: string) => {
    const q = caso.entrevista.find((p) => p.id === id);
    if (q) notas.push({ id, tipo: t.entrevista.grupos[q.grupo], texto: loContado(sesion, q), riesgo: false });
  };
  const riesgo = (id: string) => {
    const q = caso.riesgo.preguntas.find((p) => p.id === id);
    if (q)
      notas.push({
        id,
        tipo: `${t.centro.consulta.riesgo} · ${t.centro.dominios[q.dominio]}`,
        texto: q.respuesta,
        riesgo: true,
      });
  };
  for (const ev of sesion.eventos) {
    if (ev.tipo === 'pregunta') pregunta(ev.id);
    else if (ev.tipo === 'riesgo') riesgo(ev.id);
    else if (ev.tipo === 'tema') notas.push({ id: `tema-${ev.id}`, tipo: 'También contó', texto: ev.dicho ?? '', riesgo: false });
    else if (ev.tipo === 'espontaneo') {
      const e = caso.espontaneos.find((x) => x.id === ev.id);
      const mas = (sesion.profundidad?.[`esp:${ev.id}`] ?? 1) >= 2 && e?.detalle ? ` ${e.detalle}` : '';
      if (e)
        notas.push({ id: `esp-${e.id}`, tipo: 'Por iniciativa propia', texto: `${e.texto}${mas}`, riesgo: e.cuando === 'riesgo' });
    }
  }
  // Sesiones antiguas o armadas a mano, sin eventos.
  const anotadas = new Set(notas.map((n) => n.id));
  sesion.preguntasHechas.filter((id) => !anotadas.has(id)).forEach(pregunta);
  caso.riesgo.preguntas.filter((q) => sesion.riesgoRespuestas[q.id] && !anotadas.has(q.id)).forEach((q) => riesgo(q.id));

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
  // Al terminar, el modo realista ya no oculta nada: es momento de revisar.
  const realista = useAjustes((s) => s.realista) && sesion.fase !== 'revision';
  const notas = notasDe(caso, sesion);
  return (
    <section className="libreta" aria-labelledby="notas-h">
      <header className="libreta-cab">
        <h2 id="notas-h" className="lateral-titulo">
          {t.centro.consulta.notas}
        </h2>
        {!realista && (
          <span className="libreta-cuenta">
            {notas.length} {t.centro.consulta.registros}
          </span>
        )}
      </header>
      {realista ? (
        <p className="libreta-vacia">{t.centro.consulta.notasRealista}</p>
      ) : notas.length === 0 ? (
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
