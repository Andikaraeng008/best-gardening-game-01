// Sunsprout Valley — all sounds are synthesized with WebAudio.
// No audio files ship with the game: every chirp is an oscillator.
let audioCtx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ctx() {
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  if (muted) return;
  const ac = ctx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  const start = ac.currentTime + when;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

// A soft plip when a seed goes into the soil.
export function soundPlant() {
  tone(320, 0.12, 'sine', 0.18, 0, 520);
}

// A splashy pour when the can waters a plot.
export function soundWater() {
  tone(900, 0.18, 'sine', 0.1, 0, 420);
  tone(1200, 0.14, 'sine', 0.07, 0.05, 500);
}

// A bright two-note chime when a crop is harvested.
export function soundHarvest() {
  tone(660, 0.12, 'triangle', 0.2);
  tone(990, 0.2, 'triangle', 0.2, 0.09);
}

// A coin clink when the basket is sold.
export function soundCoins() {
  tone(1240, 0.1, 'square', 0.07);
  tone(1560, 0.16, 'square', 0.07, 0.08);
}

// A low thud for an action that cannot happen.
export function soundNope() {
  tone(140, 0.16, 'sawtooth', 0.1, 0, 90);
}

// A gentle daybreak arpeggio when a new day begins.
export function soundDay() {
  tone(523, 0.14, 'sine', 0.14);
  tone(659, 0.14, 'sine', 0.14, 0.12);
  tone(784, 0.24, 'sine', 0.14, 0.24);
}

// A short rustle when a weed is pulled.
export function soundWeed() {
  tone(300, 0.1, 'sawtooth', 0.06, 0, 140);
}

// A happy little fanfare for the final harvest.
export function soundFanfare() {
  tone(523, 0.16, 'triangle', 0.2);
  tone(659, 0.16, 'triangle', 0.2, 0.14);
  tone(784, 0.16, 'triangle', 0.2, 0.28);
  tone(1046, 0.34, 'triangle', 0.22, 0.42);
}
