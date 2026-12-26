import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import type { Caso } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { Retrato } from '@/paciente/Retrato';
import { ritmoHabla, useConversacion } from '@/paciente/conversacion';
import { estadoAnimico, expresionDe, type Expresion } from '@/paciente/mood';
import { llueveEn, momentoDelDia, useAhora, useVivo } from '@/paciente/vivo';
import { useAjustes } from '@/app/ajustes';
import { saludoDe } from '@/paciente/escucha';
import { EXPRESIONES, fotoConsultorio, fotosPaciente, fotoSillon } from '@/paciente/fotos';
import { partes } from '@/paciente/partes';
import { callar, hablar } from '@/paciente/voz';

const reducido = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Escribe el texto letra a letra, al ritmo de la personalidad del paciente. */
function useTipeo(texto: string | null, cps: number): { visible: string | null; escribiendo: boolean } {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!texto) return;
    if (reducido()) {
      setN(texto.length);
      return;
    }
    setN(0);
    const id = window.setInterval(() => {
      setN((v) => {
        if (v >= texto.length) {
          window.clearInterval(id);
          return v;
        }
        return v + 1;
      });
    }, 1000 / cps);
    return () => window.clearInterval(id);
  }, [texto, cps]);
  if (!texto) return { visible: null, escribiendo: false };
  return { visible: texto.slice(0, n), escribiendo: n < texto.length };
}

/** El consultorio visto desde la silla del terapeuta. */
export function EscenaConsultorio({
  caso,
  sesion,
  inmersiva = false,
}: {
  caso: Caso;
  sesion: SesionEstado;
  inmersiva?: boolean;
}) {
  const { estado } = useMemo(() => estadoAnimico(caso, sesion), [caso, sesion]);
  const vivo = useVivo(estado);
  const ahora = useAhora(60000);
  const momento = momentoDelDia(ahora);
  const llueve = llueveEn(ahora);
  const voz = useAjustes((s) => s.voz);
  const { pensando, ultima, reiniciar, soltar } = useConversacion();

  useEffect(() => {
    reiniciar();
  }, [sesion.sesionId, reiniciar]);

  // Mientras formulas y planeas ya no está contestando: lo último que dijo no se queda flotando.
  const conversa = ['llegada', 'entrevista', 'riesgo'].includes(sesion.fase);
  useEffect(() => {
    if (!conversa) soltar();
  }, [conversa, sesion.fase, soltar]);

  useEffect(() => {
    if (voz && ultima) hablar(caso, ultima.texto);
    return callar;
  }, [voz, ultima, caso]);

  // Al entrar saluda; el motivo ya está en la remisión y nadie lo recita al sentarse.
  const saluda = sesion.fase === 'llegada' && sesion.eventos.length === 0;
  const dicho = pensando ? null : ultima ? ultima.texto : saluda ? saludoDe(caso) : null;
  const burbuja = dicho
    ? partes(caso, dicho)
        .filter((p) => p.texto)
        .map((p) => (p.quien === caso.paciente.nombre ? p.texto : `${p.quien}: ${p.texto}`))
        .join(' ')
    : null;
  const { visible, escribiendo } = useTipeo(burbuja, ritmoHabla(caso, voz));
  const respiracion = `${Math.max(2.2, 5.4 - vivo.ansiedad * 0.03).toFixed(2)}s`;
  const nino = caso.paciente.edad < 13;

  const variantes = fotosPaciente(caso);
  const fotos = { fondo: fotoConsultorio(caso.ficha.especialidad), cuerpo: variantes.neutral, variantes };
  const sillon = fotoSillon(caso.ficha.especialidad);
  const seFue = sesion.fase === 'revision' && !!sillon;
  const expresion = expresionDe(estado);
  const expresionVisible: Expresion = fotos.variantes[expresion] ? expresion : 'neutral';
  const globo = (pensando || burbuja) && (
    <div
      className={`globo${pensando ? ' pensando' : ''}${escribiendo ? ' tipeando' : ''}`}
      aria-live="polite"
      aria-label={burbuja && !pensando ? burbuja : undefined}
    >
      {pensando ? (
        <span className="puntos" aria-label={`${caso.paciente.nombre} está pensando`}>
          <i />
          <i />
          <i />
        </span>
      ) : (
        <span aria-hidden="true">«{visible}{escribiendo ? '' : '»'}</span>
      )}
    </div>
  );

  if (fotos.fondo && fotos.cuerpo) {
    return (
      <section
        className={`escena escena-foto momento-${momento}${llueve ? ' llueve' : ''}${inmersiva ? ' escena-inm' : ''}`}
        aria-label={
          seFue
            ? `Consultorio: ${caso.paciente.nombre} ya se fue y el sillón está vacío`
            : `Consultorio: ${caso.paciente.nombre} ${caso.paciente.sexo === 'F' ? 'sentada' : 'sentado'} frente a ti`
        }
      >
        <img className="ef-relleno" src={fotos.fondo} alt="" aria-hidden="true" draggable={false} />
        <div className="escena-cuarto">
          <img className="ef-fondo" src={fotos.fondo} alt="" draggable={false} />
          <div className="e-rayos" aria-hidden="true" />
          <div className="e-polvo" aria-hidden="true">
            {Array.from({ length: 9 }, (_, i) => (
              <i key={i} style={{ '--i': i } as CSSProperties} />
            ))}
          </div>
          <div
            className={`ef-paciente estilo-${caso.personalidad.estilo}${nino ? ' nino' : ''}`}
            style={{ '--respiracion': respiracion } as CSSProperties}
          >
            {/* Al terminar, el sillón queda vacío. La foto del paciente sigue dando el ancho. */}
            {seFue && <img className="ef-sillon" src={sillon} alt="" draggable={false} />}
            <div className={`respira${seFue ? ' se-fue' : ''}`}>
              {EXPRESIONES.filter((ex) => fotos.variantes[ex]).map((ex) => (
                <img
                  key={ex}
                  className={`ef-cuerpo${ex === expresionVisible ? ' activa' : ''}`}
                  data-expresion={ex}
                  src={fotos.variantes[ex]}
                  alt=""
                  draggable={false}
                />
              ))}
            </div>
          </div>
          {globo}
        </div>
      </section>
    );
  }

  return (
    <section
      className={`escena momento-${momento}${llueve ? ' llueve' : ''}${inmersiva ? ' escena-inm' : ''}`}
      aria-label="Consultorio"
    >
      <div className="escena-cuarto">
        <div className="e-rayos" aria-hidden="true" />
        <div className="e-polvo" aria-hidden="true">
          {Array.from({ length: 9 }, (_, i) => (
            <i key={i} style={{ '--i': i } as CSSProperties} />
          ))}
        </div>
        <svg className="escena-capa" viewBox="0 0 800 340" aria-hidden="true">
          <defs>
            <linearGradient id="cielo" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" className="cielo-1" />
              <stop offset="1" className="cielo-2" />
            </linearGradient>
            <radialGradient id="luz-lampara">
              <stop offset="0" stopColor="#ffd38a" stopOpacity="0.55" />
              <stop offset="1" stopColor="#ffd38a" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="800" height="250" className="e-pared" />
          <rect y="205" width="800" height="45" className="e-zocalo" />
          <rect y="250" width="800" height="90" className="e-piso" />
          {Array.from({ length: 14 }, (_, i) => (
            <line key={i} x1={i * 60} y1="250" x2={i * 60 - 30} y2="340" className="e-tabla" />
          ))}
          <ellipse cx="400" cy="300" rx="240" ry="32" className="e-alfombra" />
          {/* ventana */}
          <rect x="40" y="30" width="170" height="150" fill="url(#cielo)" />
          <circle cx="168" cy="72" r="14" className="e-astro" />
          <g className="e-lluvia">
            {Array.from({ length: 12 }, (_, i) => (
              <line key={i} x1={50 + i * 14} y1="40" x2={44 + i * 14} y2="170" />
            ))}
          </g>
          <rect x="40" y="30" width="170" height="150" className="e-marco" />
          <line x1="125" y1="30" x2="125" y2="180" className="e-marco" />
          <line x1="40" y1="105" x2="210" y2="105" className="e-marco" />
          <rect x="26" y="22" width="26" height="170" rx="4" className="e-cortina" />
          <rect x="198" y="22" width="26" height="170" rx="4" className="e-cortina" />
          {/* lámpara */}
          <circle cx="262" cy="150" r="110" fill="url(#luz-lampara)" className="e-luz" />
          <line x1="262" y1="140" x2="262" y2="250" className="e-poste" />
          <path d="M240 112h44l10 32h-64z" className="e-pantalla" />
          {/* diploma y cuadro */}
          <rect x="310" y="46" width="84" height="60" rx="2" className="e-marco-cuadro" />
          <rect x="318" y="54" width="68" height="44" className="e-papel" />
          <circle cx="372" cy="88" r="6" className="e-sello" />
          <rect x="420" y="40" width="96" height="72" rx="2" className="e-marco-cuadro" />
          <path d="M428 104l22-30 16 18 12-12 30 24z" className="e-paisaje" />
          {/* biblioteca */}
          <rect x="612" y="36" width="156" height="214" rx="3" className="e-mueble" />
          {[86, 138, 190].map((y) => (
            <rect key={y} x="620" y={y} width="140" height="6" className="e-repisa" />
          ))}
          {[
            [626, 50, 12, 36, '#7a5c4f'], [640, 46, 10, 40, '#4f6f5f'], [652, 54, 14, 32, '#a9822f'],
            [668, 48, 9, 38, '#6b5b8c'], [700, 58, 30, 28, '#c9785f'], [626, 104, 16, 34, '#5c7da0'],
            [644, 100, 10, 38, '#8a6f9e'], [656, 108, 12, 30, '#4f6f5f'], [720, 104, 12, 34, '#7a5c4f'],
            [734, 110, 14, 28, '#a9822f'], [630, 156, 40, 30, '#d9cdb6'], [690, 152, 12, 34, '#6b5b8c'],
            [704, 156, 10, 30, '#a0645c'],
          ].map(([x, y, w, h, c], i) => (
            <rect key={i} x={x as number} y={y as number} width={w as number} height={h as number} fill={c as string} rx="1" />
          ))}
          {/* planta */}
          <ellipse cx="574" cy="200" rx="22" ry="34" className="e-hoja" />
          <ellipse cx="556" cy="210" rx="12" ry="26" className="e-hoja e-hoja-2" transform="rotate(-25 556 210)" />
          <ellipse cx="592" cy="210" rx="12" ry="26" className="e-hoja e-hoja-2" transform="rotate(25 592 210)" />
          <path d="M556 226h36l-5 30h-26z" className="e-maceta" />
          {/* respaldo del sillón */}
          <rect x="304" y="104" width="192" height="160" rx="44" className="e-sillon" />
        </svg>

        <div
          className={`escena-paciente estilo-${caso.personalidad.estilo}${nino ? ' nino' : ''}`}
          style={{ '--respiracion': respiracion } as CSSProperties}
        >
          <div className="respira">
            <Retrato caso={caso} />
          </div>
        </div>

        <svg className="escena-capa escena-frente" viewBox="0 0 800 340" aria-hidden="true">
          <rect x="282" y="182" width="50" height="96" rx="20" className="e-sillon-brazo" />
          <rect x="468" y="182" width="50" height="96" rx="20" className="e-sillon-brazo" />
          <rect x="318" y="238" width="164" height="42" rx="14" className="e-sillon" />
          <rect x="306" y="276" width="10" height="14" className="e-pata" />
          <rect x="484" y="276" width="10" height="14" className="e-pata" />
          {/* mesa auxiliar */}
          <rect x="528" y="226" width="70" height="8" rx="2" className="e-mueble" />
          <rect x="560" y="234" width="6" height="50" className="e-mueble" />
          <rect x="538" y="206" width="30" height="20" rx="2" className="e-panuelos" />
          <path d="M546 206c2-8 10-8 12 0" className="e-panuelo" />
          <rect x="576" y="208" width="12" height="18" rx="2" className="e-vaso" />
          {/* libreta y taza del terapeuta */}
          <g transform="rotate(-8 140 320)">
            <rect x="60" y="292" width="170" height="80" rx="4" className="e-libreta" />
            {[306, 318, 330, 342].map((y) => (
              <line key={y} x1="74" y1={y} x2="216" y2={y} className="e-renglon" />
            ))}
            <line x1="150" y1="300" x2="240" y2="352" className="e-lapiz" />
          </g>
          <ellipse cx="702" cy="318" rx="26" ry="8" className="e-plato" />
          <rect x="684" y="286" width="36" height="32" rx="6" className="e-taza" />
          <path d="M720 294c10 0 10 16 0 16" className="e-asa" />
        </svg>

        {(pensando || burbuja) && (
          <div
            className={`globo${pensando ? ' pensando' : ''}${escribiendo ? ' tipeando' : ''}`}
            aria-live="polite"
            aria-label={burbuja && !pensando ? burbuja : undefined}
          >
            {pensando ? (
              <span className="puntos" aria-label={`${caso.paciente.nombre} está pensando`}>
                <i />
                <i />
                <i />
              </span>
            ) : (
              <span aria-hidden="true">«{visible}{escribiendo ? '' : '»'}</span>
            )}
          </div>
        )}
      </div>

    </section>
  );
}
