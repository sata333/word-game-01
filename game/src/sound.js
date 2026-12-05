// Tiny WebAudio sound effects, synthesized on the spot: no audio files.
// Every sound is a short oscillator or noise burst, created lazily on the
// first user gesture so browsers allow it.
let context = null;

function audio() {
  if (context === null) {
    const Ctor = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctor) return null;
    context = new Ctor();
  }
  if (context.state === 'suspended') void context.resume();
  return context;
}

function tone(freq, ms, type, gainValue, when = 0) {
  const ctx = audio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const start = ctx.currentTime + when;
  gain.gain.setValueAtTime(gainValue, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + ms / 1000);
  osc.connect(gain).connect(ctx.destination);
  osc.start(start);
  osc.stop(start + ms / 1000);
}

function noiseBurst(ms, gainValue) {
  const ctx = audio();
  if (!ctx) return;
  const length = Math.floor(ctx.sampleRate * (ms / 1000));
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = gainValue;
  source.connect(gain).connect(ctx.destination);
  source.start();
}

export const sounds = {
  key: () => tone(880, 40, 'triangle', 0.08),
  erase: () => tone(440, 50, 'triangle', 0.06),
  pin: () => tone(1320, 60, 'sine', 0.12),
  jam: () => {
    tone(140, 120, 'square', 0.12);
    noiseBurst(90, 0.08);
  },
  notWord: () => tone(220, 90, 'sine', 0.07),
  worn: () => tone(180, 90, 'sine', 0.07),
  file: () => noiseBurst(220, 0.12),
  crack: () => {
    tone(523, 90, 'triangle', 0.12);
    tone(659, 90, 'triangle', 0.12, 0.08);
    tone(784, 160, 'triangle', 0.14, 0.16);
  },
  vault: () => {
    tone(392, 140, 'triangle', 0.12);
    tone(523, 140, 'triangle', 0.12, 0.12);
    tone(659, 140, 'triangle', 0.12, 0.24);
    tone(784, 320, 'triangle', 0.14, 0.36);
  },
};
