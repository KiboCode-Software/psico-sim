import { useEffect, useState } from 'react';

const KEY = 'psico-sim:theme';
export type Tema = 'claro' | 'oscuro';

function temaInicial(): Tema {
  const guardado = localStorage.getItem(KEY);
  if (guardado === 'claro' || guardado === 'oscuro') return guardado;
  const prefiereOscuro =
    window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  return prefiereOscuro ? 'oscuro' : 'claro';
}

export function useTheme() {
  const [tema, setTema] = useState<Tema>(() => temaInicial());

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-theme',
      tema === 'oscuro' ? 'dark' : 'light',
    );
    localStorage.setItem(KEY, tema);
  }, [tema]);

  const alternar = () => setTema((x) => (x === 'oscuro' ? 'claro' : 'oscuro'));
  return { tema, alternar };
}
