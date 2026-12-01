// Lantern Diver — sound.
// One clear job: every sound and the music bed, synthesized live with
// WebAudio. No audio files exist; nothing is fetched. The first user
// gesture unlocks the audio context, as browsers require.

export function createAudio() {
  let ctx = null;
  let master = null;
  let musicGain = null;
  let muted = false;
  let musicStarted = false;
  let musicTimer = 0;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') void ctx.resume();
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      musicGain = ctx.createGain();
      musicGain.gain.value = 0.07;
      musicGain.connect(master);
      return true;
    } catch {
      return false;
    }
  }

  // A short pitched blip with a quick decay; the collect sound climbs in
  // pitch with the combo so a chain is audible as a rising run.
  function blip(freq, dur, type, vol, slideTo) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  function noiseBurst(dur, vol, lowpass) {
    if (!ensure() || muted) return;
    const t = ctx.currentTime;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t);
  }

  const api = {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    isMuted() {
      return muted;
    },
    collect(combo) {
      const base = 520 * Math.pow(1.122, Math.min(combo, 5) - 1);
      blip(base, 0.16, 'sine', 0.35, base * 1.6);
      blip(base * 2, 0.1, 'triangle', 0.12, base * 2.4);
    },
    golden() {
      [660, 830, 990, 1320].forEach((f, i) => {
        setTimeout(() => blip(f, 0.22, 'sine', 0.3, f * 1.25), i * 55);
      });
    },
    nearMiss() {
      blip(1400, 0.07, 'sine', 0.16, 1900);
    },
    hurt() {
      blip(160, 0.35, 'sawtooth', 0.4, 55);
      noiseBurst(0.25, 0.3, 900);
    },
    flare() {
      noiseBurst(0.5, 0.35, 3200);
      blip(220, 0.5, 'sine', 0.3, 880);
    },
    waveClear() {
      [523, 659, 784, 1047].forEach((f, i) => {
        setTimeout(() => blip(f, 0.3, 'triangle', 0.28, f), i * 90);
      });
    },
    gameOver() {
      [392, 330, 262, 196].forEach((f, i) => {
        setTimeout(() => blip(f, 0.45, 'triangle', 0.3, f * 0.94), i * 170);
      });
    },
    click() {
      blip(880, 0.06, 'square', 0.12, 660);
    },
    // A slow, quiet two-note tide: the music bed. It only advances while
    // the game runs, one soft note every half second.
    tickMusic(dt, playing) {
      if (!ensure() || muted || !playing) return;
      if (!musicStarted) {
        musicStarted = true;
        musicTimer = 0;
      }
      musicTimer += dt;
      if (musicTimer < 0.5) return;
      musicTimer = 0;
      const scale = [220, 261.63, 329.63, 392, 440];
      const note = scale[Math.floor(Math.random() * scale.length)];
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = note;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(1, t + 0.15);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      osc.connect(gain);
      gain.connect(musicGain);
      osc.start(t);
      osc.stop(t + 1.7);
    },
  };
  return api;
}
