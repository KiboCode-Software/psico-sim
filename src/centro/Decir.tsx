import { useEffect, useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { useAjustes } from '@/app/ajustes';
import { useStore } from '@/app/store';
import type { Caso, PreguntaEntrevista } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { t } from '@/i18n';
import { conversar, conversarLibre, decirEnEscena, intervenir, useConversacion } from '@/paciente/conversacion';
import { frasesEscucha } from '@/paciente/escucha';
import { iaActiva, useIA } from '@/paciente/ia';
import { entender, pideRepetir } from '@/paciente/turno';
import { barajar } from '@/util/barajar';
import { usePausa } from './estadoPausa';

/**
 * Hablar con la persona: con palabras propias, respondiendo a lo que acaba de decir o con
 * una frase sugerida (`children`). En modo realista solo queda lo primero.
 */
export function Decir({ caso, sesion, children }: { caso: Caso; sesion: SesionEstado; children: ReactNode }) {
  const { guia, realista, ia, cambiar } = useAjustes();
  const { servicio, fallo, consultar } = useIA();
  const abrirPausa = usePausa((s) => s.abrir);
  const pensando = useConversacion((s) => s.pensando);
  const [texto, setTexto] = useState('');
  const [parecidas, setParecidas] = useState<PreguntaEntrevista[]>([]);
  const [aviso, setAviso] = useState<string | null>(null);
  const zona = useRef<HTMLDivElement>(null);

  const n = sesion.eventos.length;
  const ecos = useMemo(
    () => barajar(frasesEscucha(caso, sesion).map((x) => ({ ...x, id: x.clase })), `${sesion.sesionId}${n}`),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [caso, sesion.sesionId, n],
  );

  useEffect(() => void consultar(), [consultar]);

  const limpiar = () => {
    setTexto('');
    setParecidas([]);
    setAviso(null);
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    const dicho = texto.trim();
    if (!dicho || pensando) return;
    const turno = entender(dicho, caso, sesion);
    if (turno.tipo === 'ayuda') {
      limpiar();
      abrirPausa('ayuda');
      return;
    }
    const claro = turno.tipo !== 'duda' && turno.tipo !== 'nada';
    if (iaActiva() && (!claro || turno.dudosa)) {
      limpiar();
      const antes = turno.tipo === 'escucha' ? turno.clase : 'antes' in turno ? turno.antes : undefined;
      if (await conversarLibre(caso, dicho, antes)) return;
      setTexto(dicho);
    }
    if (claro && intervenir(caso, turno, dicho)) {
      limpiar();
      return;
    }
    const opciones = turno.tipo === 'duda' ? turno.parecidas.filter((q) => !realista || !q.trampa) : [];
    setParecidas(opciones);
    if (opciones.length > 0) {
      setAviso(t.entrevista.avisoParecidas);
      return;
    }
    // No entendió: lo dice la persona, y lo escrito queda para corregirlo.
    const repita = pideRepetir(caso, sesion);
    decirEnEscena(caso, repita, 'Te mira sin entender.');
    setAviso(
      `${caso.paciente.nombre}: «${repita}»${realista ? '' : ` ${guia ? t.entrevista.avisoNoEntiende : t.entrevista.avisoNoEntiendeSinGuia}`}`,
    );
  };

  return (
    <div className="decir" ref={zona} tabIndex={-1} aria-label={t.entrevista.queDecir} role="group">
      <form className="decir-libre" onSubmit={enviar}>
        <label htmlFor="decir-texto" className="visually-hidden">
          {t.entrevista.conTusPalabras}
        </label>
        <input
          id="decir-texto"
          type="text"
          autoComplete="off"
          maxLength={400}
          value={texto}
          placeholder={t.entrevista.conTusPalabras}
          onChange={(e) => {
            setTexto(e.target.value);
            setAviso(null);
            setParecidas([]);
          }}
        />
        <button type="submit" className="btn primary" disabled={!texto.trim() || pensando}>
          {t.entrevista.decir}
        </button>
      </form>
      {aviso && (
        <p className="decir-aviso" role="status">
          {aviso}
        </p>
      )}
      {ia && fallo && (
        <p className="decir-aviso muted" role="status">
          {t.entrevista.iaFallo}
        </p>
      )}
      {servicio && ia === null && (
        <div className="ia-invita" role="group" aria-label={t.ajustes.ia}>
          <p>
            {t.entrevista.iaInvita.replace('{nombre}', caso.paciente.nombre)}{' '}
            <strong>{t.entrevista.iaEnvia.replace('{servicio}', servicio)}</strong>
          </p>
          <div>
            <button type="button" className="btn" onClick={() => cambiar({ ia: true, iaServicio: servicio })}>
              {t.entrevista.iaActivar}
            </button>
            <button type="button" className="enlace" onClick={() => cambiar({ ia: false })}>
              {t.entrevista.iaNo}
            </button>
          </div>
        </div>
      )}
      {parecidas.length > 0 && (
        <div className="frases">
          {parecidas.map((q) => (
            <FraseSugerida
              key={q.id}
              texto={q.texto}
              onDecir={() => {
                conversar(caso, () => useStore.getState().hacerPregunta(q.id));
                limpiar();
              }}
            />
          ))}
        </div>
      )}

      {!realista && (
        <>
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
              {ecos.length > 0 && (
                <div className="ecos" role="group" aria-label={t.entrevista.responderle}>
                  <p className="ecos-titulo">{t.entrevista.responderle}</p>
                  {ecos.map((x) => (
                    <button
                      key={x.id}
                      type="button"
                      className="eco"
                      disabled={pensando}
                      onClick={() => {
                        intervenir(caso, { tipo: 'escucha', clase: x.clase }, x.texto);
                        limpiar();
                        zona.current?.focus({ preventScroll: true });
                      }}
                    >
                      {x.texto}
                    </button>
                  ))}
                </div>
              )}
              {children}
            </>
          )}
        </>
      )}
    </div>
  );
}

/** Una frase lista para decir. Al usarla desaparece: el foco se queda en la zona de hablar. */
export function FraseSugerida({
  texto,
  nota,
  aplazada = false,
  disponible = true,
  onDecir,
}: {
  texto: string;
  nota?: string;
  aplazada?: boolean;
  disponible?: boolean;
  onDecir: () => void;
}) {
  const pensando = useConversacion((s) => s.pensando);
  return (
    <button
      type="button"
      className={`frase${aplazada ? ' frase-aplazada' : ''}`}
      disabled={pensando || !disponible}
      onClick={(e) => {
        const zona = e.currentTarget.closest<HTMLElement>('.decir');
        onDecir();
        zona?.focus({ preventScroll: true });
      }}
    >
      <span>{texto}</span>
      {nota && <small>{nota}</small>}
    </button>
  );
}
