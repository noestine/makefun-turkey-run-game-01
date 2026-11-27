// All sound is synthesised with WebAudio: no audio files, no network. The context is
// created and resumed only after a user gesture (a key press or a click), never before.

export function createAudio() {
  let context = null;
  let master = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (context) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      context = new AC();
      master = context.createGain();
      master.gain.value = 0.5;
      master.connect(context.destination);
    } catch {
      return false;
    }
    return true;
  }

  function resume() {
    if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (!context || muted) return;
    const t0 = context.currentTime + when;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, when = 0) {
    if (!context || muted) return;
    const t0 = context.currentTime + when;
    const len = Math.max(1, Math.floor(context.sampleRate * dur));
    const buffer = context.createBuffer(1, len, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = Math.random() * 2 - 1;
    const src = context.createBufferSource();
    src.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = context.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
    src.stop(t0 + dur);
  }

  /** Giblet's gobble: three quick descending clucks. */
  function gobble() {
    resume();
    tone(520, 0.09, 'square', 0.16, 0, 380);
    tone(520, 0.09, 'square', 0.16, 0.1, 380);
    tone(430, 0.14, 'square', 0.18, 0.2, 300);
  }

  function jump() {
    tone(300, 0.16, 'sine', 0.14, 0, 620);
  }

  function whoosh() {
    noise(0.22, 0.22, 1800);
  }

  function clang() {
    tone(220, 0.3, 'sawtooth', 0.2, 0, 110);
    tone(587, 0.18, 'triangle', 0.14);
    noise(0.12, 0.18, 900);
  }

  function corn() {
    tone(880, 0.08, 'sine', 0.14);
    tone(1318, 0.1, 'sine', 0.12, 0.07);
  }

  function steam() {
    noise(0.5, 0.14, 3200);
  }

  function fanfare() {
    const notes = [523, 659, 784, 1046];
    notes.forEach((freq, i) => tone(freq, 0.22, 'triangle', 0.18, i * 0.13));
  }

  function caught() {
    tone(392, 0.25, 'sawtooth', 0.16, 0, 196);
    tone(262, 0.4, 'sawtooth', 0.16, 0.22, 131);
  }

  /** A simple autumn walking tune, 8 bars looped on a timer; mute stops it. */
  const MELODY = [392, 440, 494, 523, 587, 523, 494, 440, 392, 330, 392, 440, 494, 440, 392, 0];
  function startMusic() {
    if (!ensure() || musicTimer !== null) return;
    resume();
    musicTimer = window.setInterval(() => {
      if (muted || !context) return;
      const note = MELODY[musicStep % MELODY.length];
      if (note) tone(note, 0.28, 'triangle', 0.07);
      musicStep += 1;
    }, 300);
  }

  function stopMusic() {
    if (musicTimer !== null) {
      window.clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function setMuted(value) {
    muted = value;
    if (master) master.gain.value = muted ? 0 : 0.5;
  }

  return {
    resume, gobble, jump, whoosh, clang, corn, steam, fanfare, caught,
    startMusic, stopMusic, setMuted,
    isMuted() { return muted; },
  };
}
