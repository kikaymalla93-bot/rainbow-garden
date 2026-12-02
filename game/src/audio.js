// Sound effects, synthesised with WebAudio — no audio files, no network.
// The context is created on the first user gesture, so browsers allow it.

export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      try {
        const AC = window.AudioContext || window.webkitAudioContext;
        ctx = new AC();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, start, duration, type, volume) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime + start);
    gain.gain.setValueAtTime(0.0001, ac.currentTime + start);
    gain.gain.exponentialRampToValueAtTime(volume || 0.12, ac.currentTime + start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(ac.currentTime + start);
    osc.stop(ac.currentTime + start + duration + 0.05);
  }

  function noise(start, duration, volume) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * duration);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const gain = ac.createGain();
    gain.gain.value = volume || 0.08;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 1200;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start(ac.currentTime + start);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    plant() { tone(180, 0, 0.12, 'triangle', 0.14); tone(120, 0.05, 0.14, 'sine', 0.1); },
    water() { noise(0, 0.35, 0.1); tone(520, 0, 0.2, 'sine', 0.04); },
    harvest() { tone(523, 0, 0.12, 'triangle', 0.12); tone(659, 0.08, 0.12, 'triangle', 0.12); tone(784, 0.16, 0.2, 'triangle', 0.12); },
    coin() { tone(988, 0, 0.1, 'sine', 0.1); tone(1319, 0.07, 0.16, 'sine', 0.1); },
    error() { tone(110, 0, 0.18, 'sawtooth', 0.06); },
    day() { tone(392, 0, 0.14, 'triangle', 0.1); tone(523, 0.12, 0.22, 'triangle', 0.1); },
    click() { tone(660, 0, 0.06, 'sine', 0.06); },
  };
}
