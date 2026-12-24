import { t } from '@/i18n';
import { RELOJ_MAX } from '@/engine/types';

const R = 19;
const C = 2 * Math.PI * R;

/** Reloj de pared del consultorio: el arco avanza con los minutos de sesión. */
export function Reloj({ reloj }: { reloj: number }) {
  const usado = Math.min(RELOJ_MAX, Math.max(0, reloj));
  const restante = RELOJ_MAX - usado;
  const nivel = restante <= 5 ? 'danger' : restante <= 15 ? 'warn' : '';
  return (
    <div
      className={`reloj ${nivel}`}
      role="progressbar"
      aria-label={`${t.reloj.restante}: ${restante} ${t.reloj.minutos}`}
      aria-valuemin={0}
      aria-valuemax={RELOJ_MAX}
      aria-valuenow={usado}
    >
      <svg className="reloj-dial" viewBox="0 0 48 48" aria-hidden="true">
        <circle className="dial-cara" cx="24" cy="24" r="23" />
        {Array.from({ length: 12 }, (_, i) => (
          <line
            key={i}
            className="dial-marca"
            x1="24"
            y1={i % 3 === 0 ? 8 : 9.5}
            x2="24"
            y2="11.5"
            transform={`rotate(${i * 30} 24 24)`}
          />
        ))}
        <circle className="dial-pista" cx="24" cy="24" r={R} />
        <circle
          className="dial-arco"
          cx="24"
          cy="24"
          r={R}
          strokeDasharray={C}
          strokeDashoffset={C * (1 - usado / RELOJ_MAX)}
          transform="rotate(-90 24 24)"
        />
        <line
          className="dial-aguja"
          x1="24"
          y1="24"
          x2="24"
          y2="13"
          transform={`rotate(${(usado / RELOJ_MAX) * 360} 24 24)`}
        />
        <circle className="dial-centro" cx="24" cy="24" r="1.8" />
      </svg>
      <span className="reloj-texto">
        <span className="reloj-min">{restante}</span>
        <span className="reloj-label">{t.centro.consulta.minRestantes}</span>
      </span>
    </div>
  );
}
