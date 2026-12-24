import { useEffect, type CSSProperties, type ReactNode } from 'react';
import { useStore } from '@/app/store';
import { ir } from '@/app/router';
import type { Tema } from '@/app/useTheme';
import { t } from '@/i18n';
import type { Area } from './areas';
import { Ajustes } from './Ajustes';
import { Icono } from './Icono';
import { fotoRecepcion, LUGAR, luzDe, type Punto } from './lugar';

interface ShellProps {
  area: Area;
  tema: Tema;
  alternarTema: () => void;
  children: ReactNode;
}

/** Hacia qué parte del cuarto estás de pie en cada área. */
const FRENTE_A: Partial<Record<Area['id'], Punto>> = { ...LUGAR.pasos, consultorio: LUGAR.pasos.puerta };

/** Las demás áreas: sigues en el centro, frente al mueble, con los papeles en primer plano. */
export function Shell({ area, tema, alternarTema, children }: ShellProps) {
  const sesion = useStore((s) => s.sesion);
  const caso = useStore((s) => s.caso);
  const enConsulta = Boolean(sesion && caso && sesion.fase !== 'inicio');
  const punto = FRENTE_A[area.id] ?? { x: 13, y: 55 };

  // Escape regresa, salvo si está cerrando una ventana, un panel o una búsqueda.
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (document.querySelector('dialog[open], .ajustes-panel')) return;
      if ((e.target as HTMLElement).closest?.('input, textarea, select')) return;
      ir('/');
    };
    // En captura: se decide antes de que el panel o la ventana se cierren.
    window.addEventListener('keydown', tecla, true);
    return () => window.removeEventListener('keydown', tecla, true);
  }, []);

  return (
    <div className="centro">
      <button type="button" className="saltar" onClick={() => document.getElementById('contenido')?.focus()}>
        {t.centro.saltar}
      </button>
      <div className="centro-fondo" aria-hidden="true">
        <img
          src={fotoRecepcion(luzDe(new Date()))}
          alt=""
          style={{ '--px': `${punto.x}%`, '--py': `${punto.y}%` } as CSSProperties}
        />
      </div>

      <header className="centro-hud">
        <button type="button" className="inm-boton inm-salir" onClick={() => ir('/')}>
          <Icono nombre="flecha" />
          {t.centro.recepcion.volver}
        </button>
        <div className="inm-acciones">
          {enConsulta && area.id !== 'consultorio' && caso && (
            <button type="button" className="inm-boton" onClick={() => ir('/consultorio')}>
              <span className="punto" aria-hidden="true" />
              {t.centro.enConsulta}: {caso.paciente.nombre}
            </button>
          )}
          <Ajustes className="inm-boton inm-icono" />
          <button
            type="button"
            className="inm-boton inm-icono"
            onClick={alternarTema}
            title={tema === 'oscuro' ? t.centro.modoDia : t.centro.modoNoche}
          >
            <Icono nombre={tema === 'oscuro' ? 'sol' : 'luna'} />
            <span>{tema === 'oscuro' ? t.centro.modoDia : t.centro.modoNoche}</span>
          </button>
        </div>
      </header>

      <main id="contenido" tabIndex={-1} className="contenido">
        {children}
      </main>
    </div>
  );
}
