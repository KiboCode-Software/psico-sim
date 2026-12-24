import { useEffect, useState } from 'react';

/**
 * Router mínimo por hash (#/ruta). No necesita servidor: funciona en el
 * build estático y al abrir el archivo desde cualquier carpeta.
 */
function leer(): string {
  const h = window.location.hash.replace(/^#/, '');
  return h || '/';
}

export function ir(ruta: string): void {
  if (leer() !== ruta) window.location.hash = ruta;
}

export function useRuta(): string {
  const [ruta, setRuta] = useState(leer);
  useEffect(() => {
    const alCambiar = () => {
      setRuta(leer());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', alCambiar);
    return () => window.removeEventListener('hashchange', alCambiar);
  }, []);
  return ruta;
}
