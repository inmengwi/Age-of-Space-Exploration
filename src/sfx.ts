// Battle sounds, made on the fly with Web Audio: no sound files to download, nothing until the first tap.
// One switch (localStorage 'aose-sfx') mutes them all.

export type Sfx =
  | 'shot' | 'laser' | 'snipe' | 'melee' | 'hit' | 'crit' | 'miss' | 'kill' | 'heal' | 'zap' | 'buff'
  | 'thud' | 'alarm' | 'boom' | 'select' | 'turn' | 'foe' | 'win' | 'lose' | 'beam' | 'torp' | 'sunk';

const KEY = 'aose-sfx';
let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;

export const sfxOn = () => localStorage.getItem(KEY) !== '0';
export function setSfx(on: boolean) {
  localStorage.setItem(KEY, on ? '1' : '0');
  if (on) play('select');
}

function audio(): AudioContext | null {
  if (!sfxOn()) return null;
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  try {
    if (!ctx) {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      const comp = ctx.createDynamicsCompressor();
      master.connect(comp).connect(ctx.destination);
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

interface Tone { type?: OscillatorType; f: number; to?: number; dur: number; vol?: number; at?: number }
function tone(c: AudioContext, { type = 'square', f, to, dur, vol = 0.5, at = 0 }: Tone) {
  const t = c.currentTime + at;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(master!);
  o.start(t);
  o.stop(t + dur + 0.02);
}

interface Noise { dur: number; vol?: number; at?: number; f?: number; to?: number; q?: number; kind?: BiquadFilterType }
function noise(c: AudioContext, { dur, vol = 0.5, at = 0, f = 1800, to, q = 0.8, kind = 'bandpass' }: Noise) {
  const t = c.currentTime + at;
  const s = c.createBufferSource();
  s.buffer = noiseBuf;
  const flt = c.createBiquadFilter();
  flt.type = kind;
  flt.Q.value = q;
  flt.frequency.setValueAtTime(f, t);
  if (to) flt.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(flt).connect(g).connect(master!);
  s.start(t, Math.random() * 0.5);
  s.stop(t + dur + 0.02);
}

/** Plays a sound; `power` (0..1) makes hits and blasts heavier. */
export function play(name: Sfx, power = 0.5) {
  const c = audio();
  if (!c || !master) return;
  const p = Math.max(0, Math.min(1, power));
  switch (name) {
    case 'shot':
      noise(c, { dur: 0.09, vol: 0.55, f: 2600, to: 700 });
      tone(c, { type: 'square', f: 420, to: 90, dur: 0.08, vol: 0.18 });
      break;
    case 'laser':
      tone(c, { type: 'sawtooth', f: 1500, to: 260, dur: 0.16, vol: 0.2 });
      tone(c, { type: 'sine', f: 2200, to: 600, dur: 0.12, vol: 0.12 });
      break;
    case 'snipe':
      noise(c, { dur: 0.05, vol: 0.7, f: 5000, q: 0.5 });
      tone(c, { type: 'sawtooth', f: 2400, to: 140, dur: 0.32, vol: 0.22 });
      break;
    case 'melee':
      noise(c, { dur: 0.14, vol: 0.45, f: 900, to: 3200, q: 1.4 });
      break;
    case 'hit':
      noise(c, { dur: 0.12 + p * 0.08, vol: 0.4 + p * 0.3, f: 700, to: 180, kind: 'lowpass' });
      tone(c, { type: 'triangle', f: 180 + p * 40, to: 55, dur: 0.14 + p * 0.06, vol: 0.4 + p * 0.25 });
      break;
    case 'crit':
      noise(c, { dur: 0.22, vol: 0.8, f: 1200, to: 120, kind: 'lowpass' });
      tone(c, { type: 'square', f: 140, to: 40, dur: 0.25, vol: 0.45 });
      tone(c, { type: 'sine', f: 1760, to: 1320, dur: 0.18, vol: 0.12, at: 0.02 });
      break;
    case 'miss':
      noise(c, { dur: 0.18, vol: 0.18, f: 600, to: 2600, q: 2 });
      break;
    case 'kill':
      noise(c, { dur: 0.45, vol: 0.6, f: 900, to: 60, kind: 'lowpass' });
      tone(c, { type: 'sine', f: 120, to: 30, dur: 0.5, vol: 0.55 });
      tone(c, { type: 'triangle', f: 660, to: 220, dur: 0.3, vol: 0.12, at: 0.05 });
      break;
    case 'heal':
      [523, 659, 784].forEach((f, i) => tone(c, { type: 'sine', f, dur: 0.22, vol: 0.18, at: i * 0.06 }));
      break;
    case 'zap':
      for (let i = 0; i < 4; i++) tone(c, { type: 'square', f: 900 + Math.random() * 900, to: 300, dur: 0.05, vol: 0.12, at: i * 0.045 });
      noise(c, { dur: 0.2, vol: 0.25, f: 4000, q: 3 });
      break;
    case 'buff':
      tone(c, { type: 'triangle', f: 392, to: 784, dur: 0.22, vol: 0.2 });
      break;
    case 'thud':
      tone(c, { type: 'sine', f: 110, to: 45, dur: 0.22, vol: 0.6 });
      noise(c, { dur: 0.12, vol: 0.35, f: 400, kind: 'lowpass' });
      break;
    case 'alarm':
      tone(c, { type: 'square', f: 880, dur: 0.09, vol: 0.13 });
      tone(c, { type: 'square', f: 660, dur: 0.11, vol: 0.13, at: 0.11 });
      break;
    case 'boom':
      noise(c, { dur: 0.7 + p * 0.4, vol: 0.85, f: 1400, to: 50, kind: 'lowpass' });
      tone(c, { type: 'sine', f: 90, to: 25, dur: 0.8, vol: 0.7 });
      break;
    case 'select':
      tone(c, { type: 'sine', f: 880, dur: 0.05, vol: 0.12 });
      break;
    case 'turn':
      tone(c, { type: 'triangle', f: 440, dur: 0.12, vol: 0.18 });
      tone(c, { type: 'triangle', f: 660, dur: 0.18, vol: 0.18, at: 0.1 });
      break;
    case 'foe':
      tone(c, { type: 'sawtooth', f: 220, dur: 0.16, vol: 0.12 });
      tone(c, { type: 'sawtooth', f: 165, dur: 0.24, vol: 0.12, at: 0.14 });
      break;
    case 'win':
      [523, 659, 784, 1046].forEach((f, i) => tone(c, { type: 'triangle', f, dur: 0.3, vol: 0.2, at: i * 0.1 }));
      break;
    case 'lose':
      [392, 330, 262].forEach((f, i) => tone(c, { type: 'triangle', f, dur: 0.38, vol: 0.2, at: i * 0.16 }));
      break;
    case 'beam':
      tone(c, { type: 'sawtooth', f: 880, to: 220, dur: 0.28, vol: 0.18 });
      noise(c, { dur: 0.25, vol: 0.2, f: 3000, q: 4 });
      break;
    case 'torp':
      noise(c, { dur: 0.5, vol: 0.3, f: 300, to: 1600, q: 1.2 });
      tone(c, { type: 'sine', f: 160, to: 420, dur: 0.45, vol: 0.15 });
      break;
    case 'sunk':
      noise(c, { dur: 1.4, vol: 0.8, f: 1000, to: 40, kind: 'lowpass' });
      tone(c, { type: 'sine', f: 70, to: 22, dur: 1.4, vol: 0.7 });
      tone(c, { type: 'sawtooth', f: 300, to: 60, dur: 0.9, vol: 0.08, at: 0.2 });
      break;
  }
}

/** A short buzz on phones for the big moments. */
export function buzz(ms: number) {
  if (sfxOn() && 'vibrate' in navigator) {
    try {
      navigator.vibrate(ms);
    } catch {
      /* not allowed here */
    }
  }
}
