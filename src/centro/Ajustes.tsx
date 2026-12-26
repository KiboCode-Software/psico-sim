import { useEffect, useRef, useState } from 'react';
import { TAMANOS, useAjustes } from '@/app/ajustes';
import { ir } from '@/app/router';
import { t } from '@/i18n';
import { useIA } from '@/paciente/ia';
import { callar, vocesLocales, vozDisponible } from '@/paciente/voz';
import { Icono } from './Icono';
import { useRecorrido } from './estadoRecorrido';

const NOMBRES = ['Normal', 'Grande', 'Muy grande'];

/** Botón de ajustes de lectura y sonido, igual en el centro y en el consultorio. */
export function Ajustes({ className }: { className: string }) {
  const { letra, voz, ambiente, realista, ia, cambiar } = useAjustes();
  const { servicio, consultar } = useIA();
  const [abierto, setAbierto] = useState(false);
  const [hayVoz, setHayVoz] = useState(() => vocesLocales().length > 0);
  const caja = useRef<HTMLDivElement>(null);
  const boton = useRef<HTMLButtonElement>(null);

  // El navegador carga las voces un momento después de abrir la página.
  useEffect(() => {
    if (!vozDisponible()) return;
    const leer = () => setHayVoz(vocesLocales().length > 0);
    leer();
    window.speechSynthesis.addEventListener('voiceschanged', leer);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', leer);
  }, []);

  useEffect(() => {
    if (!abierto) return;
    void consultar();
    const fuera = (e: PointerEvent) => {
      if (!caja.current?.contains(e.target as Node)) setAbierto(false);
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setAbierto(false);
      boton.current?.focus();
    };
    window.addEventListener('pointerdown', fuera);
    window.addEventListener('keydown', tecla);
    return () => {
      window.removeEventListener('pointerdown', fuera);
      window.removeEventListener('keydown', tecla);
    };
  }, [abierto, consultar]);

  /** Repite la parte del lugar donde estás; desde otra área, vuelve a la recepción. */
  const repetir = () => {
    setAbierto(false);
    const enConsulta = document.querySelector('.inmersivo') !== null;
    if (!enConsulta) ir('/');
    useRecorrido.getState().repetir(enConsulta ? 'consulta' : 'recepcion');
  };

  return (
    <div className="ajustes" ref={caja}>
      <button
        ref={boton}
        type="button"
        className={className}
        aria-expanded={abierto}
        title={t.ajustes.titulo}
        onClick={() => setAbierto((v) => !v)}
      >
        <Icono nombre="ajustes" />
        <span>{t.ajustes.titulo}</span>
      </button>
      {abierto && (
        <div className="ajustes-panel" role="group" aria-label={t.ajustes.titulo}>
          <fieldset>
            <legend>{t.ajustes.letra}</legend>
            <div className="ajustes-letra">
              {TAMANOS.map((_, i) => (
                <button key={i} type="button" aria-pressed={letra === i} onClick={() => cambiar({ letra: i })}>
                  {NOMBRES[i]}
                </button>
              ))}
            </div>
          </fieldset>
          <label>
            <input
              type="checkbox"
              checked={ia === true && servicio !== null}
              disabled={servicio === null}
              onChange={(e) => cambiar({ ia: e.target.checked, iaServicio: servicio })}
            />
            <span>
              {t.ajustes.ia}
              <small>{servicio ? t.ajustes.iaNota.replace('{servicio}', servicio) : t.ajustes.iaFalta}</small>
            </span>
          </label>
          <label>
            <input type="checkbox" checked={realista} onChange={(e) => cambiar({ realista: e.target.checked })} />
            <span>
              {t.ajustes.realista}
              <small>{t.ajustes.realistaNota}</small>
            </span>
          </label>
          <label>
            <input
              type="checkbox"
              checked={voz && hayVoz}
              disabled={!hayVoz}
              onChange={(e) => {
                cambiar({ voz: e.target.checked });
                if (!e.target.checked) callar();
              }}
            />
            <span>
              {t.ajustes.voz}
              <small>{hayVoz ? t.ajustes.vozNota : t.ajustes.vozFalta}</small>
            </span>
          </label>
          <label>
            <input type="checkbox" checked={ambiente} onChange={(e) => cambiar({ ambiente: e.target.checked })} />
            <span>
              {t.ajustes.ambiente}
              <small>{t.ajustes.ambienteNota}</small>
            </span>
          </label>
          <button type="button" className="enlace" onClick={repetir}>
            {t.ajustes.recorrido}
          </button>
        </div>
      )}
    </div>
  );
}
