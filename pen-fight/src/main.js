/**
 * main.js
 * Game state machine for Classic Mode and Events (Interstellar Ice & Hell Mode 1v5),
 * Mouse/Keyboard aiming, Cosmic Orbs, Heavy/Boost Power Mode, and Grand Celebration.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const { Physics, CPU, Audio, Particles, Renderer } = PenFight;

  const WIDTH = 1280;
  const HEIGHT = 720;

  // DOM References
  const stageEl = document.getElementById("stage");
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hudEl = document.getElementById("hud");
  const aimHudEl = document.getElementById("aim-hud");
  const powerModeHudEl = document.getElementById("power-mode-hud");
  const controlBarEl = document.getElementById("control-bar");
  const firstHintEl = document.getElementById("first-hint");

  const p1NameEl = document.getElementById("p1-name");
  const p2NameEl = document.getElementById("p2-name");
  const p1PipsEl = document.getElementById("p1-pips");
  const p2PipsEl = document.getElementById("p2-pips");
  const roundLabelEl = document.getElementById("round-label");
  const turnBannerEl = document.getElementById("turn-banner");

  const spinValueEl = document.getElementById("spin-value");
  const powerFillEl = document.getElementById("power-fill");
  const powerValueEl = document.getElementById("power-value");

  const btnPwrHeavy = document.getElementById("btn-pwr-heavy");
  const btnPwrBoost = document.getElementById("btn-pwr-boost");

  const handoffOverlay = document.getElementById("handoff-overlay");
  const handoffCard = document.getElementById("handoff-card");
  const handoffNameEl = document.getElementById("handoff-name");

  const menuOverlay = document.getElementById("menu-overlay");
  const howtoOverlay = document.getElementById("howto-overlay");
  const pauseOverlay = document.getElementById("pause-overlay");
  const gameoverOverlay = document.getElementById("gameover-overlay");
  const gameoverCard = document.getElementById("gameover-card");

  const classicPanel = document.getElementById("classic-panel");
  const eventsPanel = document.getElementById("events-panel");
  const frozenOptionsEl = document.getElementById("frozen-options");
  const hellOptionsEl = document.getElementById("hell-options");
  const classicDiffSection = document.getElementById("classic-diff-section");
  const frozenDiffSection = document.getElementById("frozen-diff-section");

  // Audio toggle buttons
  const btnHudSfx = document.getElementById("btn-hud-sfx");
  const btnHudBgm = document.getElementById("btn-hud-bgm");
  const btnMenuSfx = document.getElementById("btn-menu-sfx");
  const btnMenuBgm = document.getElementById("btn-menu-bgm");
  const btnPauseSfx = document.getElementById("btn-pause-sfx");
  const btnPauseBgm = document.getElementById("btn-pause-bgm");

  const FROZEN_ORB_TYPES = ["cryo", "meteor", "nova", "shield"];
  const HELL_ORB_TYPES = ["skip", "magTip", "magTail", "giant", "cryo", "shield"];

  const settings = {
    section: "classic", // "classic" | "events"
    eventId: "frozen",  // "frozen" | "hell"
    classicMode: "cpu",
    classicDifficulty: "medium",
    classicRounds: 3,
    frozenMode: "cpu",
    frozenDifficulty: "medium",
    frozenRounds: 3,
    hellDifficulty: "medium"
  };

  const particles = Particles.createParticleSystem();

  const state = {
    screen: "menu",     // "menu" | "playing" | "paused" | "gameover"
    turnPhase: "aim",   // "aim" | "simulating" | "round_end" | "grand_celebration"
    roundNum: 1,
    roundTurns: 0,
    handoffTimer: 0,
    startingIdx: 0,
    activeIdx: 0,
    cpuQueue: [],
    skipNextCpuWave: false,
    scores: [0, 0],
    pens: [],
    orbs: [],
    powerMode: {
      heavy: false,
      boost: false
    },
    stats: {
      strongestHit: 0,
      turns: 0,
      replays: 0,
      orbsGrabbed: 0,
      multiKOs: 0
    },
    time: 0,
    timeScale: 1,
    slowMoTimer: 0,
    roundEndTimer: 0,
    celebrationTimer: 0,
    fireworkTimer: 0,
    roundOutcome: null,
    dustTimer: 0,
    clackCooldown: 0,
    hintShown: false,
    hintTimer: 0,
    camera: {
      zoom: 1,
      targetZoom: 1,
      focusX: WIDTH * 0.5,
      focusY: HEIGHT * 0.5,
      targetFocusX: WIDTH * 0.5,
      targetFocusY: HEIGHT * 0.5,
      shakeMag: 0,
      shakeX: 0,
      shakeY: 0,
      shakeRot: 0
    },
    mouseDrag: {
      active: false,
      x: 0,
      y: 0,
      angle: 0,
      power: 0
    },
    kbd: {
      keys: {},
      active: false,
      angle: 0,
      charging: false,
      power: 0,
      chargeDir: 1
    },
    spinLevel: 0,
    cpuState: {
      timer: 0,
      planned: null,
      aimProgress: 0
    }
  };

  // ---------------- MODE & THEME HELPERS ----------------

  function isHellMode() {
    return settings.section === "events" && settings.eventId === "hell";
  }

  function getActiveTheme() {
    if (settings.section === "classic") return "classic";
    return settings.eventId; // "frozen" | "hell"
  }

  function getActiveDesk() {
    return isHellMode() ? Physics.HELL_DESK : Physics.DESK;
  }

  function getActiveMode() {
    if (isHellMode()) return "hell";
    return settings.section === "classic" ? settings.classicMode : settings.frozenMode;
  }

  function getActiveDifficulty() {
    if (isHellMode()) return settings.hellDifficulty;
    return settings.section === "classic"
      ? settings.classicDifficulty
      : settings.frozenDifficulty;
  }

  function getActiveRoundsToWin() {
    if (isHellMode()) return 1;
    return settings.section === "classic"
      ? settings.classicRounds
      : settings.frozenRounds;
  }

  function areOrbsEnabled() {
    return settings.section === "events";
  }

  function getActiveFrictionProfile() {
    const theme = getActiveTheme();
    return Physics.FRICTION_PROFILES[theme] || Physics.FRICTION_PROFILES.classic;
  }

  function getAliveCpus() {
    const alive = [];
    for (let i = 1; i < state.pens.length; i++) {
      if (!state.pens[i].fellOff) alive.push(i);
    }
    return alive;
  }

  // ---------------- STAGE SCALING & FULLSCREEN ----------------

  function fitStage() {
    const scaleX = global.innerWidth / WIDTH;
    const scaleY = global.innerHeight / HEIGHT;
    const scale = Math.min(scaleX, scaleY);
    stageEl.style.transform = "scale(" + scale + ")";
  }

  function toggleFullscreen() {
    if (global.electronAPI && typeof global.electronAPI.toggleFullscreen === "function") {
      global.electronAPI.toggleFullscreen();
      return;
    }
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  }

  function canvasCoordsFromEvent(ev) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * WIDTH,
      y: ((ev.clientY - rect.top) / rect.height) * HEIGHT
    };
  }

  // ---------------- HUD & AUDIO UI SYNC ----------------

  function syncAudioButtons() {
    const sfxOff = Audio.isSfxMuted();
    const bgmOff = Audio.isBgmMuted();

    btnMenuSfx.textContent = "SFX: " + (sfxOff ? "OFF" : "ON");
    btnMenuBgm.textContent = "Music: " + (bgmOff ? "OFF" : "ON");
    btnPauseSfx.textContent = "SFX: " + (sfxOff ? "OFF" : "ON");
    btnPauseBgm.textContent = "Music: " + (bgmOff ? "OFF" : "ON");

    btnHudSfx.querySelector(".state-dot").classList.toggle("on", !sfxOff);
    btnHudBgm.querySelector(".state-dot").classList.toggle("on", !bgmOff);
  }

  function syncPowerModeButtons() {
    btnPwrHeavy.classList.toggle("active-heavy", state.powerMode.heavy);
    btnPwrBoost.classList.toggle("active-boost", state.powerMode.boost);
  }

  function buildScorePips() {
    p1PipsEl.innerHTML = "";
    p2PipsEl.innerHTML = "";

    if (isHellMode()) {
      const playerAlive = state.pens[0] && !state.pens[0].fellOff;
      const p1Pip = document.createElement("div");
      p1Pip.className = "pip" + (playerAlive ? " filled p1" : "");
      p1PipsEl.appendChild(p1Pip);

      for (let i = 1; i < state.pens.length; i++) {
        const pip = document.createElement("div");
        pip.className = "pip" + (!state.pens[i].fellOff ? " filled p2" : "");
        p2PipsEl.appendChild(pip);
      }
      return;
    }

    const rounds = getActiveRoundsToWin();
    for (let i = 0; i < rounds; i++) {
      const pip1 = document.createElement("div");
      pip1.className = "pip" + (i < state.scores[0] ? " filled p1" : "");
      p1PipsEl.appendChild(pip1);

      const pip2 = document.createElement("div");
      pip2.className = "pip" + (i < state.scores[1] ? " filled p2" : "");
      p2PipsEl.appendChild(pip2);
    }
  }

  function updateHud() {
    const hell = isHellMode();
    const diff = getActiveDifficulty();
    const diffCap = diff[0].toUpperCase() + diff.slice(1);

    p1NameEl.textContent = hell ? "You (Challenger)" : "Player 1";
    if (hell) {
      const aliveCount = getAliveCpus().length;
      p2NameEl.textContent = "5 CPUs (" + diffCap + ") • " + aliveCount + "/5 Alive";
    } else {
      p2NameEl.textContent =
        getActiveMode() === "cpu" ? "CPU (" + diffCap + ")" : "Player 2";
    }

    buildScorePips();

    if (hell) {
      roundLabelEl.textContent = "HELL MODE (1 VS 5) • SURVIVAL";
    } else {
      roundLabelEl.textContent =
        "ROUND " + state.roundNum + " • FIRST TO " + getActiveRoundsToWin();
    }

    if (state.turnPhase === "handoff") {
      const isP1 = state.activeIdx === 0;
      turnBannerEl.className = "turn-banner " + (isP1 ? "p1-turn" : "p2-turn");
      turnBannerEl.textContent = (isP1 ? "PLAYER 1" : "PLAYER 2") + " — GET READY";
    } else if (state.turnPhase === "grand_celebration") {
      turnBannerEl.className = "turn-banner p1-turn";
      turnBannerEl.textContent = "HELL CONQUERED! 5/5 ELIMINATED!";
    } else if (state.turnPhase === "round_end" && state.roundOutcome) {
      turnBannerEl.className = "turn-banner neutral";
      if (state.roundOutcome.replay) {
        turnBannerEl.textContent = "DOUBLE RING-OUT • REPLAY!";
      } else if (state.roundOutcome.winnerIdx === 0) {
        turnBannerEl.className = "turn-banner p1-turn";
        turnBannerEl.textContent = hell ? "YOU SURVIVED!" : "PLAYER 1 SCORES!";
      } else {
        turnBannerEl.className = "turn-banner p2-turn";
        turnBannerEl.textContent = hell
          ? "SWARM WINS!"
          : (getActiveMode() === "cpu" ? "CPU" : "PLAYER 2") + " SCORES!";
      }
    } else if (state.turnPhase === "simulating") {
      turnBannerEl.className = "turn-banner neutral";
      turnBannerEl.textContent = "IN MOTION...";
    } else {
      const isP1 = state.activeIdx === 0;
      const activePen = state.pens[state.activeIdx];
      const frozenTag = activePen && activePen.frozenTurns > 0 ? " (FROZEN!)" : "";
      turnBannerEl.className = "turn-banner " + (isP1 ? "p1-turn" : "p2-turn");
      if (isP1) {
        turnBannerEl.textContent = (hell ? "YOUR FLICK" : "PLAYER 1'S TURN") + frozenTag;
      } else if (hell) {
        turnBannerEl.textContent = "CPU #" + state.activeIdx + " WAVE!" + frozenTag;
      } else {
        turnBannerEl.textContent =
          (getActiveMode() === "cpu" ? "CPU THINKING..." : "PLAYER 2'S TURN") + frozenTag;
      }
    }

    const humanTurn = isHumanTurn();
    aimHudEl.classList.toggle("hidden", state.screen !== "playing" || !humanTurn);
    powerModeHudEl.classList.toggle(
      "hidden",
      !hell || state.screen !== "playing" || !humanTurn
    );
    syncPowerModeButtons();

    const activePenForHud = state.pens[state.activeIdx];
    const isFrozen = activePenForHud && activePenForHud.frozenTurns > 0;
    const shownSpin = combinedSpin();
    spinValueEl.textContent = isFrozen ? "LOCKED" : formatSpin(shownSpin);

    const pct = Math.round(getCurrentPower() * 100);
    powerFillEl.style.width = pct + "%";
    powerValueEl.textContent = pct + "%";
  }

  function showFirstHintIfNeeded() {
    if (state.hintShown) return;
    state.hintShown = true;
    state.hintTimer = 2.6;
    firstHintEl.classList.remove("hidden");
  }

  function dismissFirstHint() {
    state.hintTimer = 0;
    firstHintEl.classList.add("hidden");
  }

  // ---------------- ORBS & COSMIC EFFECTS ----------------

  function spawnOrb(forcedType) {
    if (!areOrbsEnabled()) return;
    const maxOrbs = isHellMode() ? 3 : 2;
    if (state.orbs.length >= maxOrbs) return;

    const desk = getActiveDesk();
    const padX = 115;
    const padY = 90;
    const pool = isHellMode() ? HELL_ORB_TYPES : FROZEN_ORB_TYPES;

    for (let attempt = 0; attempt < 28; attempt++) {
      const x = desk.left + padX + Math.random() * (desk.width - padX * 2);
      const y = desk.top + padY + Math.random() * (desk.height - padY * 2);

      let clear = true;
      for (const p of state.pens) {
        if (!p.fellOff && Math.hypot(p.x - x, p.y - y) < 115) {
          clear = false;
          break;
        }
      }
      for (const o of state.orbs) {
        if (Math.hypot(o.x - x, o.y - y) < 105) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;

      const type = forcedType || pool[Math.floor(Math.random() * pool.length)];
      state.orbs.push({
        type,
        x,
        y,
        radius: 19,
        phase: Math.random() * Math.PI * 2
      });
      particles.spawnCosmicBurst(x, y, "#bae6fd", 55);
      return;
    }
  }

  function triggerRadialBlast(cx, cy, radius, maxImpulse, excludeIdx, color, label) {
    particles.spawnCosmicBurst(cx, cy, color, radius * 0.85);
    if (label) particles.spawnCallout(cx, cy - 30, label, color);
    triggerShake(11);

    for (let i = 0; i < state.pens.length; i++) {
      if (i === excludeIdx || state.pens[i].fellOff) continue;
      const target = state.pens[i];
      const dx = target.x - cx;
      const dy = target.y - cy;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < radius) {
        const push = maxImpulse * (1 - dist / (radius + 40));
        target.vx += (dx / dist) * push;
        target.vy += (dy / dist) * push;
        target.angVel += (Math.random() < 0.5 ? -1 : 1) * 4.5;
      }
    }
  }

  function applyOrbEffect(collectorIdx, orb) {
    const collectorPen = state.pens[collectorIdx];
    state.stats.orbsGrabbed += 1;
    Audio.playOrbPickup(orb.type);

    if (orb.type === "cryo") {
      particles.spawnCosmicBurst(orb.x, orb.y, "#38bdf8", 130);
      let frozeAny = false;
      for (let i = 0; i < state.pens.length; i++) {
        if (i === collectorIdx || state.pens[i].fellOff) continue;
        const opp = state.pens[i];
        if (!isHellMode() || Math.hypot(opp.x - orb.x, opp.y - orb.y) < 340) {
          opp.frozenTurns = 1;
          particles.spawnCosmicBurst(opp.x, opp.y, "#bae6fd", 85);
          frozeAny = true;
        }
      }
      if (!frozeAny && state.pens.length > 1) {
        // Fallback: freeze nearest alive opponent
        let best = null;
        let bestD = Infinity;
        for (let i = 0; i < state.pens.length; i++) {
          if (i === collectorIdx || state.pens[i].fellOff) continue;
          const d = Math.hypot(state.pens[i].x - orb.x, state.pens[i].y - orb.y);
          if (d < bestD) {
            bestD = d;
            best = state.pens[i];
          }
        }
        if (best) {
          best.frozenTurns = 1;
          particles.spawnCosmicBurst(best.x, best.y, "#bae6fd", 85);
        }
      }
      particles.spawnCallout(orb.x, orb.y - 28, "CRYO FREEZE!", "#bae6fd");
    } else if (orb.type === "meteor") {
      collectorPen.meteorBoost = true;
      Physics.updatePenInertia(collectorPen, 1.65);
      collectorPen.vx *= 1.32;
      collectorPen.vy *= 1.32;
      particles.spawnCosmicBurst(orb.x, orb.y, "#fb923c", 120);
      particles.spawnCallout(collectorPen.x, collectorPen.y - 32, "METEOR BOOST!", "#fed7aa");
    } else if (orb.type === "nova") {
      triggerRadialBlast(orb.x, orb.y, 320, 460, collectorIdx, "#c084fc", "GRAVITY NOVA!");
    } else if (orb.type === "shield") {
      collectorPen.shieldActive = true;
      particles.spawnCosmicBurst(orb.x, orb.y, "#34d399", 115);
      particles.spawnCallout(collectorPen.x, collectorPen.y - 32, "STASIS SHIELD!", "#a7f3d0");
    } else if (orb.type === "skip") {
      if (collectorIdx === 0 && isHellMode()) {
        state.skipNextCpuWave = true;
        Audio.playSkipWave();
        particles.spawnCosmicBurst(orb.x, orb.y, "#facc15", 160);
        particles.spawnCallout(orb.x, orb.y - 30, "TIME SKIP! EXTRA TURN!", "#fef08a");
      } else {
        // If a CPU grabs Skip, give it a speed boost instead
        collectorPen.vx *= 1.25;
        collectorPen.vy *= 1.25;
        particles.spawnCosmicBurst(orb.x, orb.y, "#facc15", 100);
      }
    } else if (orb.type === "magTip") {
      collectorPen.magTipTurns = 2;
      particles.spawnCosmicBurst(orb.x, orb.y, "#06b6d4", 120);
      particles.spawnCallout(collectorPen.x, collectorPen.y - 32, "MAGNETIC TIP!", "#67e8f9");
    } else if (orb.type === "magTail") {
      collectorPen.magTailTurns = 2;
      particles.spawnCosmicBurst(orb.x, orb.y, "#e879f9", 120);
      particles.spawnCallout(collectorPen.x, collectorPen.y - 32, "MAGNETIC TAIL!", "#f5d0fe");
    } else if (orb.type === "giant") {
      collectorPen.giantTurns = 2;
      Physics.setPenScale(collectorPen, 1.6, 1.35, collectorPen.heavyActive ? 2.6 : 1.5);
      particles.spawnCosmicBurst(orb.x, orb.y, "#f43f5e", 130);
      particles.spawnCallout(collectorPen.x, collectorPen.y - 32, "TITAN GIANT!", "#fda4af");
    }
  }

  // ---------------- ROUND & MATCH SETUP ----------------

  function spawnRoundPens() {
    const desk = getActiveDesk();

    if (isHellMode()) {
      const pens = [];
      // Challenger (You) on the left
      pens.push(
        Physics.createPen(
          0,
          desk.left + 230,
          desk.cy,
          0,
          Renderer.PEN_PALETTES.p1
        )
      );

      // 5 CPUs set in from the edge so the first live ring-out is a shot, not a spawn
      const cpuSpots = [
        { x: desk.right - 230, y: desk.cy - 150, ang: Math.PI + 0.25 },
        { x: desk.right - 320, y: desk.cy - 78, ang: Math.PI + 0.1 },
        { x: desk.right - 210, y: desk.cy, ang: Math.PI },
        { x: desk.right - 320, y: desk.cy + 78, ang: Math.PI - 0.1 },
        { x: desk.right - 230, y: desk.cy + 150, ang: Math.PI - 0.25 }
      ];

      for (let i = 0; i < 5; i++) {
        pens.push(
          Physics.createPen(
            i + 1,
            cpuSpots[i].x,
            cpuSpots[i].y,
            cpuSpots[i].ang,
            Renderer.HELL_CPU_PALETTES[i]
          )
        );
      }
      state.pens = pens;
      return;
    }

    const jitterY1 = (Math.random() - 0.5) * 70;
    const jitterY2 = (Math.random() - 0.5) * 70;

    const p1 = Physics.createPen(
      0,
      desk.left + 250,
      desk.cy + jitterY1,
      (Math.random() - 0.5) * 0.45,
      Renderer.PEN_PALETTES.p1
    );
    const p2 = Physics.createPen(
      1,
      desk.right - 250,
      desk.cy + jitterY2,
      Math.PI + (Math.random() - 0.5) * 0.45,
      Renderer.PEN_PALETTES.p2
    );

    state.pens = [p1, p2];
  }

  function formatSpin(spin) {
    const rounded = Math.round(spin * 10) / 10;
    const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
    return rounded > 0 ? "+" + text : text;
  }

  function pullSpin(pen, pt) {
    const c = Math.cos(pen.angle);
    const s = Math.sin(pen.angle);
    const rx = pt.x - pen.x;
    const ry = pt.y - pen.y;
    const across = -rx * s + ry * c;
    return Math.max(-5, Math.min(5, across / 7.2));
  }

  function combinedSpin() {
    const pen = state.pens[state.activeIdx];
    if (pen && pen.frozenTurns > 0) return 0;
    let spin = state.spinLevel;
    if (state.mouseDrag.active) spin += state.mouseDrag.spin || 0;
    return Math.max(-5, Math.min(5, spin));
  }

  function hideHandoff() {
    state.handoffTimer = 0;
    handoffOverlay.classList.add("hidden");
  }

  function armTurn() {
    resetAimInputs();
    const hotseat = !isHellMode() && getActiveMode() === "p2" && state.screen === "playing";
    if (hotseat) {
      state.turnPhase = "handoff";
      state.handoffTimer = 0.62;
      const isP1 = state.activeIdx === 0;
      handoffNameEl.textContent = isP1 ? "Player 1" : "Player 2";
      handoffCard.className = "handoff-card " + (isP1 ? "p1" : "p2");
      handoffOverlay.classList.remove("hidden");
    } else {
      state.turnPhase = "aim";
      hideHandoff();
    }
    updateHud();
  }

  function takeCpuWave(alive) {
    const pool = alive.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    if (pool.length <= 1) return pool;
    const count = Math.random() < 0.45 ? 1 : 2;
    return pool.slice(0, count);
  }

  function resetAimInputs() {
    state.mouseDrag.active = false;
    state.mouseDrag.power = 0;
    state.kbd.active = false;
    state.kbd.charging = false;
    state.kbd.power = 0;
    state.kbd.chargeDir = 1;
    state.spinLevel = 0;

    if (state.pens.length >= 2) {
      const me = state.pens[state.activeIdx];
      // Aim toward nearest alive opponent
      let opp = null;
      let bestD = Infinity;
      for (let i = 0; i < state.pens.length; i++) {
        if (i === state.activeIdx || state.pens[i].fellOff) continue;
        const d = Math.hypot(state.pens[i].x - me.x, state.pens[i].y - me.y);
        if (d < bestD) {
          bestD = d;
          opp = state.pens[i];
        }
      }
      if (opp) {
        state.kbd.angle = Math.atan2(opp.y - me.y, opp.x - me.x);
      }
    }

    state.cpuState.timer = 0;
    state.cpuState.planned = null;
    state.cpuState.aimProgress = 0;
  }

  function startRound() {
    particles.clear();
    spawnRoundPens();
    state.orbs = [];

    state.roundTurns = 0;
    state.cpuQueue = [];
    state.skipNextCpuWave = false;
    state.roundOutcome = null;
    state.timeScale = 1;
    state.slowMoTimer = 0;
    state.camera.zoom = 1;
    state.camera.targetZoom = 1;
    state.camera.focusX = WIDTH * 0.5;
    state.camera.focusY = HEIGHT * 0.5;
    state.camera.targetFocusX = WIDTH * 0.5;
    state.camera.targetFocusY = HEIGHT * 0.5;
    state.camera.shakeMag = 0;

    state.activeIdx = isHellMode() ? 0 : state.startingIdx;
    if (isHellMode()) {
      spawnOrb("skip");
      spawnOrb("magTip");
    } else if (areOrbsEnabled()) {
      spawnOrb("cryo");
    }
    armTurn();
  }

  function startNewMatch() {
    Audio.unlock();
    state.scores = [0, 0];
    state.roundNum = 1;
    state.startingIdx = 0;
    state.powerMode.heavy = false;
    state.powerMode.boost = false;
    state.stats = {
      strongestHit: 0,
      turns: 0,
      replays: 0,
      orbsGrabbed: 0,
      multiKOs: 0
    };
    state.screen = "playing";

    menuOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    gameoverOverlay.classList.add("hidden");
    gameoverCard.classList.remove("hell-victory");
    hudEl.classList.remove("hidden");
    controlBarEl.classList.remove("hidden");

    controlBarEl.textContent = isHellMode()
      ? "Drag or Arrows+Space to Flick • [1] Heavy • [2] Boost • Q/E or Scroll for Spin • R Restart • F11 Fullscreen"
      : "Drag back to flick — pull off-center for spin • Q/E or Scroll to fine-tune • Right-Click to cancel • R Restart • F11 Fullscreen";

    startRound();
    showFirstHintIfNeeded();
  }

  function returnToMenu() {
    state.screen = "menu";
    hudEl.classList.add("hidden");
    aimHudEl.classList.add("hidden");
    powerModeHudEl.classList.add("hidden");
    controlBarEl.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    gameoverOverlay.classList.add("hidden");
    gameoverCard.classList.remove("hell-victory");
    dismissFirstHint();
    menuOverlay.classList.remove("hidden");

    state.orbs = [];
    hideHandoff();
    state.timeScale = 1;
    state.slowMoTimer = 0;
    state.camera.zoom = 1;
    state.camera.targetZoom = 1;
    state.camera.shakeMag = 0;
    particles.clear();
    spawnRoundPens();
    resetAimInputs();
  }

  function togglePause() {
    if (state.screen === "playing") {
      state.screen = "paused";
      state.mouseDrag.active = false;
      state.kbd.charging = false;
      pauseOverlay.classList.remove("hidden");
    } else if (state.screen === "paused") {
      state.screen = "playing";
      pauseOverlay.classList.add("hidden");
    }
  }

  function finishMatch(winnerIdx) {
    state.screen = "gameover";
    hideHandoff();
    aimHudEl.classList.add("hidden");
    powerModeHudEl.classList.add("hidden");
    controlBarEl.classList.add("hidden");
    dismissFirstHint();

    const winnerBadgeEl = document.getElementById("winner-badge");
    const winnerTitleEl = document.getElementById("winner-title");
    const finalScoreEl = document.getElementById("final-score");
    const stat1Label = document.getElementById("stat-1-label");
    const stat2Label = document.getElementById("stat-2-label");
    const stat3Label = document.getElementById("stat-3-label");
    const statHitEl = document.getElementById("stat-hit");
    const statTurnsEl = document.getElementById("stat-turns");
    const statReplaysEl = document.getElementById("stat-replays");

    if (isHellMode()) {
      const eliminated = 5 - getAliveCpus().length;
      if (winnerIdx === 0) {
        gameoverCard.classList.add("hell-victory");
        winnerBadgeEl.textContent = "★ CHAMPION OF THE ABYSS ★";
        winnerTitleEl.textContent = "HELL CONQUERED!";
        winnerTitleEl.style.color = "#b45309";
        finalScoreEl.textContent = "5 / 5 CPUs Eliminated!";
      } else {
        gameoverCard.classList.remove("hell-victory");
        winnerBadgeEl.textContent = "HELL GAUNTLET";
        winnerTitleEl.textContent = "Defeated by the Swarm";
        winnerTitleEl.style.color = "#b91c1c";
        finalScoreEl.textContent = eliminated + " / 5 CPUs Eliminated";
      }

      stat1Label.textContent = "Strongest Hit";
      stat2Label.textContent = "Orbs Grabbed";
      stat3Label.textContent = "Multi-KOs";
      statHitEl.textContent = state.stats.strongestHit + "%";
      statTurnsEl.textContent = String(state.stats.orbsGrabbed);
      statReplaysEl.textContent = String(state.stats.multiKOs);
    } else {
      gameoverCard.classList.remove("hell-victory");
      winnerBadgeEl.textContent = "MATCH WINNER";
      if (winnerIdx === 0) {
        winnerTitleEl.textContent = "Player 1 Wins!";
        winnerTitleEl.style.color = "#1d4ed8";
      } else {
        winnerTitleEl.textContent =
          getActiveMode() === "cpu" ? "CPU Wins!" : "Player 2 Wins!";
        winnerTitleEl.style.color = "#b91c1c";
      }
      finalScoreEl.textContent = state.scores[0] + " – " + state.scores[1];
      stat1Label.textContent = "Strongest Hit";
      stat2Label.textContent = "Total Turns";
      stat3Label.textContent = "Replays";
      statHitEl.textContent = state.stats.strongestHit + "%";
      statTurnsEl.textContent = String(state.stats.turns);
      statReplaysEl.textContent = String(state.stats.replays);
      Audio.playMatchWin();
    }

    gameoverOverlay.classList.remove("hidden");
  }

  // ---------------- INPUT & FLICK EXECUTION ----------------

  function isHumanTurn() {
    if (state.screen !== "playing" || state.turnPhase !== "aim") return false;
    if (isHellMode()) return state.activeIdx === 0;
    if (getActiveMode() === "cpu" && state.activeIdx === 1) return false;
    return true;
  }

  function getCurrentPower() {
    if (state.mouseDrag.active) return state.mouseDrag.power;
    if (state.kbd.charging) return state.kbd.power;
    return 0;
  }

  function toggleHeavyMode() {
    if (!isHellMode() || !isHumanTurn()) return;
    state.powerMode.heavy = !state.powerMode.heavy;
    Audio.playUiClick();
    syncPowerModeButtons();
  }

  function toggleBoostMode() {
    if (!isHellMode() || !isHumanTurn()) return;
    state.powerMode.boost = !state.powerMode.boost;
    Audio.playUiClick();
    syncPowerModeButtons();
  }

  function executeFlick(angle, power, spinLevel) {
    const pen = state.pens[state.activeIdx];
    if (!pen || pen.fellOff) return;

    dismissFirstHint();

    // Apply Hell Power Mode choices for player
    if (isHellMode() && state.activeIdx === 0) {
      pen.heavyActive = state.powerMode.heavy;
      pen.boostActive = state.powerMode.boost;
      pen.boostBlasted = false;
      const giant = pen.giantTurns > 0;
      const massMult = pen.heavyActive ? 2.6 : giant ? 1.5 : 1;
      Physics.setPenScale(pen, giant ? 1.6 : 1, giant ? 1.35 : 1, massMult);
    }

    const wasFrozen = pen.frozenTurns > 0;
    Physics.applyFlick(pen, angle, power, spinLevel);
    if (wasFrozen) {
      pen.frozenTurns = Math.max(0, pen.frozenTurns - 1);
    }
    Audio.playFlick(power);

    state.stats.turns += 1;
    state.roundTurns += 1;
    state.turnPhase = "simulating";
    state.mouseDrag.active = false;
    state.mouseDrag.spin = 0;
    state.kbd.active = false;
    state.kbd.charging = false;
    state.kbd.power = 0;
    hideHandoff();

    updateHud();
  }

  function adjustSpin(delta) {
    if (!isHumanTurn()) return;
    const activePen = state.pens[state.activeIdx];
    if (activePen && activePen.frozenTurns > 0) return;

    const next = Math.max(-5, Math.min(5, state.spinLevel + delta));
    if (next !== state.spinLevel) {
      state.spinLevel = next;
      Audio.playSpinTick(next);
      updateHud();
    }
  }

  canvas.addEventListener("mousedown", (ev) => {
    Audio.unlock();
    if (!isHumanTurn()) return;

    if (ev.button === 2) {
      state.mouseDrag.active = false;
      state.mouseDrag.power = 0;
      state.kbd.charging = false;
      state.kbd.power = 0;
      updateHud();
      return;
    }

    if (ev.button !== 0) return;

    const pt = canvasCoordsFromEvent(ev);
    const pen = state.pens[state.activeIdx];
    const dist = Math.hypot(pt.x - pen.x, pt.y - pen.y);

    if (dist <= 165) {
      dismissFirstHint();
      state.kbd.active = false;
      state.kbd.charging = false;
      state.mouseDrag.active = true;
      state.mouseDrag.x = pt.x;
      state.mouseDrag.y = pt.y;
      updateMouseDrag(pt);
    }
  });

  function updateMouseDrag(pt) {
    const pen = state.pens[state.activeIdx];
    state.mouseDrag.x = pt.x;
    state.mouseDrag.y = pt.y;
    const dx = pen.x - pt.x;
    const dy = pen.y - pt.y;
    const dist = Math.hypot(dx, dy);
    const deadzone = 16;
    const maxPull = 175;

    if (dist <= deadzone) {
      state.mouseDrag.power = 0;
    } else {
      state.mouseDrag.angle = Math.atan2(dy, dx);
      state.mouseDrag.power = Math.min(1, (dist - deadzone) / maxPull);
    }
    state.mouseDrag.spin = pullSpin(pen, pt);
    updateHud();
  }

  global.addEventListener("mousemove", (ev) => {
    if (!state.mouseDrag.active) return;
    updateMouseDrag(canvasCoordsFromEvent(ev));
  });

  global.addEventListener("mouseup", (ev) => {
    if (!state.mouseDrag.active || ev.button !== 0) return;
    const power = state.mouseDrag.power;
    const angle = state.mouseDrag.angle;
    const spin = combinedSpin();
    state.mouseDrag.active = false;
    state.mouseDrag.power = 0;
    state.mouseDrag.spin = 0;

    if (power >= 0.06) {
      executeFlick(angle, power, spin);
    } else {
      updateHud();
    }
  });

  canvas.addEventListener("contextmenu", (ev) => ev.preventDefault());

  canvas.addEventListener(
    "wheel",
    (ev) => {
      if (!isHumanTurn()) return;
      ev.preventDefault();
      adjustSpin(ev.deltaY < 0 ? -1 : 1);
    },
    { passive: false }
  );

  global.addEventListener("keydown", (ev) => {
    Audio.unlock();

    if (ev.code === "F11") {
      ev.preventDefault();
      toggleFullscreen();
      return;
    }

    if (ev.code === "Escape") {
      if (!howtoOverlay.classList.contains("hidden")) {
        howtoOverlay.classList.add("hidden");
        return;
      }
      if (state.kbd.charging) {
        state.kbd.charging = false;
        state.kbd.power = 0;
        updateHud();
        return;
      }
      if (state.screen === "playing" || state.screen === "paused") {
        togglePause();
      }
      return;
    }

    if (ev.code === "KeyR" && (state.screen === "playing" || state.screen === "paused" || state.screen === "gameover")) {
      ev.preventDefault();
      Audio.playUiClick();
      startNewMatch();
      return;
    }

    if (ev.code === "KeyM") {
      Audio.toggleSfx();
      syncAudioButtons();
      return;
    }

    if (ev.code === "KeyN") {
      Audio.toggleBgm();
      syncAudioButtons();
      return;
    }

    state.kbd.keys[ev.code] = true;

    if (!isHumanTurn()) return;

    if (ev.code === "Digit1" || ev.code === "Numpad1") {
      toggleHeavyMode();
    } else if (ev.code === "Digit2" || ev.code === "Numpad2") {
      toggleBoostMode();
    } else if (ev.code === "KeyQ") {
      adjustSpin(-1);
    } else if (ev.code === "KeyE") {
      adjustSpin(1);
    } else if (
      ev.code === "ArrowLeft" ||
      ev.code === "ArrowRight" ||
      ev.code === "ArrowUp" ||
      ev.code === "ArrowDown" ||
      ev.code === "KeyA" ||
      ev.code === "KeyD"
    ) {
      ev.preventDefault();
      dismissFirstHint();
      state.kbd.active = true;
    } else if (ev.code === "Space" && !ev.repeat) {
      ev.preventDefault();
      dismissFirstHint();
      state.kbd.active = true;
      state.kbd.charging = true;
      state.kbd.power = 0.08;
      state.kbd.chargeDir = 1;
      updateHud();
    }
  });

  global.addEventListener("keyup", (ev) => {
    state.kbd.keys[ev.code] = false;

    if (ev.code === "Space" && state.kbd.charging && isHumanTurn()) {
      ev.preventDefault();
      const power = Math.max(0.08, state.kbd.power);
      const angle = state.kbd.angle;
      executeFlick(angle, power, state.spinLevel);
    }
  });

  // ---------------- CAMERA, SLOW-MO & GAME LOOP ----------------

  function triggerShake(magnitude) {
    state.camera.shakeMag = Math.min(28, Math.max(state.camera.shakeMag, magnitude));
  }

  function triggerSlowMo(focusX, focusY) {
    state.timeScale = 0.22;
    state.slowMoTimer = 0.95;
    state.camera.targetZoom = 1.2;
    state.camera.targetFocusX = focusX;
    state.camera.targetFocusY = focusY;
  }

  function updateCamera(realDt) {
    const cam = state.camera;
    const zRate = 1 - Math.exp(-7 * realDt);
    cam.zoom += (cam.targetZoom - cam.zoom) * zRate;
    cam.focusX += (cam.targetFocusX - cam.focusX) * zRate;
    cam.focusY += (cam.targetFocusY - cam.focusY) * zRate;

    if (cam.shakeMag > 0.15) {
      cam.shakeX = (Math.random() * 2 - 1) * cam.shakeMag;
      cam.shakeY = (Math.random() * 2 - 1) * cam.shakeMag;
      cam.shakeRot = (Math.random() * 2 - 1) * cam.shakeMag * 0.0016;
      cam.shakeMag *= Math.exp(-5.2 * realDt);
    } else {
      cam.shakeMag = 0;
      cam.shakeX = 0;
      cam.shakeY = 0;
      cam.shakeRot = 0;
    }
  }

  function updateHumanAim(realDt) {
    const keys = state.kbd.keys;
    const fine = keys["ShiftLeft"] || keys["ShiftRight"];
    const speed = fine ? 0.9 : 2.3;

    let rot = 0;
    if (keys["ArrowLeft"] || keys["KeyA"]) rot -= 1;
    if (keys["ArrowRight"] || keys["KeyD"]) rot += 1;
    if (keys["ArrowUp"]) rot -= 0.45;
    if (keys["ArrowDown"]) rot += 0.45;

    if (rot !== 0) {
      state.kbd.angle += rot * speed * realDt;
      state.kbd.active = true;
    }

    if (state.kbd.charging) {
      state.kbd.power += state.kbd.chargeDir * 1.15 * realDt;
      if (state.kbd.power >= 1) {
        state.kbd.power = 1;
        state.kbd.chargeDir = -1;
      } else if (state.kbd.power <= 0.08) {
        state.kbd.power = 0.08;
        state.kbd.chargeDir = 1;
      }
      updateHud();
    }
  }

  function updateCpuTurn(realDt) {
    const cpu = state.cpuState;
    const hell = isHellMode();
    const thinkDelay = hell ? 0.18 : 0.48;
    const aimDuration = hell ? 0.25 : 0.52;

    cpu.timer += realDt;

    if (!cpu.planned && cpu.timer >= thinkDelay) {
      const cpuPen = state.pens[state.activeIdx];
      const targetPen = state.pens[0];
      cpu.planned = CPU.chooseShot(cpuPen, targetPen, getActiveDifficulty(), {
        allowRingOut: true,
        frictionProfile: getActiveFrictionProfile(),
        desk: getActiveDesk(),
        orbs: state.orbs,
        fastMode: hell
      });
      state.spinLevel = cpu.planned.spin;
    }

    if (cpu.planned) {
      cpu.aimProgress = Math.min(1, (cpu.timer - thinkDelay) / aimDuration);
      if (cpu.aimProgress >= 1) {
        executeFlick(cpu.planned.angle, cpu.planned.power, cpu.planned.spin);
      }
    }
  }

  function handleRoundResolution() {
    // Decrement multi-turn buffs belonging to the pen that just acted
    const actor = state.pens[state.activeIdx];
    if (actor) {
      if (actor.giantTurns > 0) actor.giantTurns -= 1;
      if (actor.magTipTurns > 0) actor.magTipTurns -= 1;
      if (actor.magTailTurns > 0) actor.magTailTurns -= 1;
    }

    for (let i = 0; i < state.pens.length; i++) {
      Physics.resetTurnModifiers(state.pens[i]);
    }

    if (isHellMode()) {
      const playerFell = state.pens[0].fellOff;
      const aliveCpus = getAliveCpus();

      if (aliveCpus.length === 0 && !playerFell) {
        // GRAND CELEBRATION!
        state.pens[0].crowned = true;
        state.turnPhase = "grand_celebration";
        state.celebrationTimer = 2.9;
        state.fireworkTimer = 0;
        Audio.playGrandVictory();
        triggerSlowMo(state.pens[0].x, state.pens[0].y);
        state.camera.targetZoom = 1.07;
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.35, "HELL CONQUERED!", "#fde047");
        updateHud();
        return;
      }

      if (playerFell && aliveCpus.length === 0) {
        state.stats.replays += 1;
        state.roundOutcome = { winnerIdx: null, replay: true };
        state.turnPhase = "round_end";
        state.roundEndTimer = 1.25;
        Audio.playReplay();
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.45, "ALL FELL OFF • REPLAY!", "#fde68a");
        updateHud();
        return;
      }

      if (playerFell) {
        state.roundOutcome = { winnerIdx: 1, replay: false };
        state.turnPhase = "round_end";
        state.roundEndTimer = 1.2;
        updateHud();
        return;
      }

      // Advance Hell Mode wave queue
      if (state.activeIdx === 0) {
        if (state.skipNextCpuWave) {
          state.skipNextCpuWave = false;
          state.turnPhase = "aim";
          resetAimInputs();
          particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.36, "EXTRA TURN!", "#fef08a");
          if (areOrbsEnabled() && state.orbs.length < 3) spawnOrb();
          updateHud();
          return;
        }
        state.cpuQueue = takeCpuWave(aliveCpus);
      }

      // Filter out any queued CPU that fell off mid-wave
      state.cpuQueue = state.cpuQueue.filter((idx) => !state.pens[idx].fellOff);

      if (state.cpuQueue.length > 0) {
        state.activeIdx = state.cpuQueue.shift();
        state.turnPhase = "aim";
        resetAimInputs();
        updateHud();
        return;
      }

      // Entire CPU wave finished -> back to player!
      if (areOrbsEnabled() && (state.orbs.length < 2 || Math.random() < 0.7)) {
        spawnOrb();
      }

      state.activeIdx = 0;
      state.turnPhase = "aim";
      resetAimInputs();
      updateHud();
      return;
    }

    // Standard 2-Pen Resolution (Classic & Interstellar Ice)
    const p1Fell = state.pens[0].fellOff;
    const p2Fell = state.pens[1].fellOff;

    if (p1Fell && p2Fell) {
      state.stats.replays += 1;
      state.roundOutcome = { winnerIdx: null, replay: true };
      state.turnPhase = "round_end";
      state.roundEndTimer = 1.25;
      Audio.playReplay();
      particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.45, "DOUBLE KO • REPLAY!", "#fde68a");
      updateHud();
      return;
    }

    if (p1Fell || p2Fell) {
      const winnerIdx = p2Fell ? 0 : 1;
      state.scores[winnerIdx] += 1;
      state.roundOutcome = { winnerIdx, replay: false };
      state.turnPhase = "round_end";
      state.roundEndTimer = 1.35;

      const winPen = state.pens[winnerIdx];
      particles.spawnConfetti(winPen.x, winPen.y, winPen.palette.body);
      Audio.playRoundWin();
      updateHud();
      return;
    }

    state.activeIdx = 1 - state.activeIdx;

    if (areOrbsEnabled() && (state.orbs.length === 0 || Math.random() < 0.65)) {
      spawnOrb();
    }

    armTurn();
  }

  function buildRenderAimState() {
    if (state.screen !== "playing" || state.turnPhase !== "aim") return null;

    const activePen = state.pens[state.activeIdx];
    const freezeMult = activePen && activePen.frozenTurns > 0 ? 0.55 : 1;
    const effectiveSpin = activePen && activePen.frozenTurns > 0 ? 0 : state.spinLevel;

    const isCpu =
      (isHellMode() && state.activeIdx !== 0) ||
      (!isHellMode() && getActiveMode() === "cpu" && state.activeIdx === 1);

    if (isCpu) {
      const cpu = state.cpuState;
      if (!cpu.planned) return null;
      return {
        active: true,
        angle: cpu.planned.angle,
        power: cpu.planned.power * cpu.aimProgress * freezeMult,
        spin: activePen && activePen.frozenTurns > 0 ? 0 : cpu.planned.spin,
        dragPoint: null
      };
    }

    if (state.mouseDrag.active) {
      return {
        active: true,
        angle: state.mouseDrag.angle,
        power: state.mouseDrag.power * freezeMult,
        spin: combinedSpin(),
        dragPoint: { x: state.mouseDrag.x, y: state.mouseDrag.y }
      };
    }

    if (state.kbd.charging) {
      return {
        active: true,
        angle: state.kbd.angle,
        power: state.kbd.power * freezeMult,
        spin: effectiveSpin,
        dragPoint: null
      };
    }

    if (state.kbd.active && state.spinLevel !== 0) {
      return {
        active: true,
        angle: state.kbd.angle,
        power: 0,
        spin: effectiveSpin,
        dragPoint: null
      };
    }

    return null;
  }

  let lastTimestamp = 0;

  function gameLoop(timestamp) {
    if (!lastTimestamp) lastTimestamp = timestamp;
    const realDt = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
    lastTimestamp = timestamp;

    if (state.screen !== "paused") {
      state.time += realDt;
    }

    for (let i = 0; i < state.pens.length; i++) {
      if (state.pens[i].spawnAnim > 0) {
        state.pens[i].spawnAnim = Math.max(0, state.pens[i].spawnAnim - realDt * 4.5);
      }
    }

    if (state.screen === "playing") {
      if (state.hintTimer > 0) {
        state.hintTimer -= realDt;
        if (state.hintTimer <= 0) dismissFirstHint();
      }

      if (state.slowMoTimer > 0) {
        state.slowMoTimer -= realDt;
        if (state.slowMoTimer <= 0 && state.turnPhase !== "grand_celebration") {
          state.camera.targetZoom = 1;
          state.camera.targetFocusX = WIDTH * 0.5;
          state.camera.targetFocusY = HEIGHT * 0.5;
        }
      }
      const targetScale = state.slowMoTimer > 0 ? 0.22 : 1;
      state.timeScale += (targetScale - state.timeScale) * Math.min(1, realDt * 10);

      if (state.clackCooldown > 0) state.clackCooldown -= realDt;

      if (state.turnPhase === "handoff") {
        state.handoffTimer -= realDt;
        if (state.handoffTimer <= 0) {
          state.turnPhase = "aim";
          hideHandoff();
          updateHud();
        }
      } else if (state.turnPhase === "aim") {
        if (isHumanTurn()) {
          updateHumanAim(realDt);
        } else {
          updateCpuTurn(realDt);
        }
      } else if (state.turnPhase === "simulating") {
        const simDt = realDt * state.timeScale;
        const { collisions, newRingOuts, wallBounces, shieldSaves } = Physics.stepWorld(
          state.pens,
          simDt,
          {
            allowRingOut: true,
            frictionProfile: getActiveFrictionProfile(),
            desk: getActiveDesk()
          }
        );

        // Cosmic Orb pickup checks
        if (areOrbsEnabled() && state.orbs.length > 0) {
          for (let oi = state.orbs.length - 1; oi >= 0; oi--) {
            const orb = state.orbs[oi];
            for (let pi = 0; pi < state.pens.length; pi++) {
              const pen = state.pens[pi];
              if (Physics.checkPenOrbOverlap(pen, orb)) {
                state.orbs.splice(oi, 1);
                applyOrbEffect(pi, orb);
                break;
              }
            }
          }
        }

        // Stasis Shield save juice
        for (const save of shieldSaves) {
          Audio.playShieldSave();
          particles.spawnCosmicBurst(save.x, save.y, "#34d399", 145);
          particles.spawnCallout(save.x, save.y - 30, "SHIELD SAVE!", "#a7f3d0");
          triggerShake(9);
        }

        // Opening rail bounce juice
        for (const wb of wallBounces) {
          if (state.clackCooldown <= 0) {
            particles.spawnImpact(wb.x, wb.y, wb.nx, wb.ny, wb.impactSpeed * 0.7);
            triggerShake(Math.min(7, wb.impactSpeed * 0.01));
            Audio.playWallBounce(wb.impactSpeed);
            state.clackCooldown = 0.06;
          }
        }

        // Pen-to-pen collision juice + Boost Blast
        for (const c of collisions) {
          const hitPct = Math.min(100, Math.round((c.impactSpeed / 900) * 100));
          if (hitPct > state.stats.strongestHit) state.stats.strongestHit = hitPct;

          particles.spawnImpact(c.x, c.y, c.nx, c.ny, c.impactSpeed);
          triggerShake(Math.min(22, c.impactSpeed * 0.03));

          if (state.clackCooldown <= 0) {
            Audio.playClack(c.impactSpeed);
            state.clackCooldown = 0.05;
          }

          const booster =
            c.penA.boostActive && !c.penA.boostBlasted
              ? c.penA
              : c.penB.boostActive && !c.penB.boostBlasted
              ? c.penB
              : null;
          if (booster) {
            booster.boostBlasted = true;
            Audio.playBlast();
            triggerRadialBlast(
              c.x,
              c.y,
              240,
              390,
              booster.id,
              "#fb7185",
              "BOOST BLAST!"
            );
          } else if (c.impactSpeed > 620) {
            particles.spawnCallout(c.x, c.y - 24, "SMASH!", "#fde68a");
          }
        }

        // Slide dust / ice mist / comet trail
        state.dustTimer -= simDt;
        if (state.dustTimer <= 0) {
          for (const pen of state.pens) {
            if (!pen.fellOff && Math.hypot(pen.vx, pen.vy) > 300) {
              if (pen.meteorBoost || pen.boostActive) {
                particles.spawnCometTrail(pen.x, pen.y);
              } else {
                particles.spawnSlideDust(pen.x, pen.y, getActiveTheme() === "frozen");
              }
            }
          }
          state.dustTimer = 0.045;
        }

        // Ring-out juice & slow-mo finisher
        if (newRingOuts.length >= 2 && isHellMode()) {
          state.stats.multiKOs += 1;
          particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.28, "MULTI KO!", "#fde047");
        }
        for (const fellPen of newRingOuts) {
          Audio.playFall();
          triggerShake(10);
          triggerSlowMo(fellPen.x, fellPen.y);
          particles.spawnCallout(
            Math.max(120, Math.min(WIDTH - 120, fellPen.x)),
            Math.max(100, Math.min(HEIGHT - 100, fellPen.y)),
            "RING OUT!",
            fellPen.id === 0 ? "#93c5fd" : "#fca5a5"
          );
        }

        // Check if all pens have settled
        let anyMoving = false;
        for (let i = 0; i < state.pens.length; i++) {
          if (Physics.isPenMoving(state.pens[i])) {
            anyMoving = true;
            break;
          }
        }
        if (!anyMoving) {
          handleRoundResolution();
        }
      } else if (state.turnPhase === "grand_celebration") {
        state.celebrationTimer -= realDt;
        state.fireworkTimer -= realDt;
        if (state.fireworkTimer <= 0) {
          const fx = 220 + Math.random() * (WIDTH - 440);
          const fy = 140 + Math.random() * (HEIGHT - 320);
          particles.spawnFirework(fx, fy);
          Audio.playOrbPickup("shield");
          state.fireworkTimer = 0.42;
        }
        if (state.celebrationTimer <= 0) {
          finishMatch(0);
        }
      } else if (state.turnPhase === "round_end") {
        state.roundEndTimer -= realDt;
        if (state.roundEndTimer <= 0) {
          if (isHellMode()) {
            if (state.roundOutcome && state.roundOutcome.replay) {
              startRound();
            } else {
              finishMatch(1);
            }
          } else if (state.scores[0] >= getActiveRoundsToWin()) {
            finishMatch(0);
          } else if (state.scores[1] >= getActiveRoundsToWin()) {
            finishMatch(1);
          } else if (state.roundOutcome && state.roundOutcome.replay) {
            startRound();
          } else {
            state.roundNum += 1;
            state.startingIdx = 1 - state.startingIdx;
            startRound();
          }
        }
      }

      particles.update(realDt * (state.turnPhase === "simulating" ? state.timeScale : 1));
    }

    updateCamera(realDt);

    Renderer.renderFrame(ctx, {
      width: WIDTH,
      height: HEIGHT,
      desk: getActiveDesk(),
      pens: state.pens,
      orbs: state.orbs,
      theme: getActiveTheme(),
      activeIdx: state.activeIdx,
      showTurnRing: state.screen === "playing" && state.turnPhase === "aim",
      aimState: buildRenderAimState(),
      particles,
      camera: state.camera,
      time: state.time,
      openingShield: state.screen === "playing" && state.openingProtected
    });

    global.requestAnimationFrame(gameLoop);
  }

  // ---------------- MENU & BUTTON WIRING ----------------

  function bindGroup(containerId, selector, attr, onSelect) {
    const container = document.getElementById(containerId);
    const buttons = container.querySelectorAll(selector);
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => {
        Audio.unlock();
        Audio.playUiClick();
        buttons.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        onSelect(btn.getAttribute(attr));
      });
    });
  }

  function refreshMenuPreview() {
    if (state.screen === "menu") {
      spawnRoundPens();
    }
  }

  bindGroup("section-selector", ".tab-btn", "data-section", (section) => {
    settings.section = section;
    classicPanel.classList.toggle("hidden", section !== "classic");
    eventsPanel.classList.toggle("hidden", section !== "events");
    refreshMenuPreview();
  });

  bindGroup("event-selector", ".event-card", "data-event", (evId) => {
    settings.eventId = evId;
    frozenOptionsEl.classList.toggle("hidden", evId !== "frozen");
    hellOptionsEl.classList.toggle("hidden", evId !== "hell");
    refreshMenuPreview();
  });

  bindGroup("classic-mode-selector", ".seg-btn", "data-mode", (mode) => {
    settings.classicMode = mode;
    classicDiffSection.style.opacity = mode === "cpu" ? "1" : "0.4";
    classicDiffSection.style.pointerEvents = mode === "cpu" ? "auto" : "none";
  });

  bindGroup("classic-diff-selector", ".seg-btn", "data-diff", (diff) => {
    settings.classicDifficulty = diff;
  });

  bindGroup("classic-rounds-selector", ".seg-btn", "data-rounds", (rounds) => {
    settings.classicRounds = Number(rounds) || 3;
  });

  bindGroup("frozen-mode-selector", ".seg-btn", "data-mode", (mode) => {
    settings.frozenMode = mode;
    frozenDiffSection.style.opacity = mode === "cpu" ? "1" : "0.4";
    frozenDiffSection.style.pointerEvents = mode === "cpu" ? "auto" : "none";
  });

  bindGroup("frozen-diff-selector", ".seg-btn", "data-diff", (diff) => {
    settings.frozenDifficulty = diff;
  });

  bindGroup("frozen-rounds-selector", ".seg-btn", "data-rounds", (rounds) => {
    settings.frozenRounds = Number(rounds) || 3;
  });

  bindGroup("hell-diff-selector", ".seg-btn", "data-diff", (diff) => {
    settings.hellDifficulty = diff;
  });

  btnPwrHeavy.addEventListener("click", toggleHeavyMode);
  btnPwrBoost.addEventListener("click", toggleBoostMode);

  document.getElementById("btn-start").addEventListener("click", () => {
    Audio.playUiClick();
    startNewMatch();
  });

  document.getElementById("btn-howto").addEventListener("click", () => {
    Audio.unlock();
    Audio.playUiClick();
    howtoOverlay.classList.remove("hidden");
  });

  document.getElementById("btn-close-howto").addEventListener("click", () => {
    Audio.playUiClick();
    howtoOverlay.classList.add("hidden");
  });

  document.getElementById("btn-menu-fs").addEventListener("click", () => {
    Audio.unlock();
    Audio.playUiClick();
    toggleFullscreen();
  });

  [btnMenuSfx, btnHudSfx, btnPauseSfx].forEach((btn) => {
    btn.addEventListener("click", () => {
      Audio.unlock();
      Audio.toggleSfx();
      syncAudioButtons();
    });
  });

  [btnMenuBgm, btnHudBgm, btnPauseBgm].forEach((btn) => {
    btn.addEventListener("click", () => {
      Audio.unlock();
      Audio.toggleBgm();
      syncAudioButtons();
    });
  });

  document.getElementById("btn-hud-restart").addEventListener("click", () => {
    Audio.playUiClick();
    startNewMatch();
  });

  document.getElementById("btn-hud-pause").addEventListener("click", () => {
    Audio.playUiClick();
    togglePause();
  });

  document.getElementById("btn-resume").addEventListener("click", () => {
    Audio.playUiClick();
    togglePause();
  });

  document.getElementById("btn-pause-restart").addEventListener("click", () => {
    Audio.playUiClick();
    startNewMatch();
  });

  document.getElementById("btn-pause-menu").addEventListener("click", () => {
    Audio.playUiClick();
    returnToMenu();
  });

  document.getElementById("btn-rematch").addEventListener("click", () => {
    Audio.playUiClick();
    startNewMatch();
  });

  document.getElementById("btn-over-menu").addEventListener("click", () => {
    Audio.playUiClick();
    returnToMenu();
  });

  firstHintEl.addEventListener("click", dismissFirstHint);

  // ---------------- BOOT ----------------

  global.addEventListener("resize", fitStage);
  fitStage();
  syncAudioButtons();
  spawnRoundPens();
  global.requestAnimationFrame(gameLoop);
})(window);
