/**
 * audio.js
 * Procedural Web Audio synthesizer:
 * - Exaggerated cartoon SFX (flick whoosh, plastic clack, slide-whistle fall, fanfares)
 * - Cozy soft looping background track (marimba/kalimba chord groove)
 * - Independent mute toggles for SFX and Music, saved in localStorage
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});

  const STORAGE_SFX = "penfight_sfx_muted";
  const STORAGE_BGM = "penfight_bgm_muted";

  let ctx = null;
  let sfxGain = null;
  let bgmGain = null;
  let noiseBuffer = null;

  let sfxMuted = safeReadBool(STORAGE_SFX, false);
  let bgmMuted = safeReadBool(STORAGE_BGM, false);

  let bgmTimer = null;
  let bgmStep = 0;
  let focusDucked = false;
  let pirateBgmActive = false;
  let pirateTimer = null;
  let pirateStep = 0;
  let jjkBgmActive = false;
  let jjkFever = false;
  let jjkTimer = null;
  let jjkStep = 0;
  let heistBgmActive = false;
  let heistStars = 1;
  let heistTimer = null;
  let heistStep = 0;

  function safeReadBool(key, fallback) {
    try {
      const val = global.localStorage && global.localStorage.getItem(key);
      if (val === "true") return true;
      if (val === "false") return false;
    } catch (_) {}
    return fallback;
  }

  function safeWriteBool(key, val) {
    try {
      if (global.localStorage) global.localStorage.setItem(key, String(val));
    } catch (_) {}
  }

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();

      sfxGain = ctx.createGain();
      sfxGain.gain.value = sfxMuted ? 0 : 0.72;
      sfxGain.connect(ctx.destination);

      bgmGain = ctx.createGain();
      bgmGain.gain.value = bgmMuted ? 0 : 0.22;
      bgmGain.connect(ctx.destination);

      noiseBuffer = createNoiseBuffer(ctx);
    }
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function createNoiseBuffer(audioCtx) {
    const length = Math.floor(audioCtx.sampleRate * 0.5);
    const buffer = audioCtx.createBuffer(1, length, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  function unlock() {
    const audioCtx = ensureContext();
    if (audioCtx && !bgmTimer) {
      startMusicLoop();
    }
  }

  function playFlick(power) {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const p = Math.max(0.15, Math.min(1, power));

    // Cartoon rubber-zip upward pitch
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(160 + p * 80, now);
    osc.frequency.exponentialRampToValueAtTime(420 + p * 340, now + 0.09);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24 * p + 0.08, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.14);

    // Airy whoosh burst
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = c.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(500, now);
    filter.frequency.exponentialRampToValueAtTime(1600 + p * 900, now + 0.11);
    filter.Q.value = 2.2;
    const nGain = c.createGain();
    nGain.gain.setValueAtTime(0.18 * p, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(sfxGain);
    src.start(now);
    src.stop(now + 0.15);
  }

  function playClack(impactSpeed) {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const intensity = Math.max(0.15, Math.min(1, impactSpeed / 780));

    // 1. Crisp plastic-wood snap
    const pop = c.createOscillator();
    const popGain = c.createGain();
    pop.type = "sine";
    const pitchJitter = 0.92 + Math.random() * 0.16;
    pop.frequency.setValueAtTime((520 + intensity * 260) * pitchJitter, now);
    pop.frequency.exponentialRampToValueAtTime(140, now + 0.065);
    popGain.gain.setValueAtTime(0.42 * intensity, now);
    popGain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);
    pop.connect(popGain);
    popGain.connect(sfxGain);
    pop.start(now);
    pop.stop(now + 0.08);

    // 2. Exaggerated cartoon hollow "tok" overtone on bigger hits
    if (intensity > 0.35) {
      const tok = c.createOscillator();
      const tokGain = c.createGain();
      tok.type = "triangle";
      tok.frequency.setValueAtTime(980 * pitchJitter, now);
      tok.frequency.exponentialRampToValueAtTime(310, now + 0.08);
      tokGain.gain.setValueAtTime(0.22 * intensity, now);
      tokGain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      tok.connect(tokGain);
      tokGain.connect(sfxGain);
      tok.start(now);
      tok.stop(now + 0.1);
    }

    // 3. Tiny click transient
    const noise = c.createBufferSource();
    noise.buffer = noiseBuffer;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.value = 2100;
    bp.Q.value = 3.0;
    const nGain = c.createGain();
    nGain.gain.setValueAtTime(0.26 * intensity, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.035);
    noise.connect(bp);
    bp.connect(nGain);
    nGain.connect(sfxGain);
    noise.start(now);
    noise.stop(now + 0.04);
  }

  function playFall() {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;

    // Classic cartoon slide-whistle descending off the desk
    const whistle = c.createOscillator();
    const wGain = c.createGain();
    whistle.type = "sine";
    whistle.frequency.setValueAtTime(780, now);
    whistle.frequency.exponentialRampToValueAtTime(165, now + 0.48);
    wGain.gain.setValueAtTime(0.001, now);
    wGain.gain.linearRampToValueAtTime(0.22, now + 0.04);
    wGain.gain.setValueAtTime(0.2, now + 0.34);
    wGain.gain.exponentialRampToValueAtTime(0.001, now + 0.52);
    whistle.connect(wGain);
    wGain.connect(sfxGain);
    whistle.start(now);
    whistle.stop(now + 0.54);

    // Distant floor clatter/thud
    const thudTime = now + 0.44;
    const thud = c.createOscillator();
    const tGain = c.createGain();
    thud.type = "triangle";
    thud.frequency.setValueAtTime(145, thudTime);
    thud.frequency.exponentialRampToValueAtTime(52, thudTime + 0.14);
    tGain.gain.setValueAtTime(0.28, thudTime);
    tGain.gain.exponentialRampToValueAtTime(0.001, thudTime + 0.16);
    thud.connect(tGain);
    tGain.connect(sfxGain);
    thud.start(thudTime);
    thud.stop(thudTime + 0.17);
  }

  function playChimeNotes(freqs, stepSec, durationSec, volume) {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    freqs.forEach((f, idx) => {
      const t = now + idx * stepSec;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(volume, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + durationSec);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(t);
      osc.stop(t + durationSec + 0.02);
    });
  }

  function playRoundWin() {
    playChimeNotes([523.25, 659.25, 783.99], 0.08, 0.28, 0.24);
  }

  function playMatchWin() {
    playChimeNotes([523.25, 659.25, 783.99, 1046.5], 0.09, 0.42, 0.28);
  }

  function playReplay() {
    playChimeNotes([392.0, 349.23, 392.0], 0.09, 0.22, 0.2);
  }

  function playUiClick() {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.04);
    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.05);
  }

  function playSpinTick(spinLevel) {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(480 + Math.abs(spinLevel) * 45, now);
    gain.gain.setValueAtTime(0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  function playWallBounce(impactSpeed) {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const intensity = Math.max(0.15, Math.min(1, impactSpeed / 700));
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(240 + intensity * 120, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.08);
    gain.gain.setValueAtTime(0.28 * intensity, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.1);
  }

  function playOrbPickup(type) {
    if (type === "cryo") {
      playChimeNotes([880, 1174.66, 1567.98], 0.055, 0.28, 0.19);
    } else if (type === "nova") {
      const c = ensureContext();
      if (!c || sfxMuted) return;
      const now = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(240, now);
      osc.frequency.exponentialRampToValueAtTime(52, now + 0.32);
      gain.gain.setValueAtTime(0.35, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(now);
      osc.stop(now + 0.35);
      playChimeNotes([587.33, 880], 0.06, 0.25, 0.18);
    } else if (type === "meteor") {
      playChimeNotes([329.63, 493.88, 783.99], 0.05, 0.25, 0.22);
    } else {
      playChimeNotes([523.25, 783.99, 1046.5], 0.05, 0.26, 0.2);
    }
  }

  function playShieldSave() {
    playChimeNotes([440, 659.25, 987.77, 1318.5], 0.045, 0.26, 0.22);
  }

  function playBlast() {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.26);
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.29);
  }

  function playSkipWave() {
    playChimeNotes([987.77, 783.99, 1174.66, 1567.98], 0.055, 0.3, 0.22);
  }

  function playWormholeWarp() {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(1180, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  function playVoidSuck() {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(420, now);
    osc.frequency.exponentialRampToValueAtTime(48, now + 0.45);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  function playLavaCrumble() {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(950, now);
    lp.frequency.exponentialRampToValueAtTime(180, now + 0.32);
    const nGain = c.createGain();
    nGain.gain.setValueAtTime(0.32, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
    src.connect(lp);
    lp.connect(nGain);
    nGain.connect(sfxGain);
    src.start(now);
    src.stop(now + 0.36);

    const boom = c.createOscillator();
    const bGain = c.createGain();
    boom.type = "triangle";
    boom.frequency.setValueAtTime(135, now);
    boom.frequency.exponentialRampToValueAtTime(44, now + 0.25);
    bGain.gain.setValueAtTime(0.3, now);
    bGain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    boom.connect(bGain);
    bGain.connect(sfxGain);
    boom.start(now);
    boom.stop(now + 0.28);
  }

  function playArmorShatter() {
    playBlast();
    playChimeNotes([659.25, 493.88, 329.63], 0.05, 0.24, 0.24);
  }

  function playGrandVictory() {
    playChimeNotes([523.25, 659.25, 783.99, 1046.5, 1318.51, 1567.98], 0.09, 0.55, 0.28);
  }

  // ---------------- SOFT LOOPING COZY BACKGROUND TRACK ----------------

  // 16-step cozy C-major pentatonic / lo-fi kalimba progression
  const BGM_CHORDS = [
    [261.63, 329.63, 392.0, 493.88], // Cmaj7
    [220.0, 261.63, 329.63, 392.0],  // Am7
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [196.0, 246.94, 293.66, 329.63]  // G6
  ];

  const BGM_MELODY = [
    523.25, 0, 659.25, 587.33,
    493.88, 0, 523.25, 0,
    440.0,  0, 523.25, 659.25,
    587.33, 0, 493.88, 392.0
  ];

  function triggerBgmNote(freq, duration, vol, type) {
    if (!ctx || bgmMuted || !freq) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);

    filter.type = "lowpass";
    filter.frequency.value = 1150;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(bgmGain);

    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  function startMusicLoop() {
    if (bgmTimer) return;
    const stepMs = 320; // ~94 BPM eighth notes
    bgmTimer = global.setInterval(() => {
      if (!ctx || ctx.state !== "running" || bgmMuted) return;
      const bar = Math.floor(bgmStep / 4) % BGM_CHORDS.length;
      const beatInBar = bgmStep % 4;
      const chord = BGM_CHORDS[bar];

      // Soft warm bass/pad pulse on beat 0 & 2 of each bar
      if (beatInBar === 0) {
        triggerBgmNote(chord[0] * 0.5, 1.15, 0.26, "sine");
        triggerBgmNote(chord[1], 0.9, 0.14, "sine");
        triggerBgmNote(chord[2], 0.9, 0.12, "sine");
      } else if (beatInBar === 2) {
        triggerBgmNote(chord[3], 0.55, 0.11, "sine");
      }

      // Gentle kalimba pluck melody
      const melNote = BGM_MELODY[bgmStep % BGM_MELODY.length];
      if (melNote > 0) {
        triggerBgmNote(melNote, 0.36, 0.15, "triangle");
      }

      bgmStep = (bgmStep + 1) % 16;
    }, stepMs);
  }

  function toggleSfx() {
    sfxMuted = !sfxMuted;
    safeWriteBool(STORAGE_SFX, sfxMuted);
    if (sfxGain && ctx) {
      sfxGain.gain.setTargetAtTime(sfxMuted ? 0 : 0.72, ctx.currentTime, 0.02);
    }
    if (!sfxMuted) playUiClick();
    return sfxMuted;
  }

  function toggleBgm() {
    bgmMuted = !bgmMuted;
    safeWriteBool(STORAGE_BGM, bgmMuted);
    ensureContext();
    if (!bgmTimer) startMusicLoop();
    if (bgmGain && ctx) {
      bgmGain.gain.setTargetAtTime(bgmMuted ? 0 : focusDucked ? 0.045 : 0.22, ctx.currentTime, 0.05);
    }
    playUiClick();
    return bgmMuted;
  }

  function setFocusDuck(on) {
    const next = !!on;
    if (next === focusDucked) return;
    focusDucked = next;
    if (!bgmGain || !ctx || bgmMuted) return;
    bgmGain.gain.setTargetAtTime(focusDucked ? 0.045 : 0.22, ctx.currentTime, 0.06);
  }

  function playTick(urgent) {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const t = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = urgent ? "triangle" : "sine";
    const startFreq = urgent ? 1180 : 760;
    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(urgent ? 880 : 540, t + 0.045);
    gain.gain.setValueAtTime(0.001, t);
    gain.gain.linearRampToValueAtTime(urgent ? 0.22 : 0.14, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
    osc.connect(gain);
    gain.connect(sfxGain);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  function playTimeUp() {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const t = c.currentTime;
    const freqs = [240, 180];
    for (let i = 0; i < freqs.length; i++) {
      const start = t + i * 0.12;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(freqs[i], start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.14);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(start);
      osc.stop(start + 0.15);
    }
  }

  function playSleighBells() {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const notes = [2093, 2637, 2349, 2793, 3136, 2637];
    for (let i = 0; i < notes.length; i++) {
      const t = now + i * 0.09;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(notes[i], t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.08, t + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(gain);
      gain.connect(sfxGain);
      osc.start(t);
      osc.stop(t + 0.25);

      const src = c.createBufferSource();
      src.buffer = noiseBuffer;
      const hp = c.createBiquadFilter();
      hp.type = "highpass";
      hp.frequency.value = 6200;
      const nGain = c.createGain();
      nGain.gain.setValueAtTime(0.035, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
      src.connect(hp);
      hp.connect(nGain);
      nGain.connect(sfxGain);
      src.start(t);
      src.stop(t + 0.1);
    }
  }

  function playGiftPop(isGood) {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    // Wrapping-paper pop
    const pop = c.createOscillator();
    const pGain = c.createGain();
    pop.type = "triangle";
    pop.frequency.setValueAtTime(280, now);
    pop.frequency.exponentialRampToValueAtTime(920, now + 0.08);
    pGain.gain.setValueAtTime(0.24, now);
    pGain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    pop.connect(pGain);
    pGain.connect(sfxGain);
    pop.start(now);
    pop.stop(now + 0.11);

    const chord = isGood ? [523.25, 659.25, 783.99, 1046.5] : [311.13, 277.18, 220];
    chord.forEach((f, idx) => {
      const t = now + 0.05 + idx * 0.045;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = isGood ? "sine" : "sawtooth";
      osc.frequency.setValueAtTime(f, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(isGood ? 0.12 : 0.08, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.28);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(t);
      osc.stop(t + 0.3);
    });
  }

  function playCoalBoom() {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const sub = c.createOscillator();
    const sGain = c.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(34, now + 0.42);
    sGain.gain.setValueAtTime(0.55, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    sub.connect(sGain);
    sGain.connect(sfxGain);
    sub.start(now);
    sub.stop(now + 0.46);

    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(1400, now);
    lp.frequency.exponentialRampToValueAtTime(220, now + 0.42);
    const nGain = c.createGain();
    nGain.gain.setValueAtTime(0.38, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    src.connect(lp);
    lp.connect(nGain);
    nGain.connect(sfxGain);
    src.start(now);
    src.stop(now + 0.46);
  }

  function playChimneyWarp() {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.34);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  function playWindGust() {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(360, now);
    bp.frequency.exponentialRampToValueAtTime(1180, now + 0.22);
    bp.frequency.exponentialRampToValueAtTime(420, now + 0.46);
    bp.Q.value = 3.2;
    const g = c.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.18, now + 0.1);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    src.connect(bp);
    bp.connect(g);
    g.connect(sfxGain);
    src.start(now);
    src.stop(now + 0.49);
  }

  function playMidnightBell() {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const partials = [220, 440, 659.25, 880];
    partials.forEach((f, idx) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now);
      const amp = 0.26 / (idx + 1);
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(amp, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, now + 1.45 - idx * 0.2);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(now);
      osc.stop(now + 1.5);
    });
  }

  function playHolidayVictory() {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    // Festive Jingle Bells motif (E E E | E E E | E G C D E)
    const motif = [
      [659.25, 0.0, 0.16], [659.25, 0.18, 0.16], [659.25, 0.36, 0.28],
      [659.25, 0.68, 0.16], [659.25, 0.86, 0.16], [659.25, 1.04, 0.28],
      [659.25, 1.36, 0.15], [783.99, 1.52, 0.15], [523.25, 1.68, 0.18], [587.33, 1.86, 0.15], [659.25, 2.02, 0.55]
    ];
    for (let i = 0; i < motif.length; i++) {
      const [freq, off, dur] = motif[i];
      const t = now + off;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "triangle";
      osc.frequency.setValueAtTime(freq, t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(t);
      osc.stop(t + dur + 0.03);
    }
  }

  function playPaintSplash(intensity) {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const k = Math.max(0.3, Math.min(1.3, intensity || 0.7));

    // Filtered noise splash whoosh
    const src = c.createBufferSource();
    src.buffer = noiseBuffer;
    const bp = c.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.exponentialRampToValueAtTime(1650 * k + 400, now + 0.08);
    bp.frequency.exponentialRampToValueAtTime(520, now + 0.24);
    bp.Q.value = 1.6;
    const g = c.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.24 * k, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
    src.connect(bp);
    bp.connect(g);
    g.connect(sfxGain);
    src.start(now);
    src.stop(now + 0.28);

    // Bubbly upward bloop
    const osc = c.createOscillator();
    const og = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(190 + Math.random() * 60, now);
    osc.frequency.exponentialRampToValueAtTime(520 + k * 210, now + 0.13);
    og.gain.setValueAtTime(0.18 * k, now);
    og.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(og);
    og.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  function playPaintMix() {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const freqs = [523.25, 659.25, 880, 1174.66];
    for (let i = 0; i < freqs.length; i++) {
      const t = now + i * 0.038;
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freqs[i], t);
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.09, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(t);
      osc.stop(t + 0.38);
    }
  }

  function playTankBounce(impactSpeed) {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const k = Math.max(0.2, Math.min(1, impactSpeed / 650));
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(640 + k * 220, now);
    osc.frequency.exponentialRampToValueAtTime(280, now + 0.09);
    g.gain.setValueAtTime(0.22 * k, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.11);
  }

  // Original royalty-free 6/8 swashbuckling pirate sea-shanty BGM & SFX
  function playCannonBoom() {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(115, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.34);
    g.gain.setValueAtTime(0.32, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(g);
    g.connect(sfxGain);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  function playAnchorClank() {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    [320, 480].forEach((f, idx) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "square";
      osc.frequency.setValueAtTime(f, now + idx * 0.04);
      osc.frequency.exponentialRampToValueAtTime(f * 0.6, now + 0.18);
      g.gain.setValueAtTime(0.11, now + idx * 0.04);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(now + idx * 0.04);
      osc.stop(now + 0.24);
    });
  }

  function playGoldCoin() {
    const c = ensureContext();
    if (!c || sfxMuted) return;
    const now = c.currentTime;
    [880, 1175].forEach((f, i) => {
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now + i * 0.06);
      g.gain.setValueAtTime(0.14, now + i * 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.18);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.2);
    });
  }

  function setPirateBgm(active) {
    pirateBgmActive = !!active;
    if (pirateBgmActive) {
      if (pirateTimer) return;
      const c = ensureContext();
      if (!c) return;
      // Original energetic D-minor 6/8 jig motif (180ms per eighth note)
      const lead = [293.66, 349.23, 440, 0, 440, 523.25, 440, 392, 349.23, 329.63, 293.66, 0];
      const bass = [73.42, 0, 0, 110, 0, 0, 87.31, 0, 0, 110, 0, 0];
      pirateTimer = global.setInterval(() => {
        if (!pirateBgmActive || bgmMuted || !ctx) return;
        const now = ctx.currentTime;
        const i = pirateStep % lead.length;
        if (lead[i] > 0) {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(lead[i], now);
          g.gain.setValueAtTime(0.09, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          osc.connect(g);
          g.connect(bgmGain);
          osc.start(now);
          osc.stop(now + 0.17);
        }
        if (bass[i] > 0) {
          const b = ctx.createOscillator();
          const bg = ctx.createGain();
          b.type = "sawtooth";
          b.frequency.setValueAtTime(bass[i], now);
          bg.gain.setValueAtTime(0.08, now);
          bg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
          b.connect(bg);
          bg.connect(bgmGain);
          b.start(now);
          b.stop(now + 0.26);
        }
        pirateStep += 1;
      }, 185);
    } else if (pirateTimer) {
      global.clearInterval(pirateTimer);
      pirateTimer = null;
    }
  }

  function playJjkEvent(type) {
    if (sfxMuted) return;
    const c = ensureContext();
    if (!c || !sfxGain) return;
    const now = c.currentTime;

    const tone = (freq, endFreq, dur, kind, gainVal, delay) => {
      const t0 = now + (delay || 0);
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = kind || "sine";
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq && endFreq !== freq) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
      }
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainVal || 0.2, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    };

    const noise = (dur, filterFreq, q, gainVal, delay) => {
      if (!noiseBuffer) return;
      const t0 = now + (delay || 0);
      const src = c.createBufferSource();
      src.buffer = noiseBuffer;
      const f = c.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.setValueAtTime(filterFreq || 1200, t0);
      f.Q.setValueAtTime(q || 1.2, t0);
      const g = c.createGain();
      g.gain.setValueAtTime(gainVal || 0.25, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      src.connect(f);
      f.connect(g);
      g.connect(sfxGain);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    };

    if (type === "black_flash") {
      tone(140, 32, 0.36, "sawtooth", 0.36, 0);
      noise(0.14, 2400, 1.8, 0.38, 0.02);
      tone(880, 110, 0.22, "square", 0.16, 0.01);
      tone(1320, 660, 0.28, "triangle", 0.14, 0.05);
    } else if (type === "domain_expand") {
      tone(110, 55, 0.85, "sawtooth", 0.26, 0);
      tone(220, 220, 0.9, "triangle", 0.22, 0.04);
      tone(330, 165, 0.75, "sine", 0.2, 0.08);
      noise(0.45, 700, 0.9, 0.22, 0.02);
    } else if (type === "domain_clash") {
      tone(190, 90, 0.65, "sawtooth", 0.28, 0);
      tone(285, 140, 0.65, "square", 0.18, 0.02);
      noise(0.4, 1800, 2.2, 0.3, 0.03);
    } else if (type === "domain_shatter") {
      noise(0.32, 3400, 2.4, 0.36, 0);
      tone(620, 88, 0.4, "sawtooth", 0.25, 0);
      tone(1440, 520, 0.24, "triangle", 0.18, 0.04);
    } else if (type === "hollow_purple") {
      tone(180, 680, 0.28, "sine", 0.24, 0);
      tone(95, 28, 0.7, "sawtooth", 0.36, 0.26);
      noise(0.5, 920, 0.8, 0.34, 0.28);
    } else if (type === "slash") {
      noise(0.14, 3200, 2.6, 0.3, 0);
      tone(1200, 190, 0.13, "sawtooth", 0.16, 0);
    } else if (type === "fuga") {
      tone(130, 46, 0.55, "sawtooth", 0.32, 0);
      noise(0.48, 650, 0.6, 0.36, 0);
    } else if (type === "blue_orb") {
      tone(420, 140, 0.32, "sine", 0.22, 0);
      tone(840, 280, 0.25, "triangle", 0.12, 0.02);
    } else if (type === "red_orb") {
      tone(220, 680, 0.28, "sawtooth", 0.22, 0);
      noise(0.16, 1500, 1.4, 0.22, 0.04);
    } else if (type === "curse_ignite") {
      tone(150, 310, 0.28, "sawtooth", 0.18, 0);
      noise(0.22, 950, 1.1, 0.2, 0);
    } else if (type === "curse_pop") {
      tone(520, 180, 0.11, "triangle", 0.18, 0);
      noise(0.08, 2100, 1.8, 0.14, 0);
    } else if (type === "wheel_clang") {
      tone(340, 320, 0.45, "square", 0.16, 0);
      tone(682, 655, 0.42, "triangle", 0.18, 0);
      tone(1024, 980, 0.32, "sine", 0.12, 0.01);
    } else if (type === "simple_domain") {
      tone(440, 660, 0.26, "sine", 0.2, 0);
      tone(880, 880, 0.34, "triangle", 0.12, 0.05);
    } else if (type === "rct") {
      tone(523.25, 783.99, 0.28, "sine", 0.2, 0);
      tone(659.25, 1046.5, 0.32, "triangle", 0.16, 0.06);
    } else if (type === "hakari_spin") {
      for (let i = 0; i < 6; i++) {
        tone(420 + (i % 3) * 140, 540, 0.07, "square", 0.12, i * 0.08);
      }
    } else if (type === "jackpot") {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((fr, i) => {
        tone(fr, fr, 0.26, "square", 0.14, i * 0.07);
      });
    } else if (type === "train_horn") {
      tone(293.66, 290, 0.55, "sawtooth", 0.18, 0);
      tone(369.99, 365, 0.55, "sawtooth", 0.16, 0);
    } else if (type === "train_pass") {
      noise(0.55, 420, 0.7, 0.28, 0);
      tone(92, 65, 0.55, "sawtooth", 0.14, 0);
    }
  }

  function setJjkBgm(active, fever) {
    jjkBgmActive = !!active;
    jjkFever = !!fever;
    if (jjkBgmActive) {
      if (jjkTimer) return;
      const c = ensureContext();
      if (!c) return;
      // Dark minor Phrygian Shibuya pulse — switches to upbeat synth during Hakari 777 Fever!
      const darkBass = [73.42, 0, 73.42, 77.78, 0, 73.42, 110, 0];
      const darkLead = [293.66, 0, 311.13, 0, 440, 392, 311.13, 293.66];
      const feverBass = [130.81, 0, 146.83, 164.81, 174.61, 0, 196, 164.81];
      const feverLead = [523.25, 659.25, 783.99, 659.25, 880, 783.99, 659.25, 587.33];
      jjkTimer = global.setInterval(() => {
        if (!jjkBgmActive || bgmMuted || !ctx || !bgmGain) return;
        const now = ctx.currentTime;
        const i = jjkStep % 8;
        const bArr = jjkFever ? feverBass : darkBass;
        const lArr = jjkFever ? feverLead : darkLead;
        if (bArr[i] > 0) {
          const b = ctx.createOscillator();
          const bg = ctx.createGain();
          b.type = jjkFever ? "square" : "sawtooth";
          b.frequency.setValueAtTime(bArr[i], now);
          bg.gain.setValueAtTime(jjkFever ? 0.065 : 0.08, now);
          bg.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
          b.connect(bg);
          bg.connect(bgmGain);
          b.start(now);
          b.stop(now + 0.21);
        }
        if (lArr[i] > 0) {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = "triangle";
          o.frequency.setValueAtTime(lArr[i], now);
          g.gain.setValueAtTime(jjkFever ? 0.08 : 0.055, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
          o.connect(g);
          g.connect(bgmGain);
          o.start(now);
          o.stop(now + 0.19);
        }
        jjkStep += 1;
      }, 190);
    } else if (jjkTimer) {
      global.clearInterval(jjkTimer);
      jjkTimer = null;
      jjkFever = false;
    }
  }

  function playHeistEvent(type) {
    if (sfxMuted) return;
    const c = ensureContext();
    if (!c || !sfxGain) return;
    const now = c.currentTime;

    const tone = (freq, endFreq, dur, kind, gainVal, delay) => {
      const t0 = now + (delay || 0);
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = kind || "sine";
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq && endFreq !== freq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(gainVal || 0.2, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      osc.connect(g);
      g.connect(sfxGain);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    };

    const noise = (dur, filterFreq, q, gainVal, delay) => {
      if (!noiseBuffer) return;
      const t0 = now + (delay || 0);
      const src = c.createBufferSource();
      src.buffer = noiseBuffer;
      const f = c.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.setValueAtTime(filterFreq || 1200, t0);
      f.Q.setValueAtTime(q || 1.2, t0);
      const g = c.createGain();
      g.gain.setValueAtTime(gainVal || 0.25, t0);
      g.gain.exponentialRampToValueAtTime(0.0008, t0 + dur);
      src.connect(f);
      f.connect(g);
      g.connect(sfxGain);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    };

    if (type === "blueprint") {
      tone(160, 82, 0.28, "sawtooth", 0.24, 0);
      noise(0.14, 1800, 1.4, 0.28, 0.08);
    } else if (type === "ruler_tap") {
      tone(420, 180, 0.06, "square", 0.2, 0);
      tone(440, 190, 0.06, "square", 0.22, 0.14);
    } else if (type === "fakeout") {
      tone(300, 460, 0.11, "triangle", 0.16, 0);
    } else if (type === "footsteps") {
      tone(92, 46, 0.14, "sine", 0.34, 0);
      tone(88, 44, 0.14, "sine", 0.32, 0.34);
      tone(96, 48, 0.16, "sine", 0.36, 0.68);
    } else if (type === "chalk_throw") {
      noise(0.16, 2600, 2.2, 0.24, 0);
      tone(920, 340, 0.16, "triangle", 0.16, 0);
    } else if (type === "parry_clang") {
      tone(980, 940, 0.22, "square", 0.22, 0);
      tone(1960, 1780, 0.28, "triangle", 0.18, 0);
      noise(0.09, 3200, 2.8, 0.26, 0);
    } else if (type === "brake_squeak") {
      tone(1320, 740, 0.14, "sawtooth", 0.12, 0);
    } else if (type === "smoke_poof") {
      noise(0.38, 680, 0.7, 0.32, 0);
    } else if (type === "plane_whoosh") {
      noise(0.28, 1900, 1.4, 0.2, 0);
      tone(680, 320, 0.22, "sine", 0.12, 0);
    } else if (type === "hook_yoink") {
      tone(240, 620, 0.14, "sawtooth", 0.2, 0);
      tone(580, 260, 0.12, "triangle", 0.18, 0.1);
    } else if (type === "fake_cough") {
      noise(0.09, 900, 1.8, 0.26, 0);
      noise(0.11, 820, 1.6, 0.24, 0.14);
    } else if (type === "geom_clang") {
      tone(520, 380, 0.26, "square", 0.24, 0);
      tone(1080, 820, 0.22, "triangle", 0.18, 0);
    } else if (type === "lock_pop") {
      tone(760, 1140, 0.1, "triangle", 0.22, 0);
      noise(0.05, 2900, 2.4, 0.18, 0);
    } else if (type === "vault_open") {
      [440, 554.37, 659.25, 880].forEach((f, i) => tone(f, f, 0.22, "triangle", 0.2, i * 0.06));
    } else if (type === "cash_ding") {
      tone(1318.5, 1318.5, 0.12, "sine", 0.2, 0);
      tone(1760, 1760, 0.22, "triangle", 0.18, 0.06);
    } else if (type === "star_up") {
      tone(330, 660, 0.16, "square", 0.16, 0);
    } else if (type === "siren_rise") {
      tone(520, 920, 0.28, "sawtooth", 0.18, 0);
      tone(920, 520, 0.28, "sawtooth", 0.16, 0.28);
    } else if (type === "busted_sting") {
      tone(196, 98, 0.45, "sawtooth", 0.3, 0);
      tone(185, 92, 0.48, "square", 0.2, 0.08);
    } else if (type === "school_bell") {
      for (let i = 0; i < 8; i++) {
        tone(1480, 1440, 0.09, "square", 0.14, i * 0.075);
      }
    }
  }

  function setHeistBgm(active, stars) {
    heistBgmActive = !!active;
    heistStars = Math.max(1, Math.min(5, Number(stars) || 1));
    if (heistBgmActive) {
      if (heistTimer) return;
      const c = ensureContext();
      if (!c) return;
      // Sneaky chromatic spy walking bassline (Pink Panther / Mission Impossible vibe)
      const bass = [110, 0, 116.54, 0, 123.47, 0, 130.81, 0, 164.81, 0, 155.56, 0, 146.83, 0, 110, 0];
      const brass = [0, 0, 0, 440, 0, 0, 0, 415.3, 0, 0, 0, 493.88, 0, 0, 440, 0];
      heistTimer = global.setInterval(() => {
        if (!heistBgmActive || bgmMuted || !ctx || !bgmGain) return;
        const now = ctx.currentTime;
        const i = heistStep % bass.length;
        if (bass[i] > 0) {
          const b = ctx.createOscillator();
          const bg = ctx.createGain();
          b.type = heistStars >= 4 ? "sawtooth" : "triangle";
          b.frequency.setValueAtTime(bass[i] * (heistStars >= 5 ? 1.12 : 1), now);
          bg.gain.setValueAtTime(0.085, now);
          bg.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          b.connect(bg);
          bg.connect(bgmGain);
          b.start(now);
          b.stop(now + 0.18);
        }
        if (heistStars >= 3 && brass[i] > 0) {
          const o = ctx.createOscillator();
          const g = ctx.createGain();
          o.type = "sawtooth";
          o.frequency.setValueAtTime(brass[i], now);
          g.gain.setValueAtTime(0.055, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
          o.connect(g);
          g.connect(bgmGain);
          o.start(now);
          o.stop(now + 0.24);
        }
        heistStep += 1;
      }, 175);
    } else if (heistTimer) {
      global.clearInterval(heistTimer);
      heistTimer = null;
      heistStars = 1;
    }
  }

  function isSfxMuted() {
    return sfxMuted;
  }

  function isBgmMuted() {
    return bgmMuted;
  }

  PenFight.Audio = {
    unlock,
    playFlick,
    playClack,
    playFall,
    playRoundWin,
    playMatchWin,
    playReplay,
    playUiClick,
    playSpinTick,
    playWallBounce,
    playOrbPickup,
    playShieldSave,
    playBlast,
    playSkipWave,
    playWormholeWarp,
    playVoidSuck,
    playLavaCrumble,
    playArmorShatter,
    playGrandVictory,
    playTick,
    playTimeUp,
    playSleighBells,
    playGiftPop,
    playCoalBoom,
    playChimneyWarp,
    playWindGust,
    playMidnightBell,
    playHolidayVictory,
    playPaintSplash,
    playPaintMix,
    playTankBounce,
    playCannonBoom,
    playAnchorClank,
    playGoldCoin,
    setPirateBgm,
    playJjkEvent,
    setJjkBgm,
    playHeistEvent,
    setHeistBgm,
    toggleSfx,
    toggleBgm,
    setFocusDuck,
    isSfxMuted,
    isBgmMuted
  };
})(window);
