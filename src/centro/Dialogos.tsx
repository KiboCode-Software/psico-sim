import { useEffect, useLayoutEffect, useRef, type ReactNode } from 'react';
import { ir } from '@/app/router';
import { t } from '@/i18n';
import { callar } from '@/paciente/voz';
import { useConversacion } from '@/paciente/conversacion';
import { usePausa } from './estadoPausa';
import { useRecorrido } from './estadoRecorrido';

/** Ventana modal nativa: el navegador se encarga del foco y de la tecla Escape. */
export function Modal({
  titulo,
  children,
  alCerrar,
  className = '',
}: {
  titulo: string;
  children: ReactNode;
  /** Sin esta función la ventana no se puede cerrar con Escape. */
  alCerrar?: () => void;
  className?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  // De layout: al cerrar, el diálogo sigue en la página y devuelve el foco a quien lo abrió.
  useLayoutEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => d?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={`modal ${className}`}
      aria-labelledby="modal-h"
      onCancel={(e) => {
        e.preventDefault();
        alCerrar?.();
      }}
    >
      <h2 id="modal-h">{titulo}</h2>
      {children}
    </dialog>
  );
}

export function LineasAyuda() {
  return (
    <ul className="lineas-ayuda">
      <li>
        <a href="tel:106">{t.cuidado.linea106}</a> {t.cuidado.linea106Detalle}
      </li>
      <li>
        <a href="tel:123">{t.cuidado.linea123}</a> {t.cuidado.linea123Detalle}
      </li>
    </ul>
  );
}

/** Pausa del estudiante: detiene la escena y ofrece un respiro y ayuda real. */
export function Pausa() {
  const { modo, cerrar } = usePausa();
  useEffect(() => {
    if (modo) callar();
  }, [modo]);
  if (!modo) return null;
  const volver = () => {
    useConversacion.getState().marcar();
    cerrar();
  };
  const salir = () => {
    cerrar();
    ir('/');
  };
  const ayuda = (
    <section className="pausa-ayuda">
      <h3>{t.cuidado.ayudaTitulo}</h3>
      <p>{t.cuidado.ayudaTexto}</p>
      <LineasAyuda />
    </section>
  );
  return (
    <Modal titulo={modo === 'ayuda' ? t.cuidado.modoAyuda : t.cuidado.pausaTitulo} alCerrar={volver} className="modal-pausa">
      {modo === 'ayuda' ? (
        <>
          <p>{t.cuidado.modoAyudaTexto}</p>
          {ayuda}
        </>
      ) : (
        <>
          <p>{t.cuidado.pausaTexto}</p>
          <div className="respiro">
            <span className="respiro-circulo" aria-hidden="true" />
            <p>{t.cuidado.respiro}</p>
          </div>
          {ayuda}
        </>
      )}
      <div className="btn-row">
        <button type="button" className="btn primary" onClick={volver}>
          {t.cuidado.volver}
        </button>
        <button type="button" className="btn" onClick={salir}>
          {t.cuidado.guardarSalir}
        </button>
      </div>
    </Modal>
  );
}

/** Primer ingreso: qué es este simulador, qué no es y cómo cuidarse al usarlo. */
export function Compromiso() {
  const { compromiso, aceptar } = useRecorrido();
  if (compromiso) return null;
  return (
    <Modal titulo={t.cuidado.compromisoTitulo}>
      <ul className="compromiso">
        {t.cuidado.compromiso.map((c) => (
          <li key={c.titulo}>
            <strong>{c.titulo}</strong> {c.texto}
          </li>
        ))}
      </ul>
      <div className="btn-row">
        <button type="button" className="btn primary" onClick={aceptar}>
          {t.cuidado.compromisoAceptar}
        </button>
      </div>
    </Modal>
  );
}
