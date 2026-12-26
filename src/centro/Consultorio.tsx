import { useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '@/app/store';
import { ir } from '@/app/router';
import { Reloj } from '@/app/Reloj';
import { Stepper } from '@/app/Stepper';
import { relojAgotado, tiempoRestante } from '@/engine/engine';
import type { Caso } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { Llegada } from '@/phases/Llegada';
import { Entrevista } from '@/phases/Entrevista';
import { Riesgo } from '@/phases/Riesgo';
import { Formulacion } from '@/phases/Formulacion';
import { Plan } from '@/phases/Plan';
import { Revision } from '@/phases/Revision';
import { t } from '@/i18n';
import { llueveEn, momentoDelDia, useAhora } from '@/paciente/vivo';
import { toques, useAmbiente } from '@/paciente/ambiente';
import { useAjustes } from '@/app/ajustes';
import { Ajustes } from './Ajustes';
import { usePausa } from './estadoPausa';
import { useRecorrido, useToca } from './estadoRecorrido';
import { Recorrido, type Paso } from './Recorrido';
import { TurnoActual } from './TurnoActual';
import { NotasSesion, notasDe } from './NotasSesion';
import { motivoCita } from '@/paciente/encuadre';
import { Nivel } from './ExpedienteCard';
import { EscenaConsultorio } from './EscenaConsultorio';
import { LecturaPaciente } from './LecturaPaciente';
import { Icono } from './Icono';
import { usePacienteAutonomo } from '@/paciente/autonomo';
import { decirEnEscena, useConversacion } from '@/paciente/conversacion';
import { estadoAnimico, fraseCuidado } from '@/paciente/mood';
import type { Cuidado } from '@/engine/types';

export function Consultorio() {
  const sesion = useStore((s) => s.sesion);
  const caso = useStore((s) => s.caso);

  if (!sesion || !caso || sesion.fase === 'inicio') {
    return (
      <div className="vista">
        <header className="vista-cab">
          <h1>{t.centro.areas.consultorio.nombre}</h1>
        </header>
        <TurnoActual />
      </div>
    );
  }

  return <ConsultaInmersiva caso={caso} sesion={sesion} />;
}

/** Lo que hay en el consultorio, contado la primera vez que entras. */
function pasosConsulta(caso: Caso, fase: SesionEstado['fase'], conPaciente: boolean): Paso[] {
  const c = t.recorrido.consulta;
  const con = (p: { titulo: string; texto: string }) => ({
    titulo: p.titulo.replace('{nombre}', caso.paciente.nombre),
    texto: p.texto.replace('{nombre}', caso.paciente.nombre),
  });
  const pasos: Paso[] = [
    { ...con(c.paciente), lado: 'abajo', luz: '.ef-paciente, .escena-paciente' },
    { ...con(c.cuidado), lado: 'arriba', luz: '.inm-cuidado' },
    { ...con(c.libreta), lado: 'arriba', luz: '.inm-libreta' },
    { ...con(c.tiempo), lado: 'abajo', luz: '.inm-acciones' },
    { ...con(fase === 'llegada' ? c.mesa : c.mesaDespues), lado: 'arriba', luz: '.inm-mesa' },
  ];
  return conPaciente ? pasos : pasos.slice(2);
}

/** Minutos en que alguien toca la puerta para avisar cuánto queda. */
const AVISOS_TIEMPO = [15, 5];

/** Avisa una vez al cruzar cada marca, como lo haría la recepción del centro. */
function useAvisoTiempo(restante: number, conPaciente: boolean, sonido: boolean): number | null {
  const previo = useRef(restante);
  const [aviso, setAviso] = useState<number | null>(null);
  useEffect(() => {
    const cruzo = AVISOS_TIEMPO.some((m) => previo.current > m && restante <= m);
    previo.current = restante;
    if (!cruzo || !conPaciente || restante === 0) return;
    setAviso(restante);
    if (sonido) toques();
  }, [restante, conPaciente, sonido]);
  useEffect(() => {
    if (aviso === null) return;
    const id = window.setTimeout(() => setAviso(null), 8000);
    return () => window.clearTimeout(id);
  }, [aviso]);
  return aviso;
}

/** La sesión a pantalla completa: el cuarto arriba, la mesa de trabajo abajo. */
function ConsultaInmersiva({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const [cajon, setCajon] = useState(false);
  usePacienteAutonomo(caso, sesion);
  const cuidarStore = useStore((s) => s.cuidar);
  const cuidar = (tipo: Cuidado) => {
    const conv = useConversacion.getState();
    cuidarStore(tipo);
    if (tipo === 'silencio') {
      // Un silencio respetuoso le da espacio para hablar por iniciativa propia.
      conv.marcar(40000);
      return;
    }
    // Agradece (o rechaza) el gesto sin pasar por «está pensando».
    conv.marcar();
    const st = useStore.getState();
    if (!st.sesion || conv.pensando) return;
    const frase = fraseCuidado(caso, estadoAnimico(caso, st.sesion).reaccion);
    if (frase) decirEnEscena(caso, frase, tipo === 'agua' ? 'Recibe el vaso de agua.' : 'Mira la caja de pañuelos.');
  };
  const conPaciente = ['llegada', 'entrevista', 'riesgo'].includes(sesion.fase);
  const ahora = useAhora(60000);
  const momento = momentoDelDia(ahora);
  const { ambiente, realista } = useAjustes();
  useAmbiente(ambiente, llueveEn(ahora));
  const tiempo = useAvisoTiempo(tiempoRestante(sesion), conPaciente, ambiente);
  const pausar = usePausa((s) => s.abrir);
  const escribirNotas = useStore((s) => s.escribirNotas);
  const registros = realista && sesion.fase !== 'revision' ? null : notasDe(caso, sesion).length;

  // Espera a que se abra la escena antes de empezar a mostrarla.
  const vez = useRecorrido((s) => s.vez);
  const guiando = useToca('consulta', sesion.fase === 'llegada');
  const pasos = useMemo(() => pasosConsulta(caso, sesion.fase, conPaciente), [caso, sesion.fase, conPaciente]);
  const [llego, setLlego] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setLlego(true), 1200);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCajon(false);
    };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  }, []);

  useEffect(() => {
    document.getElementById('mesa')?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [sesion.fase]);

  return (
    <div className={`inmersivo fase-${sesion.fase} momento-${momento}`}>
      <div className="velo-entrada" aria-hidden="true" />

      <div className="inm-escena">
        <EscenaConsultorio caso={caso} sesion={sesion} inmersiva />

        <header className="inm-hud">
          <button type="button" className="inm-boton inm-salir" onClick={() => ir('/')}>
            <Icono nombre="flecha" />
            Salir a la sala
          </button>
          <div className="inm-paciente">
            <h1>
              {caso.paciente.nombre}, {caso.paciente.edad}
            </h1>
            <p>
              {caso.ficha.numero} · {t.centro.especialidades[caso.ficha.especialidad].nombre}
            </p>
          </div>
          <div className="inm-acciones">
            <button
              type="button"
              className="inm-boton inm-icono"
              title={t.cuidado.pausaBoton}
              onClick={() => pausar()}
            >
              <Icono nombre="pausa" />
              <span>{t.cuidado.pausaBoton}</span>
            </button>
            <Ajustes className="inm-boton inm-icono" />
            <Reloj reloj={sesion.reloj} />
          </div>
        </header>

        {tiempo !== null && (
          <p className="inm-aviso-tiempo" role="status">
            {t.reloj.quedan.replace('{min}', String(tiempo))}
          </p>
        )}

        <div className="inm-ruta">
          <Stepper fase={sesion.fase} />
        </div>

        <div className="inm-pie">
        <LecturaPaciente caso={caso} sesion={sesion} compacta />

        {conPaciente && (
          <div className="inm-cuidado" role="group" aria-label="Gestos de cuidado">
            <button type="button" className="inm-boton" onClick={() => cuidar('agua')}>
              <Icono nombre="agua" />
              Ofrecer agua
            </button>
            <button type="button" className="inm-boton" onClick={() => cuidar('panuelo')}>
              <Icono nombre="panuelo" />
              Ofrecer pañuelos
            </button>
            <button type="button" className="inm-boton" onClick={() => cuidar('silencio')}>
              <Icono nombre="silencio" />
              Dar un silencio
            </button>
          </div>
        )}

        <button
          type="button"
          className="inm-libreta"
          onClick={() => setCajon(true)}
          aria-expanded={cajon}
          aria-controls="cajon"
        >
          <Icono nombre="documento" />
          <span>Expediente y notas</span>
          {registros !== null && <span className="inm-libreta-n">{registros}</span>}
        </button>
        </div>
      </div>

      <main className="inm-mesa" id="mesa" tabIndex={-1}>
        <div className="inm-mesa-hoja" key={sesion.fase}>
          {relojAgotado(sesion) && sesion.fase === 'revision' && (
            <p role="alert" className="tope-aviso">
              {t.reloj.agotado}
            </p>
          )}
          <Fase caso={caso} sesion={sesion} />
        </div>
      </main>

      <aside id="cajon" className={`inm-cajon${cajon ? ' abierto' : ''}`} aria-label="Expediente y notas">
        {cajon && (
          <>
            <header className="cajon-cab">
              <div>
                <p className="eyebrow">Expediente {caso.ficha.numero}</p>
                <h2>{caso.titulo}</h2>
              </div>
              <button
                type="button"
                className="selector-cerrar"
                onClick={() => setCajon(false)}
                aria-label="Cerrar expediente"
              >
                <Icono nombre="cerrar" />
              </button>
            </header>
            <section className="ficha-lateral" aria-labelledby="ficha-h">
              <h3 id="ficha-h" className="lateral-titulo">
                {t.centro.consulta.ficha}
              </h3>
              <dl className="ficha-datos">
                <dt>{t.centro.expediente.ocupacion}</dt>
                <dd>{caso.paciente.ocupacion}</dd>
                <dt>{t.centro.expediente.ciudad}</dt>
                <dd>{caso.ciudad}</dd>
                <dt>{t.centro.expediente.nivel}</dt>
                <dd>
                  <Nivel valor={caso.ficha.dificultad} />
                </dd>
              </dl>
              <p className="ficha-motivo">{motivoCita(caso)}</p>
            </section>
            {conPaciente && !realista && <LecturaPaciente caso={caso} sesion={sesion} />}
            <section className="notas-propias">
              <label htmlFor="notas-propias" className="lateral-titulo">
                {t.centro.consulta.notasPropias}
              </label>
              <textarea
                id="notas-propias"
                maxLength={4000}
                placeholder={t.centro.consulta.notasPropiasAyuda}
                value={sesion.notasPropias ?? ''}
                onChange={(e) => escribirNotas(e.target.value)}
              />
            </section>
            <NotasSesion caso={caso} sesion={sesion} />
          </>
        )}
      </aside>
      {cajon && <div className="inm-velo" onClick={() => setCajon(false)} aria-hidden="true" />}
      {guiando && llego && !cajon && (
        <Recorrido
          key={vez}
          pasos={pasos}
          quieto=".inm-escena, .inm-mesa"
          alCerrar={() => {
            useRecorrido.getState().terminar('consulta');
            // Ese rato no cuenta como silencio con el paciente.
            useConversacion.getState().marcar();
          }}
        />
      )}
    </div>
  );
}

function Fase({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  switch (sesion.fase) {
    case 'llegada':
      return <Llegada caso={caso} sesion={sesion} />;
    case 'entrevista':
      return <Entrevista caso={caso} sesion={sesion} />;
    case 'riesgo':
      return <Riesgo caso={caso} sesion={sesion} />;
    case 'formulacion':
      return <Formulacion caso={caso} sesion={sesion} />;
    case 'plan':
      return <Plan caso={caso} sesion={sesion} />;
    case 'revision':
      return <Revision caso={caso} sesion={sesion} />;
    default:
      return null;
  }
}
