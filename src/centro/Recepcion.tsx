import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { useStore } from '@/app/store';
import { ir } from '@/app/router';
import { useAjustes } from '@/app/ajustes';
import { useEspecialidad } from '@/app/especialidad';
import { casosDe, casoPorId } from '@/cases';
import type { Caso } from '@/cases/schema';
import { cargarHistorial, cargarSesionActiva } from '@/persist/storage';
import { campana, useAmbiente } from '@/paciente/ambiente';
import { fotoConsultorio, fotosPaciente, fotoSillon } from '@/paciente/fotos';
import { gestoEspera, type Expresion } from '@/paciente/mood';
import { llueveEn, useAhora, useCada } from '@/paciente/vivo';
import { progresoActual, useProgreso } from '@/progreso/estado';
import { porContinuar } from '@/scoring/proceso';
import { t } from '@/i18n';
import { Agenda } from './Agenda';
import { Ajustes } from './Ajustes';
import { Carpeta } from './Carpeta';
import { LineasAyuda, Modal } from './Dialogos';
import { useLlamado } from './estadoLlamado';
import { Carnet, Libreta } from './Libreta';
import { useRecorrido, useToca } from './estadoRecorrido';
import { useMirada } from './mirada';
import { Recorrido, type Paso } from './Recorrido';
import { caja, contorno, fotoRecepcion, LUGAR, luzDe, type Punto } from './lugar';

const PISTA_KEY = 'psico-sim:pista-recepcion';
const R = t.recorrido.recepcion;
/** El recorrido va de izquierda a derecha y termina frente a quienes esperan. */
const PASOS: Paso[] = [
  { ...R.bienvenida, lado: 'abajo', x: LUGAR.inicio },
  { ...R.mostrador, lado: 'abajo', x: 12, luz: '.rec-agenda, .rec-archivo' },
  { ...R.afiche, lado: 'abajo', x: 25, luz: '.rec-afiche' },
  { ...R.letrero, lado: 'abajo', x: 44, luz: '.rec-servicio', alto: 3.6 },
  { ...R.estudio, lado: 'abajo', x: 90, luz: '.rec-biblioteca, .rec-supervision' },
  { ...R.carnet, lado: 'abajo', luz: '.carnet-tarjeta' },
  { ...R.pacientes, lado: 'arriba', x: 45, luz: '.rec-paciente:not(.ausente)', libre: true },
];

const reducido = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Con qué gesto se mueve cada paciente mientras espera. */
const INQUIETUD: Record<Caso['personalidad']['estilo'], Expresion[]> = {
  abatido: ['triste', 'tenso'],
  reservado: ['triste', 'tenso'],
  ansioso: ['tenso', 'triste'],
  defensivo: ['tenso', 'triste'],
  expresivo: ['aliviado', 'tenso'],
  colaborador: ['aliviado', 'triste'],
};

interface PacienteEnSalaProps {
  caso: Caso;
  i: number;
  inquieto: boolean;
  /** Se está levantando porque lo llamaste. */
  sale: boolean;
  /** Está en el consultorio: solo queda su sillón. */
  ausente: boolean;
  alTocar: () => void;
}

function PacienteEnSala({ caso, i, inquieto, sale, ausente, alTocar }: PacienteEnSalaProps) {
  const fotos = fotosPaciente(caso);
  const otra = INQUIETUD[caso.personalidad.estilo].map((e) => fotos[e]).find(Boolean);
  const silla = LUGAR.sillas[i];
  const alto = (caso.paciente.edad < 13 ? 1.14 : 1.34) * LUGAR.metro;
  const sillon = fotoSillon(caso.ficha.especialidad);
  const lugar = { left: `${silla.x}%`, bottom: `${100 - silla.y}%`, height: `${alto}%`, '--i': i } as CSSProperties;
  const vacio = sillon && (
    <span className="rec-cuerpo rec-vacio">
      <img src={sillon} alt="" draggable={false} />
    </span>
  );
  if (ausente)
    return (
      <span className="rec-paciente ausente" style={lugar} aria-hidden="true">
        {vacio}
        {/* Da el ancho del sillón. */}
        <span className="rec-cuerpo">{fotos.neutral && <img src={fotos.neutral} alt="" />}</span>
      </span>
    );
  return (
    <button
      type="button"
      className={`rec-paciente${inquieto && otra ? ' inquieto' : ''}${sale ? ' sale' : ''}`}
      style={lugar}
      onClick={alTocar}
      aria-label={`${caso.paciente.nombre}, ${caso.paciente.edad} años: ${caso.titulo}`}
    >
      {vacio}
      <span className="rec-cuerpo">
        {fotos.neutral && <img src={fotos.neutral} alt="" draggable={false} />}
        {otra && <img className="rec-otra" src={otra} alt="" draggable={false} />}
      </span>
      <span className="rec-nombre" aria-hidden="true">
        {caso.paciente.nombre}
      </span>
    </button>
  );
}

/** La recepción del centro: el inicio es un lugar, no una página. */
export function Recepcion() {
  const { especialidad, abrirSelector } = useEspecialidad();
  const ahora = useAhora(1000);
  const llueve = llueveEn(ahora);
  const luz = luzDe(ahora);
  const ambiente = useAjustes((s) => s.ambiente);
  useAmbiente(ambiente, llueve);

  const enMemoria = useStore((s) => (s.sesion && s.sesion.fase !== 'inicio' ? s.sesion : null));
  const [agenda, setAgenda] = useState(false);
  const [libreta, setLibreta] = useState(false);
  const [ayuda, setAyuda] = useState(false);
  const [carpeta, setCarpeta] = useState<Caso | null>(null);
  // Se lee de nuevo al cerrar la agenda: allí se puede descartar.
  const abierta = useMemo(() => enMemoria ?? cargarSesionActiva(), [enMemoria, agenda]);
  const casoAbierto = abierta ? casoPorId(abierta.casoId) : undefined;
  const historial = useMemo(() => cargarHistorial(), []);
  const atendidos = useMemo(() => new Set(historial.map((s) => s.casoId)), [historial]);
  const ritmo = useProgreso((s) => s.ritmo);
  const progreso = useMemo(() => progresoActual(ritmo), [ritmo]);

  const pacientes = useMemo(
    () => [...casosDe(especialidad)].sort((a, b) => a.ficha.dificultad - b.ficha.dificultad),
    [especialidad],
  );
  const sentados = pacientes.slice(0, LUGAR.sillas.length);
  const siguiente = sentados.find((c) => !atendidos.has(c.id)) ?? sentados[0];

  const { caso: llamado, enEspera, llamar } = useLlamado();
  const cuarto = useRef<HTMLDivElement>(null);
  const { centrar } = useMirada(cuarto, LUGAR.inicio);
  const guiando = useToca('recepcion');
  const { terminar, vez, compromiso } = useRecorrido();

  const [camino, setCamino] = useState<Punto | null>(null);
  const [aviso, setAviso] = useState('');
  const [inquieto, setInquieto] = useState(-1);
  const [pista, setPista] = useState(() => {
    try {
      return !localStorage.getItem(PISTA_KEY);
    } catch {
      return true;
    }
  });

  useCada(7000, () => {
    if (camino || llamado || !sentados.length) return;
    const i = Math.floor(Math.random() * sentados.length);
    if (sentados[i].id === abierta?.casoId) return;
    setInquieto(i);
    if (!pista && !guiando) setAviso(gestoEspera(sentados[i]).replace(/\.*$/, '.'));
    window.setTimeout(() => setInquieto(-1), 4200);
  });

  const yaSe = () => {
    if (guiando) terminar('recepcion');
    if (!pista) return;
    setPista(false);
    try {
      localStorage.setItem(PISTA_KEY, '1');
    } catch {
      // sin almacenamiento: la pista vuelve a salir la próxima vez
    }
  };

  /** Camina hacia un punto del cuarto y, al llegar, hace algo. */
  const caminar = (p: Punto, alLlegar: () => void) => {
    yaSe();
    if (camino) return;
    if (reducido()) {
      alLlegar();
      return;
    }
    centrar(p.x, 0.09);
    setCamino(p);
    window.setTimeout(alLlegar, 850);
  };

  const entrar = () => {
    if (!abierta) {
      yaSe();
      setAviso(t.centro.recepcion.puertaLibre);
      return;
    }
    caminar(LUGAR.pasos.puerta, () => {
      if (enMemoria || useStore.getState().cargarGuardada()) ir('/consultorio');
    });
  };

  // Turno llamado: suena, el paciente se levanta y caminas tras él a la puerta.
  useEffect(() => {
    if (!llamado) return;
    if (ambiente) campana();
    centrar(LUGAR.pasos.puerta.x, 0.035);
    if (reducido()) return;
    const id = window.setTimeout(() => setCamino(LUGAR.pasos.puerta), 1300);
    return () => window.clearTimeout(id);
  }, [llamado, ambiente, centrar]);

  const seg = ahora.getSeconds();
  const min = ahora.getMinutes();
  const plano = {
    '--px': `${camino?.x ?? 50}%`,
    '--py': `${camino?.y ?? 50}%`,
  } as CSSProperties;
  const consultorio = fotoConsultorio(especialidad);
  const areas = t.centro.areas;

  return (
    <main
      id="contenido"
      className={`recepcion luz-${luz}${llueve ? ' llueve' : ''}${camino ? ' caminando' : ''}`}
      aria-label={t.centro.nombre}
    >
      <h1 className="visually-hidden">{t.centro.nombre}</h1>

      <div className="rec-cuarto" ref={cuarto}>
        <div className="rec-plano" style={plano}>
          <img className="rec-foto" src={fotoRecepcion(luz)} alt="" draggable={false} />

          <div className="rec-vano" style={{ clipPath: contorno(LUGAR.vano) }} aria-hidden="true">
            {consultorio && <img src={consultorio} alt="" draggable={false} />}
          </div>
          {llueve && <div className="rec-lluvia" style={{ clipPath: contorno(LUGAR.ventana) }} aria-hidden="true" />}

          <div className="rec-reloj" style={caja(LUGAR.reloj)} aria-hidden="true">
            <i style={{ transform: `rotate(${(ahora.getHours() % 12) * 30 + min * 0.5}deg)` }} />
            <i style={{ transform: `rotate(${min * 6 + seg * 0.1}deg)` }} />
            <i style={{ transform: `rotate(${seg * 6}deg)` }} />
          </div>
          <div className={`rec-tv${llamado ? ' llama' : ''}`} style={caja(LUGAR.tv)} aria-hidden="true">
            <span>{llamado ? t.centro.recepcion.pase : t.centro.recepcion.siguiente}</span>
            <strong>{(llamado ?? siguiente)?.ficha.numero ?? '—'}</strong>
          </div>

          {/* El orden de los botones es el recorrido con el teclado. */}
          <button type="button" className="rec-objeto rec-servicio" style={caja(LUGAR.servicio)} onClick={() => {
              yaSe();
              abrirSelector();
            }}>
            {t.centro.especialidades[especialidad].nombre}
            <span className="visually-hidden">. {t.centro.especialidad.cambiar} {t.centro.especialidad.tuya.toLowerCase()}</span>
          </button>

          {sentados.map((c, i) => (
            <PacienteEnSala
              key={c.id}
              caso={c}
              i={i}
              inquieto={inquieto === i}
              sale={llamado?.id === c.id}
              ausente={c.id === abierta?.casoId && llamado?.id !== c.id}
              alTocar={() => {
                yaSe();
                setCarpeta(c);
              }}
            />
          ))}

          <button
            type="button"
            className={`rec-objeto rec-puerta${casoAbierto ? ' ocupada' : ''}`}
            style={caja(LUGAR.puerta)}
            onClick={entrar}
            aria-label={
              casoAbierto
                ? t.centro.recepcion.puertaOcupada.replace('{nombre}', casoAbierto.paciente.nombre)
                : `${areas.consultorio.nombre}: ${t.centro.turno.libre.toLowerCase()}`
            }
          >
            <span className="rec-etiqueta" aria-hidden="true">
              {casoAbierto
                ? t.centro.recepcion.puertaOcupada.replace('{nombre}', casoAbierto.paciente.nombre)
                : t.centro.turno.libre}
            </span>
          </button>
          <button
            type="button"
            className="rec-objeto rec-agenda"
            style={caja(LUGAR.agenda)}
            onClick={() => {
              yaSe();
              setAgenda(true);
            }}
            aria-label={t.centro.recepcion.agenda}
          >
            <span className="rec-etiqueta" aria-hidden="true">
              {t.centro.recepcion.agenda}
            </span>
          </button>
          <button
            type="button"
            className="rec-objeto rec-archivo"
            style={caja(LUGAR.archivo)}
            onClick={() => caminar(LUGAR.pasos.archivo, () => ir('/archivo'))}
            aria-label={areas.archivo.nombre}
          >
            <span className="rec-etiqueta" aria-hidden="true">
              {areas.archivo.descripcion}
            </span>
          </button>
          <button
            type="button"
            className="rec-objeto rec-afiche"
            style={caja(LUGAR.afiche)}
            onClick={() => {
              yaSe();
              setAyuda(true);
            }}
            aria-label={t.centro.recepcion.ayuda}
          />
          <button
            type="button"
            className="rec-objeto rec-biblioteca"
            style={caja(LUGAR.biblioteca)}
            onClick={() => caminar(LUGAR.pasos.biblioteca, () => ir('/biblioteca'))}
            aria-label={areas.biblioteca.nombre}
          >
            <span className="rec-etiqueta" aria-hidden="true">
              {areas.biblioteca.descripcion}
            </span>
          </button>
          <button
            type="button"
            className="rec-objeto rec-supervision"
            style={caja(LUGAR.supervision)}
            onClick={() => caminar(LUGAR.pasos.supervision, () => ir('/supervision'))}
            aria-label={areas.supervision.nombre}
          >
            <span className="rec-etiqueta" aria-hidden="true">
              {areas.supervision.descripcion}
            </span>
          </button>
        </div>
      </div>

      <Carnet
        progreso={progreso}
        alAbrir={() => {
          yaSe();
          setLibreta(true);
        }}
      />
      <div className="rec-hud">
        <div className="inm-acciones">
          <Ajustes className="inm-boton inm-icono" />
        </div>
      </div>

      <p className="rec-aviso" role="status">
        {llamado
          ? t.centro.recepcion.llamando.replace('{nombre}', llamado.paciente.nombre)
          : guiando || !compromiso
            ? ''
            : pista
              ? t.centro.recepcion.pista
              : aviso}
      </p>
      <div className="rec-velo" aria-hidden="true" />

      {guiando && !llamado && (
        <Recorrido
          key={vez}
          pasos={PASOS}
          quieto=".rec-cuarto, .rec-hud, .rec-carnet"
          alMirar={(p) => p.x !== undefined && centrar(p.x, 0.05)}
          alRechazar={() => terminar('recepcion', 'consulta')}
          alCerrar={yaSe}
        />
      )}

      {agenda && (
        <Agenda
          pacientes={pacientes}
          alCerrar={() => setAgenda(false)}
          alElegir={(c) => {
            setAgenda(false);
            setCarpeta(c);
          }}
          alRetomar={() => {
            setAgenda(false);
            entrar();
          }}
          alVerTodos={() => ir('/sala-espera')}
          alVerLibreta={() => {
            setAgenda(false);
            setLibreta(true);
          }}
        />
      )}
      {libreta && (
        <Libreta
          progreso={progreso}
          pacientes={pacientes.filter((c) => c.id !== abierta?.casoId)}
          alCerrar={() => setLibreta(false)}
          alElegir={(c) => {
            setLibreta(false);
            setCarpeta(c);
          }}
        />
      )}
      {carpeta && !enEspera && (
        <Carpeta
          caso={carpeta}
          mejor={progreso.mejores.get(carpeta.id)}
          previa={porContinuar(carpeta, historial)}
          alCerrar={() => setCarpeta(null)}
          alLlamar={(previa) => {
            setCarpeta(null);
            llamar(carpeta, { previa });
          }}
        />
      )}
      {ayuda && (
        <Modal titulo={t.centro.recepcion.ayuda} alCerrar={() => setAyuda(false)}>
          <p>{t.centro.recepcion.ayudaTexto}</p>
          <LineasAyuda />
          <div className="btn-row">
            <button type="button" className="btn primary" onClick={() => setAyuda(false)}>
              {t.centro.especialidad.cerrar}
            </button>
            <button type="button" className="btn" onClick={() => ir('/biblioteca')}>
              {t.centro.recepcion.protocoloIr}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}
