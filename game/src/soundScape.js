// soundScape.js — procedural WebAudio for the vale: footsteps on salt,
// wind in the cart sail, harbour gulls, festival bells and a soft
// plucked-string wander melody. No audio files; everything is
// oscillators and filtered noise, created after the first key press.
export function createSoundScape() {
  return { ctx: null, muted: false, melodyTimer: 2, noteIndex: 0 };
}
const VALE_SCALE = [262, 294, 330, 392, 440, 523, 587, 659];
const VALE_MELODY = [0, 2, 4, 3, 2, 1, 2, 4, 5, 4, 2, 1, 0, 1, 2, 0];
export function wakeSound(sound) {
  if (sound.ctx || typeof window === 'undefined' || !window.AudioContext) return;
  try {
    sound.ctx = new window.AudioContext();
    sound.master = sound.ctx.createGain();
    sound.master.gain.value = 0.5;
    sound.master.connect(sound.ctx.destination);
  } catch { sound.ctx = null; }
}
function tone(sound, freq, dur, type = 'sine', gain = 0.12, slideTo = null) {
  if (!sound.ctx || sound.muted) return;
  const t = sound.ctx.currentTime;
  const osc = sound.ctx.createOscillator(), g = sound.ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g); g.connect(sound.master);
  osc.start(t); osc.stop(t + dur + 0.02);
}
export function playStep(sound, running) { tone(sound, running ? 150 : 120, 0.07, 'triangle', 0.035, 70); }
export function playPickup(sound) { tone(sound, 880, 0.14, 'sine', 0.1); tone(sound, 1318, 0.2, 'sine', 0.07); }
export function playCoin(sound) { tone(sound, 1568, 0.1, 'square', 0.045); tone(sound, 2093, 0.22, 'square', 0.04); }
export function playBell(sound) {
  for (const [f, d] of [[523, 0], [659, 0.16], [784, 0.32], [1046, 0.52]]) {
    setTimeout(() => tone(sound, f, 1.1, 'sine', 0.13), d * 1000);
  }
}
export function playSail(sound) { tone(sound, 300, 0.5, 'sawtooth', 0.025, 620); }
export function playGull(sound) { tone(sound, 1180, 0.28, 'sine', 0.05, 760); }
export function playLantern(sound) { tone(sound, 740, 0.3, 'sine', 0.08, 990); }
export function toggleMute(sound) {
  sound.muted = !sound.muted;
  if (sound.master) sound.master.gain.value = sound.muted ? 0 : 0.5;
  return sound.muted;
}
// Gentle wandering melody while exploring; bells take over at festival.
export function advanceMelody(sound, dt, festival) {
  if (!sound.ctx || sound.muted) return;
  sound.melodyTimer -= dt;
  if (sound.melodyTimer > 0) return;
  const step = VALE_MELODY[sound.noteIndex % VALE_MELODY.length];
  tone(sound, VALE_SCALE[step], festival ? 0.9 : 0.65, 'triangle', festival ? 0.1 : 0.055);
  if (festival) tone(sound, VALE_SCALE[step] * 2, 0.7, 'sine', 0.04);
  sound.noteIndex++;
  sound.melodyTimer = festival ? 0.42 : 0.85;
}
