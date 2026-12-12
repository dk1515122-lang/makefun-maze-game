// Synthesized WebAudio bleeps — no audio files, starts on first interaction.
let context = null, muted = false;
export function unlockAudio() {
  if (context) { if (context.state === 'suspended') context.resume(); return; }
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (AudioCtor) context = new AudioCtor();
}
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }
function tone(frequency, seconds, type, volume, delay = 0, slideTo = null) {
  if (!context || muted) return;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, start + seconds);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds + 0.02);
}
export const sounds = {
  step() { tone(190 + Math.random() * 40, 0.05, 'triangle', 0.035); },
  bump() { tone(95, 0.09, 'square', 0.05, 0, 70); },
  shard() { tone(880, 0.12, 'sine', 0.12); tone(1318, 0.18, 'sine', 0.1, 0.07); },
  chalk() { tone(1400, 0.06, 'sawtooth', 0.025, 0, 900); },
  pulse() { tone(320, 0.45, 'sine', 0.12, 0, 960); },
  unlock() { [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'triangle', 0.13, i * 0.09)); },
  shadeHit() { tone(220, 0.5, 'sawtooth', 0.14, 0, 55); },
  levelClear() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, 'triangle', 0.13, i * 0.11)); },
  victory() {
    [523, 659, 784, 1046, 784, 1046, 1318]
      .forEach((f, i) => tone(f, 0.42, 'triangle', 0.14, i * 0.15));
  },
};
