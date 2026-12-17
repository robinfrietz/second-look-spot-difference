// Tiny WebAudio synth: no audio files, every sound is a few oscillators.
let ctx = null;
function audio() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, start, dur, type = 'sine', gain = 0.16) {
  const ac = audio(), osc = ac.createOscillator(), g = ac.createGain();
  osc.type = type; osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime + start);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + start + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(ac.currentTime + start); osc.stop(ac.currentTime + start + dur);
}
export const sfx = {
  found(combo = 1) { const base = 620 + Math.min(combo, 8) * 60;
    tone(base, 0, 0.14, 'triangle'); tone(base * 1.5, 0.07, 0.2, 'triangle'); },
  miss() { tone(160, 0, 0.22, 'sawtooth', 0.08); tone(120, 0.05, 0.25, 'sawtooth', 0.07); },
  hint() { tone(880, 0, 0.12, 'sine', 0.1); tone(1174, 0.1, 0.18, 'sine', 0.1); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.11, 0.34, 'triangle')); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.3, 'triangle', 0.12)); },
  click() { tone(440, 0, 0.06, 'square', 0.05); },
};
