// Bloom & Grow — synthesized sound effects and a gentle music loop.
// One clear job: every sound is made with WebAudio oscillators, no audio files.
export function createAudio() {
  let ctx = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;
  // A calm pentatonic walk, one soft pluck every 0.42 s.
  const MELODY = [523.25, 587.33, 659.25, 783.99, 880.0, 783.99, 659.25, 587.33];

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') void ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, when = 0, low = 1200) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = low;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  }

  const api = {
    get muted() { return muted; },
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (muted) api.stopMusic();
      else api.startMusic();
      return muted;
    },
    plant() { tone(392, 0.12, 'sine', 0.18); tone(523.25, 0.14, 'sine', 0.14, 0.06); },
    water() { noise(0.35, 0.16, 0, 900); tone(660, 0.18, 'sine', 0.05, 0.05, 440); },
    harvest() { tone(523.25, 0.1, 'triangle', 0.2); tone(659.25, 0.1, 'triangle', 0.2, 0.07); tone(783.99, 0.16, 'triangle', 0.2, 0.14); },
    coin() { tone(987.77, 0.09, 'sine', 0.16); tone(1318.5, 0.14, 'sine', 0.14, 0.06); },
    error() { tone(160, 0.18, 'square', 0.08, 0, 110); },
    pest() { tone(220, 0.1, 'sawtooth', 0.06, 0, 330); },
    clear() { noise(0.12, 0.12, 0, 2000); tone(440, 0.08, 'sine', 0.1, 0.02); },
    dayEnd() { tone(523.25, 0.18, 'sine', 0.16); tone(392, 0.22, 'sine', 0.14, 0.12); tone(329.63, 0.3, 'sine', 0.14, 0.24); },
    levelUp() { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, 0.16, 'triangle', 0.18, i * 0.09)); },
    click() { tone(700, 0.05, 'sine', 0.1); },
    startMusic() {
      if (muted || musicTimer) return;
      ensure();
      musicTimer = window.setInterval(() => {
        if (muted) return;
        const f = MELODY[musicStep % MELODY.length];
        musicStep += 1;
        tone(f, 0.5, 'sine', 0.045);
        if (musicStep % 4 === 0) tone(f / 2, 0.8, 'sine', 0.03);
      }, 420);
    },
    stopMusic() {
      if (musicTimer) { window.clearInterval(musicTimer); musicTimer = null; }
    },
  };
  return api;
}
