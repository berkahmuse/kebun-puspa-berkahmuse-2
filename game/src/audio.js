// Kebun Puspa — tiny synthesised sounds, no audio files.
// One file, one job: short WebAudio blips for plant, water, harvest and errors.
export function createAudio() {
  let context = null;

  function ensure() {
    if (!context) {
      try {
        const AudioContext = window.AudioContext ?? window.webkitAudioContext;
        context = new AudioContext();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') void context.resume();
    return context;
  }

  function tone(freq, at, dur, type, gain) {
    const ctx = ensure();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(0, ctx.currentTime + at);
    amp.gain.linearRampToValueAtTime(gain, ctx.currentTime + at + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + at + dur);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(ctx.currentTime + at);
    osc.stop(ctx.currentTime + at + dur + 0.05);
  }

  return {
    plant() {
      tone(520, 0, 0.12, 'sine', 0.12);
      tone(660, 0.08, 0.14, 'sine', 0.1);
    },
    water() {
      tone(880, 0, 0.1, 'sine', 0.07);
      tone(740, 0.07, 0.1, 'sine', 0.07);
      tone(620, 0.14, 0.14, 'sine', 0.07);
    },
    harvest() {
      tone(523, 0, 0.12, 'triangle', 0.14);
      tone(659, 0.09, 0.12, 'triangle', 0.14);
      tone(784, 0.18, 0.2, 'triangle', 0.14);
    },
    pest() {
      tone(220, 0, 0.16, 'square', 0.06);
    },
    day() {
      tone(392, 0, 0.14, 'sine', 0.1);
      tone(523, 0.12, 0.18, 'sine', 0.1);
    },
    error() {
      tone(160, 0, 0.18, 'square', 0.05);
    },
  };
}
