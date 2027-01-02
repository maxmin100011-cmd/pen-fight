/**
 * src/app/helpers.js
 * Mode & event predicate helpers, fighter queries, stage scaling, DPR sync, fullscreen, coordinate conversion, and haptics.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const App = (PenFight.App = PenFight.App || {});
  const { Physics, Heist, Rooftop, Training } = PenFight;

  // ---------------- MODE & EVENT HELPERS ----------------

  function isArenaMode() {
    return App.settings.section === "arena";
  }

  function isClassicMode() {
    return App.settings.section === "classic";
  }

  function getClassicTotalPens() {
    return Math.max(1, Math.min(5, App.settings.classicHumans + App.settings.classicCpus));
  }

  function getArenaTier(trophies) {
    const t = trophies !== undefined ? trophies : App.arenaProfile.trophies;
    for (let i = App.cfg.ARENA_TIERS.length - 1; i >= 0; i--) {
      if (t >= App.cfg.ARENA_TIERS[i].min) return App.cfg.ARENA_TIERS[i];
    }
    return App.cfg.ARENA_TIERS[0];
  }

  function getActiveEvent() {
    if (App.isTrainingMode()) return "training";
    if (App.isClassicMode()) return "classic";
    if (App.isArenaMode()) return "arena";
    return App.settings.eventId;
  }

  function isHellMode() {
    return App.getActiveEvent() === "hell";
  }

  function isBlackHoleMode() {
    return App.getActiveEvent() === "blackhole";
  }

  function isLavaMode() {
    return App.getActiveEvent() === "lava";
  }

  function isTitanMode() {
    return App.getActiveEvent() === "titan";
  }

  function isFootballMode() {
    return App.getActiveEvent() === "football";
  }

  function isHeistMode() {
    return App.getActiveEvent() === "heist";
  }

  function isRooftopMode() {
    return App.getActiveEvent() === "rooftop";
  }

  function isRooftopAdventure() {
    return App.isRooftopMode() && App.settings.eventMode === "cpu";
  }

  function isPaintTankMode() {
    return App.getActiveEvent() === "painttank";
  }

  function isPaintTankAdventure() {
    return App.isPaintTankMode() && App.settings.eventMode === "cpu";
  }

  function isPiratesMode() {
    return App.getActiveEvent() === "pirates";
  }

  function isJjkMode() {
    return App.getActiveEvent() === "jjk";
  }

  function isTrainingMode() {
    return App.settings.section === "training";
  }

  function getActiveTheme() {
    if (App.isTrainingMode()) return "graph";
    if (App.isClassicMode()) return App.settings.classicTheme;
    if (App.isArenaMode()) return App.getArenaTier().theme;
    return App.getActiveEvent();
  }

  function getActiveDesk() {
    if (App.isTrainingMode() && Training) return Training.getDesk();
    if (App.isClassicMode()) {
      const total = App.getClassicTotalPens();
      if (total >= 5) return Physics.HELL_DESK;
      if (total >= 3) return Physics.MEDIUM_DESK;
      return Physics.DESK;
    }
    if (App.isArenaMode()) return Physics.DESK;
    const ev = App.getActiveEvent();
    if (ev === "hell") return Physics.HELL_DESK;
    if (ev === "titan") return Physics.TITAN_DESK;
    if (ev === "lava" && App.state.lavaDesk) return App.state.lavaDesk;
    return Physics.DESK;
  }

  function getActiveMode() {
    if (App.isTrainingMode() && Training) return Training.isCpuEnabled() ? "cpu" : "p2";
    if (App.isClassicMode()) return App.settings.classicCpus > 0 ? "cpu" : "p2";
    if (App.isArenaMode()) return "cpu";
    if (App.isHeistMode()) return App.settings.heistMode === "p2" ? "p2" : "cpu";
    if (App.isRooftopMode()) return App.settings.eventMode === "p2" ? "p2" : "cpu";
    if (App.isHellMode()) return "hell";
    return App.settings.eventMode;
  }

  function getActiveDifficulty() {
    let raw = App.settings.eventDifficulty;
    if (App.isTrainingMode() && Training) raw = Training.getCpuLevel();
    else if (App.isClassicMode()) raw = App.settings.classicDifficulty;
    else if (App.isArenaMode()) raw = App.getArenaTier().cpuDiff;
    else if (App.isHeistMode() && Heist) raw = Heist.getStage().cpuDiff;
    else if (App.isRooftopAdventure() && Rooftop) raw = Rooftop.getAct().cpuDiff;
    return PenFight.CPU && PenFight.CPU.normalizeRank ? PenFight.CPU.normalizeRank(raw) : raw;
  }

  function getActiveRoundsToWin() {
    if (App.isArenaMode()) return 3;
    if (App.isHellMode() || App.isTitanMode() || App.isHeistMode() || App.isRooftopAdventure()) return 1;
    return App.isClassicMode() ? App.settings.classicRounds : App.settings.eventRounds;
  }

  function areOrbsEnabled() {
    if (App.isHeistMode() || App.isRooftopMode() || App.isPaintTankMode()) return false;
    return App.settings.section === "events";
  }

  function getActiveFrictionProfile() {
    // Classic practice and ranked Arena stay on fair desk physics.
    // Arena tiers change the look and the CPU, not the friction.
    if (App.isClassicMode() || App.isArenaMode()) return Physics.FRICTION_PROFILES.classic;
    const theme = App.getActiveTheme();
    if (theme === "frozen" || theme === "blackhole" || theme === "rooftop") return Physics.FRICTION_PROFILES.frozen;
    if (theme === "hell") return Physics.FRICTION_PROFILES.hell;
    return Physics.FRICTION_PROFILES.classic;
  }

  function isEndlessClassic() {
    return App.isClassicMode() && App.settings.classicRounds === 0;
  }

  function isClassicBrawl() {
    if (!App.isClassicMode() || !App.state.pens.length) return false;
    if (App.state.pens.some((p) => p.isTarget)) return true;
    return App.state.pens.length > 2;
  }

  function scoreCall(idx) {
    const label = App.fighterLabel(idx);
    if (label === "You") return "YOU SCORE!";
    return label.toUpperCase() + " SCORES!";
  }

  function fighterLabel(idx) {
    if (App.isArenaMode()) {
      return idx === 0 ? "You" : App.getArenaTier().cpuName;
    }
    if (App.isClassicMode()) {
      const pen = App.state.pens[idx];
      if (pen && pen.isTarget) return "Target";
      if (pen && pen.isCpu) {
        return App.settings.classicCpus > 1 ? "CPU " + (idx - App.settings.classicHumans + 1) : "CPU";
      }
      if (App.settings.classicHumans <= 1) return "You";
      return "Player " + (idx + 1);
    }
    if (idx === 0) return "Player 1";
    if (App.getActiveMode() === "cpu") return "CPU";
    return "Player " + (idx + 1);
  }

  function nearestOpponent(fromIdx) {
    const me = App.state.pens[fromIdx];
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < App.state.pens.length; i++) {
      if (i === fromIdx) continue;
      const pen = App.state.pens[i];
      if (!pen || pen.fellOff) continue;
      const dist = Math.hypot(pen.x - me.x, pen.y - me.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = pen;
      }
    }
    return best || App.state.pens[0];
  }

  function nextFighterIdx(fromIdx) {
    const count = App.state.pens.length;
    for (let step = 1; step <= count; step++) {
      const idx = (fromIdx + step) % count;
      const pen = App.state.pens[idx];
      if (pen && !pen.fellOff && !pen.isTarget) return idx;
    }
    return fromIdx;
  }

  function aliveFighters() {
    const alive = [];
    for (let i = 0; i < App.state.pens.length; i++) {
      const pen = App.state.pens[i];
      if (pen && !pen.fellOff && !pen.isTarget) alive.push(i);
    }
    return alive;
  }

  function getAliveCpus() {
    const alive = [];
    for (let i = 1; i < App.state.pens.length; i++) {
      if (!App.state.pens[i].fellOff) alive.push(i);
    }
    return alive;
  }

  function getTitanBossIndex() {
    const m = App.getActiveMode();
    if (m === "p3") return 3;
    if (m === "p2") return 2;
    return 1;
  }

  function getAliveHumans() {
    if (!App.isTitanMode()) return App.state.pens[0] && !App.state.pens[0].fellOff ? [0] : [];
    const bossIdx = App.getTitanBossIndex();
    const out = [];
    for (let i = 0; i < bossIdx; i++) {
      if (App.state.pens[i] && !App.state.pens[i].fellOff) out.push(i);
    }
    return out;
  }

  // ---------------- STAGE SCALING & FULLSCREEN ----------------

  function haptic(pattern) {
    if (!App.isTouchDevice || !navigator || typeof navigator.vibrate !== "function") return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try {
      navigator.vibrate(pattern);
    } catch (_) {
      // Ignore vibration errors on unsupported browsers
    }
  }

  function setCancelAimVisible(show) {
    if (!App.els.mobileCancelAimEl) return;
    App.els.mobileCancelAimEl.classList.toggle("hidden", !(App.isTouchDevice && show));
  }

  function syncCanvasDpr(stageScale) {
    const scaleFactor = Math.max(1, stageScale || 1);
    const dpr = Math.min((global.devicePixelRatio || 1) * scaleFactor, 3);
    const targetW = Math.round(App.WIDTH * dpr);
    const targetH = Math.round(App.HEIGHT * dpr);
    if (App.els.canvas.width !== targetW || App.els.canvas.height !== targetH) {
      App.els.canvas.width = targetW;
      App.els.canvas.height = targetH;
    }
    App.els.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function fitStage() {
    const vw = (global.visualViewport && global.visualViewport.width) || global.innerWidth;
    const vh = (global.visualViewport && global.visualViewport.height) || global.innerHeight;
    const scaleX = vw / App.WIDTH;
    const scaleY = vh / App.HEIGHT;
    const scale = Math.min(scaleX, scaleY);
    App.syncCanvasDpr(scale);
    App.els.stageEl.style.transform = "scale(" + scale + ")";
    document.documentElement.style.setProperty("--stage-scale", String(scale));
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
    const rect = App.els.canvas.getBoundingClientRect();
    return {
      x: ((ev.clientX - rect.left) / rect.width) * App.WIDTH,
      y: ((ev.clientY - rect.top) / rect.height) * App.HEIGHT
    };
  }

  App.isArenaMode = isArenaMode;
  App.isClassicMode = isClassicMode;
  App.getClassicTotalPens = getClassicTotalPens;
  App.getArenaTier = getArenaTier;
  App.getActiveEvent = getActiveEvent;
  App.isHellMode = isHellMode;
  App.isBlackHoleMode = isBlackHoleMode;
  App.isLavaMode = isLavaMode;
  App.isTitanMode = isTitanMode;
  App.isFootballMode = isFootballMode;
  App.isHeistMode = isHeistMode;
  App.isRooftopMode = isRooftopMode;
  App.isRooftopAdventure = isRooftopAdventure;
  App.isPaintTankMode = isPaintTankMode;
  App.isPaintTankAdventure = isPaintTankAdventure;
  App.isPiratesMode = isPiratesMode;
  App.isJjkMode = isJjkMode;
  App.isTrainingMode = isTrainingMode;
  App.getActiveTheme = getActiveTheme;
  App.getActiveDesk = getActiveDesk;
  App.getActiveMode = getActiveMode;
  App.getActiveDifficulty = getActiveDifficulty;
  App.getActiveRoundsToWin = getActiveRoundsToWin;
  App.areOrbsEnabled = areOrbsEnabled;
  App.getActiveFrictionProfile = getActiveFrictionProfile;
  App.isEndlessClassic = isEndlessClassic;
  App.isClassicBrawl = isClassicBrawl;
  App.scoreCall = scoreCall;
  App.fighterLabel = fighterLabel;
  App.nearestOpponent = nearestOpponent;
  App.nextFighterIdx = nextFighterIdx;
  App.aliveFighters = aliveFighters;
  App.getAliveCpus = getAliveCpus;
  App.getTitanBossIndex = getTitanBossIndex;
  App.getAliveHumans = getAliveHumans;
  App.haptic = haptic;
  App.setCancelAimVisible = setCancelAimVisible;
  App.syncCanvasDpr = syncCanvasDpr;
  App.fitStage = fitStage;
  App.toggleFullscreen = toggleFullscreen;
  App.canvasCoordsFromEvent = canvasCoordsFromEvent;
})(window);
