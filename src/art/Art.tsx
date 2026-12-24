import { useState } from 'react';
import { t } from '@/i18n';

/**
 * Resuelve una ruta de arte declarada en el caso (p. ej. "art/cases/lucia/avatar.png")
 * contra la carpeta src/art. Vite necesita rutas estáticas, así que usamos la URL del
 * módulo base. En desarrollo y producción las imágenes viven bajo /src/art.
 */
function resolverRuta(ruta: string): string {
  const limpia = ruta.replace(/^art\//, '');
  return new URL(`./${limpia}`, import.meta.url).href;
}

interface ArtProps {
  ruta?: string;
  alt: string;
  className?: string;
  /** Si es un avatar redondo. */
  avatar?: boolean;
  /** Si la imagen falta, no muestra nada en lugar del aviso para el diseñador. */
  opcional?: boolean;
}

/**
 * Muestra una ilustración del caso. Si el archivo no existe o no carga,
 * muestra un placeholder neutro con el nombre del archivo esperado,
 * sin romper el flujo (criterio de aceptación de la sección 11).
 */
export function Art({ ruta, alt, className, avatar, opcional }: ArtProps) {
  const [error, setError] = useState(false);
  const base = avatar ? 'avatar' : 'art';
  const cls = [base, className].filter(Boolean).join(' ');

  if (!ruta || error) {
    if (opcional) return null;
    return (
      <div
        className={`${cls} art-placeholder`}
        role="img"
        aria-label={alt}
        data-testid="art-placeholder"
      >
        <span>
          {t.comun.imagenFalta}
          <br />
          {ruta ?? '—'}
        </span>
      </div>
    );
  }

  return (
    <img
      className={cls}
      src={resolverRuta(ruta)}
      alt={alt}
      onError={() => setError(true)}
    />
  );
}
