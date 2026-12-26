import { useEffect } from 'react';
import { useRuta } from './router';
import { useTheme } from './useTheme';
import { Shell } from '@/centro/Shell';
import { areaPorRuta } from '@/centro/areas';
import { Logros } from '@/centro/Libreta';
import { Llamado } from '@/centro/Llamado';
import { useLlamado } from '@/centro/estadoLlamado';
import { SelectorEspecialidad } from '@/centro/SelectorEspecialidad';
import { t } from '@/i18n';
import { Compromiso, Pausa } from '@/centro/Dialogos';
import { TAMANOS, useAjustes } from './ajustes';
import { useStore } from './store';
import './styles.css';

export function App() {
  const ruta = useRuta();
  const { tema, alternar } = useTheme();
  const area = areaPorRuta(ruta);
  const Vista = area.componente;
  const sesion = useStore((s) => s.sesion);
  const caso = useStore((s) => s.caso);
  const llamando = useLlamado((s) => s.caso !== null);
  // La recepción y la consulta ocupan toda la pantalla: no hay menú ni barra.
  const enConsulta = area.id === 'consultorio' && sesion && caso && sesion.fase !== 'inicio';
  const enRecepcion = area.id === 'recepcion';
  const inmersivo = enConsulta || enRecepcion;

  useEffect(() => {
    document.title = `${area.nombre} · ${t.centro.nombre}`;
  }, [area]);

  const letra = useAjustes((s) => s.letra);
  useEffect(() => {
    document.documentElement.style.setProperty('--letra', String(TAMANOS[letra]));
  }, [letra]);

  return (
    <>
      {inmersivo ? (
        <Vista />
      ) : (
        <Shell key={area.id} area={area} tema={tema} alternarTema={alternar}>
          <Vista />
        </Shell>
      )}
      <SelectorEspecialidad />
      <Llamado enRecepcion={enRecepcion} />
      {!enConsulta && !llamando && <Logros />}
      <Compromiso />
      <Pausa />
    </>
  );
}
