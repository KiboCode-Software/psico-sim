import { useMemo, useState, type FormEvent } from 'react';
import { useStore } from '@/app/store';
import { casoDe } from '@/cases';
import type { Caso } from '@/cases/schema';
import { CUANDO } from '@/cases/seguimiento';
import type { SesionEstado } from '@/engine/types';
import { LineaVoz, lineasDialogo } from '@/centro/Dialogo';
import { usePausa } from '@/centro/estadoPausa';
import { t } from '@/i18n';
import { conversar, useConversacion } from '@/paciente/conversacion';
import { hablaDeSiMismo } from '@/paciente/interpretar';
import { cargarHistorial } from '@/persist/storage';

/** Sesiones 2 y 3: ya se conocen. Antes de preguntar, el estudiante repasa dónde quedaron. */
export function Reencuentro({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const seg = sesion.seguimiento!;
  const avanzar = useStore((s) => s.avanzar);
  const escuchar = useStore((s) => s.escuchar);
  const abrirPausa = usePausa((s) => s.abrir);
  const pensando = useConversacion((s) => s.pensando);
  const [texto, setTexto] = useState('');
  const nombre = caso.paciente.nombre;
  const previa = useMemo(() => cargarHistorial().find((s) => s.sesionId === seg.previas[seg.previas.length - 1]), [seg]);
  const acordado = useMemo(() => {
    const medidas = (previa && casoDe(previa)?.plan.medidas) ?? caso.plan.medidas;
    return medidas.filter((m) => seg.plan.includes(m.id) && (!m.id.startsWith('sg-') || m.id === 'sg-urgencias'));
  }, [previa, caso, seg]);
  const notas = previa?.notasPropias?.trim();
  const conversado = lineasDialogo(caso, sesion).filter((l) => sesion.eventos[l.ev]?.texto);

  const saludar = (e: FormEvent) => {
    e.preventDefault();
    const dicho = texto.trim();
    if (!dicho || pensando) return;
    if (hablaDeSiMismo(dicho)) {
      setTexto('');
      abrirPausa('ayuda');
      return;
    }
    if (conversar(caso, () => escuchar('saludo', dicho))) setTexto('');
  };

  return (
    <section className="card remision" aria-labelledby="reencuentro-h">
      <header className="fase-cab">
        <p className="eyebrow">
          {t.proceso.sesion.replace('{n}', String(seg.numero))} · {t.proceso.despues.replace('{tiempo}', CUANDO[seg.numero])}
        </p>
        <h2 id="reencuentro-h">{t.proceso.vuelve.replace('{nombre}', nombre)}</h2>
      </header>
      <p className="reencuentro-entra">{t.proceso.entra[seg.rumbo].replace('{nombre}', nombre)}</p>

      <div className="reencuentro-antes">
        <h3>{t.proceso.quedaron}</h3>
        {acordado.length > 0 ? (
          <ul>
            {acordado.map((m) => (
              <li key={m.id}>{m.nombre}</li>
            ))}
          </ul>
        ) : (
          <p className="muted">{t.proceso.sinAcuerdos}</p>
        )}
        {notas && (
          <>
            <h3>{t.proceso.tusNotas}</h3>
            <p className="reencuentro-notas">{notas}</p>
          </>
        )}
      </div>

      <div className="encuadre">
        {conversado.length > 0 && (
          <div className="dialogo dialogo-corto" role="log" aria-label="Conversación">
            {conversado.map((l, i) => (
              <LineaVoz key={l.clave} linea={l} espera={pensando && !!l.contesta && i === conversado.length - 1} />
            ))}
          </div>
        )}
        <form className="decir-libre" onSubmit={saludar}>
          <label htmlFor="saludo-texto" className="visually-hidden">
            {t.proceso.saluda.replace('{nombre}', nombre)}
          </label>
          <input
            id="saludo-texto"
            type="text"
            autoComplete="off"
            maxLength={400}
            value={texto}
            placeholder={t.proceso.saluda.replace('{nombre}', nombre)}
            onChange={(e) => setTexto(e.target.value)}
          />
          <button type="submit" className="btn" disabled={!texto.trim() || pensando}>
            {t.entrevista.decir}
          </button>
        </form>
      </div>

      <div className="btn-row">
        <button type="button" className="btn primary" onClick={() => avanzar()}>
          {t.llegada.iniciarEntrevista}
        </button>
      </div>
    </section>
  );
}
