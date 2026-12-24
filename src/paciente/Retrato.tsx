import { useState } from 'react';
import type { Caso } from '@/cases/schema';
import { colorRopa } from './mood';

function resolver(ruta: string): string {
  return new URL(`../art/${ruta.replace(/^art\//, '')}`, import.meta.url).href;
}

/** Retrato del paciente para las escenas. Sin imagen, dibuja una silueta. */
export function Retrato({ caso, className }: { caso: Caso; className?: string }) {
  const [error, setError] = useState(false);
  const cls = ['retrato', className].filter(Boolean).join(' ');
  if (error) {
    const ropa = colorRopa(caso.id);
    return (
      <svg className={`${cls} retrato-silueta`} viewBox="0 0 100 100" aria-hidden="true">
        <path d="M14 100c2-22 17-33 36-33s34 11 36 33z" fill={ropa} />
        <circle cx="50" cy="40" r="19" fill="#c9a98a" />
        <path d="M31 38c0-13 9-21 19-21s19 8 19 21c-5-7-11-9-19-9s-14 2-19 9z" fill="#3b2f2a" />
        <text x="50" y="92" textAnchor="middle" fontSize="12" fill="#fff" fontFamily="sans-serif">
          {caso.paciente.nombre.charAt(0)}
        </text>
      </svg>
    );
  }
  return (
    <img
      className={cls}
      src={resolver(caso.avatar)}
      alt=""
      draggable={false}
      onError={() => setError(true)}
    />
  );
}
