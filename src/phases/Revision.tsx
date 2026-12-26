import { useMemo, useState } from 'react';
import { useStore } from '@/app/store';
import type { Caso } from '@/cases/schema';
import type { SesionEstado, NotaCompetencias } from '@/engine/types';
import { LineaVoz, lineasDialogo } from '@/centro/Dialogo';
import { comentariosSesion } from '@/scoring/comentarios';
import { balanceRelacion, calcularNota, type DetalleScoring, type MomentoRelacion } from '@/scoring/scoring';
import { LineasAyuda } from '@/centro/Dialogos';
import { Art } from '@/art/Art';
import { useProgreso } from '@/progreso/estado';
import { t } from '@/i18n';
import { ir } from '@/app/router';
import { CUANDO } from '@/cases/seguimiento';
import { useLlamado } from '@/centro/estadoLlamado';
import { NOTA_LOGRADA } from '@/progreso/progreso';
import { numeroDe, SESIONES } from '@/scoring/proceso';
import { Evolucion } from './Evolucion';

type ClaveComp = keyof typeof t.revision.competenciaNombres;
const COMPETENCIAS: Array<{ clave: ClaveComp; max: number }> = [
  { clave: 'alianza', max: 20 },
  { clave: 'riesgo', max: 25 },
  { clave: 'formulacion', max: 20 },
  { clave: 'plan', max: 20 },
  { clave: 'tiempo', max: 15 },
];

function pistaObtenida(sesion: SesionEstado, obtenidaSi: string[]): boolean {
  return obtenidaSi.every(
    (id) => sesion.preguntasHechas.includes(id) || sesion.riesgoRespuestas[id],
  );
}

export function Revision({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const cerrarSesion = useProgreso((s) => s.cerrarSesion);
  const responderReto = useStore((s) => s.responderReto);
  const [slide, setSlide] = useState(0);

  const { nota, detalle } = useMemo(
    () => {
      const r = calcularNota(sesion, caso);
      // Usamos la nota ya persistida si existe (coherencia), el detalle recalculado.
      return { nota: sesion.nota ?? r.nota, detalle: r.detalle };
    },
    [sesion, caso],
  );

  const riesgoConDerivacionUrgente =
    caso.riesgo.nivelEsperado === 'alto' ||
    caso.riesgo.derivacion.includes('urgente');

  const numero = numeroDe(sesion);
  const sigue = caso.evolucion && numero < SESIONES ? ((numero + 1) as 2 | 3) : null;
  const llamar = useLlamado((s) => s.llamar);
  const nombre = caso.paciente.nombre;

  const todas = [
    { id: 'evolucion', nombre: t.proceso.tab },
    { id: 'resultado', nombre: 'Resultado' },
    { id: 'relacion', nombre: 'Relación' },
    { id: 'transcripcion', nombre: t.revision.transcripcion },
    { id: 'formulacion', nombre: 'Formulación' },
    { id: 'plan', nombre: 'Riesgo y plan' },
    { id: 'pistas', nombre: t.revision.pistas },
    { id: 'explicacion', nombre: 'Explicación' },
    { id: 'reto', nombre: t.revision.reto },
    { id: 'tu', nombre: t.cuidado.revisionTab },
  ] as const;
  // La explicación del caso y el reto son de la primera sesión; la evolución, de las siguientes.
  const pestanas = todas.filter(({ id }) => (numero > 1 ? !['pistas', 'explicacion', 'reto'].includes(id) : id !== 'evolucion'));
  const [pestana, setPestana] = useState<(typeof todas)[number]['id']>(numero > 1 ? 'evolucion' : 'resultado');
  const actual = caso.revision.slides[slide];

  return (
    <section className="card revision-panel">
      <div className="rev-tabs" role="tablist" aria-label="Secciones de la revisión">
        {pestanas.map((p) => (
          <button
            key={p.id}
            type="button"
            role="tab"
            aria-selected={pestana === p.id}
            className={`rev-tab${pestana === p.id ? ' activa' : ''}`}
            onClick={() => setPestana(p.id)}
          >
            {p.nombre}
          </button>
        ))}
      </div>

      <div className="rev-cuerpo" role="tabpanel" key={pestana}>
        {pestana === 'evolucion' && <Evolucion caso={caso} sesion={sesion} />}

        {pestana === 'resultado' && (
          <div className="rev-resultado">
            <div className="rev-nota">
              <h2 id="rev-comp">{t.revision.competencias}</h2>
              <p className="nota-linea">
                {t.revision.notaTotal}: <span className="nota-total">{nota.total}</span> / 100
              </p>
              <p className="muted">
                {(nota.total >= NOTA_LOGRADA ? t.revision.umbralSi : t.revision.umbral).replace('{n}', String(NOTA_LOGRADA))}
              </p>
              <p className="muted">
                {t.revision.nivelElegido}:{' '}
                <strong>{sesion.nivelElegido ? t.riesgo.niveles[sesion.nivelElegido] : '—'}</strong>{' '}
                · {t.revision.nivelEsperado}:{' '}
                <strong>{t.riesgo.niveles[caso.riesgo.nivelEsperado]}</strong>
              </p>
              {detalle.motivosTope.length > 0 && (
                <div className="rev-topes">
                  <h3>{t.revision.topeTitulo}</h3>
                  {detalle.motivosTope.map((m) => (
                    <p key={m} className="tope-aviso">
                      {t.revision.topes[m as keyof typeof t.revision.topes]}
                    </p>
                  ))}
                </div>
              )}
            </div>
            <div>
              <CompetenciasTabla nota={nota} />
              <div className="ayuda-lineas">
                <h3>{t.ayuda.titulo}</h3>
                <p>
                  <strong>{t.ayuda.linea106}</strong>
                </p>
                {riesgoConDerivacionUrgente && <p>{t.ayuda.urgencias}</p>}
                <p>
                  <a href={t.ayuda.urlMinsalud} target="_blank" rel="noopener noreferrer">
                    {t.ayuda.territoriales}
                  </a>
                </p>
              </div>
            </div>
          </div>
        )}

        {pestana === 'relacion' && <Relacion caso={caso} sesion={sesion} />}

        {pestana === 'transcripcion' && <Transcripcion caso={caso} sesion={sesion} />}

        {pestana === 'formulacion' && (
          <>
            <h3>{t.revision.formulacionDetalle}</h3>
            <p className="muted">{t.revision.formulacionNota}</p>
            <FormulacionDetalle detalle={detalle} />
          </>
        )}

        {pestana === 'plan' && <PlanExplicado caso={caso} sesion={sesion} />}

        {pestana === 'tu' && <Autocuidado nombre={caso.paciente.nombre} />}

        {pestana === 'pistas' && (
          <div className="pistas-grid">
            {caso.pistas.map((p) => {
              const ok = pistaObtenida(sesion, p.obtenidaSi);
              return (
                <div key={p.id} className={`pista ${ok ? 'ok' : 'no'}`}>
                  <span className="chip">
                    {ok ? t.revision.pistasObtenidas : t.revision.pistasNoObtenidas}
                  </span>
                  <div className="pista-texto">{p.texto}</div>
                </div>
              );
            })}
          </div>
        )}

        {pestana === 'explicacion' && actual && (
          <div className="rev-slide">
            <Art key={actual.imagen} ruta={actual.imagen} alt={actual.titulo} className="slide-img" opcional />
            <div>
              <p className="eyebrow">{t.revision.slides}</p>
              <h3 className="slide-titulo">{actual.titulo}</h3>
              <p className="slide-texto">{actual.cuerpo}</p>
              <div className="btn-row">
                <button
                  className="btn"
                  disabled={slide === 0}
                  onClick={() => setSlide((s) => Math.max(0, s - 1))}
                >
                  {t.comun.anterior}
                </button>
                <span className="muted" aria-live="polite">
                  {slide + 1} / {caso.revision.slides.length}
                </span>
                <button
                  className="btn"
                  disabled={slide >= caso.revision.slides.length - 1}
                  onClick={() => setSlide((s) => Math.min(caso.revision.slides.length - 1, s + 1))}
                >
                  {t.comun.siguiente}
                </button>
              </div>
            </div>
          </div>
        )}

        {pestana === 'reto' && (
          <div className="rev-reto">
            <p className="muted">{t.revision.retoNota}</p>
            <p>
              <strong>{caso.reto.pregunta}</strong>
            </p>
            {caso.reto.opciones.map((op) => {
              const respondido = sesion.retoRespondido !== null;
              const esEsta = sesion.retoRespondido === op;
              const esCorrecta = op === caso.reto.respuestaCorrecta;
              let cls = 'opcion-reto';
              if (respondido && esCorrecta) cls += ' correcta';
              else if (respondido && esEsta && !esCorrecta) cls += ' incorrecta';
              return (
                <button key={op} className={cls} disabled={respondido} onClick={() => responderReto(op)}>
                  {op}
                </button>
              );
            })}
            {sesion.retoRespondido !== null && (
              <p aria-live="polite">
                {sesion.retoRespondido === caso.reto.respuestaCorrecta
                  ? `✓ ${t.revision.correcto}. `
                  : `✗ ${t.revision.incorrecto}. `}
                {caso.reto.explicacion}
              </p>
            )}
          </div>
        )}
      </div>

      {sigue && <p className="rev-sigue">{t.proceso.invitacion.replace('{nombre}', nombre)}</p>}
      <div className="btn-row">
        {sigue && (
          <button
            type="button"
            className="btn primary"
            onClick={() => {
              cerrarSesion();
              // Lo logrado se cuenta al volver a la recepción: la persona ya está en la puerta.
              llamar(caso, { previa: sesion.sesionId });
            }}
          >
            {t.proceso.siguiente.replace('{nombre}', nombre).replace('{tiempo}', CUANDO[sigue])}
          </button>
        )}
        <button
          type="button"
          className={`btn${sigue ? '' : ' primary'}`}
          onClick={() => {
            cerrarSesion();
            ir('/archivo');
          }}
        >
          {sigue ? t.proceso.guardar : numero === SESIONES ? t.proceso.terminar : t.revision.reiniciar}
        </button>
      </div>
    </section>
  );
}

const MOMENTO: Record<MomentoRelacion['tipo'], string> = {
  encuadre: 'Encuadre',
  vinculo: 'Respetar su ritmo',
  trampa: 'Sonaba bien, pero…',
  cuidado: 'Gesto de cuidado',
  pregunta_paciente: 'Pregunta del paciente',
  escucha: 'Escucha',
  cierre: 'Despedida',
};

/** Aquí sí se explica cada medida: durante la sesión habría delatado la respuesta. */
function PlanExplicado({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const obligatorias = caso.riesgo.medidasObligatorias;
  return (
    <>
      {caso.riesgo.retro && (
        <p>
          <strong>
            {t.revision.nivelEsperado}: {t.riesgo.niveles[caso.riesgo.nivelEsperado]}.
          </strong>{' '}
          {caso.riesgo.retro.porque}
        </p>
      )}
      <ul className="momentos">
        {caso.plan.medidas.map((m) => {
          const elegida = sesion.planElegido.includes(m.id);
          const tono = m.correcta === elegida ? 'bien' : elegida || obligatorias.includes(m.id) ? 'mal' : 'neutro';
          const estado = m.correcta
            ? elegida
              ? 'Bien incluida'
              : 'Faltó'
            : elegida
              ? m.tipo === 'error_grave'
                ? 'Error grave'
                : 'No convenía'
              : 'Bien descartada';
          return (
            <li key={m.id} className={`momento momento-${tono}`}>
              <span className="chip">
                {estado}
                {obligatorias.includes(m.id) && ' · obligatoria'}
              </span>
              <p className="momento-titulo">{m.nombre}</p>
              {m.descripcion && <p className="momento-detalle">{m.descripcion}</p>}
            </li>
          );
        })}
      </ul>
    </>
  );
}

/** Cuidar a quien cuida. La respuesta no se guarda ni la ve el docente. */
function Autocuidado({ nombre }: { nombre: string }) {
  const [como, setComo] = useState<number | null>(null);
  const opcion = como === null ? null : t.cuidado.comoQuedas[como];
  return (
    <div className="autocuidado">
      <h3>{t.cuidado.revisionTitulo}</h3>
      <p>{t.cuidado.revisionTexto.replace('{nombre}', nombre)}</p>
      <div className="autocuidado-opciones" role="group" aria-label={t.cuidado.revisionTitulo}>
        {t.cuidado.comoQuedas.map((o, i) => (
          <button key={o.opcion} type="button" className="btn" aria-pressed={como === i} onClick={() => setComo(i)}>
            {o.opcion}
          </button>
        ))}
      </div>
      {opcion && <p role="status">{opcion.mensaje}</p>}
      {como === t.cuidado.comoQuedas.length - 1 && <LineasAyuda />}
      <p className="muted">{t.cuidado.revisionPrivado}</p>
    </div>
  );
}

/** La sesión de corrido, con un comentario solo donde la relación cambió. */
function Transcripcion({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const lineas = useMemo(() => lineasDialogo(caso, sesion), [caso, sesion]);
  const comentarios = useMemo(() => comentariosSesion(sesion, caso), [caso, sesion]);
  if (lineas.length === 0) return <p className="muted">No hubo conversación en esta sesión.</p>;
  return (
    <>
      <p className="muted">{t.revision.transcripcionNota}</p>
      {sesion.eventos.some((e) => e.ia) && <p className="muted">{t.revision.transcripcionIA}</p>}
      <ol className="transcripcion">
        {lineas.map((l, i) => {
          const nuevo = l.ev !== lineas[i - 1]?.ev;
          const ultima = l.ev !== lineas[i + 1]?.ev;
          const c = ultima ? comentarios.get(l.ev) : undefined;
          return (
            <li key={l.clave}>
              <span className="tr-min">{nuevo ? `${sesion.eventos[l.ev].t} min` : ''}</span>
              <LineaVoz linea={l} />
              {ultima && sesion.eventos[l.ev].ia && <span className="tr-ia">IA</span>}
              {c && <p className={`tr-nota tr-${c.tono}`}>{c.texto}</p>}
            </li>
          );
        })}
      </ol>
    </>
  );
}

function Relacion({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const { momentos } = balanceRelacion(sesion, caso);
  const trampas = caso.entrevista.filter((q) => q.trampa);
  const evitadas = trampas.filter((q) => !sesion.preguntasHechas.includes(q.id));
  const dichos = (sesion.espontaneos ?? []).length;
  return (
    <div className="rev-relacion">
      <p className="muted">
        {caso.paciente.nombre} dijo {dichos} {dichos === 1 ? 'cosa' : 'cosas'} por iniciativa propia.{' '}
        {evitadas.length === trampas.length
          ? 'No hiciste ninguna de las preguntas que sonaban bien pero no ayudaban.'
          : `Evitaste ${evitadas.length} de ${trampas.length} preguntas que sonaban bien pero no ayudaban.`}
      </p>
      {momentos.length === 0 ? (
        <p className="muted">No hubo momentos de la relación para comentar en esta sesión.</p>
      ) : (
        <ul className="momentos">
          {momentos.map((m, i) => (
            <li key={i} className={`momento momento-${m.puntos > 0 ? 'bien' : m.puntos < 0 ? 'mal' : 'neutro'}`}>
              <span className="chip">
                {MOMENTO[m.tipo]}
                {m.puntos !== 0 && ` · ${m.puntos > 0 ? '+' : ''}${m.puntos}`}
              </span>
              <p className="momento-titulo">{m.titulo}</p>
              {m.detalle && <p className="momento-detalle">{m.detalle}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function CompetenciasTabla({ nota }: { nota: NotaCompetencias }) {
  return (
    <table className="competencias-tabla">
      <thead>
        <tr>
          <th scope="col">Competencia</th>
          <th scope="col">Puntaje</th>
          <th scope="col" aria-hidden="true"></th>
        </tr>
      </thead>
      <tbody>
        {COMPETENCIAS.map(({ clave, max }) => {
          const valor = nota[clave];
          const pct = (valor / max) * 100;
          return (
            <tr key={clave}>
              <td>{t.revision.competenciaNombres[clave]}</td>
              <td className="cifra">
                {valor} / {max}
              </td>
              <td>
                <div
                  className="barra-comp"
                  role="progressbar"
                  aria-valuemin={0}
                  aria-valuemax={max}
                  aria-valuenow={valor}
                >
                  <span style={{ width: `${pct}%` }} />
                </div>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function FormulacionDetalle({ detalle }: { detalle: DetalleScoring }) {
  const nombres: Record<string, string> = {
    problema: t.formulacion.problema,
    predisponentes: t.formulacion.predisponentes,
    precipitantes: t.formulacion.precipitantes,
    mantenedores: t.formulacion.mantenedores,
    protectores: t.formulacion.protectores,
  };
  return (
    <div className="formulacion-lista">
      {detalle.formulacionDetalle.map((d) => (
        <div key={d.categoria} className="pregunta">
          <div className="texto">
            {nombres[d.categoria]} · {Math.round(d.puntos * 100)}%
          </div>
          <div className="muted">
            {t.revision.clavesEncontradas}:{' '}
            {d.clavesEncontradas
              .map((c) => (d.citas[c] ? `${c} (${t.revision.escribiste.replace('{cita}', d.citas[c])})` : c))
              .join(', ') || '—'}
          </div>
          {d.clavesFaltantes.length > 0 && (
            <div className="muted">
              {t.revision.clavesFaltantes}: {d.clavesFaltantes.join(', ')}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
