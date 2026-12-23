// Sons synthétisés : aucun fichier audio à charger.
import { S } from './state.js';
let ac, buzz;
export function unlock() {
  if (!ac) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    const o = ac.createOscillator(), o2 = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = 118; o2.frequency.value = 59;
    f.type = 'lowpass'; f.frequency.value = 900; g.gain.value = 0;
    o.connect(f); o2.connect(f); f.connect(g); g.connect(ac.destination); o.start(); o2.start();
    buzz = { o, o2, g, f };
  }
  if (ac.state !== 'running') ac.resume().catch(() => {});
}
/** Bourdonnement de la machine. load : 0..1, contact avec la peau. */
export function machine(on, load = 0) {
  if (!buzz) return;
  const t = ac.currentTime, v = on && S.opts.sound ? 0.035 + load * 0.02 : 0;
  buzz.g.gain.setTargetAtTime(v, t, 0.03);
  buzz.o.frequency.setTargetAtTime(118 - load * 14, t, 0.05);
  buzz.o2.frequency.setTargetAtTime(59 - load * 7, t, 0.05);
}
function note(freq, at, dur, vol = 0.12, type = 'sine') {
  const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at;
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + dur + 0.05);
}
const SFX = {
  bell: () => { note(1318, 0, 0.7, 0.08); note(1760, 0.12, 0.9, 0.07); },
  coin: () => { note(988, 0, 0.12, 0.09, 'triangle'); note(1319, 0.09, 0.4, 0.1, 'triangle'); },
  tap: () => note(520, 0, 0.07, 0.06, 'triangle'),
  drop: () => { note(130, 0, 0.16, 0.2, 'triangle'); note(90, 0.03, 0.2, 0.15); },
  bad: () => { note(220, 0, 0.18, 0.1, 'triangle'); note(165, 0.14, 0.3, 0.1, 'triangle'); },
  ouch: () => { note(420, 0, 0.1, 0.09, 'triangle'); note(300, 0.07, 0.18, 0.09, 'triangle'); },
  dip: () => { note(310, 0, 0.09, 0.08); note(420, 0.07, 0.12, 0.07); },
  level: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * 0.1, 0.5, 0.09, 'triangle')),
};
export function sfx(n) { if (ac && ac.state === 'running' && S.opts.sound) SFX[n]?.(); }
