// Procedural WebAudio: every sound is synthesized, nothing is loaded.
// Short filtered blips for gathering, crafting, eating, hits and the night.

export function createAudio() {
  let context = null;
  let master = null;

  function ensure() {
    if (context) return true;
    try {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return false;
      context = new Ctor();
      master = context.createGain();
      master.gain.value = 0.16;
      master.connect(context.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(frequency, seconds, type, slideTo, volume) {
    if (!ensure()) return;
    if (context.state === 'suspended') context.resume();
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(frequency, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), now + seconds);
    gain.gain.setValueAtTime(volume || 0.5, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  function noise(seconds, filterFrequency, volume) {
    if (!ensure()) return;
    if (context.state === 'suspended') context.resume();
    const now = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) data[i] = Math.random() * 2 - 1;
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFrequency;
    const gain = context.createGain();
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  return {
    unlock() { ensure(); },
    gather() { noise(0.09, 900, 0.35); tone(180, 0.08, 'triangle', 90, 0.25); },
    pickup() { tone(660, 0.09, 'sine', 990, 0.3); },
    craft() { tone(330, 0.12, 'square', 440, 0.18); tone(495, 0.16, 'sine', 660, 0.25); },
    cook() { noise(0.25, 2400, 0.2); tone(520, 0.14, 'sine', 780, 0.2); },
    eat() { tone(240, 0.1, 'sine', 160, 0.3); tone(200, 0.1, 'sine', 140, 0.25); },
    swing() { noise(0.07, 1600, 0.22); },
    hit() { tone(140, 0.16, 'sawtooth', 60, 0.4); noise(0.12, 600, 0.3); },
    wolfDown() { tone(300, 0.3, 'sawtooth', 70, 0.3); },
    nightFall() { tone(196, 0.7, 'sine', 147, 0.3); tone(294, 0.9, 'sine', 220, 0.18); },
    dawn() { tone(392, 0.35, 'sine', 523, 0.25); tone(587, 0.5, 'sine', 784, 0.2); },
    denied() { tone(160, 0.12, 'square', 120, 0.15); },
  };
}
