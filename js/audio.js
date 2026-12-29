/* =========================================================
   환장 온라인 RPG — audio.js
   Web Audio 합성 효과음 (외부 오디오 파일 없음)
   ========================================================= */
(function () {
  'use strict';
  const HJ = window.HJ;

  let ctx = null;
  let master = null;
  let noiseBuf = null;
  let enabled = true;
  const lastPlayed = {};

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.32;
      master.connect(ctx.destination);
      // white noise buffer 1s
      const len = ctx.sampleRate;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    } catch (e) {
      ctx = null;
    }
    return ctx;
  }

  function resume() {
    const c = ensure();
    if (c && c.state === 'suspended') { try { c.resume(); } catch (e) { /* ignore */ } }
  }

  function tone(freq, dur, opts) {
    if (!enabled) return;
    const c = ensure();
    if (!c) return;
    opts = opts || {};
    const t0 = c.currentTime + (opts.delay || 0);
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = opts.type || 'square';
    osc.frequency.setValueAtTime(freq, t0);
    if (opts.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, opts.to), t0 + dur);
    const vol = opts.vol == null ? 0.5 : opts.vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g);
    g.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.03);
  }

  function noise(dur, opts) {
    if (!enabled) return;
    const c = ensure();
    if (!c) return;
    opts = opts || {};
    const t0 = c.currentTime + (opts.delay || 0);
    const src = c.createBufferSource();
    src.buffer = noiseBuf;
    const filt = c.createBiquadFilter();
    filt.type = opts.filter || 'bandpass';
    filt.frequency.setValueAtTime(opts.freq || 1200, t0);
    if (opts.to) filt.frequency.exponentialRampToValueAtTime(Math.max(60, opts.to), t0 + dur);
    filt.Q.value = opts.q || 0.9;
    const g = c.createGain();
    const vol = opts.vol == null ? 0.4 : opts.vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt);
    filt.connect(g);
    g.connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.03);
  }

  const SFX = {
    click: function () { tone(660, 0.06, { type: 'square', vol: 0.3, to: 880 }); },
    open: function () { tone(520, 0.08, { type: 'triangle', vol: 0.35, to: 780 }); },
    close: function () { tone(600, 0.08, { type: 'triangle', vol: 0.3, to: 380 }); },
    swing: function () { noise(0.1, { freq: 1800, to: 500, vol: 0.28, filter: 'bandpass' }); },
    hit: function () { tone(160, 0.1, { type: 'square', vol: 0.45, to: 70 }); noise(0.06, { freq: 900, vol: 0.25 }); },
    crit: function () { tone(260, 0.12, { type: 'sawtooth', vol: 0.45, to: 90 }); noise(0.08, { freq: 2200, vol: 0.3 }); },
    coin: function () { tone(980, 0.07, { type: 'square', vol: 0.28 }); tone(1320, 0.1, { type: 'square', vol: 0.28, delay: 0.06 }); },
    pickup: function () { tone(720, 0.07, { type: 'triangle', vol: 0.32, to: 1080 }); },
    hurt: function () { tone(220, 0.16, { type: 'sawtooth', vol: 0.42, to: 70 }); },
    die: function () { tone(300, 0.2, { type: 'square', vol: 0.32, to: 90 }); noise(0.18, { freq: 600, to: 120, vol: 0.22 }); },
    levelup: function () {
      [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0.16, { type: 'triangle', vol: 0.42, delay: i * 0.08 }); });
      tone(1568, 0.3, { type: 'triangle', vol: 0.32, delay: 0.34 });
    },
    quest: function () { tone(660, 0.11, { type: 'triangle', vol: 0.4 }); tone(990, 0.18, { type: 'triangle', vol: 0.4, delay: 0.1 }); },
    job: function () {
      [392, 523, 659, 784, 1047, 1319].forEach(function (f, i) { tone(f, 0.2, { type: 'square', vol: 0.3, delay: i * 0.09 }); });
      [523, 784, 1047].forEach(function (f) { tone(f, 0.6, { type: 'triangle', vol: 0.3, delay: 0.55 }); });
    },
    skill: function () { tone(420, 0.14, { type: 'sawtooth', vol: 0.32, to: 900 }); noise(0.18, { freq: 900, to: 2400, vol: 0.22 }); },
    boom: function () { noise(0.28, { freq: 420, to: 90, vol: 0.42, filter: 'lowpass' }); tone(90, 0.26, { type: 'sine', vol: 0.42, to: 40 }); },
    zap: function () { noise(0.16, { freq: 3200, to: 600, vol: 0.28 }); tone(1400, 0.12, { type: 'sawtooth', vol: 0.2, to: 200 }); },
    chat: function () { tone(880, 0.05, { type: 'sine', vol: 0.22, to: 1100 }); },
    error: function () { tone(180, 0.12, { type: 'square', vol: 0.3, to: 120 }); },
    buy: function () { tone(880, 0.07, { type: 'square', vol: 0.28 }); tone(1175, 0.11, { type: 'square', vol: 0.28, delay: 0.07 }); },
    heal: function () { tone(520, 0.12, { type: 'sine', vol: 0.35, to: 780 }); tone(780, 0.16, { type: 'sine', vol: 0.3, delay: 0.09 }); },
    cast: function () { noise(0.25, { freq: 600, to: 2200, vol: 0.2 }); },
    splash: function () { noise(0.3, { freq: 1400, to: 500, vol: 0.32, filter: 'bandpass' }); },
    plink: function () { tone(1180, 0.09, { type: 'sine', vol: 0.45, to: 1700 }); tone(1700, 0.14, { type: 'sine', vol: 0.3, delay: 0.07 }); },
    reel: function () { noise(0.25, { freq: 900, to: 2600, vol: 0.25 }); },
    catch: function () { [660, 880, 1320].forEach(function (f, i) { tone(f, 0.14, { type: 'triangle', vol: 0.4, delay: i * 0.08 }); }); },
    miss: function () { tone(320, 0.16, { type: 'triangle', vol: 0.3, to: 160 }); },
    maxlvl: function () {
      [523, 659, 784, 1047, 1319, 1568, 2093].forEach(function (f, i) { tone(f, 0.24, { type: 'triangle', vol: 0.36, delay: i * 0.08 }); });
    },
  };

  const Audio2 = (window.HJ.Audio = {
    sfx: SFX,
    setEnabled: function (v) { enabled = !!v; },
    isEnabled: function () { return enabled; },
    resume: resume,
    play: function (name, opts) {
      if (!enabled) return;
      const now = performance.now();
      if (lastPlayed[name] && now - lastPlayed[name] < 45) return;
      lastPlayed[name] = now;
      const fn = SFX[name];
      if (fn) { try { fn(opts || {}); } catch (e) { /* ignore */ } }
    },
  });
})();
