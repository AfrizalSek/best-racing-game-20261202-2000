// Audio: semua suara disintesis WebAudio — tanpa file audio.
// Mesin (oscillator ikut kecepatan), skid (noise), beep countdown,
// jingle finish, loop musik pentatonik sederhana.

export function makeAudio() {
  return {
    ctx: null, muted: false, engine: null, engineGain: null, noiseGain: null,
    musicOn: false, nextNote: 0, noteIdx: 0,
  };
}

function ensure(a) {
  if (a.ctx) return true;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    a.ctx = new AC();
    // Mesin.
    a.engine = a.ctx.createOscillator();
    a.engine.type = 'sawtooth';
    a.engine.frequency.value = 60;
    const filt = a.ctx.createBiquadFilter();
    filt.type = 'lowpass'; filt.frequency.value = 700;
    a.engineGain = a.ctx.createGain();
    a.engineGain.gain.value = 0;
    a.engine.connect(filt); filt.connect(a.engineGain); a.engineGain.connect(a.ctx.destination);
    a.engine.start();
    // Noise skid.
    const len = a.ctx.sampleRate * 1;
    const buf = a.ctx.createBuffer(1, len, a.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = a.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const bp = a.ctx.createBiquadFilter();
    bp.type = 'bandpass'; bp.frequency.value = 900;
    a.noiseGain = a.ctx.createGain();
    a.noiseGain.gain.value = 0;
    src.connect(bp); bp.connect(a.noiseGain); a.noiseGain.connect(a.ctx.destination);
    src.start();
    a.nextNote = a.ctx.currentTime + 0.1;
    return true;
  } catch {
    return false;
  }
}

export function audioUnlock(a) {
  if (ensure(a) && a.ctx.state === 'suspended') a.ctx.resume();
}

export function audioEngine(a, speed01, drifting, racing) {
  if (!a.ctx || a.muted) return;
  const t = a.ctx.currentTime;
  a.engine.frequency.setTargetAtTime(55 + speed01 * 165, t, 0.08);
  a.engineGain.gain.setTargetAtTime(racing ? 0.045 + speed01 * 0.05 : 0, t, 0.1);
  a.noiseGain.gain.setTargetAtTime(drifting ? 0.06 : 0, t, 0.05);
}

const PENTA = [262, 294, 330, 392, 440, 523, 587, 659]; // C mayor pentatonik-ish
const MELODY = [0, 2, 4, 3, 4, 5, 4, 2, 0, 2, 4, 7, 5, 4, 2, 0];

export function audioMusic(a) {
  if (!a.ctx || a.muted || !a.musicOn) return;
  const step = 0.24;
  while (a.nextNote < a.ctx.currentTime + 0.25) {
    const idx = MELODY[a.noteIdx % MELODY.length];
    const osc = a.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.value = PENTA[idx % PENTA.length];
    const g = a.ctx.createGain();
    g.gain.setValueAtTime(0.0001, a.nextNote);
    g.gain.linearRampToValueAtTime(0.05, a.nextNote + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, a.nextNote + step * 0.95);
    osc.connect(g); g.connect(a.ctx.destination);
    osc.start(a.nextNote);
    osc.stop(a.nextNote + step);
    a.noteIdx++;
    a.nextNote += step;
  }
}

export function audioBeep(a, final) {
  if (!ensure(a) || a.muted) return;
  const t = a.ctx.currentTime;
  const osc = a.ctx.createOscillator();
  osc.type = 'square';
  osc.frequency.value = final ? 880 : 440;
  const g = a.ctx.createGain();
  g.gain.setValueAtTime(0.09, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + (final ? 0.5 : 0.18));
  osc.connect(g); g.connect(a.ctx.destination);
  osc.start(t); osc.stop(t + 0.55);
}

export function audioFinish(a) {
  if (!ensure(a) || a.muted) return;
  const notes = [523, 659, 784, 1047];
  notes.forEach((f, i) => {
    const t = a.ctx.currentTime + i * 0.16;
    const osc = a.ctx.createOscillator();
    osc.type = 'triangle'; osc.frequency.value = f;
    const g = a.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.08, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
    osc.connect(g); g.connect(a.ctx.destination);
    osc.start(t); osc.stop(t + 0.45);
  });
}

export function audioToggleMute(a) {
  a.muted = !a.muted;
  if (a.ctx) {
    a.engineGain.gain.value = 0;
    a.noiseGain.gain.value = 0;
  }
  return a.muted;
}
