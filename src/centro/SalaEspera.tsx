import { useMemo, useState } from 'react';
import { casosDe, casoPorId } from '@/cases';
import { useEspecialidad } from '@/app/especialidad';
import { AREAS_CLINICAS, type AreaClinica } from '@/cases/schema';
import { normalizar } from '@/scoring/normalize';
import { cargarHistorial } from '@/persist/storage';
import { numeroDe, porContinuar } from '@/scoring/proceso';
import { t } from '@/i18n';
import { useLlamado } from './estadoLlamado';
import { ExpedienteCard, nivelTexto } from './ExpedienteCard';
import { Icono } from './Icono';

type FiltroArea = 'todas' | AreaClinica;

export function SalaEspera() {
  const { especialidad, abrirSelector } = useEspecialidad();
  const casos = casosDe(especialidad);
  const [area, setArea] = useState<FiltroArea>('todas');
  const [nivel, setNivel] = useState(0);
  const [q, setQ] = useState('');

  const filtrados = useMemo(() => {
    const consulta = normalizar(q);
    return casos.filter((c) => {
      if (area !== 'todas' && c.ficha.area !== area) return false;
      if (nivel && c.ficha.dificultad !== nivel) return false;
      if (!consulta) return true;
      const texto = normalizar(
        [c.titulo, c.motivo, c.paciente.nombre, c.paciente.ocupacion, ...c.ficha.etiquetas].join(' '),
      );
      return texto.includes(consulta);
    }).sort((a, b) => a.ficha.dificultad - b.ficha.dificultad || a.ficha.numero.localeCompare(b.ficha.numero));
  }, [area, nivel, q, casos]);

  const conteo = (a: FiltroArea) =>
    a === 'todas' ? casos.length : casos.filter((c) => c.ficha.area === a).length;

  const historial = useMemo(() => cargarHistorial(), []);
  const llamar = useLlamado((s) => s.llamar);
  const abrir = (id: string) => {
    const c = casoPorId(id);
    if (c) llamar(c);
  };

  const n = filtrados.length;

  return (
    <div className="vista">
      <header className="vista-cab">
        <p className="eyebrow">
          {t.centro.especialidades[especialidad].nombre}
        </p>
        <h1>{t.centro.areas.sala.nombre}</h1>
        <p className="lead">
          <strong>{casos.length}</strong>{' '}
          {casos.length === 1 ? t.centro.sala.espera1 : t.centro.sala.esperan}.{' '}
          {t.centro.sala.lead}{' '}
          <button type="button" className="enlace" onClick={abrirSelector}>
            {t.centro.especialidad.cambiar} {t.centro.especialidad.tuya.toLowerCase()}
          </button>
        </p>
      </header>

      <div className="filtros" role="search">
        <label className="buscar">
          <Icono nombre="buscar" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.centro.sala.buscar}
            aria-label={t.centro.sala.buscar}
          />
        </label>
        <select
          className="selector"
          value={nivel}
          onChange={(e) => setNivel(Number(e.target.value))}
          aria-label={t.centro.sala.nivel}
        >
          <option value={0}>{t.centro.sala.todosNiveles}</option>
          {[1, 2, 3].map((d) => (
            <option key={d} value={d}>
              {nivelTexto(d)}
            </option>
          ))}
        </select>
        <div className="chips" role="group" aria-label={t.centro.sala.areaClinica}>
          {(['todas', ...AREAS_CLINICAS] as FiltroArea[]).map((a) => (
            <button
              key={a}
              type="button"
              className="chip-filtro"
              aria-pressed={area === a}
              onClick={() => setArea(a)}
            >
              {a === 'todas' ? t.centro.sala.todas : t.centro.areasClinicas[a]}
              <span className="chip-n">{conteo(a)}</span>
            </button>
          ))}
        </div>
      </div>

      {n > 0 ? (
        <div className="lista-expedientes">
          {filtrados.map((c) => {
            const previa = porContinuar(c, historial);
            return (
              <ExpedienteCard
                key={c.id}
                caso={c}
                sigue={previa ? numeroDe(previa) + 1 : undefined}
                onAbrir={() => abrir(c.id)}
                onContinuar={() => llamar(c, { previa: previa?.sesionId })}
              />
            );
          })}
        </div>
      ) : (
        <div className="vacio">
          <Icono nombre="sala" />
          <p>{casos.length === 0 ? t.centro.sala.vacioEsp : t.centro.sala.vacio}</p>
          <button
            type="button"
            className="btn"
            onClick={() => {
              setArea('todas');
              setNivel(0);
              setQ('');
            }}
          >
            {t.centro.sala.limpiar}
          </button>
        </div>
      )}
    </div>
  );
}
