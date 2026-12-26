import { useState, type FormEvent } from 'react';
import { useAjustes } from '@/app/ajustes';
import { useStore } from '@/app/store';
import type { Caso } from '@/cases/schema';
import type { SesionEstado } from '@/engine/types';
import { Icono } from '@/centro/Icono';
import { LineaVoz, lineasDialogo } from '@/centro/Dialogo';
import { usePausa } from '@/centro/estadoPausa';
import { t } from '@/i18n';
import { conversar, decirEnEscena, useConversacion } from '@/paciente/conversacion';
import { dudaDelLimite, encuadreDicho, frasesEncuadre, motivoCita } from '@/paciente/encuadre';
import { hablaDeSiMismo } from '@/paciente/interpretar';
import { entender } from '@/paciente/turno';
import { Reencuentro } from './Reencuentro';

export function Llegada(props: { caso: Caso; sesion: SesionEstado }) {
  return props.sesion.seguimiento ? <Reencuentro {...props} /> : <PrimeraVez {...props} />;
}

function PrimeraVez({ caso, sesion }: { caso: Caso; sesion: SesionEstado }) {
  const avanzar = useStore((s) => s.avanzar);
  const decirEncuadre = useStore((s) => s.decirEncuadre);
  const escuchar = useStore((s) => s.escuchar);
  const abrirPausa = usePausa((s) => s.abrir);
  const pensando = useConversacion((s) => s.pensando);
  const realista = useAjustes((s) => s.realista);
  const [texto, setTexto] = useState('');
  const [aviso, setAviso] = useState<string | null>(null);
  const dichas = sesion.encuadre ?? [];
  const frases = frasesEncuadre(caso);
  // Lo dicho con palabras propias no cabe en los botones: se lee como conversación.
  const conversado = lineasDialogo(caso, sesion).filter((l) => sesion.eventos[l.ev]?.texto);

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const dicho = texto.trim();
    if (!dicho || pensando) return;
    if (hablaDeSiMismo(dicho)) {
      setTexto('');
      abrirPausa('ayuda');
      return;
    }
    const { ids, sinLimite } = encuadreDicho(dicho);
    const nuevos = ids.filter((id) => !dichas.includes(id));
    if (nuevos.length > 0) {
      const ultima = frases.find((f) => f.id === nuevos[nuevos.length - 1])!;
      conversar(caso, () => decirEncuadre(nuevos, dicho, sinLimite ? dudaDelLimite(caso) : ultima.respuesta));
    } else if (sinLimite && !dichas.includes('confidencialidad')) {
      decirEnEscena(caso, dudaDelLimite(caso), 'Te mira, esperando que le aclares.');
      setAviso(`${caso.paciente.nombre}: «${dudaDelLimite(caso)}»`);
      setTexto('');
      return;
    } else if (entender(dicho, caso, sesion).tipo === 'escucha') {
      if (!conversar(caso, () => escuchar('saludo', dicho))) return;
    } else {
      setAviso(t.llegada.avisoLibre.replace('{nombre}', caso.paciente.nombre));
      return;
    }
    setTexto('');
    setAviso(null);
  };

  return (
    <section className="card remision" aria-labelledby="remision-h">
      <header className="fase-cab">
        <p className="eyebrow">{t.centro.remision.titulo}</p>
        <h2 id="remision-h">{caso.titulo}</h2>
        <p className="muted remision-datos">
          {caso.paciente.ocupacion}, {caso.ciudad}
        </p>
      </header>

      <div>
        <h3 className="remision-sub">{t.llegada.motivoConsulta}</h3>
        <blockquote className="motivo-cita">{motivoCita(caso)}</blockquote>
      </div>

      <div className="encuadre">
        <h3>{t.llegada.encuadreTitulo}</h3>
        <p className="muted">
          {(realista ? t.llegada.encuadreRealista : t.llegada.encuadreTexto).replace('{nombre}', caso.paciente.nombre)}
        </p>
        {conversado.length > 0 && (
          <div className="dialogo dialogo-corto" role="log" aria-label="Conversación">
            {conversado.map((l, i) => (
              <LineaVoz key={l.clave} linea={l} espera={pensando && !!l.contesta && i === conversado.length - 1} />
            ))}
          </div>
        )}
        <form className="decir-libre" onSubmit={enviar}>
          <label htmlFor="encuadre-texto" className="visually-hidden">
            {t.llegada.conTusPalabras}
          </label>
          <input
            id="encuadre-texto"
            type="text"
            autoComplete="off"
            maxLength={400}
            value={texto}
            placeholder={t.llegada.conTusPalabras}
            onChange={(e) => {
              setTexto(e.target.value);
              setAviso(null);
            }}
          />
          <button type="submit" className="btn" disabled={!texto.trim() || pensando}>
            {t.entrevista.decir}
          </button>
        </form>
        {aviso && (
          <p className="decir-aviso" role="status">
            {aviso}
          </p>
        )}
        {!realista && (
          <div className="frases">
            {frases.map((f) => {
              const dicha = dichas.includes(f.id);
              return (
                <button
                  key={f.id}
                  type="button"
                  className={`frase frase-encuadre${dicha ? ' dicha' : ''}`}
                  aria-pressed={dicha}
                  disabled={!dicha && pensando}
                  onClick={() => !dicha && conversar(caso, () => decirEncuadre([f.id]))}
                >
                  <small>
                    {dicha && <Icono nombre="check" />}
                    {f.titulo}
                  </small>
                  <span>{f.texto}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      <p className="aviso-contenido">{t.cuidado.avisoContenido}</p>

      <div className="btn-row">
        <button type="button" className="btn primary" onClick={() => avanzar()}>
          {t.llegada.iniciarEntrevista}
        </button>
      </div>
    </section>
  );
}
