import { frequency } from './notes';

/**
 * El sonido del carillón, sintetizado con Web Audio (sin archivos de sonido).
 * Una barra de metal suena con su nota y unos parciales agudos que no son
 * armónicos (2,76 y 5,40 veces la nota) y se apagan antes; el golpe de la
 * baqueta es un chasquido muy corto.
 */

let ctx: AudioContext | null = null;
let out: AudioNode | null = null;
let noise: AudioBuffer | null = null;
const ringing = new Map<number, GainNode>();

const PARTIALS = [
  { ratio: 1, gain: 1, decay: 1 },
  { ratio: 2.756, gain: 0.28, decay: 0.3 },
  { ratio: 5.404, gain: 0.1, decay: 0.12 },
  { ratio: 8.933, gain: 0.035, decay: 0.06 },
];

type WithWebkit = typeof window & { webkitAudioContext?: typeof AudioContext };
type WithAudioSession = Navigator & { audioSession?: { type: string } };

/** Prepara el audio. En móviles hay que llamarlo desde un toque. */
export function audioContext(): AudioContext | null {
  if (ctx) {
    if (ctx.state !== 'running') void ctx.resume().catch(() => undefined);
    return ctx;
  }
  const AC = window.AudioContext ?? (window as WithWebkit).webkitAudioContext;
  if (!AC) return null;
  // En iPhone, que suene aunque el interruptor de silencio esté puesto (Safari 16.4 o más).
  try {
    const session = (navigator as WithAudioSession).audioSession;
    if (session) session.type = 'playback';
  } catch {
    // No pasa nada: sonará como el resto de la web.
  }
  ctx = new AC({ latencyHint: 'interactive' });
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16;
  comp.knee.value = 10;
  comp.ratio.value = 4;
  comp.attack.value = 0.002;
  comp.release.value = 0.25;
  const master = ctx.createGain();
  master.gain.value = 0.55;
  master.connect(comp);
  comp.connect(ctx.destination);
  out = master;

  noise = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.04), ctx.sampleRate);
  const data = noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  if (ctx.state !== 'running') void ctx.resume().catch(() => undefined);
  return ctx;
}

/** Segundos que suena la nota (las graves, más). */
function ringTime(midi: number): number {
  return 2.6 * 0.5 ** ((midi - 79) / 30);
}

/** Toca una barra. `delay` en segundos, para tocar una canción. */
export function strike(midi: number, delay = 0, volume = 1): void {
  const c = audioContext();
  if (!c || !out) return;
  const t = c.currentTime + Math.max(0, delay) + 0.005;
  const f = frequency(midi);

  // Volver a golpear la misma barra corta lo que sonaba.
  const prev = ringing.get(midi);
  if (prev) {
    prev.gain.cancelScheduledValues(t);
    prev.gain.setTargetAtTime(0, t, 0.02);
  }

  const voice = c.createGain();
  voice.gain.value = volume;
  voice.connect(out);
  ringing.set(midi, voice);

  const ring = ringTime(midi);
  let end = t;
  for (const p of PARTIALS) {
    const pf = f * p.ratio;
    if (pf > c.sampleRate / 2.4) continue;
    const osc = c.createOscillator();
    osc.type = 'sine';
    osc.frequency.value = pf;
    const g = c.createGain();
    const tau = (ring * p.decay) / 4;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(p.gain * 0.5, t + 0.002);
    g.gain.setTargetAtTime(0, t + 0.004, tau);
    osc.connect(g);
    g.connect(voice);
    osc.start(t);
    const stop = t + tau * 8 + 0.05;
    osc.stop(stop);
    end = Math.max(end, stop);
    osc.onended = () => {
      osc.disconnect();
      g.disconnect();
    };
  }

  if (noise) {
    const src = c.createBufferSource();
    src.buffer = noise;
    const band = c.createBiquadFilter();
    band.type = 'bandpass';
    band.frequency.value = Math.min(f * 3, 9000);
    band.Q.value = 0.8;
    const g = c.createGain();
    g.gain.setValueAtTime(0.18, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    src.connect(band);
    band.connect(g);
    g.connect(voice);
    src.start(t);
    src.onended = () => {
      src.disconnect();
      band.disconnect();
      g.disconnect();
    };
  }

  window.setTimeout(
    () => {
      if (ringing.get(midi) === voice) ringing.delete(midi);
      voice.disconnect();
    },
    (end - c.currentTime) * 1000 + 200,
  );
}
