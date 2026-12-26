import { useEffect } from 'react';

/** Ruido continuo generado en el navegador: no hay archivos de audio que descargar. */
function ruido(ctx: AudioContext, pardo: boolean): AudioBufferSourceNode {
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
  const d = buffer.getChannelData(0);
  let ultimo = 0;
  for (let i = 0; i < d.length; i++) {
    const blanco = Math.random() * 2 - 1;
    ultimo = (ultimo + 0.02 * blanco) / 1.02;
    d[i] = pardo ? ultimo * 3.5 : blanco;
  }
  const s = ctx.createBufferSource();
  s.buffer = buffer;
  s.loop = true;
  return s;
}

function capa(ctx: AudioContext, pardo: boolean, tipo: BiquadFilterType, hz: number, volumen: number): void {
  const s = ruido(ctx, pardo);
  const f = ctx.createBiquadFilter();
  f.type = tipo;
  f.frequency.value = hz;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, ctx.currentTime);
  g.gain.linearRampToValueAtTime(volumen, ctx.currentTime + 2);
  s.connect(f).connect(g).connect(ctx.destination);
  s.start();
}

/** Un golpe seco y corto: el segundero de un reloj de pared o unos nudillos en la puerta. */
function golpe(ctx: AudioContext, cuando: number, hz: number, volumen: number, dura: number): void {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'triangle';
  o.frequency.setValueAtTime(hz, cuando);
  o.frequency.exponentialRampToValueAtTime(hz * 0.6, cuando + dura);
  g.gain.setValueAtTime(volumen, cuando);
  g.gain.exponentialRampToValueAtTime(0.0001, cuando + dura);
  o.connect(g).connect(ctx.destination);
  o.start(cuando);
  o.stop(cuando + dura);
}

/** Dos toques suaves en la puerta. */
export function toques(): void {
  if (typeof AudioContext === 'undefined') return;
  const ctx = new AudioContext();
  [0.05, 0.27].forEach((t) => golpe(ctx, ctx.currentTime + t, 170, 0.28, 0.12));
  window.setTimeout(() => void ctx.close(), 1200);
}

/** Dos notas suaves, como el aviso de turno de una sala de espera. */
export function campana(): void {
  if (typeof AudioContext === 'undefined') return;
  const ctx = new AudioContext();
  [659.25, 523.25].forEach((hz, i) => {
    const t0 = ctx.currentTime + i * 0.42;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = hz;
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(0.12, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.4);
    o.connect(g).connect(ctx.destination);
    o.start(t0);
    o.stop(t0 + 1.5);
  });
  window.setTimeout(() => void ctx.close(), 2200);
}

/** Fondo sonoro del consultorio: el murmullo del cuarto, el reloj y, si llueve, la lluvia. */
export function useAmbiente(activo: boolean, llueve: boolean): void {
  useEffect(() => {
    if (!activo || typeof AudioContext === 'undefined') return;
    const ctx = new AudioContext();
    capa(ctx, true, 'lowpass', 220, 0.05);
    if (llueve) capa(ctx, false, 'bandpass', 2400, 0.022);
    let par = false;
    const segundero = window.setInterval(() => {
      if (ctx.state !== 'running') return;
      par = !par;
      golpe(ctx, ctx.currentTime, par ? 2100 : 1750, 0.006, 0.03);
    }, 1000);
    // Tras recargar, el navegador exige un gesto antes de sonar.
    const despertar = () => void ctx.resume();
    window.addEventListener('pointerdown', despertar);
    return () => {
      window.clearInterval(segundero);
      window.removeEventListener('pointerdown', despertar);
      void ctx.close();
    };
  }, [activo, llueve]);
}
