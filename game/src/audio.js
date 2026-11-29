// Ember Clash — sound, synthesized live with WebAudio: no audio files, no
// network. A short noise burst for a hit, a metallic ping for a block, a
// low boom for a KO and a bell for the round. Silent until the first gesture.
export function createAudio() {
  let ctx = null;
  let enabled = true;

  function ensure() {
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        ctx = null;
      }
    }
    if (ctx && ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo) {
    const ac = ensure();
    if (!ac || !enabled) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(g).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function noise(dur, gain, lowpass) {
    const ac = ensure();
    if (!ac || !enabled) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    src.connect(filter).connect(g).connect(ac.destination);
    src.start();
  }

  return {
    unlock() {
      ensure();
    },
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    play(name) {
      if (!enabled) return;
      if (name === 'hit') {
        noise(0.09, 0.5, 1400);
        tone(160, 0.08, 'square', 0.22, 70);
      } else if (name === 'kick') {
        noise(0.14, 0.6, 900);
        tone(110, 0.12, 'square', 0.28, 50);
      } else if (name === 'block') {
        tone(1250, 0.07, 'triangle', 0.2, 900);
        noise(0.05, 0.25, 4000);
      } else if (name === 'special') {
        tone(320, 0.28, 'sawtooth', 0.16, 940);
        noise(0.22, 0.2, 2400);
      } else if (name === 'ko') {
        tone(70, 0.6, 'sine', 0.5, 32);
        noise(0.5, 0.5, 500);
      } else if (name === 'bell') {
        tone(880, 0.5, 'sine', 0.25);
        tone(1320, 0.4, 'sine', 0.12);
      } else if (name === 'jump') {
        tone(300, 0.1, 'sine', 0.1, 520);
      }
    },
  };
}
