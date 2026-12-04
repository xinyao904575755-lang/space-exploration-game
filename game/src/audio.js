// Sound, synthesized live with WebAudio — no audio files, no network.
// A scan ping, a discovery chime, a low-fuel warning and a soft click.

let audioContext = null;
let muted = false;

function ensureContext() {
  if (!audioContext) {
    try {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      audioContext = null;
    }
  }
  if (audioContext && audioContext.state === 'suspended') audioContext.resume();
  return audioContext;
}

// One short tone: frequency, length in seconds, shape and volume.
function tone(frequency, seconds, type = 'sine', volume = 0.08, when = 0) {
  const ctx = ensureContext();
  if (!ctx || muted) return;
  const start = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + seconds + 0.05);
}

export const sounds = {
  // Unlock the audio context on the first user gesture.
  unlock() {
    ensureContext();
  },
  click() {
    tone(660, 0.07, 'triangle', 0.05);
  },
  scan() {
    tone(880, 0.18, 'sine', 0.07);
    tone(1320, 0.22, 'sine', 0.05, 0.09);
  },
  discovery() {
    tone(523, 0.16, 'triangle', 0.09);
    tone(659, 0.16, 'triangle', 0.09, 0.11);
    tone(784, 0.3, 'triangle', 0.1, 0.22);
  },
  warning() {
    tone(220, 0.22, 'square', 0.045);
    tone(185, 0.26, 'square', 0.045, 0.16);
  },
  dock() {
    tone(392, 0.14, 'sine', 0.07);
    tone(523, 0.2, 'sine', 0.07, 0.1);
  },
  win() {
    [523, 659, 784, 1047].forEach((note, i) => tone(note, 0.32, 'triangle', 0.09, i * 0.14));
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
  isMuted() {
    return muted;
  },
};
