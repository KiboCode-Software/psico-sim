import { useStore } from '@/app/store';
import type { Caso } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { Icono } from '@/centro/Icono';
import { t } from '@/i18n';
import { frasesEncuadre, type FraseEncuadre, motivoCita } from '@/paciente/encuadre';
import { useConversacion } from '@/paciente/conversacion';

export function Llegada({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const avanzar = useStore((s) => s.avanzar);
  const decirEncuadre = useStore((s) => s.decirEncuadre);
  const pensando = useConversacion((s) => s.pensando);
  const dichas = sesion.encuadre ?? [];

  const decir = (f: FraseEncuadre) => {
    decirEncuadre(f.id);
    const conv = useConversacion.getState();
    conv.pensar();
    window.setTimeout(() => conv.responder({ texto: f.respuesta, gesto: 'Te escucha con atención.' }), 900);
  };

  return (
    <section className="card remision" aria-labelledby="remision-h">
      <header className="fase-cab">
        <p className="eyebrow">
          {t.centro.remision.titulo}
        </p>
        <h2 id="remision-h">{caso.titulo}</h2>
        <p className="muted remision-datos">
          {caso.paciente.ocupacion}, {caso.ciudad}
        </p>
      </header>

      <div>
        <h3 className="remision-sub">{t.llegada.motivoConsulta}</h3>
        <blockquote className="motivo-cita">{motivoCita(caso)}</blockquote>
      </div>

      <div className="encuadre">
        <h3>{t.llegada.encuadreTitulo}</h3>
        <p className="muted">{t.llegada.encuadreTexto.replace('{nombre}', caso.paciente.nombre)}</p>
        <div className="frases">
          {frasesEncuadre(caso).map((f) => {
            const dicha = dichas.includes(f.id);
            return (
              <button
                key={f.id}
                type="button"
                className={`frase frase-encuadre${dicha ? ' dicha' : ''}`}
                aria-pressed={dicha}
                disabled={!dicha && pensando}
                onClick={() => !dicha && decir(f)}
              >
                <small>
                  {dicha && <Icono nombre="check" />}
                  {f.titulo}
                </small>
                <span>{f.texto}</span>
              </button>
            );
          })}
        </div>
      </div>

      <p className="aviso-contenido">{t.cuidado.avisoContenido}</p>

      <div className="btn-row">
        <button type="button" className="btn primary" onClick={() => avanzar()}>
          {t.llegada.iniciarEntrevista}
        </button>
      </div>
    </section>
  );
}
