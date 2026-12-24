import { useMemo, useRef, useState, type FormEvent } from 'react';
import { useAjustes } from '@/app/ajustes';
import { useStore } from '@/app/store';
import type { Caso, GrupoEntrevista, PreguntaEntrevista } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { t } from '@/i18n';
import { Dialogo } from '@/centro/Dialogo';
import { usePausa } from '@/centro/estadoPausa';
import { PreguntaPaciente } from '@/centro/PreguntaPaciente';
import { useConversacion, useRespuestas } from '@/paciente/conversacion';
import { hablaDeSiMismo, interpretar, preguntaPorRiesgo } from '@/paciente/interpretar';
import { estaAplazada, fraseReserva, puedeRetomar, seReserva } from '@/paciente/reserva';
import { barajar } from '@/util/barajar';

const GRUPOS: GrupoEntrevista[] = ['motivo', 'historia', 'contexto', 'bienestar'];

export function Entrevista({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const hacerPregunta = useStore((s) => s.hacerPregunta);
  const avanzar = useStore((s) => s.avanzar);
  const { guia, cambiar } = useAjustes();
  const abrirPausa = usePausa((s) => s.abrir);
  const pensando = useConversacion((s) => s.pensando);
  const { preguntar, gestoDe } = useRespuestas(caso, sesion);
  const [grupo, setGrupo] = useState<GrupoEntrevista>('motivo');
  const [texto, setTexto] = useState('');
  const [parecidas, setParecidas] = useState<PreguntaEntrevista[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);
  const zona = useRef<HTMLDivElement>(null);

  // El orden cambia en cada sesión: así ninguna posición delata qué pregunta conviene.
  const orden = useMemo(() => barajar(caso.entrevista, sesion.sesionId), [caso, sesion.sesionId]);
  const libres = orden.filter((q) => !sesion.preguntasHechas.includes(q.id));
  const disponibles = libres.filter((q) => puedeRetomar(sesion, q.id));
  const delGrupo = libres.filter((q) => q.grupo === grupo);

  // Si el paciente te hizo una pregunta, primero hay que responderle.
  const esperaRespuesta =
    !!caso.preguntaPaciente && !!sesion.preguntaPacienteMostrada && !sesion.respuestaPaciente;

  const decir = (q: PreguntaEntrevista, propias?: string) => {
    if (pensando) return;
    const respuesta = seReserva(caso, sesion, q.id) ? fraseReserva(caso) : q.respuesta;
    preguntar(q.id, respuesta, () => hacerPregunta(q.id, propias));
    setTexto('');
    setParecidas([]);
    setAviso(null);
    // El botón usado desaparece: el foco se queda en la zona de preguntas.
    if (!propias) zona.current?.focus({ preventScroll: true });
  };

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const dicho = texto.trim();
    if (!dicho || pensando) return;
    if (hablaDeSiMismo(dicho)) {
      setTexto('');
      abrirPausa('ayuda');
      return;
    }
    const { directa, parecidas } = interpretar(dicho, disponibles);
    if (directa) {
      decir(directa, dicho);
      return;
    }
    setParecidas(parecidas);
    setAviso(
      preguntaPorRiesgo(dicho)
        ? t.entrevista.avisoRiesgo
        : parecidas.length > 0
          ? t.entrevista.avisoParecidas
          : t.entrevista.avisoNoEntiende.replace('{nombre}', caso.paciente.nombre),
    );
  };

  const frase = (q: PreguntaEntrevista, propias?: string) => {
    const aplazada = estaAplazada(sesion, q.id);
    const lista = puedeRetomar(sesion, q.id);
    return (
      <button
        key={q.id}
        type="button"
        className={`frase${aplazada ? ' frase-aplazada' : ''}`}
        disabled={pensando || !lista}
        onClick={() => decir(q, propias)}
      >
        <span>{q.texto}</span>
        {aplazada && (
          <small>{lista ? t.entrevista.retomar : t.entrevista.aplazada}</small>
        )}
      </button>
    );
  };

  return (
    <section className="card entrevista">
      <header className="fase-cab fase-cab-fila">
        <h2>{t.fases.entrevista}</h2>
        <p className="contador">
          {t.entrevista.preguntasHechas}: <strong>{sesion.preguntasHechas.length}</strong> · {t.entrevista.coste}
        </p>
      </header>

      <Dialogo caso={caso} sesion={sesion} gestoDe={gestoDe} />

      <PreguntaPaciente caso={caso} sesion={sesion} />

      {!esperaRespuesta && (
        <div className="decir" ref={zona} tabIndex={-1} aria-label={t.entrevista.queDecir} role="group">
          <form className="decir-libre" onSubmit={enviar}>
            <label htmlFor="decir-texto" className="visually-hidden">
              {t.entrevista.conTusPalabras}
            </label>
            <input
              id="decir-texto"
              type="text"
              autoComplete="off"
              maxLength={240}
              value={texto}
              placeholder={t.entrevista.conTusPalabras}
              onChange={(e) => {
                setTexto(e.target.value);
                setAviso(null);
                setParecidas([]);
              }}
            />
            <button type="submit" className="btn primary" disabled={!texto.trim() || pensando}>
              {t.entrevista.preguntar}
            </button>
          </form>
          {aviso && (
            <p className="decir-aviso" role="status">
              {aviso}
            </p>
          )}
          {parecidas.length > 0 && <div className="frases">{parecidas.map((q) => frase(q))}</div>}

          <button
            type="button"
            className="enlace decir-guia"
            aria-expanded={guia}
            onClick={() => cambiar({ guia: !guia })}
          >
            {guia ? t.entrevista.ocultarGuia : t.entrevista.verGuia}
          </button>

          {guia && parecidas.length === 0 && (
            <>
              <div className="grupo-tabs" role="tablist" aria-label="Temas de la entrevista">
                {GRUPOS.map((g) => (
                  <button
                    key={g}
                    type="button"
                    role="tab"
                    aria-selected={grupo === g}
                    className={`grupo-tab ${grupo === g ? 'activa' : ''}`}
                    onClick={() => setGrupo(g)}
                  >
                    {t.entrevista.grupos[g]}
                  </button>
                ))}
              </div>
              <div className="frases" role="tabpanel" aria-label={t.entrevista.grupos[grupo]}>
                {delGrupo.length === 0 ? (
                  <p className="muted">{t.entrevista.temaCompleto}</p>
                ) : (
                  delGrupo.map((q) => frase(q))
                )}
              </div>
            </>
          )}
        </div>
      )}

      <div className="btn-row">
        <button type="button" className="btn primary" onClick={() => avanzar()}>
          {t.entrevista.continuar}
        </button>
      </div>
    </section>
  );
}
