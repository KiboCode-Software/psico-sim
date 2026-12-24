/** Iconos lineales del centro. Para añadir uno, agrega su trazo en TRAZOS. */
const TRAZOS = {
  recepcion: 'M4 18h16M6 18a6 6 0 0 1 12 0M12 9V7M10 7h4',
  sala: 'M7 4v9h10V4M5 13h14v3H5zM7 16v4M17 16v4',
  consultorio:
    'M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3M3 12a2 2 0 0 1 4 0v3h10v-3a2 2 0 0 1 4 0v5H3zM6 17v2M18 17v2',
  archivo: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18',
  biblioteca: 'M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 0 2 2h13M8 7h7M8 11h5',
  supervision:
    'M9 3h6v3H9zM8 4.5H6a1 1 0 0 0-1 1V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V5.5a1 1 0 0 0-1-1h-2M9 13l2 2 4-4',
  buscar: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM20 20l-4-4',
  sol: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M5 19l1.5-1.5M17.5 6.5 19 5',
  luna: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  alerta: 'M12 3l9 16H3zM12 10v4M12 17h.01',
  flecha: 'M5 12h14M13 6l6 6-6 6',
  telefono:
    'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z',
  documento: 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5',
  hoja: 'M12 21V11M12 12C12 7 8.5 4.5 4 4.5 4 9.5 7.5 12 12 12zM12 10c0-4.2 3-6.6 7.5-6.6 0 4.2-3 6.6-7.5 6.6z',
  cerebro:
    'M9 4a3 3 0 0 0-3 3v.5A3 3 0 0 0 4 10.5a3 3 0 0 0 1 2.2A3 3 0 0 0 7 18a3 3 0 0 0 5 2V5a3 3 0 0 0-3-1zM15 4a3 3 0 0 1 3 3v.5a3 3 0 0 1 2 3 3 3 0 0 1-1 2.2A3 3 0 0 1 17 18a3 3 0 0 1-5 2',
  maletin: 'M4 8h16v11H4zM9 8V6a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M4 13h16',
  balanza: 'M12 4v16M8 20h8M5 7h14M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z',
  comunidad:
    'M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20a6 6 0 0 1 12 0M10 20a6 6 0 0 1 12 0',
  check: 'M5 12l5 5L20 7',
  cerrar: 'M6 6l12 12M18 6 6 18',
  agua: 'M7 4h10l-1.5 16h-7zM7.6 9h8.8',
  panuelo: 'M5 9h14v10H5zM9 9c0-3 1.5-5 3-5s3 2 3 5',
  silencio: 'M12 15a3 3 0 0 0 3-3V6a3 3 0 0 0-6 0v6a3 3 0 0 0 3 3zM6 11a6 6 0 0 0 12 0M4 4l16 16',
  pausa: 'M9 5v14M15 5v14',
  ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM9 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
} as const;

export type IconoNombre = keyof typeof TRAZOS;

export function Icono({ nombre, className }: { nombre: IconoNombre; className?: string }) {
  return (
    <svg
      className={['icono', className].filter(Boolean).join(' ')}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      <path d={TRAZOS[nombre]} />
    </svg>
  );
}
