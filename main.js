/**
 * main.js
 * Game state machine for Classic practice, ranked Arena, and 5 Events:
 * Interstellar Ice, Hell Mode (1v5), Black Hole Singularity, Shrinking Lava Desk, and Titan Boss Fight.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const { Physics, CPU, Audio, Particles, Renderer, Heist, Rooftop, PaintTank, Pirates, Training } = PenFight;

  const WIDTH = 1280;
  const HEIGHT = 720;

  // DOM References
  const stageEl = document.getElementById("stage");
  const canvas = document.getElementById("game-canvas");
  const ctx = canvas.getContext("2d");

  const hudEl = document.getElementById("hud");
  const aimHudEl = document.getElementById("aim-hud");
  const powerModeHudEl = document.getElementById("power-mode-hud");
  const titanPowersHudEl = document.getElementById("titan-powers-hud");
  const titanChargesLabelEl = document.getElementById("titan-charges-label");
  const controlBarEl = document.getElementById("control-bar");
  const firstHintEl = document.getElementById("first-hint");

  const p1NameEl = document.getElementById("p1-name");
  const p2NameEl = document.getElementById("p2-name");
  const p1PipsEl = document.getElementById("p1-pips");
  const p2PipsEl = document.getElementById("p2-pips");
  const roundLabelEl = document.getElementById("round-label");
  const turnBannerEl = document.getElementById("turn-banner");
  const eventMeterEl = document.getElementById("event-meter");
  const heistHudEl = document.getElementById("heist-hud");
  const heistTeacherPillEl = document.getElementById("heist-teacher-pill");
  const heistNoiseFillEl = document.getElementById("heist-noise-fill");
  const heistNoiseValEl = document.getElementById("heist-noise-val");
  const heistP1StrikesEl = document.getElementById("heist-p1-strikes");
  const heistP2StrikesEl = document.getElementById("heist-p2-strikes");
  const rooftopHudEl = document.getElementById("rooftop-hud");
  const rooftopActPillEl = document.getElementById("rooftop-act-pill");
  const rooftopClockPillEl = document.getElementById("rooftop-clock-pill");
  const rooftopWindArrowEl = document.getElementById("rooftop-wind-arrow");
  const rooftopWindTextEl = document.getElementById("rooftop-wind-text");
  const rooftopChimneyPillEl = document.getElementById("rooftop-chimney-pill");

  const spinValueEl = document.getElementById("spin-value");
  const powerFillEl = document.getElementById("power-fill");
  const powerValueEl = document.getElementById("power-value");

  const btnPwrHeavy = document.getElementById("btn-pwr-heavy");
  const btnPwrBoost = document.getElementById("btn-pwr-boost");

  const menuOverlay = document.getElementById("menu-overlay");
  const menuCard = document.getElementById("menu-card");
  const howtoOverlay = document.getElementById("howto-overlay");
  const pauseOverlay = document.getElementById("pause-overlay");
  const gameoverOverlay = document.getElementById("gameover-overlay");
  const gameoverCard = document.getElementById("gameover-card");

  const classicPanel = document.getElementById("classic-panel");
  const arenaPanel = document.getElementById("arena-panel");
  const eventsPanel = document.getElementById("events-panel");
  const classicDiffSection = document.getElementById("classic-diff-section");
  const classicSetupSummary = document.getElementById("classic-setup-summary");
  const tabTrophyCount = document.getElementById("tab-trophy-count");

  const arenaRankIconEl = document.getElementById("arena-rank-icon");
  const arenaTierTagEl = document.getElementById("arena-tier-tag");
  const arenaRankNameEl = document.getElementById("arena-rank-name");
  const arenaCpuLabelEl = document.getElementById("arena-cpu-label");
  const arenaTrophyValEl = document.getElementById("arena-trophy-val");
  const arenaProgressFillEl = document.getElementById("arena-progress-fill");
  const arenaProgCurEl = document.getElementById("arena-prog-cur");
  const arenaProgNextEl = document.getElementById("arena-prog-next");
  const arenaWlEl = document.getElementById("arena-wl");
  const arenaStreakEl = document.getElementById("arena-streak");
  const arenaBestEl = document.getElementById("arena-best");
  const arenaStakesEl = document.getElementById("arena-stakes");
  const arenaLadderStripEl = document.getElementById("arena-ladder-strip");
  const arenaBadgesCountEl = document.getElementById("arena-badges-count");
  const arenaBadgesGridEl = document.getElementById("arena-badges-grid");
  const arenaResultBannerEl = document.getElementById("arena-result-banner");
  const badgeToastEl = document.getElementById("badge-toast");
  const badgeToastIconEl = document.getElementById("badge-toast-icon");
  const badgeToastNameEl = document.getElementById("badge-toast-name");

  const evModeWrap = document.getElementById("ev-mode-wrap");
  const evModeLabel = document.getElementById("ev-mode-label");
  const evModeSelector = document.getElementById("ev-mode-selector");
  const btnEvModeP3 = document.getElementById("btn-ev-mode-p3");
  const evDiffWrap = document.getElementById("ev-diff-wrap");
  const evDiffLabel = document.getElementById("ev-diff-label");
  const evDiffSelector = document.getElementById("ev-diff-selector");
  const evRoundsWrap = document.getElementById("ev-rounds-wrap");
  const evFormatWrap = document.getElementById("ev-format-wrap");
  const evFormatSelector = document.getElementById("ev-format-selector");
  const evSlotsWrap = document.getElementById("ev-slots-wrap");
  const evSlotsSelector = document.getElementById("ev-slots-selector");
  const evSpotlightEl = document.getElementById("ev-spotlight");
  const evSpotEmblemEl = document.getElementById("ev-spot-emblem");
  const evSpotTitleEl = document.getElementById("ev-spot-title");
  const evSpotSubEl = document.getElementById("ev-spot-sub");
  const evSpotBadgeEl = document.getElementById("ev-spot-badge");
  const evSpotHighlightsEl = document.getElementById("ev-spot-highlights");
  const btnStartEvent = document.getElementById("btn-start-event");

  // Audio toggle buttons
  const btnHudSfx = document.getElementById("btn-hud-sfx");
  const btnHudBgm = document.getElementById("btn-hud-bgm");
  const btnMenuSfx = document.getElementById("btn-menu-sfx");
  const btnMenuBgm = document.getElementById("btn-menu-bgm");
  const btnPauseSfx = document.getElementById("btn-pause-sfx");
  const btnPauseBgm = document.getElementById("btn-pause-bgm");

  const EVENT_ORB_POOLS = {
    football: ["meteor","giant","cryo","magTip"],
    heist: [],
    rooftop: [],
    painttank: [],
    frozen: ["cryo", "meteor", "nova", "shield"],
    hell: ["skip", "magTip", "magTail", "giant", "cryo", "shield"],
    blackhole: ["whitehole", "orbitlock", "nova", "shield"],
    lava: ["cooldown", "anchor", "surge", "shield"],
    titan: ["breaker", "meteor", "shield", "cryo"]
  };

  const ARENA_STORAGE_KEY = "penfight_arena_v1";

  const ARENA_TIERS = [
    { tier: 1, name: "Rookie Desk", icon: "🪵", min: 0, next: 100, cpuDiff: "easy", cpuName: "Rookie CPU", theme: "classic", winPts: 30, lossPts: 10 },
    { tier: 2, name: "Varsity Study", icon: "📘", min: 100, next: 250, cpuDiff: "challenger", cpuName: "Challenger CPU", theme: "graph", winPts: 30, lossPts: 15 },
    { tier: 3, name: "Cryo Outpost", icon: "❄️", min: 250, next: 450, cpuDiff: "medium", cpuName: "Skilled CPU", theme: "frozen", winPts: 32, lossPts: 20 },
    { tier: 4, name: "Molten Forge", icon: "🌋", min: 450, next: 700, cpuDiff: "tactician", cpuName: "Tactician CPU", theme: "hell", winPts: 35, lossPts: 25 },
    { tier: 5, name: "Void Coliseum", icon: "🕳️", min: 700, next: 1000, cpuDiff: "hard", cpuName: "Master CPU", theme: "blackhole", winPts: 38, lossPts: 28 },
    { tier: 6, name: "Grand Champion Hall", icon: "👑", min: 1000, next: 1000, cpuDiff: "pro", cpuName: "Grandmaster CPU", theme: "titan", winPts: 40, lossPts: 30 }
  ];

  const ARENA_BADGES = [
    { id: "first_win", icon: "🎯", name: "First Blood", req: "Win 1 Arena" },
    { id: "rank_2", icon: "🥉", name: "Bronze Flicker", req: "Reach 100 🏆" },
    { id: "rank_3", icon: "🥈", name: "Frost Striker", req: "Reach 250 🏆" },
    { id: "rank_4", icon: "🔥", name: "Magma Contender", req: "Reach 450 🏆" },
    { id: "rank_5", icon: "🕳️", name: "Void Master", req: "Reach 700 🏆" },
    { id: "rank_6", icon: "👑", name: "Grand Pen Champion", req: "Reach 1000 🏆" },
    { id: "streak_3", icon: "⚡", name: "Hot Streak", req: "3 Win Streak" },
    { id: "streak_5", icon: "🔥", name: "Unstoppable", req: "5 Win Streak" },
    { id: "sweep", icon: "🧹", name: "Clean Sweep", req: "Win 3–0" },
    { id: "heavy_hit", icon: "💥", name: "Heavy Hitter", req: "90%+ Smash" },
    { id: "spin_ko", icon: "🌀", name: "Spin Artist", req: "Win with ±4/5 Spin" }
  ];

  const badgeToastQueue = [];
  let badgeToastTimer = null;

  function loadArenaSave() {
    const fallback = { trophies: 0, bestTrophies: 0, wins: 0, losses: 0, streak: 0, badges: [] };
    try {
      const raw = global.localStorage && global.localStorage.getItem(ARENA_STORAGE_KEY);
      if (!raw) return fallback;
      const parsed = JSON.parse(raw);
      return {
        trophies: Math.max(0, Number(parsed.trophies) || 0),
        bestTrophies: Math.max(0, Number(parsed.bestTrophies) || 0),
        wins: Math.max(0, Number(parsed.wins) || 0),
        losses: Math.max(0, Number(parsed.losses) || 0),
        streak: Math.max(0, Number(parsed.streak) || 0),
        badges: Array.isArray(parsed.badges) ? parsed.badges : []
      };
    } catch (_) {
      return fallback;
    }
  }

  function writeArenaSave() {
    try {
      if (global.localStorage) {
        global.localStorage.setItem(ARENA_STORAGE_KEY, JSON.stringify(arenaProfile));
      }
    } catch (_) {}
  }

  let arenaProfile = loadArenaSave();

  const TITAN_POWER_CHARGES = {
    easy: 6,   // Normal
    medium: 4, // Hard
    hard: 2    // Nightmare
  };

  const settings = {
    section: "classic", // "classic" | "arena" | "events"
    eventId: "frozen",  // "frozen" | "hell" | "blackhole" | "lava" | "titan"
    classicHumans: 1,
    classicCpus: 1,
    classicDifficulty: "medium",
    classicTheme: "classic", // "classic" | "slate" | "graph"
    classicRounds: 3,        // 1 | 3 | 5 | 0 (Endless)
    classicOpening: true,
    eventMode: "cpu",   // "cpu" | "p2" | "p3"
    eventDifficulty: "medium",
    eventRounds: 3,
    footballFormat: "1v1",
    footballSlots: ["friend","cpu","cpu","cpu"],
    turnSeconds: 8
  };

  const particles = Particles.createParticleSystem();

  const state = {
    screen: "menu",     // "menu" | "playing" | "paused" | "gameover"
    turnPhase: "aim",   // "aim" | "simulating" | "round_end" | "grand_celebration"
    roundNum: 1,
    roundTurns: 0,
    ringOutTimes: {},
    openingProtected: true,
    startingIdx: 0,
    activeIdx: 0,
    cpuQueue: [],
    skipNextCpuWave: false,
    scores: [0, 0],
    classicScores: [0, 0, 0, 0, 0],
    lastFlickSpin: 0,
    lastFlickOwner: -1,
    arenaSpinKo: false,
    lastRoundSpinKo: false,
    pens: [],
    orbs: [],
    ball: null,
    ballTouched: false,
    ballIdleTurns: 0,
    footballKickoff: 0,
    footballPtr: [0, 0],
    turnTimeLeft: 0,
    lastTickMark: null,
    // Event-specific state
    blackHole: null,
    wormholes: null,
    collapsePhase: 1,
    whiteHoleTurns: 0,
    lavaDesk: null,
    lavaCycleCounter: 0,
    lavaDelayTurns: 0,
    bossArmor: 3,
    bossQuakeArmed: false,
    titanCharges: 4,
    titanSelectedPower: null,
    // Batch 1 enhancements (Ice, Hell, Football)
    batch1: {
      iceCrystals: [],
      iceCracks: [],
      solarWind: null,
      soulEmbers: [],
      hellfireRing: { active: false, radius: 420 },
      footPads: [],
      footCorners: [],
      footStrike: [0, 0]
    },
    // Batch 2 enhancements (Black Hole, Lava, Titan)
    batch2: {
      twinHole: null,         // { angle, dist, r, x, y }
      slingshotCooldown: {},  // pen.id -> seconds
      basaltPillars: [],      // [{ x, y, r, hitFlash }]
      magmaGeyser: null,      // { x, y, r, warnTurns }
      titanCore: null,        // { angle, turnsLeft, x, y, r }
      titanPhaseLabel: ""
    },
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

  // ---------------- MODE & EVENT HELPERS ----------------

  function isArenaMode() {
    return settings.section === "arena";
  }

  function isClassicMode() {
    return settings.section === "classic";
  }

  function getClassicTotalPens() {
    return Math.max(1, Math.min(5, settings.classicHumans + settings.classicCpus));
  }

  function getArenaTier(trophies) {
    const t = trophies !== undefined ? trophies : arenaProfile.trophies;
    for (let i = ARENA_TIERS.length - 1; i >= 0; i--) {
      if (t >= ARENA_TIERS[i].min) return ARENA_TIERS[i];
    }
    return ARENA_TIERS[0];
  }

  function getActiveEvent() {
    if (isClassicMode()) return "classic";
    if (isArenaMode()) return "arena";
    return settings.eventId;
  }

  function isHellMode() {
    return getActiveEvent() === "hell";
  }

  function isBlackHoleMode() {
    return getActiveEvent() === "blackhole";
  }

  function isLavaMode() {
    return getActiveEvent() === "lava";
  }

  function isTitanMode() {
    return getActiveEvent() === "titan";
  }

  function isFootballMode() {
    return getActiveEvent() === "football";
  }

  function isHeistMode() {
    return getActiveEvent() === "heist";
  }

  function isRooftopMode() {
    return getActiveEvent() === "rooftop";
  }

  function isRooftopAdventure() {
    return isRooftopMode() && settings.eventMode === "cpu";
  }

  function isPaintTankMode() {
    return getActiveEvent() === "painttank";
  }

  function isPaintTankAdventure() {
    return isPaintTankMode() && settings.eventMode === "cpu";
  }

  function isPiratesMode() {
    return getActiveEvent() === "pirates";
  }

  function isTrainingMode() {
    return settings.section === "training";
  }

  function getActiveTheme() {
    if (isTrainingMode()) return "graph";
    if (isClassicMode()) return settings.classicTheme;
    if (isArenaMode()) return getArenaTier().theme;
    return getActiveEvent();
  }

  function getActiveDesk() {
    if (isTrainingMode() && Training) return Training.getDesk();
    if (isClassicMode()) {
      const total = getClassicTotalPens();
      if (total >= 5) return Physics.HELL_DESK;
      if (total >= 3) return Physics.MEDIUM_DESK;
      return Physics.DESK;
    }
    if (isArenaMode()) return Physics.DESK;
    const ev = getActiveEvent();
    if (ev === "hell") return Physics.HELL_DESK;
    if (ev === "titan") return Physics.TITAN_DESK;
    if (ev === "lava" && state.lavaDesk) return state.lavaDesk;
    return Physics.DESK;
  }

  function getActiveMode() {
    if (isTrainingMode() && Training) return Training.isCpuEnabled() ? "cpu" : "p2";
    if (isClassicMode()) return settings.classicCpus > 0 ? "cpu" : "p2";
    if (isArenaMode()) return "cpu";
    if (isHeistMode()) return "cpu";
    if (isRooftopMode()) return settings.eventMode === "p2" ? "p2" : "cpu";
    if (isHellMode()) return "hell";
    return settings.eventMode;
  }

  function getActiveDifficulty() {
    if (isTrainingMode() && Training) return Training.getCpuLevel();
    if (isClassicMode()) return settings.classicDifficulty;
    if (isArenaMode()) return getArenaTier().cpuDiff;
    if (isHeistMode() && Heist) return Heist.getStage().cpuDiff;
    if (isRooftopAdventure() && Rooftop) return Rooftop.getAct().cpuDiff;
    return settings.eventDifficulty;
  }

  function getActiveRoundsToWin() {
    if (isArenaMode()) return 3;
    if (isHellMode() || isTitanMode() || isHeistMode() || isRooftopAdventure()) return 1;
    return isClassicMode() ? settings.classicRounds : settings.eventRounds;
  }

  function areOrbsEnabled() {
    if (isHeistMode() || isRooftopMode() || isPaintTankMode()) return false;
    return settings.section === "events";
  }

  function getActiveFrictionProfile() {
    // Classic practice and ranked Arena stay on fair desk physics.
    // Arena tiers change the look and the CPU, not the friction.
    if (isClassicMode() || isArenaMode()) return Physics.FRICTION_PROFILES.classic;
    const theme = getActiveTheme();
    if (theme === "frozen" || theme === "blackhole" || theme === "rooftop") return Physics.FRICTION_PROFILES.frozen;
    if (theme === "hell") return Physics.FRICTION_PROFILES.hell;
    return Physics.FRICTION_PROFILES.classic;
  }

  function isEndlessClassic() {
    return isClassicMode() && settings.classicRounds === 0;
  }

  function isClassicBrawl() {
    if (!isClassicMode() || !state.pens.length) return false;
    if (state.pens.some((p) => p.isTarget)) return true;
    return state.pens.length > 2;
  }

  function scoreCall(idx) {
    const label = fighterLabel(idx);
    if (label === "You") return "YOU SCORE!";
    return label.toUpperCase() + " SCORES!";
  }

  function fighterLabel(idx) {
    if (isArenaMode()) {
      return idx === 0 ? "You" : getArenaTier().cpuName;
    }
    if (isClassicMode()) {
      const pen = state.pens[idx];
      if (pen && pen.isTarget) return "Target";
      if (pen && pen.isCpu) {
        return settings.classicCpus > 1 ? "CPU " + (idx - settings.classicHumans + 1) : "CPU";
      }
      if (settings.classicHumans <= 1) return "You";
      return "Player " + (idx + 1);
    }
    if (idx === 0) return "Player 1";
    if (getActiveMode() === "cpu") return "CPU";
    return "Player " + (idx + 1);
  }

  function nearestOpponent(fromIdx) {
    const me = state.pens[fromIdx];
    let best = null;
    let bestDist = Infinity;
    for (let i = 0; i < state.pens.length; i++) {
      if (i === fromIdx) continue;
      const pen = state.pens[i];
      if (!pen || pen.fellOff) continue;
      const dist = Math.hypot(pen.x - me.x, pen.y - me.y);
      if (dist < bestDist) {
        bestDist = dist;
        best = pen;
      }
    }
    return best || state.pens[0];
  }

  function nextFighterIdx(fromIdx) {
    const count = state.pens.length;
    for (let step = 1; step <= count; step++) {
      const idx = (fromIdx + step) % count;
      const pen = state.pens[idx];
      if (pen && !pen.fellOff && !pen.isTarget) return idx;
    }
    return fromIdx;
  }

  function aliveFighters() {
    const alive = [];
    for (let i = 0; i < state.pens.length; i++) {
      const pen = state.pens[i];
      if (pen && !pen.fellOff && !pen.isTarget) alive.push(i);
    }
    return alive;
  }

  function getAliveCpus() {
    const alive = [];
    for (let i = 1; i < state.pens.length; i++) {
      if (!state.pens[i].fellOff) alive.push(i);
    }
    return alive;
  }

  function getTitanBossIndex() {
    const m = getActiveMode();
    if (m === "p3") return 3;
    if (m === "p2") return 2;
    return 1;
  }

  function getAliveHumans() {
    if (!isTitanMode()) return state.pens[0] && !state.pens[0].fellOff ? [0] : [];
    const bossIdx = getTitanBossIndex();
    const out = [];
    for (let i = 0; i < bossIdx; i++) {
      if (state.pens[i] && !state.pens[i].fellOff) out.push(i);
    }
    return out;
  }

  // ---------------- STAGE SCALING & FULLSCREEN ----------------

  const isTouchDevice =
    typeof global.matchMedia === "function"
      ? global.matchMedia("(pointer: coarse)").matches &&
        !global.matchMedia("(hover: hover) and (pointer: fine)").matches
      : "ontouchstart" in global || navigator.maxTouchPoints > 0;
  if (isTouchDevice) {
    document.body.classList.add("is-touch");
  }

  let activePointerId = null;
  let mobileCancelAimEl = document.getElementById("mobile-cancel-aim");
  const btnSpinMinusEl = document.getElementById("btn-spin-minus");
  const btnSpinPlusEl = document.getElementById("btn-spin-plus");
  const rotateOverlayEl = document.getElementById("rotate-overlay");
  const btnDismissRotateEl = document.getElementById("btn-dismiss-rotate");

  function haptic(pattern) {
    if (!isTouchDevice || !navigator || typeof navigator.vibrate !== "function") return;
    if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
    try {
      navigator.vibrate(pattern);
    } catch (_) {
      // Ignore vibration errors on unsupported browsers
    }
  }

  function setCancelAimVisible(show) {
    if (!mobileCancelAimEl) return;
    mobileCancelAimEl.classList.toggle("hidden", !(isTouchDevice && show));
  }

  function syncCanvasDpr(stageScale) {
    const scaleFactor = Math.max(1, stageScale || 1);
    const dpr = Math.min((global.devicePixelRatio || 1) * scaleFactor, 3);
    const targetW = Math.round(WIDTH * dpr);
    const targetH = Math.round(HEIGHT * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function fitStage() {
    const vw = (global.visualViewport && global.visualViewport.width) || global.innerWidth;
    const vh = (global.visualViewport && global.visualViewport.height) || global.innerHeight;
    const scaleX = vw / WIDTH;
    const scaleY = vh / HEIGHT;
    const scale = Math.min(scaleX, scaleY);
    syncCanvasDpr(scale);
    stageEl.style.transform = "scale(" + scale + ")";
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

    btnMenuSfx.textContent = sfxOff ? "🔇" : "🔊";
    btnMenuSfx.classList.toggle("is-off", sfxOff);
    btnMenuSfx.title = sfxOff ? "SFX: OFF (click to unmute)" : "SFX: ON (click to mute)";

    btnMenuBgm.textContent = bgmOff ? "🔕" : "🎵";
    btnMenuBgm.classList.toggle("is-off", bgmOff);
    btnMenuBgm.title = bgmOff ? "Music: OFF (click to unmute)" : "Music: ON (click to mute)";

    btnPauseSfx.textContent = "SFX: " + (sfxOff ? "OFF" : "ON");
    btnPauseBgm.textContent = "Music: " + (bgmOff ? "OFF" : "ON");

    btnHudSfx.querySelector(".state-dot").classList.toggle("on", !sfxOff);
    btnHudBgm.querySelector(".state-dot").classList.toggle("on", !bgmOff);
  }

  function syncPowerModeButtons() {
    btnPwrHeavy.classList.toggle("active-heavy", state.powerMode.heavy);
    btnPwrBoost.classList.toggle("active-boost", state.powerMode.boost);
  }

  function syncTitanPowerButtons() {
    titanChargesLabelEl.textContent = state.titanCharges + " LEFT";
    const btns = titanPowersHudEl.querySelectorAll(".titan-pwr");
    btns.forEach((btn) => {
      const pKey = btn.getAttribute("data-tpower");
      btn.classList.toggle("active-titan", state.titanSelectedPower === pKey);
      btn.disabled = state.titanCharges <= 0;
    });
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

    if (isTitanMode()) {
      const humans = getTitanBossIndex();
      for (let i = 0; i < humans; i++) {
        const alive = state.pens[i] && !state.pens[i].fellOff;
        const pip = document.createElement("div");
        pip.className = "pip" + (alive ? " filled p1" : "");
        p1PipsEl.appendChild(pip);
      }
      for (let i = 0; i < 3; i++) {
        const pip = document.createElement("div");
        pip.className = "pip" + (i < state.bossArmor ? " filled p2" : "");
        p2PipsEl.appendChild(pip);
      }
      return;
    }

    if (isRooftopMode() && Rooftop) {
      const snap = Rooftop.getSnapshot();
      if (snap && snap.maxBossArmor > 0) {
        const pip1 = document.createElement("div");
        pip1.className = "pip" + (state.pens[0] && !state.pens[0].fellOff ? " filled p1" : "");
        p1PipsEl.appendChild(pip1);
        for (let i = 0; i < snap.maxBossArmor; i++) {
          const pip = document.createElement("div");
          pip.className = "pip" + (i < snap.bossArmor ? " filled p2" : "");
          p2PipsEl.appendChild(pip);
        }
        return;
      }
    }

    const rounds = getActiveRoundsToWin();
    if (rounds <= 0) return;
    for (let i = 0; i < rounds; i++) {
      const s0 = state.scores[0] || 0;
      const pip1 = document.createElement("div");
      if (s0 >= i + 1) pip1.className = "pip filled p1";
      else if (s0 >= i + 0.5) pip1.className = "pip half p1";
      else pip1.className = "pip";
      p1PipsEl.appendChild(pip1);

      const s1 = state.scores[1] || 0;
      const pip2 = document.createElement("div");
      if (s1 >= i + 1) pip2.className = "pip filled p2";
      else if (s1 >= i + 0.5) pip2.className = "pip half p2";
      else pip2.className = "pip";
      p2PipsEl.appendChild(pip2);
    }
  }

  function updateHeistHud() {
    if (!heistHudEl) return;
    if (!isHeistMode() || !Heist) {
      heistHudEl.classList.add("hidden");
      return;
    }
    const h = Heist.getSnapshot();
    heistHudEl.classList.remove("hidden");
    heistTeacherPillEl.className = "heist-pill " + h.teacherState;
    heistTeacherPillEl.textContent =
      h.teacherState === "watching" ? "WATCHING" : h.teacherState === "warning" ? "WARNING" : "WRITING";
    const noisePct = Math.round((h.noise / h.noiseMax) * 100);
    heistNoiseFillEl.style.width = noisePct + "%";
    heistNoiseValEl.textContent = String(Math.round(h.noise));
    const dots = (n) => "●".repeat(n) + "○".repeat(Math.max(0, h.maxStrikes - n));
    heistP1StrikesEl.textContent = dots(h.strikes[0]);
    heistP2StrikesEl.textContent = dots(h.strikes[1]);
  }

  function updateRooftopHud() {
    if (!rooftopHudEl) return;
    if (!isRooftopMode() || !Rooftop || state.screen !== "playing") {
      rooftopHudEl.classList.add("hidden");
      return;
    }
    const r = Rooftop.getSnapshot();
    if (!r) {
      rooftopHudEl.classList.add("hidden");
      return;
    }
    rooftopHudEl.classList.remove("hidden");
    rooftopActPillEl.textContent = r.adventureMode ? r.actShort : "DUEL";
    rooftopClockPillEl.textContent = r.clock;
    rooftopClockPillEl.classList.toggle("midnight", !!r.midnightTriggered);
    const deg = Math.round((r.wind.angle * 180) / Math.PI);
    rooftopWindArrowEl.style.transform = "rotate(" + deg + "deg)";
    rooftopWindTextEl.textContent = r.wind.levelLabel + " " + r.wind.dirLabel;
    rooftopChimneyPillEl.className = "rooftop-pill chimney " + r.chimneyMode;
    rooftopChimneyPillEl.textContent =
      r.chimneyMode === "furnace"
        ? "FURNACE KO!"
        : r.chimneyMode === "warning"
        ? "HEAT " + r.chimneyWarps + "/" + r.maxChimneyWarps
        : "WARP " + r.chimneyWarps + "/" + r.maxChimneyWarps;
  }

  function updateEventMeter() {
    if (isRooftopMode()) {
      eventMeterEl.classList.add("hidden");
      if (heistHudEl) heistHudEl.classList.add("hidden");
      updateRooftopHud();
      return;
    }
    if (rooftopHudEl) rooftopHudEl.classList.add("hidden");
    if (isHeistMode()) {
      eventMeterEl.classList.add("hidden");
      updateHeistHud();
      return;
    }
    if (heistHudEl) heistHudEl.classList.add("hidden");
    if (isFootballMode()) {
      eventMeterEl.classList.remove("hidden");
      eventMeterEl.classList.add("theme-football");
      eventMeterEl.textContent = "BALL RESET IN " + (Physics.FOOTBALL.idleTurnLimit - state.ballIdleTurns);
      return;
    }
    eventMeterEl.classList.remove("theme-football");
    if (isClassicMode()) {
      const showRoster = isEndlessClassic() || isClassicBrawl() || state.pens.length > 2;
      if (!showRoster) {
        eventMeterEl.classList.add("hidden");
        return;
      }
      eventMeterEl.classList.remove("hidden");
      const parts = [];
      for (let i = 0; i < state.scores.length; i++) {
        parts.push(fighterLabel(i) + " " + (state.scores[i] || 0));
      }
      const onDesk = state.pens.filter((p) => !p.fellOff).length;
      eventMeterEl.textContent =
        parts.join("  •  ") + (state.pens.length > 2 ? "   •  " + onDesk + " ON DESK" : "");
      return;
    }
    if (isArenaMode()) {
      const tier = getArenaTier();
      eventMeterEl.classList.remove("hidden");
      eventMeterEl.textContent =
        tier.name.toUpperCase() + "  •  " + arenaProfile.trophies + " 🏆  •  +" + tier.winPts + " / -" + tier.lossPts;
      return;
    }
    if (isPaintTankMode() && PaintTank) {
      const pt = PaintTank.getSnapshot();
      eventMeterEl.classList.remove("hidden");
      const actTag = pt && pt.adventureMode ? pt.shortTitle + "  •  " : "";
      const rimTag = state.openingProtected
        ? "LID LOCKED (" + Math.max(0, 2 - (pt ? pt.flickCount : 0)) + " LEFT)"
        : "TIDE " + (pt ? pt.tidePct : 54) + "%";
      const mixTag = "MIX " + (pt ? pt.roundMixCharge : 0) + "/3";
      const bossTag = pt && pt.maxBossArmor > 0 ? "  •  ARMOR " + pt.bossArmor + "/" + pt.maxBossArmor : "";
      eventMeterEl.textContent = actTag + rimTag + "  •  " + mixTag + bossTag;
      return;
    }
    if (isTrainingMode() && Training) {
      const tr = Training.getSnapshot();
      eventMeterEl.classList.remove("hidden");
      if (tr) {
        const tm = tr.telemetry;
        const oppTag = tr.options && tr.options.cpuEnabled ? " • VS " + tr.cpuLevelLabel.toUpperCase() : "";
        const gTag = tr.options && tr.options.showSpinGuides ? " • GUIDES ON (G)" : " • GUIDES OFF (G)";
        eventMeterEl.textContent =
          tr.icon + " " + tr.label.toUpperCase() + oppTag +
          "  •  HITS: " + tr.hits + "/" + tr.attempts +
          "  •  PWR " + tm.powerPct + "%" +
          "  •  SPIN " + (tm.spin > 0 ? "+" : "") + tm.spin +
          "  •  CURVE " + tm.curvePx + "px" + gTag;
      }
      return;
    }
    if (isPiratesMode() && Pirates) {
      const pr = Pirates.getSnapshot();
      eventMeterEl.classList.remove("hidden");
      eventMeterEl.textContent =
        (pr ? pr.weatherLabel : "CARIBBEAN BREEZE") +
        "  •  " + (state.openingProtected ? "SAFE OPENING" : "HULL EDGE LIVE!") +
        (pr && pr.cannonTelegraph ? "  •  CANNON INCOMING!" : "");
      return;
    }
    if (isBlackHoleMode()) {
      eventMeterEl.classList.remove("hidden");
      if (state.whiteHoleTurns > 0) {
        eventMeterEl.textContent = "WHITE HOLE ACTIVE! GRAVITY REVERSED";
      } else {
        const nextCollapse = 3 - (state.roundTurns % 3);
        eventMeterEl.textContent =
          "COLLAPSE PHASE " + state.collapsePhase + "/3 • SURGE IN " + nextCollapse;
      }
      return;
    }
    if (isLavaMode() && state.lavaDesk) {
      eventMeterEl.classList.remove("hidden");
      const areaPct = Math.round(
        ((state.lavaDesk.width * state.lavaDesk.height) / (Physics.DESK.width * Physics.DESK.height)) * 100
      );
      if (state.lavaDelayTurns > 0) {
        eventMeterEl.textContent = "ARENA " + areaPct + "% • COOLED (" + state.lavaDelayTurns + " TURNS)";
      } else {
        eventMeterEl.textContent =
          "ARENA " + areaPct + "% • " + (state.openingProtected ? "SAFE OPENING" : "MELTING!");
      }
      return;
    }
    if (isTitanMode()) {
      eventMeterEl.classList.remove("hidden");
      const plates = "🛡️ ".repeat(Math.max(0, state.bossArmor)).trim() || "SHATTERED!";
      const quakeWarn = state.bossQuakeArmed ? " • ⚠ QUAKE READY" : "";
      eventMeterEl.textContent = "TITAN ARMOR: " + plates + quakeWarn;
      return;
    }
    eventMeterEl.classList.add("hidden");
  }

  function updateHud() {
    const hell = isHellMode();
    const titan = isTitanMode();
    const diff = getActiveDifficulty();
    const diffCap = diff[0].toUpperCase() + diff.slice(1);

    if (isFootballMode()) {
      p1NameEl.textContent = "Blue Team";
      p2NameEl.textContent = "Red Team";
    } else if (isHeistMode() && Heist) {
      p1NameEl.textContent = "You (Back Bench)";
      p2NameEl.textContent = Heist.getStage().name;
    } else if (isRooftopMode() && Rooftop) {
      const r = Rooftop.getSnapshot();
      p1NameEl.textContent = getActiveMode() === "p2" ? "Player 1" : "You (Rooftop)";
      p2NameEl.textContent =
        getActiveMode() === "p2"
          ? "Player 2"
          : (r ? r.rivalName : "Snowman Brawler") + (r && r.maxBossArmor > 0 ? " (" + r.bossArmor + "/" + r.maxBossArmor + ")" : "");
    } else if (hell) {
      p1NameEl.textContent = "You (Challenger)";
      p2NameEl.textContent = "5 CPUs (" + diffCap + ") • " + getAliveCpus().length + "/5";
    } else if (titan) {
      const squadCount = getTitanBossIndex();
      p1NameEl.textContent =
        squadCount === 3 ? "3P Co-Op Squad" : squadCount === 2 ? "P1 + P2 Co-Op" : "Challenger";
      p2NameEl.textContent = "THE TITAN (" + state.bossArmor + "/3 Armor)";
    } else if (isArenaMode()) {
      const tier = getArenaTier();
      p1NameEl.textContent = "You";
      p2NameEl.textContent = tier.cpuName;
    } else if (isClassicMode()) {
      p1NameEl.textContent = fighterLabel(0) + (isEndlessClassic() ? " · " + (state.scores[0] || 0) : "");
      if (state.pens.some((p) => p.isTarget)) {
        p2NameEl.textContent = "Practice Target";
      } else if (state.pens.length > 2) {
        const alive = state.pens.filter((p) => !p.fellOff).length;
        p2NameEl.textContent = "Table  " + alive + "/" + state.pens.length;
      } else {
        p2NameEl.textContent =
          fighterLabel(1) + (isEndlessClassic() ? " · " + (state.scores[1] || 0) : "");
      }
    } else {
      p1NameEl.textContent = "Player 1";
      p2NameEl.textContent =
        getActiveMode() === "cpu" ? "CPU (" + diffCap + ")" : "Player 2";
    }

    buildScorePips();
    updateEventMeter();

    const shieldSuffix = state.openingProtected ? " • SAFE OPENING (NO OUT)" : "";
    if (isFootballMode()) {
      roundLabelEl.textContent = "PEN FOOTBALL • FIRST TO " + getActiveRoundsToWin() + " GOALS";
    } else if (isHeistMode() && Heist) {
      roundLabelEl.textContent = "LAST BENCH HEIST • STAGE " + Heist.getStage().id + shieldSuffix;
    } else if (isRooftopMode() && Rooftop) {
      const r = Rooftop.getSnapshot();
      roundLabelEl.textContent = r && r.adventureMode
        ? r.actTitle.toUpperCase() + shieldSuffix
        : "SANTA'S ROOFTOP • ROUND " + state.roundNum + " • FIRST TO " + getActiveRoundsToWin() + shieldSuffix;
    } else if (hell) {
      roundLabelEl.textContent = "HELL MODE (1 VS 5) • SURVIVAL" + shieldSuffix;
    } else if (titan) {
      roundLabelEl.textContent = "TITAN BOSS BATTLE • " + diffCap.toUpperCase() + shieldSuffix;
    } else if (isEndlessClassic()) {
      roundLabelEl.textContent =
        (isClassicBrawl() ? "ENDLESS • LAST PEN STANDING" : "ENDLESS PRACTICE") + shieldSuffix;
    } else if (isClassicMode() && state.pens.length > 2) {
      roundLabelEl.textContent =
        "ROUND " + state.roundNum + " • FIRST TO " + getActiveRoundsToWin() + " • LAST PEN" + shieldSuffix;
    } else if (isArenaMode()) {
      roundLabelEl.textContent =
        "ARENA • ROUND " + state.roundNum + " • FIRST TO 3" + shieldSuffix;
    } else {
      roundLabelEl.textContent =
        "ROUND " + state.roundNum + " • FIRST TO " + getActiveRoundsToWin() + shieldSuffix;
    }

    if (state.turnPhase === "grand_celebration") {
      turnBannerEl.className = "turn-banner p1-turn";
      turnBannerEl.textContent = isRooftopMode()
        ? "CHRISTMAS SAVED!"
        : titan
        ? "TITAN DEFEATED!"
        : "HELL CONQUERED! 5/5!";
    } else if (state.turnPhase === "round_end" && state.roundOutcome) {
      turnBannerEl.className = "turn-banner neutral";
      if (state.roundOutcome.replay) {
        turnBannerEl.textContent = "DOUBLE RING-OUT • REPLAY!";
      } else if (isHeistMode() && Heist) {
        const h = Heist.getSnapshot();
        if (state.roundOutcome.winnerIdx === 0) {
          turnBannerEl.className = "turn-banner p1-turn";
          turnBannerEl.textContent = h.outcomeReason === "cpu_strikes" ? "RIVAL CAUGHT 3×!" : "STAGE CLEARED!";
        } else {
          turnBannerEl.className = "turn-banner p2-turn";
          turnBannerEl.textContent = h.outcomeReason === "player_strikes" ? "3 STRIKES • CAUGHT!" : "BENCH RIVAL WINS!";
        }
      } else if (isFootballMode()) {
        turnBannerEl.className = state.roundOutcome.winnerIdx === 0 ? "turn-banner p1-turn" : "turn-banner p2-turn";
        turnBannerEl.textContent = state.roundOutcome.winnerIdx === 0 ? "BLUE SCORES!" : "RED SCORES!";
      } else if (state.roundOutcome.winnerIdx === 0) {
        turnBannerEl.className = "turn-banner p1-turn";
        turnBannerEl.textContent = scoreCall(0);
      } else {
        turnBannerEl.className = "turn-banner p2-turn";
        turnBannerEl.textContent = hell
          ? "SWARM WINS!"
          : titan
          ? "TITAN CRUSHED YOU!"
          : scoreCall(state.roundOutcome.winnerIdx);
      }
    } else if (state.turnPhase === "simulating") {
      turnBannerEl.className = "turn-banner neutral";
      turnBannerEl.textContent = "IN MOTION...";
    } else {
      const isHuman = isHumanTurn();
      turnBannerEl.className = "turn-banner " + (isHuman ? "p1-turn" : "p2-turn");
      if (isFootballMode()) {
        const pen = state.pens[state.activeIdx];
        const teamName = pen.team === 0 ? "BLUE" : "RED";
        turnBannerEl.className = pen.team === 0 ? "turn-banner p1-turn" : "turn-banner p2-turn";
        const teamNum = pen.team === 0
          ? state.pens.filter((p) => p.team === 0).indexOf(pen) + 1
          : state.pens.filter((p) => p.team === 1).indexOf(pen) + 1;
        turnBannerEl.textContent = pen.isCpu
          ? teamName + " " + teamNum + " THINKING..."
          : teamName + " " + teamNum + "'S TURN";
      } else if (titan && state.activeIdx === getTitanBossIndex()) {
        turnBannerEl.textContent = state.bossQuakeArmed
          ? "⚠ TITAN CHARGING QUAKE!"
          : "TITAN BOSS TURN!";
      } else if (titan && getTitanBossIndex() > 1) {
        turnBannerEl.textContent = "PLAYER " + (state.activeIdx + 1) + "'S TURN";
      } else if (hell && state.activeIdx === 0) {
        turnBannerEl.textContent = "YOUR FLICK";
      } else if (hell) {
        turnBannerEl.textContent = "CPU #" + state.activeIdx + " WAVE!";
      } else if (titan && state.activeIdx === 0 && getTitanBossIndex() === 1) {
        turnBannerEl.textContent = "YOUR FLICK";
      } else {
        const label = fighterLabel(state.activeIdx);
        const cpuTurn =
          (state.pens[state.activeIdx] && state.pens[state.activeIdx].isCpu) ||
          (!isClassicMode() && getActiveMode() === "cpu" && state.activeIdx > 0);
        turnBannerEl.textContent = cpuTurn
          ? label.toUpperCase() + " THINKING..."
          : label === "You"
          ? "YOUR TURN"
          : label.toUpperCase() + "'S TURN";
      }
      const activePen = state.pens[state.activeIdx];
      if (activePen && activePen.frozenTurns > 0) {
        turnBannerEl.textContent += " (FROZEN!)";
      }
    }

    const humanTurn = isHumanTurn();
    aimHudEl.classList.toggle("hidden", state.screen !== "playing" || !humanTurn);
    powerModeHudEl.classList.toggle(
      "hidden",
      !hell || state.screen !== "playing" || !humanTurn
    );
    titanPowersHudEl.classList.toggle(
      "hidden",
      !titan || state.screen !== "playing" || !humanTurn
    );
    syncPowerModeButtons();
    syncTitanPowerButtons();

    const activePenForHud = state.pens[state.activeIdx];
    const isFrozen = activePenForHud && activePenForHud.frozenTurns > 0;
    spinValueEl.textContent = isFrozen
      ? "LOCKED"
      : state.spinLevel > 0
      ? "+" + state.spinLevel
      : String(state.spinLevel);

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

  // ---------------- ORBS, WORMHOLES & COSMIC EFFECTS ----------------

  function spawnWormholePair() {
    const desk = getActiveDesk();
    state.wormholes = [
      {
        x: desk.left + 185,
        y: desk.top + 115 + Math.random() * 60,
        radius: 24
      },
      {
        x: desk.right - 185,
        y: desk.bottom - 115 - Math.random() * 60,
        radius: 24
      }
    ];
  }

  function spawnOrb(forcedType) {
    if (!areOrbsEnabled()) return;
    const maxOrbs = isHellMode() ? 3 : 2;
    if (state.orbs.length >= maxOrbs) return;

    const desk = getActiveDesk();
    const padX = Math.min(110, desk.width * 0.2);
    const padY = Math.min(85, desk.height * 0.22);
    const pool = EVENT_ORB_POOLS[getActiveEvent()] || EVENT_ORB_POOLS.frozen;

    for (let attempt = 0; attempt < 28; attempt++) {
      const x = desk.left + padX + Math.random() * Math.max(40, desk.width - padX * 2);
      const y = desk.top + padY + Math.random() * Math.max(40, desk.height - padY * 2);

      if (state.blackHole && Math.hypot(x - state.blackHole.x, y - state.blackHole.y) < 110) {
        continue;
      }
      if (isFootballMode() && state.ball && Math.hypot(x - state.ball.x, y - state.ball.y) < 120) {
        continue;
      }

      let clear = true;
      for (const p of state.pens) {
        if (!p.fellOff && Math.hypot(p.x - x, p.y - y) < 110) {
          clear = false;
          break;
        }
      }
      for (const o of state.orbs) {
        if (Math.hypot(o.x - x, o.y - y) < 95) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;

      const type = forcedType || pool[Math.floor(Math.random() * pool.length)];
      const footballLabels = { meteor:"POWER SHOT", giant:"KEEPER", cryo:"FREEZE", magTip:"MAGNET" };
      state.orbs.push({
        type,
        x,
        y,
        radius: 19,
        phase: Math.random() * Math.PI * 2,
        label: isFootballMode() ? footballLabels[type] : undefined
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

  function damageTitanBoss(impactX, impactY) {
    const bossIdx = getTitanBossIndex();
    const bossPen = state.pens[bossIdx];
    if (!bossPen) return;

    state.bossArmor = Math.max(0, state.bossArmor - 1);
    Audio.playArmorShatter();
    particles.spawnCosmicBurst(impactX, impactY, "#fbbf24", 190);
    triggerShake(15);

    if (state.bossArmor <= 0) {
      bossPen.fellOff = true;
      bossPen.fallTime = 0;
      state.batch2.titanCore = null;
      triggerSlowMo(bossPen.x, bossPen.y);
      particles.spawnCallout(bossPen.x, bossPen.y - 36, "TITAN SHATTERED!", "#fde047");
    } else {
      // Expose Weak-Point Core on Titan's flank for 2 turns!
      state.batch2.titanCore = { angle: 0, turnsLeft: 2, x: bossPen.x + 56, y: bossPen.y, r: 16 };
      state.batch2.titanPhaseLabel = state.bossArmor === 2 ? "MAGMA CROSS" : "ENRAGED CHARGE";
      particles.spawnCallout(
        bossPen.x,
        bossPen.y - 36,
        "ARMOR BROKEN! CORE EXPOSED!",
        "#fde047"
      );
    }
    updateHud();
  }

  function applyOrbEffect(collectorIdx, orb) {
    const collectorPen = state.pens[collectorIdx];
    state.stats.orbsGrabbed += 1;
    Audio.playOrbPickup(orb.type);

    if (orb.type === "cryo") {
      particles.spawnCosmicBurst(orb.x, orb.y, "#38bdf8", 130);
      for (let i = 0; i < state.pens.length; i++) {
        if (i === collectorIdx || state.pens[i].fellOff) continue;
        const opp = state.pens[i];
        if (isFootballMode() && opp.team === collectorPen.team) continue;
        if (!isHellMode() || Math.hypot(opp.x - orb.x, opp.y - orb.y) < 340) {
          opp.frozenTurns = 1;
          particles.spawnCosmicBurst(opp.x, opp.y, "#bae6fd", 85);
        }
      }
      particles.spawnCallout(orb.x, orb.y - 28, "CRYO FREEZE!", "#bae6fd");
    } else if (orb.type === "meteor" || orb.type === "surge") {
      collectorPen.meteorBoost = true;
      Physics.updatePenInertia(collectorPen, 1.65);
      collectorPen.vx *= 1.32;
      collectorPen.vy *= 1.32;
      const lbl = orb.type === "surge" ? "MAGMA SURGE!" : "METEOR BOOST!";
      particles.spawnCosmicBurst(orb.x, orb.y, "#fb923c", 120);
      particles.spawnCallout(collectorPen.x, collectorPen.y - 32, lbl, "#fed7aa");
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
    } else if (orb.type === "whitehole" && state.blackHole) {
      state.whiteHoleTurns = 2;
      state.blackHole.whiteHole = true;
      Audio.playBlast();
      triggerRadialBlast(
        state.blackHole.x,
        state.blackHole.y,
        360,
        520,
        collectorIdx,
        "#bae6fd",
        "WHITE HOLE FLIP!"
      );
    } else if (orb.type === "orbitlock") {
      collectorPen.orbitLockTurns = 2;
      particles.spawnCosmicBurst(orb.x, orb.y, "#22d3ee", 120);
      particles.spawnCallout(collectorPen.x, collectorPen.y - 32, "ORBIT LOCK!", "#a5f3fc");
    } else if (orb.type === "cooldown") {
      state.lavaDelayTurns += 2;
      particles.spawnCosmicBurst(orb.x, orb.y, "#38bdf8", 145);
      particles.spawnCallout(orb.x, orb.y - 30, "LAVA COOLED!", "#bae6fd");
    } else if (orb.type === "anchor") {
      collectorPen.anchorTurns = 2;
      particles.spawnCosmicBurst(orb.x, orb.y, "#f97316", 115);
      particles.spawnCallout(collectorPen.x, collectorPen.y - 32, "ANCHOR GRIP!", "#fdba74");
    } else if (orb.type === "breaker") {
      collectorPen.breakerActive = true;
      particles.spawnCosmicBurst(orb.x, orb.y, "#fbbf24", 130);
      particles.spawnCallout(collectorPen.x, collectorPen.y - 32, "ARMOR BREAKER!", "#fde047");
    }
  }

  // ---------------- ROUND & MATCH SETUP ----------------

  function setupEventArena() {
    state.ball = null;
    if (isFootballMode()) {
      const desk = Physics.DESK;
      state.ball = Physics.createBall(desk.cx, desk.cy);
    }
    state.blackHole = null;
    state.wormholes = null;
    state.lavaDesk = null;
    state.collapsePhase = 1;
    state.whiteHoleTurns = 0;
    state.lavaCycleCounter = 0;
    state.lavaDelayTurns = 0;

    if (isPaintTankMode() && PaintTank) {
      const pt = PaintTank.getSnapshot();
      eventMeterEl.classList.remove("hidden");
      const actTag = pt && pt.adventureMode ? pt.shortTitle + "  •  " : "";
      const rimTag = state.openingProtected
        ? "LID LOCKED (" + Math.max(0, 2 - (pt ? pt.flickCount : 0)) + " LEFT)"
        : "TIDE " + (pt ? pt.tidePct : 54) + "%";
      const mixTag = "MIX " + (pt ? pt.roundMixCharge : 0) + "/3";
      const bossTag = pt && pt.maxBossArmor > 0 ? "  •  ARMOR " + pt.bossArmor + "/" + pt.maxBossArmor : "";
      eventMeterEl.textContent = actTag + rimTag + "  •  " + mixTag + bossTag;
      return;
    }
    if (isTrainingMode() && Training) {
      const tr = Training.getSnapshot();
      eventMeterEl.classList.remove("hidden");
      if (tr) {
        const tm = tr.telemetry;
        const oppTag = tr.options && tr.options.cpuEnabled ? " • VS " + tr.cpuLevelLabel.toUpperCase() : "";
        const gTag = tr.options && tr.options.showSpinGuides ? " • GUIDES ON (G)" : " • GUIDES OFF (G)";
        eventMeterEl.textContent =
          tr.icon + " " + tr.label.toUpperCase() + oppTag +
          "  •  HITS: " + tr.hits + "/" + tr.attempts +
          "  •  PWR " + tm.powerPct + "%" +
          "  •  SPIN " + (tm.spin > 0 ? "+" : "") + tm.spin +
          "  •  CURVE " + tm.curvePx + "px" + gTag;
      }
      return;
    }
    if (isPiratesMode() && Pirates) {
      const pr = Pirates.getSnapshot();
      eventMeterEl.classList.remove("hidden");
      eventMeterEl.textContent =
        (pr ? pr.weatherLabel : "CARIBBEAN BREEZE") +
        "  •  " + (state.openingProtected ? "SAFE OPENING" : "HULL EDGE LIVE!") +
        (pr && pr.cannonTelegraph ? "  •  CANNON INCOMING!" : "");
      return;
    }
    if (isBlackHoleMode()) {
      const desk = Physics.DESK;
      state.blackHole = {
        x: desk.cx,
        y: desk.cy,
        horizon: 34,
        strength: 430,
        whiteHole: false
      };
      spawnWormholePair();
    } else if (isLavaMode()) {
      state.lavaDesk = Physics.makeDesk(
        Physics.DESK.x,
        Physics.DESK.y,
        Physics.DESK.width,
        Physics.DESK.height,
        Physics.DESK.cornerRadius
      );
    }

    // Batch 1 arena seeding (Ice, Hell, Football)
    const bDesk = Physics.DESK;
    state.batch1.iceCrystals = [];
    state.batch1.iceCracks = [];
    state.batch1.solarWind = null;
    state.batch1.soulEmbers = [];
    state.batch1.hellfireRing = { active: false, radius: 420 };
    state.batch1.footPads = [];
    state.batch1.footCorners = [];
    state.batch1.footStrike = [0, 0];

    if (getActiveEvent() === "frozen") {
      state.batch1.iceCrystals = [
        { x: bDesk.cx, y: bDesk.top + bDesk.height * 0.28, r: 24, hitFlash: 0 },
        { x: bDesk.cx, y: bDesk.bottom - bDesk.height * 0.28, r: 24, hitFlash: 0 }
      ];
      state.batch1.iceCracks = [
        { x: bDesk.left + bDesk.width * 0.34, y: bDesk.cy + 58, r: 34, stage: 0, cooldown: 0 },
        { x: bDesk.right - bDesk.width * 0.34, y: bDesk.cy - 58, r: 34, stage: 0, cooldown: 0 }
      ];
      state.batch1.solarWind = { angle: 0, label: "E", active: false };
    } else if (isFootballMode()) {
      state.batch1.footPads = [
        { x: bDesk.cx, y: bDesk.top + 54, w: 150, h: 28, dir: 1 },
        { x: bDesk.cx, y: bDesk.bottom - 54, w: 150, h: 28, dir: -1 }
      ];
      state.batch1.footCorners = [
        { x: bDesk.left + 22, y: bDesk.top + 22, r: 32 },
        { x: bDesk.right - 22, y: bDesk.top + 22, r: 32 },
        { x: bDesk.left + 22, y: bDesk.bottom - 22, r: 32 },
        { x: bDesk.right - 22, y: bDesk.bottom - 22, r: 32 }
      ];
    }

    // Batch 2 arena seeding (Black Hole, Lava, Titan)
    state.batch2.twinHole = null;
    state.batch2.slingshotCooldown = {};
    state.batch2.basaltPillars = [];
    state.batch2.magmaGeyser = null;
    state.batch2.titanCore = null;
    state.batch2.titanPhaseLabel = isTitanMode() ? "FORGE SLAM" : "";
    if (isLavaMode()) {
      state.batch2.basaltPillars = [
        { x: bDesk.left + bDesk.width * 0.30, y: bDesk.cy, r: 24, hitFlash: 0 },
        { x: bDesk.right - bDesk.width * 0.30, y: bDesk.cy, r: 24, hitFlash: 0 }
      ];
    }
  }

  function spawnClassicTable(desk) {
    const humans = settings.classicHumans;
    const total = getClassicTotalPens();
    const solo = total <= 1;
    const count = solo ? 2 : total;
    const pens = [];

    if (count === 2) {
      const spots = [
        { x: desk.left + desk.width * 0.2, y: desk.cy, ang: 0 },
        { x: desk.right - desk.width * 0.2, y: desk.cy, ang: Math.PI }
      ];
      for (let i = 0; i < 2; i++) {
        const pen = Physics.createPen(
          i,
          spots[i].x,
          spots[i].y + (Math.random() - 0.5) * 70,
          spots[i].ang + (Math.random() - 0.5) * 0.3,
          Renderer.PRACTICE_PALETTES[i]
        );
        if (solo && i === 1) pen.isTarget = true;
        else if (i >= humans) pen.isCpu = true;
        pens.push(pen);
      }
    } else {
      const rx = desk.width * 0.34;
      const ry = desk.height * 0.3;
      for (let i = 0; i < count; i++) {
        const ang = Math.PI + (i * Math.PI * 2) / count;
        const pen = Physics.createPen(
          i,
          desk.cx + Math.cos(ang) * rx,
          desk.cy + Math.sin(ang) * ry,
          Math.atan2(-Math.sin(ang), -Math.cos(ang)),
          Renderer.PRACTICE_PALETTES[i % Renderer.PRACTICE_PALETTES.length]
        );
        if (i >= humans) pen.isCpu = true;
        pens.push(pen);
      }
    }

    state.pens = pens;
  }

  function nextFootballPen(team) {
    const members = state.pens.map((p, i) => ({ p, i })).filter((entry) => entry.p.team === team).map((entry) => entry.i);
    if (members.length === 0) return 0;
    const ptr = state.footballPtr[team] % members.length;
    state.footballPtr[team] += 1;
    return members[ptr];
  }

  function applyPresentEffect(penIdx, present) {
    if (!present || present.opened || !Rooftop) return;
    present.opened = true;
    Rooftop.removePresent(present.id);
    const collector = state.pens[penIdx] || state.pens[0];
    const isCoal = present.type === "coal_tnt" || present.type === "wind_flip";
    Rooftop.recordGiftOpened(isCoal);

    if (present.type === "coal_tnt") {
      Audio.playCoalBoom();
      triggerRadialBlast(present.x, present.y, 290, 520, -1, "#fb923c", "TNT COAL BOOM!");
      particles.spawnCosmicBurst(present.x, present.y, "#fde047", 170);
      triggerShake(16);
      return;
    }

    Audio.playGiftPop(present.type !== "wind_flip");

    if (present.type === "rocket") {
      collector.meteorBoost = true;
      Physics.updatePenInertia(collector, 1.55);
      collector.vx *= 1.45;
      collector.vy *= 1.45;
      particles.spawnCosmicBurst(present.x, present.y, "#ef4444", 125);
      particles.spawnCallout(collector.x, collector.y - 32, "REINDEER ROCKET!", "#fde047");
    } else if (present.type === "giant") {
      collector.giantTurns = 2;
      Physics.setPenScale(collector, 1.65, 1.35, 1.7);
      particles.spawnCosmicBurst(present.x, present.y, "#f472b6", 130);
      particles.spawnCallout(collector.x, collector.y - 32, "CANDY GIANT!", "#fbcfe8");
    } else if (present.type === "shield") {
      collector.shieldActive = true;
      particles.spawnCosmicBurst(present.x, present.y, "#2dd4bf", 125);
      particles.spawnCallout(collector.x, collector.y - 32, "SNOWGLOBE SHIELD!", "#ccfbf1");
    } else if (present.type === "glue") {
      Rooftop.addGluePatch(present.x, present.y);
      particles.spawnCosmicBurst(present.x, present.y, "#f472b6", 110);
      particles.spawnCallout(present.x, present.y - 28, "PEPPERMINT GLUE!", "#fce7f3");
    } else if (present.type === "frost") {
      particles.spawnCosmicBurst(present.x, present.y, "#38bdf8", 135);
      for (let i = 0; i < state.pens.length; i++) {
        if (i !== penIdx && !state.pens[i].fellOff) {
          state.pens[i].frozenTurns = 1;
          particles.spawnCosmicBurst(state.pens[i].x, state.pens[i].y, "#bae6fd", 90);
        }
      }
      particles.spawnCallout(present.x, present.y - 30, "FROST NOVA!", "#e0f2fe");
    } else if (present.type === "wind_flip") {
      const w = Rooftop.rotateWind(true);
      Audio.playWindGust();
      particles.spawnCosmicBurst(present.x, present.y, "#a78bfa", 135);
      particles.spawnCallout(present.x, present.y - 30, "GALE FLIP! " + w.levelLabel + " " + w.dirLabel, "#ddd6fe");
      updateRooftopHud();
    } else if (present.type === "star") {
      collector.shieldActive = true;
      collector.meteorBoost = true;
      Audio.playMidnightBell();
      triggerRadialBlast(present.x, present.y, 330, 500, penIdx, "#fde047", "NORTH STAR SURGE!");
    }
  }

  function checkRooftopChimneys() {
    if (!isRooftopMode() || !Rooftop) return;
    const snap = Rooftop.getSnapshot();
    if (!snap || !snap.chimneys || snap.chimneys.length !== 2) return;

    for (let i = 0; i < state.pens.length; i++) {
      const pen = state.pens[i];
      if (pen.fellOff || pen.warpCooldown > 0) continue;
      for (let c = 0; c < 2; c++) {
        const src = snap.chimneys[c];
        if (Math.hypot(pen.x - src.x, pen.y - src.y) < src.radius) {
          if (snap.chimneyMode === "furnace" && !state.openingProtected) {
            if (pen.shieldActive) {
              pen.shieldActive = false;
              const ang = Math.atan2(pen.y - src.y, pen.x - src.x) || 0;
              pen.x = src.x + Math.cos(ang) * (src.radius + 26);
              pen.y = src.y + Math.sin(ang) * (src.radius + 26);
              pen.vx = Math.cos(ang) * 440;
              pen.vy = Math.sin(ang) * 440;
              pen.warpCooldown = 0.6;
              Audio.playShieldSave();
              particles.spawnCosmicBurst(pen.x, pen.y, "#2dd4bf", 140);
              particles.spawnCallout(pen.x, pen.y - 30, "SNOWGLOBE SAVE!", "#ccfbf1");
              triggerShake(10);
            } else {
              pen.fellOff = true;
              pen.voidFell = true;
              pen.voidCenter = { x: src.x, y: src.y };
              pen.fallTime = 0;
              Audio.playCoalBoom();
              particles.spawnCosmicBurst(src.x, src.y, "#fb923c", 160);
              particles.spawnCallout(src.x, src.y - 32, "FURNACE KO!", "#fde047");
              triggerShake(13);
              triggerSlowMo(src.x, src.y);
            }
          } else {
            const dst = snap.chimneys[1 - c];
            const spd = Math.max(420, Math.hypot(pen.vx, pen.vy) * 1.6);
            const ang = Math.atan2(pen.vy, pen.vx);
            pen.x = dst.x + Math.cos(ang) * (dst.radius + 14);
            pen.y = dst.y + Math.sin(ang) * (dst.radius + 14);
            pen.vx = Math.cos(ang) * spd;
            pen.vy = Math.sin(ang) * spd;
            pen.warpCooldown = 0.65;
            Audio.playChimneyWarp();
            particles.spawnCosmicBurst(src.x, src.y, "#94a3b8", 90);
            particles.spawnCosmicBurst(dst.x, dst.y, "#67e8f9", 120);
            particles.spawnCallout(dst.x, dst.y - 34, "HO-HO-WHOA!", "#fef08a");
            triggerShake(9);
            const res = Rooftop.onChimneyWarp();
            if (res.mode === "warning") {
              particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.28, "CHIMNEY HEATING!", "#fdba74");
            } else if (res.mode === "furnace") {
              Audio.playCoalBoom();
              particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.28, "FURNACE SUDDEN DEATH!", "#fca5a5");
            }
            updateRooftopHud();
          }
          break;
        }
      }
    }
  }

  function spawnRoundPens() {
    const desk = getActiveDesk();

    if (isFootballMode()) {
      const format = settings.footballFormat;
      const blueSlots = [0];
      const redSlots = [1];
      if (format === "2v1") blueSlots.push(2);
      if (format === "2v2") redSlots.push(3);
      const pens = [];
      const makeTeam = (team, slotIndexes) => {
        for (let j = 0; j < slotIndexes.length; j++) {
          const slot = slotIndexes[j];
          const y = slotIndexes.length > 1 ? desk.cy + (j === 0 ? -110 : 110) : desk.cy;
          const x = team === 0 ? desk.left + 170 : desk.right - 170;
          const angle = team === 0 ? 0 : Math.PI;
          const palette = team === 0
            ? (slot === 0 ? Renderer.PEN_PALETTES.p1 : Renderer.COOP_PALETTES[2])
            : (slot === 1 ? Renderer.PEN_PALETTES.p2 : Renderer.PRACTICE_PALETTES[3]);
          const pen = Physics.createPen(pens.length, x, y, angle, palette);
          pen.team = team;
          pen.isCpu = settings.footballSlots[slot] === "cpu";
          pens.push(pen);
        }
      };
      makeTeam(0, blueSlots);
      makeTeam(1, redSlots);
      state.pens = pens;
      return;
    }

    if (isHellMode()) {
      const pens = [];
      pens.push(Physics.createPen(0, desk.left + 150, desk.cy, 0, Renderer.PEN_PALETTES.p1));
      const cpuSpots = [
        { x: desk.right - 150, y: desk.cy - 165, ang: Math.PI + 0.25 },
        { x: desk.right - 235, y: desk.cy - 85, ang: Math.PI + 0.1 },
        { x: desk.right - 135, y: desk.cy, ang: Math.PI },
        { x: desk.right - 235, y: desk.cy + 85, ang: Math.PI - 0.1 },
        { x: desk.right - 150, y: desk.cy + 165, ang: Math.PI - 0.25 }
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

    if (isTitanMode()) {
      const pens = [];
      const humanCount = getTitanBossIndex();
      const ySpread = humanCount === 3 ? 135 : humanCount === 2 ? 105 : 0;
      for (let i = 0; i < humanCount; i++) {
        const yOff = humanCount === 1 ? 0 : -ySpread + (i * 2 * ySpread) / (humanCount - 1);
        const ang = humanCount === 1 ? 0 : -yOff * 0.0018;
        pens.push(
          Physics.createPen(
            i,
            desk.left + 165,
            desk.cy + yOff,
            ang,
            Renderer.COOP_PALETTES[i]
          )
        );
      }

      const boss = Physics.createPen(
        pens.length,
        desk.right - 220,
        desk.cy,
        Math.PI,
        Renderer.TITAN_PALETTE
      );
      boss.isBoss = true;
      Physics.setPenScale(boss, 2.0, 1.6, 2.65);
      pens.push(boss);
      state.pens = pens;
      return;
    }

    if (isTrainingMode() && Training) {
      const sp = Training.getSpawnConfig(desk);
      const p1 = Physics.createPen(0, sp.player.x, sp.player.y, sp.player.angle, Renderer.PEN_PALETTES.p1);
      p1.isCpu = false;
      const pens = [p1];
      if (sp.cpu) {
        const cpuPen = Physics.createPen(1, sp.cpu.x, sp.cpu.y, sp.cpu.angle, Renderer.PEN_PALETTES.p2);
        cpuPen.isCpu = true;
        pens.push(cpuPen);
      } else {
        for (let i = 0; i < sp.dummies.length; i++) {
          const dm = sp.dummies[i];
          const dummy = Physics.createPen(i + 1, dm.x, dm.y, dm.angle, Renderer.PRACTICE_PALETTES[(i + 1) % Renderer.PRACTICE_PALETTES.length]);
          dummy.isTarget = true;
          pens.push(dummy);
        }
      }
      state.pens = pens;
      return;
    }

    if (isClassicMode()) {
      spawnClassicTable(desk);
      return;
    }

    if (isPaintTankMode() && PaintTank) {
      const sY = PaintTank.getSurfaceY(desk);
      const act = PaintTank.getAct();
      const rivalPal = isPaintTankAdventure() && act && act.rivalPalette
        ? act.rivalPalette
        : Renderer.PEN_PALETTES.p2;
      const p1 = Physics.createPen(0, desk.left + 195, sY + 2, 0, Renderer.PEN_PALETTES.p1);
      const p2 = Physics.createPen(1, desk.right - 195, sY - 2, Math.PI, rivalPal);
      p1.isCpu = false;
      p2.isCpu = getActiveMode() === "cpu";
      if (isPaintTankAdventure() && act && act.bossArmor > 0) {
        p2.isBoss = true;
        Physics.setPenScale(p2, 1.32, 1.18, 1.65);
      }
      state.pens = [p1, p2];
      return;
    }

    if (isRooftopMode() && Rooftop) {
      const r = Rooftop.getSnapshot();
      const rivalKey = r && r.adventureMode ? r.rivalKind : "snowman";
      const p1 = Physics.createPen(0, desk.left + 150, desk.cy + (Math.random() - 0.5) * 60, 0, Renderer.PEN_PALETTES.p1);
      const p2 = Physics.createPen(1, desk.right - 150, desk.cy + (Math.random() - 0.5) * 60, Math.PI, Renderer.ROOFTOP_PALETTES[rivalKey] || Renderer.PEN_PALETTES.p2);
      if (r && r.maxBossArmor > 0) {
        p2.isBoss = true;
        Physics.setPenScale(p2, 1.45, 1.25, 1.85);
      }
      state.pens = [p1, p2];
      return;
    }

    // Standard 2-pen setup (Arena, Frozen, Black Hole, Lava)
    const jitterY1 = (Math.random() - 0.5) * 90;
    const jitterY2 = (Math.random() - 0.5) * 90;
    const offsetSide = isBlackHoleMode() ? 135 : 165;

    const p1 = Physics.createPen(
      0,
      desk.left + offsetSide,
      desk.cy + jitterY1,
      (Math.random() - 0.5) * 0.45,
      Renderer.PEN_PALETTES.p1
    );
    const p2 = Physics.createPen(
      1,
      desk.right - offsetSide,
      desk.cy + jitterY2,
      Math.PI + (Math.random() - 0.5) * 0.45,
      Renderer.PEN_PALETTES.p2
    );

    state.pens = [p1, p2];
  }

  function resetAimInputs() {
    state.mouseDrag.active = false;
    state.mouseDrag.power = 0;
    activePointerId = null;
    setCancelAimVisible(false);
    state.kbd.active = false;
    state.kbd.charging = false;
    state.kbd.power = 0;
    state.kbd.chargeDir = 1;
    state.spinLevel = 0;
    state.titanSelectedPower = null;

    if (state.pens.length >= 2) {
      const me = state.pens[state.activeIdx];
      if (isFootballMode() && state.ball) {
        state.kbd.angle = Math.atan2(state.ball.y - me.y, state.ball.x - me.x);
      }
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
      if (isFootballMode() && state.ball) {
        state.kbd.angle = Math.atan2(state.ball.y - me.y, state.ball.x - me.x);
      }
    }

    state.cpuState.timer = 0;
    state.cpuState.planned = null;
    state.cpuState.aimProgress = 0;
    state.turnTimeLeft = getActiveTurnSeconds();
    state.lastTickMark = null;
  }

  function startRound() {
    particles.clear();
    setupEventArena();
    spawnRoundPens();
    state.orbs = [];

    state.turnPhase = "aim";
    state.roundTurns = 0;
    state.ringOutTimes = {};
    state.openingProtected = isFootballMode() || isTrainingMode() ? false : (isClassicMode() ? !!settings.classicOpening : true);
    state.lastFlickSpin = 0;
    state.lastFlickOwner = -1;
    state.cpuQueue = [];
    state.skipNextCpuWave = false;
    state.bossQuakeArmed = false;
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

    if (isFootballMode()) {
      state.footballPtr = [0, 0];
      state.ballTouched = false;
      state.ballIdleTurns = 0;
      state.activeIdx = nextFootballPen(state.footballKickoff);
    } else if (isHeistMode() && Heist) {
      Heist.resetRound();
      state.activeIdx = 0;
    } else if (isRooftopMode() && Rooftop) {
      Rooftop.setupAct(getActiveDesk(), state.roundNum > 1 || !!state.rooftopKeepStats);
      state.rooftopKeepStats = false;
      state.activeIdx = 0;
      Rooftop.startSleighFlyby(1, null);
      Audio.playSleighBells();
    } else if (isPaintTankMode() && PaintTank) {
      PaintTank.reset(getActiveDesk(), state.roundNum > 1);
      state.activeIdx = isPaintTankAdventure() ? 0 : state.startingIdx;
    } else if (isPiratesMode() && Pirates) {
      Pirates.reset(getActiveDesk());
      state.activeIdx = state.startingIdx;
    } else if (isTrainingMode() && Training) {
      Training.reset(settings.trainingOptions || settings.trainingDrill || "spin", getActiveDesk());
      state.activeIdx = 0;
      const hg = document.getElementById("btn-hud-guides");
      if (hg) {
        hg.classList.remove("hidden");
        const dot = hg.querySelector(".state-dot");
        const snap = Training.getSnapshot();
        if (dot && snap) dot.classList.toggle("on", !!snap.options.showSpinGuides);
      }
    } else {
      state.activeIdx = isHellMode() || isTitanMode() ? 0 : state.startingIdx;
    }
    if (Audio && Audio.setPirateBgm) Audio.setPirateBgm(isPiratesMode());
    resetAimInputs();
    updateHud();
  }

  function startNewMatch() {
    Audio.unlock();
    if (isClassicMode()) {
      state.scores = new Array(Math.max(1, getClassicTotalPens())).fill(0);
    } else {
      state.scores = [0, 0];
    }
    state.roundNum = 1;
    state.footballKickoff = 0;
    state.arenaSpinKo = false;
    state.rooftopRetryAct = false;
    state.rooftopKeepStats = false;
    if (isHeistMode() && Heist) Heist.resetMatch();
    if (isRooftopMode() && Rooftop) {
      const startAct = typeof state.rooftopStartAct === "number" ? state.rooftopStartAct : 0;
      state.rooftopStartAct = null;
      Rooftop.resetMatch(isRooftopAdventure(), startAct);
      if (startAct > 0) state.rooftopKeepStats = true;
    }
    if (isPaintTankMode() && PaintTank) {
      PaintTank.resetMatch(isPaintTankAdventure(), 0);
    }
    state.startingIdx = 0;
    state.bossArmor = 3;
    state.titanCharges = TITAN_POWER_CHARGES[getActiveDifficulty()] || 4;
    state.titanSelectedPower = null;
    state.powerMode.heavy = false;
    state.powerMode.boost = false;
    state.stats = {
      strongestHit: 0,
      turns: 0,
      replays: 0,
      orbsGrabbed: 0,
      multiKOs: 0,
      playerHeavy: false
    };
    state.screen = "playing";

    menuOverlay.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    gameoverOverlay.classList.add("hidden");
    gameoverCard.classList.remove("hell-victory");
    hudEl.classList.remove("hidden");
    controlBarEl.classList.remove("hidden");

    controlBarEl.textContent = isTouchDevice
      ? isHellMode()
        ? "Pull back to Flick • Tap −/+ Spin • Heavy / Boost buttons below"
        : isTitanMode()
        ? "Pull back to Flick • Tap −/+ Spin • Squad Power buttons below"
        : isRooftopMode()
        ? "Pull back to Flick • Ride the Blizzard Wind • Chimney Warps → KO"
        : isPaintTankMode()
        ? "Side-View Paint Tank • Launch Over OPEN TOP to KO!"
        : "Pull back from your pen to Flick • Tap −/+ for Spin"
      : isHellMode()
      ? "Drag or Arrows+Space to Flick • [1] Heavy • [2] Boost • Q/E or Scroll for Spin • R Restart • F11 Fullscreen"
      : isTitanMode()
      ? "Drag or Arrows+Space to Flick • Keys [1-5] Squad Powers • Q/E or Scroll for Spin • R Restart • F11 Fullscreen"
      : isRooftopMode()
      ? "Drag or Arrows+Space to Flick • Ride the Blizzard Wind! • Slam Gifts to Pop • Chimney Warps → Furnace KO • R Restart"
      : isPaintTankMode()
      ? "Side-View Paint Tank • Collide to Blend Paint Ribbons • Walls Bounce — Launch Over OPEN TOP to KO! • R Restart"
      : "Drag back from your pen (or Arrows + hold Space) • Q/E or Scroll for Spin • Right-Click to cancel • R Restart • F11 Fullscreen";

    startRound();
    showFirstHintIfNeeded();
  }

  function returnToMenu() {
    if (isTrainingMode()) settings.section = "classic";
    const hg = document.getElementById("btn-hud-guides");
    if (hg) hg.classList.add("hidden");
    if (Audio && Audio.setPirateBgm) Audio.setPirateBgm(false);
    state.screen = "menu";
    hudEl.classList.add("hidden");
    aimHudEl.classList.add("hidden");
    setCancelAimVisible(false);
    activePointerId = null;
    state.mouseDrag.active = false;
    state.mouseDrag.power = 0;
    powerModeHudEl.classList.add("hidden");
    titanPowersHudEl.classList.add("hidden");
    if (heistHudEl) heistHudEl.classList.add("hidden");
    if (rooftopHudEl) rooftopHudEl.classList.add("hidden");
    controlBarEl.classList.add("hidden");
    pauseOverlay.classList.add("hidden");
    gameoverOverlay.classList.add("hidden");
    gameoverCard.classList.remove("hell-victory");
    dismissFirstHint();
    menuOverlay.classList.remove("hidden");

    state.orbs = [];
    state.openingProtected = false;
    state.timeScale = 1;
    state.slowMoTimer = 0;
    state.camera.zoom = 1;
    state.camera.targetZoom = 1;
    state.camera.shakeMag = 0;
    particles.clear();
    setupEventArena();
    spawnRoundPens();
    resetAimInputs();
    if (isArenaMode()) renderArenaHub();
  }

  function togglePause() {
    if (state.screen === "playing") {
      state.screen = "paused";
      state.mouseDrag.active = false;
      state.mouseDrag.power = 0;
      activePointerId = null;
      setCancelAimVisible(false);
      state.kbd.charging = false;
      pauseOverlay.classList.remove("hidden");
    } else if (state.screen === "paused") {
      state.screen = "playing";
      pauseOverlay.classList.add("hidden");
    }
  }

  function finishMatch(winnerIdx) {
    state.screen = "gameover";
    state.mouseDrag.active = false;
    state.mouseDrag.power = 0;
    activePointerId = null;
    setCancelAimVisible(false);
    aimHudEl.classList.add("hidden");
    powerModeHudEl.classList.add("hidden");
    titanPowersHudEl.classList.add("hidden");
    if (heistHudEl) heistHudEl.classList.add("hidden");
    if (rooftopHudEl) rooftopHudEl.classList.add("hidden");
    controlBarEl.classList.add("hidden");
    dismissFirstHint();
    arenaResultBannerEl.classList.add("hidden");
    arenaResultBannerEl.classList.remove("win", "loss");

    const rematchBtnGlobal = document.getElementById("btn-rematch");
    if (rematchBtnGlobal) rematchBtnGlobal.textContent = "Rematch (R)";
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
    } else if (isTitanMode()) {
      if (winnerIdx === 0) {
        gameoverCard.classList.add("hell-victory");
        winnerBadgeEl.textContent = "★ TITAN SLAYER ★";
        winnerTitleEl.textContent = "TITAN DEFEATED!";
        winnerTitleEl.style.color = "#b45309";
        finalScoreEl.textContent = "All 3 Armor Plates Shattered!";
      } else {
        gameoverCard.classList.remove("hell-victory");
        winnerBadgeEl.textContent = "TITAN BOSS FIGHT";
        winnerTitleEl.textContent = "Crushed by the Titan";
        winnerTitleEl.style.color = "#b91c1c";
        finalScoreEl.textContent = "Titan Armor Remaining: " + state.bossArmor + "/3";
      }
      stat1Label.textContent = "Strongest Hit";
      stat2Label.textContent = "Orbs Grabbed";
      stat3Label.textContent = "Total Turns";
      statHitEl.textContent = state.stats.strongestHit + "%";
      statTurnsEl.textContent = String(state.stats.orbsGrabbed);
      statReplaysEl.textContent = String(state.stats.turns);
    } else if (isHeistMode() && Heist) {
      const h = Heist.getSnapshot();
      gameoverCard.classList.remove("hell-victory");
      winnerBadgeEl.textContent = "LAST BENCH HEIST • STAGE " + h.stageId;
      if (winnerIdx === 0) {
        winnerTitleEl.textContent = h.outcomeReason === "cpu_strikes" ? "Rival Caught 3x! Cleared!" : "Stage Cleared!";
        winnerTitleEl.style.color = "#047857";
        finalScoreEl.textContent = "Strikes: You " + h.strikes[0] + "/3 • CPU " + h.strikes[1] + "/3";
      } else {
        winnerTitleEl.textContent = h.outcomeReason === "player_strikes" ? "Pen in the Drawer!" : "Bench Rival Wins!";
        winnerTitleEl.style.color = "#b91c1c";
        finalScoreEl.textContent = "Caught " + h.timesCaughtPlayer + "x • Strikes " + h.strikes[0] + "/3";
      }
      stat1Label.textContent = "Peak Noise";
      stat2Label.textContent = "You Caught";
      stat3Label.textContent = "Total Turns";
      statHitEl.textContent = h.maxNoiseReached + "/100";
      statTurnsEl.textContent = String(h.timesCaughtPlayer);
      statReplaysEl.textContent = String(state.stats.turns);
      Audio.playMatchWin();
    } else if (isRooftopMode() && Rooftop) {
      const r = Rooftop.getSnapshot();
      const rematchBtn = document.getElementById("btn-rematch");
      if (winnerIdx === 0 && r && r.adventureMode) {
        gameoverCard.classList.add("hell-victory");
        winnerBadgeEl.textContent = "★ CHRISTMAS SAVED ★";
        winnerTitleEl.textContent = "ROOFTOP CONQUERED!";
        winnerTitleEl.style.color = "#b45309";
        finalScoreEl.textContent = "All 3 Acts Cleared • Midnight Saved!";
        if (rematchBtn) rematchBtn.textContent = "Play Again (R)";
        state.rooftopRetryAct = false;
      } else if (r && r.adventureMode) {
        gameoverCard.classList.remove("hell-victory");
        winnerBadgeEl.textContent = r.actTitle.toUpperCase();
        winnerTitleEl.textContent = "Knocked Off the Roof!";
        winnerTitleEl.style.color = "#b91c1c";
        finalScoreEl.textContent = "Fallen to " + r.rivalName;
        if (rematchBtn) rematchBtn.textContent = "Retry " + r.actShort + " (R)";
        state.rooftopRetryAct = true;
      } else {
        gameoverCard.classList.remove("hell-victory");
        winnerBadgeEl.textContent = "SANTA'S ROOFTOP DUEL";
        const label = winnerIdx === 0 ? "Player 1" : getActiveMode() === "cpu" ? "Snowman CPU" : "Player 2";
        winnerTitleEl.textContent = label + " Wins!";
        winnerTitleEl.style.color = winnerIdx === 0 ? "#1d4ed8" : "#b91c1c";
        finalScoreEl.textContent = (state.scores[0] || 0) + " – " + (state.scores[1] || 0);
        if (rematchBtn) rematchBtn.textContent = "Rematch (R)";
      }
      stat1Label.textContent = "Gifts Opened";
      stat2Label.textContent = "Coal Blasts";
      stat3Label.textContent = "Chimney Warps";
      statHitEl.textContent = String(r ? r.giftsOpened : 0);
      statTurnsEl.textContent = String(r ? r.coalBlasts : 0);
      statReplaysEl.textContent = String(r ? r.chimneyUses : 0);
      if (winnerIdx === 0) Audio.playHolidayVictory();
    } else if (isPaintTankMode() && PaintTank) {
      const pt = PaintTank.getSnapshot();
      const adv = isPaintTankAdventure();
      if (adv && winnerIdx === 0) {
        gameoverCard.classList.add("hell-victory");
        winnerBadgeEl.textContent = "★ ESCAPE THE TANK • CLEARED ★";
        winnerTitleEl.textContent = "MASTERPIECE VICTORY!";
        winnerTitleEl.style.color = "#0284c7";
        finalScoreEl.textContent = "All 3 Paint Tank Acts Cleared!";
      } else if (adv) {
        gameoverCard.classList.remove("hell-victory");
        winnerBadgeEl.textContent = "PAINT TANK ADVENTURE • " + (pt ? pt.shortTitle : "ACT I");
        winnerTitleEl.textContent = "Splashed Out!";
        winnerTitleEl.style.color = "#b91c1c";
        finalScoreEl.textContent = "Defeated by " + (pt ? pt.rivalName : "Rival");
      } else {
        gameoverCard.classList.remove("hell-victory");
        winnerBadgeEl.textContent = "PAINT TANK DUEL";
        const label = winnerIdx === 0 ? "Player 1" : "Player 2";
        winnerTitleEl.textContent = label + " Wins!";
        winnerTitleEl.style.color = winnerIdx === 0 ? "#0284c7" : "#db2777";
        finalScoreEl.textContent = (state.scores[0] || 0) + " – " + (state.scores[1] || 0);
      }
      stat1Label.textContent = "Paint Mixes";
      stat2Label.textContent = "Capsules";
      stat3Label.textContent = "Peak Jump";
      statHitEl.textContent = String(pt ? pt.totalMixes : 0);
      statTurnsEl.textContent = String(pt ? pt.totalCapsules : 0);
      statReplaysEl.textContent = (pt ? pt.totalPeakHeight : 0) + "px";
      Audio.playMatchWin();
    } else if (isFootballMode()) {
      gameoverCard.classList.remove("hell-victory");
      winnerBadgeEl.textContent = "PEN FOOTBALL";
      winnerTitleEl.textContent = winnerIdx === 0 ? "Blue Team Wins!" : "Red Team Wins!";
      winnerTitleEl.style.color = winnerIdx === 0 ? "#1d4ed8" : "#b91c1c";
      finalScoreEl.textContent = state.scores[0] + " - " + state.scores[1];
      stat1Label.textContent = "Strongest Hit";
      stat2Label.textContent = "Orbs Grabbed";
      stat3Label.textContent = "Total Turns";
      statHitEl.textContent = state.stats.strongestHit + "%";
      statTurnsEl.textContent = String(state.stats.orbsGrabbed);
      statReplaysEl.textContent = String(state.stats.turns);
    } else {
      gameoverCard.classList.remove("hell-victory");
      const facedTier = isArenaMode() ? getArenaTier() : null;
      const arenaResult = isArenaMode() ? settleArena(winnerIdx === 0) : null;
      if (arenaResult) {
        winnerBadgeEl.textContent = winnerIdx === 0 ? "ARENA WIN" : "ARENA LOSS";
        winnerTitleEl.textContent = winnerIdx === 0 ? "You Win the Arena!" : facedTier.cpuName + " Wins";
        winnerTitleEl.style.color = winnerIdx === 0 ? "#047857" : "#b91c1c";
        showArenaResult(arenaResult, winnerIdx === 0);
      } else {
        winnerBadgeEl.textContent = "MATCH WINNER";
        const label = fighterLabel(winnerIdx);
        winnerTitleEl.textContent = label === "You" ? "You Win!" : label + " Wins!";
        const pen = state.pens[winnerIdx];
        winnerTitleEl.style.color = pen && pen.palette ? pen.palette.body : "#1d4ed8";
      }
      if (state.scores.length > 2) {
        const bits = [];
        for (let i = 0; i < state.scores.length; i++) bits.push(fighterLabel(i) + " " + state.scores[i]);
        finalScoreEl.textContent = bits.join("  ·  ");
      } else {
        finalScoreEl.textContent = (state.scores[0] || 0) + " – " + (state.scores[1] || 0);
      }
      stat1Label.textContent = "Strongest Hit";
      stat2Label.textContent = "Total Turns";
      stat3Label.textContent = "Replays";
      statHitEl.textContent = state.stats.strongestHit + "%";
      statTurnsEl.textContent = String(state.stats.turns);
      statReplaysEl.textContent = String(state.stats.replays);
      if (!isArenaMode() || winnerIdx === 0) Audio.playMatchWin();
    }

    gameoverOverlay.classList.remove("hidden");
  }

  // ---------------- INPUT & FLICK EXECUTION ----------------

  function isHumanTurn() {
    if (state.screen !== "playing" || state.turnPhase !== "aim") return false;
    if (isFootballMode()) {
      const pen = state.pens[state.activeIdx];
      return !!(pen && !pen.isCpu);
    }
    if (isHellMode()) return state.activeIdx === 0;
    if (isTitanMode()) return state.activeIdx < getTitanBossIndex();
    if (isClassicMode()) {
      const pen = state.pens[state.activeIdx];
      return !!(pen && !pen.isCpu && !pen.isTarget);
    }
    if (getActiveMode() === "cpu" && state.activeIdx > 0) return false;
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

  function selectTitanPower(powerKey) {
    if (!isTitanMode() || !isHumanTurn() || state.titanCharges <= 0) return;
    state.titanSelectedPower = state.titanSelectedPower === powerKey ? null : powerKey;
    Audio.playUiClick();
    syncTitanPowerButtons();
  }

  function getActiveTurnSeconds() {
    if (isArenaMode()) return 8;
    return settings.turnSeconds;
  }

  function isTurnTimed() {
    if (isTrainingMode()) return false;
    if (getActiveTurnSeconds() <= 0) return false;
    if (state.screen !== "playing" || state.turnPhase !== "aim") return false;
    if (!isHumanTurn()) return false;
    if (isHeistMode() && Heist && Heist.isWatching()) return false;
    return state.pens.length >= 2;
  }

  function expireTurn() {
    const pen = state.pens[state.activeIdx];
    if (!pen || pen.fellOff) return;

    // Cancel any active drag/charge so a late release cannot flick
    state.mouseDrag.active = false;
    state.mouseDrag.power = 0;
    activePointerId = null;
    setCancelAimVisible(false);
    state.kbd.active = false;
    state.kbd.charging = false;
    state.kbd.power = 0;

    if (pen.frozenTurns > 0) {
      pen.frozenTurns = Math.max(0, pen.frozenTurns - 1);
    }

    Audio.playTimeUp();
    particles.spawnCallout(pen.x, pen.y - 42, "TIME'S UP!", "#fca5a5");

    state.stats.turns += 1;
    state.roundTurns += 1;
    state.lastFlickSpin = 0;
    state.lastFlickOwner = state.activeIdx;
    state.turnTimeLeft = 0;
    state.lastTickMark = null;
    state.turnPhase = "simulating";
    updateHud();
  }

  function executeFlick(angle, power, spinLevel) {
    const pen = state.pens[state.activeIdx];
    if (!pen || pen.fellOff) return;

    dismissFirstHint();

    if (isHellMode() && state.activeIdx === 0) {
      pen.heavyActive = state.powerMode.heavy;
      pen.boostActive = state.powerMode.boost;
      pen.boostBlasted = false;
      const giant = pen.giantTurns > 0;
      const massMult = pen.heavyActive ? 2.6 : giant ? 1.6 : 1;
      Physics.setPenScale(pen, giant ? 1.75 : 1, giant ? 1.35 : 1, massMult);
    } else if (isTitanMode() && state.activeIdx < getTitanBossIndex()) {
      const chosen = state.titanCharges > 0 ? state.titanSelectedPower : null;
      if (chosen) {
        state.titanCharges -= 1;
        state.titanSelectedPower = null;
        if (chosen === "heavy") {
          pen.heavyActive = true;
          Physics.setPenScale(pen, 1, 1, 3.0);
          particles.spawnCallout(pen.x, pen.y - 34, "HEAVY TITAN!", "#fde047");
        } else if (chosen === "long") {
          pen.giantTurns = 1;
          Physics.setPenScale(pen, 1.75, 1.35, 1.6);
          particles.spawnCallout(pen.x, pen.y - 34, "LONG SWEEP!", "#93c5fd");
        } else if (chosen === "boost") {
          pen.boostActive = true;
          pen.boostBlasted = false;
          particles.spawnCallout(pen.x, pen.y - 34, "HYPER BOOST!", "#fda4af");
        } else if (chosen === "breaker") {
          pen.breakerActive = true;
          particles.spawnCallout(pen.x, pen.y - 34, "ARMOR PIERCER!", "#fde047");
        } else if (chosen === "shield") {
          pen.shieldActive = true;
          particles.spawnCallout(pen.x, pen.y - 34, "STASIS SHIELD!", "#a7f3d0");
        }
      }
    }

    const wasFrozen = pen.frozenTurns > 0;
    Physics.applyFlick(pen, angle, power, spinLevel);
    if (isTrainingMode() && Training) {
      Training.onShotLaunched(pen, power, spinLevel, angle);
    }
    if (isHeistMode() && Heist) {
      Heist.onFlick(state.activeIdx, power);
    }
    if (wasFrozen) {
      pen.frozenTurns = Math.max(0, pen.frozenTurns - 1);
      particles.spawnCallout(pen.x, pen.y - 34, "FROSTED FLICK!", "#bae6fd");
    }
    Audio.playFlick(power);
    haptic(Math.round(12 + power * 24));

    state.stats.turns += 1;
    state.roundTurns += 1;
    state.lastFlickSpin = spinLevel;
    state.lastFlickOwner = state.activeIdx;
    state.turnPhase = "simulating";
    state.mouseDrag.active = false;
    activePointerId = null;
    setCancelAimVisible(false);
    state.kbd.active = false;
    state.kbd.charging = false;
    state.kbd.power = 0;

    if (pen.heavyActive && pen.boostActive) {
      particles.spawnCallout(pen.x, pen.y - 38, "HEAVY + BOOST!", "#fde047");
    } else if (Math.abs(spinLevel) >= 4) {
      particles.spawnCallout(pen.x, pen.y - 34, "SPIN FLICK!", "#fde68a");
    }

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
      haptic(8);
      updateHud();
    }
  }

  function cancelActiveAim() {
    state.mouseDrag.active = false;
    state.mouseDrag.power = 0;
    activePointerId = null;
    setCancelAimVisible(false);
    state.kbd.charging = false;
    state.kbd.power = 0;
    updateHud();
  }

  canvas.addEventListener("pointerdown", (ev) => {
    Audio.unlock();
    if (!isHumanTurn()) return;

    if (ev.pointerType === "mouse" && ev.button === 2) {
      cancelActiveAim();
      return;
    }

    if (ev.pointerType === "mouse" && ev.button !== 0) return;

    // Ignore secondary touches while already dragging with another finger
    if (activePointerId !== null && activePointerId !== ev.pointerId) return;

    const pt = canvasCoordsFromEvent(ev);
    const pen = state.pens[state.activeIdx];
    const dist = Math.hypot(pt.x - pen.x, pt.y - pen.y);
    const hitRadius = ev.pointerType === "touch" || ev.pointerType === "pen" ? 225 : 165;

    if (dist <= hitRadius) {
      ev.preventDefault();
      dismissFirstHint();
      activePointerId = ev.pointerId;
      if (canvas.setPointerCapture) {
        try { canvas.setPointerCapture(ev.pointerId); } catch (_) {}
      }
      state.kbd.active = false;
      state.kbd.charging = false;
      state.mouseDrag.active = true;
      state.mouseDrag.x = pt.x;
      state.mouseDrag.y = pt.y;
      setCancelAimVisible(ev.pointerType === "touch" || ev.pointerType === "pen");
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
    updateHud();
  }

  function finishPointerDrag(ev, cancelled) {
    if (!state.mouseDrag.active) return;
    if (activePointerId !== null && ev.pointerId !== activePointerId) return;

    const power = state.mouseDrag.power;
    const angle = state.mouseDrag.angle;
    state.mouseDrag.active = false;
    state.mouseDrag.power = 0;
    activePointerId = null;
    setCancelAimVisible(false);

    if (!cancelled && power >= 0.06) {
      executeFlick(angle, power, state.spinLevel);
    } else {
      updateHud();
    }
  }

  global.addEventListener("pointermove", (ev) => {
    if (!state.mouseDrag.active) return;
    if (activePointerId !== null && ev.pointerId !== activePointerId) return;
    if (ev.pointerType === "touch") ev.preventDefault();
    updateMouseDrag(canvasCoordsFromEvent(ev));
  }, { passive: false });

  global.addEventListener("pointerup", (ev) => {
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    finishPointerDrag(ev, false);
  });

  global.addEventListener("pointercancel", (ev) => {
    finishPointerDrag(ev, true);
  });

  canvas.addEventListener("lostpointercapture", (ev) => {
    finishPointerDrag(ev, true);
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
      const tsO = document.getElementById("training-setup-overlay");
      if (tsO && !tsO.classList.contains("hidden")) {
        tsO.classList.add("hidden");
        return;
      }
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
      if (state.screen === "gameover" && isRooftopMode() && Rooftop && state.rooftopRetryAct) {
        const snap = Rooftop.getSnapshot();
        state.rooftopStartAct = snap ? Math.max(0, snap.actId - 1) : 0;
      }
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

    if (ev.code === "KeyG" && isTrainingMode() && Training) {
      const on = Training.toggleGuides();
      Audio.playUiClick();
      const hg = document.getElementById("btn-hud-guides");
      if (hg) {
        const dot = hg.querySelector(".state-dot");
        if (dot) dot.classList.toggle("on", on);
      }
      updateEventMeter();
      particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.22, on ? "SPIN GUIDES ON" : "SPIN GUIDES OFF", on ? "#fde047" : "#cbd5e1");
      return;
    }

    state.kbd.keys[ev.code] = true;

    if (!isHumanTurn()) return;

    if (ev.code === "Digit1" || ev.code === "Numpad1") {
      if (isTitanMode()) selectTitanPower("heavy");
      else toggleHeavyMode();
    } else if (ev.code === "Digit2" || ev.code === "Numpad2") {
      if (isTitanMode()) selectTitanPower("long");
      else toggleBoostMode();
    } else if (ev.code === "Digit3" || ev.code === "Numpad3") {
      selectTitanPower("boost");
    } else if (ev.code === "Digit4" || ev.code === "Numpad4") {
      selectTitanPower("breaker");
    } else if (ev.code === "Digit5" || ev.code === "Numpad5") {
      selectTitanPower("shield");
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
    state.camera.shakeMag = Math.max(state.camera.shakeMag, magnitude);
  }

  function triggerSlowMo(focusX, focusY) {
    state.timeScale = 0.26;
    state.slowMoTimer = 0.65;
    state.camera.targetZoom = 1.055;
    state.camera.targetFocusX = WIDTH * 0.5 + (focusX - WIDTH * 0.5) * 0.28;
    state.camera.targetFocusY = HEIGHT * 0.5 + (focusY - HEIGHT * 0.5) * 0.28;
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
      cam.shakeRot = (Math.random() * 2 - 1) * cam.shakeMag * 0.0009;
      cam.shakeMag *= Math.exp(-14 * realDt);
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
    if (isHeistMode() && Heist && !Heist.shouldCpuReleaseNow()) {
      // Hold CPU shot until teacher returns to WRITING
      return;
    }
    const cpu = state.cpuState;
    const hell = isHellMode();
    const thinkDelay = hell ? 0.18 : 0.48;
    const aimDuration = hell ? 0.25 : 0.52;

    cpu.timer += realDt;

    if (!cpu.planned && cpu.timer >= thinkDelay) {
      const cpuPen = state.pens[state.activeIdx];
      let targetPen = state.pens[0];
      if (isTitanMode()) {
        const humans = getAliveHumans();
        let bestDist = Infinity;
        for (const hIdx of humans) {
          const d = Math.hypot(state.pens[hIdx].x - cpuPen.x, state.pens[hIdx].y - cpuPen.y);
          if (d < bestDist) {
            bestDist = d;
            targetPen = state.pens[hIdx];
          }
        }
      } else if (isHellMode()) {
        targetPen = state.pens[0];
      } else {
        targetPen = nearestOpponent(state.activeIdx);
      }

      cpu.planned = isFootballMode()
        ? CPU.chooseFootballShot(state.pens, state.activeIdx, state.ball, getActiveDifficulty(), {
            allowRingOut: false,
            desk: getActiveDesk()
          })
        : isPaintTankMode()
        ? CPU.choosePaintTankShot(
            cpuPen,
            targetPen,
            isPaintTankAdventure() && PaintTank ? PaintTank.getAct().cpuDiff : getActiveDifficulty(),
            {
              desk: getActiveDesk(),
              surfaceY: PaintTank ? PaintTank.getSurfaceY(getActiveDesk()) : undefined
            }
          )
        : CPU.chooseShot(cpuPen, targetPen, getActiveDifficulty(), {
        allowRingOut: isFootballMode() ? false : !state.openingProtected,
        frictionProfile: getActiveFrictionProfile(),
        desk: getActiveDesk(),
        blackHole: state.blackHole,
        wormholes: state.wormholes,
        orbs: state.orbs,
        fastMode: hell
      });
      state.spinLevel = cpu.planned.spin;
    }

    if (cpu.planned) {
      cpu.aimProgress = Math.min(1, (cpu.timer - thinkDelay) / aimDuration);
      if (cpu.aimProgress >= 1) {
        if (isHeistMode() && Heist && !Heist.isWriting() && !Heist.maybeArmCpuMistake()) {
          cpu.aimProgress = 0.92;
          return;
        }
        executeFlick(cpu.planned.angle, cpu.planned.power, cpu.planned.spin);
      }
    }
  }

  function shrinkLavaDeskStep() {
    if (!state.lavaDesk) return;
    const d = state.lavaDesk;
    const stepX = 28;
    const stepY = 24;
    if (d.width - stepX * 2 < 360 || d.height - stepY * 2 < 210) return;

    d.x += stepX;
    d.y += stepY;
    d.width -= stepX * 2;
    d.height -= stepY * 2;

    Audio.playLavaCrumble();
    triggerShake(11);
    particles.spawnCosmicBurst(d.left, d.top, "#fb923c", 90);
    particles.spawnCosmicBurst(d.right, d.top, "#fb923c", 90);
    particles.spawnCosmicBurst(d.left, d.bottom, "#fb923c", 90);
    particles.spawnCosmicBurst(d.right, d.bottom, "#fb923c", 90);
    particles.spawnCallout(d.cx, d.top + 36, "ARENA SHRUNK!", "#fed7aa");

    // Remove any orbs stranded in lava
    state.orbs = state.orbs.filter((o) => Physics.isInsideDesk(o.x, o.y, d));

    // Check if any stationary pen is now standing in molten lava
    for (let i = 0; i < state.pens.length; i++) {
      const p = state.pens[i];
      if (!p.fellOff && !Physics.isInsideDesk(p.x, p.y, d)) {
        p.fellOff = true;
        p.fallTime = 0;
        Audio.playFall(); haptic([28, 35, 18]);
        particles.spawnCallout(p.x, p.y - 26, "LAVA MELT!", "#fca5a5");
      }
    }
  }

  function handleEventTurnTicks() {
    if (getActiveEvent() === "frozen" && state.batch1.solarWind) {
      const dirs = [
        { angle: 0, label: "E" },
        { angle: Math.PI, label: "W" },
        { angle: -Math.PI * 0.5, label: "N" },
        { angle: Math.PI * 0.5, label: "S" }
      ];
      if (!state.openingProtected && state.roundTurns % 3 === 0) {
        const pick = dirs[Math.floor(Math.random() * dirs.length)];
        state.batch1.solarWind = { angle: pick.angle, label: pick.label, active: true };
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.25, "SOLAR WIND " + pick.label + "!", "#bae6fd");
      } else {
        state.batch1.solarWind.active = false;
      }
    }

    if (isPiratesMode() && Pirates) {
      const pr = Pirates.getSnapshot();
      const ev = Pirates.onTurnResolved(state.roundTurns, getActiveDesk());
      if (ev.weatherChanged) {
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.25, ev.weatherLabel + "!", "#fde047");
        if (ev.krakenSpawned) {
          Audio.playCannonBoom();
          triggerShake(12);
          particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.34, "THE KRAKEN AWAKENS!", "#c084fc");
        }
      }
      if (ev.cannonFired) {
        Audio.playCannonBoom();
        triggerShake(9);
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.30, "BROADSIDE FIRE!", "#fca5a5");
      } else if (ev.waveFlipped && pr) {
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.22, "WAVE TILT SHIFT!", "#bae6fd");
      }
    }

    if (isBlackHoleMode() && state.blackHole) {
      if (state.whiteHoleTurns > 0) {
        state.whiteHoleTurns -= 1;
        if (state.whiteHoleTurns === 0) state.blackHole.whiteHole = false;
      }
      if (!state.openingProtected && state.roundTurns % 3 === 0 && state.collapsePhase < 3) {
        state.collapsePhase += 1;
        state.blackHole.horizon += 8;
        state.blackHole.strength += 155;
        if (state.collapsePhase >= 2 && !state.batch2.twinHole) {
          state.batch2.twinHole = { angle: 0, dist: 155, r: 20, x: state.blackHole.x + 155, y: state.blackHole.y };
        }
        Audio.playBlast();
        particles.spawnCosmicBurst(state.blackHole.x, state.blackHole.y, "#c084fc", 210);
        particles.spawnCallout(
          state.blackHole.x,
          state.blackHole.y - 52,
          "COLLAPSE PHASE " + state.collapsePhase + "!",
          "#e9d5ff"
        );
      }
    }

    if (isLavaMode() && !state.openingProtected && state.lavaDesk) {
      // Magma Geyser telegraph -> eruption cycle
      if (state.batch2.magmaGeyser) {
        state.batch2.magmaGeyser.warnTurns -= 1;
        if (state.batch2.magmaGeyser.warnTurns <= 0) {
          const g = state.batch2.magmaGeyser;
          state.batch2.magmaGeyser = null;
          Audio.playBlast();
          triggerRadialBlast(g.x, g.y, 210, 410, -1, "#fb923c", "MAGMA GEYSER!");
        }
      } else {
        const ld = state.lavaDesk;
        const pad = 75;
        const gx = ld.left + pad + Math.random() * Math.max(40, ld.width - pad * 2);
        const gy = ld.top + pad + Math.random() * Math.max(40, ld.height - pad * 2);
        state.batch2.magmaGeyser = { x: gx, y: gy, r: 44, warnTurns: 1 };
        particles.spawnCallout(gx, gy - 26, "GEYSER FORMING!", "#fdba74");
      }

      // Drop any Basalt Pillars overtaken by the shrinking lava edge
      const ld = state.lavaDesk;
      state.batch2.basaltPillars = state.batch2.basaltPillars.filter(
        (pl) => pl.x > ld.left + 26 && pl.x < ld.right - 26 && pl.y > ld.top + 26 && pl.y < ld.bottom - 26
      );

      state.lavaCycleCounter += 1;
      if (state.lavaCycleCounter >= 2) {
        state.lavaCycleCounter = 0;
        if (state.lavaDelayTurns > 0) {
          state.lavaDelayTurns = Math.max(0, state.lavaDelayTurns - 2);
        } else {
          shrinkLavaDeskStep();
        }
      }
    }
  }

  function noteArenaSpinKo(winnerIdx) {
    if (
      isArenaMode() &&
      winnerIdx === 0 &&
      state.lastFlickOwner === 0 &&
      Math.abs(state.lastFlickSpin) >= 4
    ) {
      state.arenaSpinKo = true;
    }
  }

  function replayTable(message) {
    state.stats.replays += 1;
    state.roundOutcome = { winnerIdx: null, replay: true };
    state.turnPhase = "round_end";
    state.roundEndTimer = isEndlessClassic() ? 0.7 : 1.2;
    Audio.playReplay();
    particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.45, message, "#fde68a");
    updateHud();
  }

  function awardTableRound(winnerIdx) {
    state.scores[winnerIdx] = (state.scores[winnerIdx] || 0) + 1;
    noteArenaSpinKo(winnerIdx);
    state.roundOutcome = { winnerIdx, replay: false };
    state.turnPhase = "round_end";
    state.roundEndTimer = isEndlessClassic() ? 0.75 : 1.3;
    const winPen = state.pens[winnerIdx];
    if (winPen) particles.spawnConfetti(winPen.x, winPen.y, winPen.palette.body);
    Audio.playRoundWin();
    updateHud();
  }

  function liftOpeningIfReady() {
    if (!state.openingProtected) return;
    const fighters = state.pens.filter((p) => !p.isTarget).length;
    if (state.roundTurns >= Math.max(2, fighters)) {
      state.openingProtected = false;
      Audio.playUiClick();
      particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.36, "RING-OUTS LIVE!", "#fde68a");
    }
  }

  function resolveClassicBrawl() {
    const solo = state.pens.some((p) => p.isTarget);
    const alive = aliveFighters();
    const target = solo ? state.pens.find((p) => p.isTarget) : null;

    if (solo) {
      const playerDown = state.pens[0].fellOff;
      const targetDown = target && target.fellOff;
      if (playerDown && targetDown) {
        replayTable("DOUBLE KO • REPLAY!");
        return;
      }
      if (targetDown && !playerDown) {
        awardTableRound(0);
        return;
      }
      if (playerDown) {
        replayTable("MISS • RESET!");
        return;
      }
    } else if (alive.length === 0) {
      replayTable("EVERYONE FELL • REPLAY!");
      return;
    } else if (alive.length === 1) {
      awardTableRound(alive[0]);
      return;
    }

    state.activeIdx = nextFighterIdx(state.activeIdx);
    state.turnPhase = "aim";
    resetAimInputs();
    liftOpeningIfReady();
    updateHud();
  }

  function noteRingOutTime(pen) {
    if (!pen) return;
    if (state.ringOutTimes[pen.id] === undefined) {
      state.ringOutTimes[pen.id] = state.time;
    }
  }

  /**
   * Half-Point Double-KO Rule for multi-round 2-pen score modes:
   * When both pens ring out, the player whose opponent fell FIRST earns +0.5.
   * Exact same-frame ties replay with 0 points.
   */
  function resolveDoubleRingOut(tieMessage) {
    const t0 = state.ringOutTimes[0];
    const t1 = state.ringOutTimes[1];
    if (t0 !== undefined && t1 !== undefined && Math.abs(t0 - t1) > 0.001) {
      const firstIdx = t0 < t1 ? 0 : 1;
      const survivorIdx = 1 - firstIdx;
      state.scores[survivorIdx] = Math.round(((state.scores[survivorIdx] || 0) + 0.5) * 10) / 10;
      state.roundOutcome = { winnerIdx: survivorIdx, replay: false, halfPoint: true };
      state.turnPhase = "round_end";
      state.roundEndTimer = 1.4;
      const who = survivorIdx === 0 ? "YOU" : (getActiveMode() === "cpu" ? "CPU" : "P2");
      const winPen = state.pens[survivorIdx];
      if (winPen) particles.spawnConfetti(winPen.x, winPen.y, winPen.palette.body);
      Audio.playRoundWin();
      particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.42, "DOUBLE KO! +0.5 " + who, "#fde047");
      updateHud();
      return true;
    }
    replayTable(tieMessage || "DOUBLE KO • REPLAY!");
    return false;
  }

  function handleRoundResolution() {
    const actor = state.pens[state.activeIdx];
    if (actor) {
      if (actor.giantTurns > 0) actor.giantTurns -= 1;
      if (actor.magTipTurns > 0) actor.magTipTurns -= 1;
      if (actor.magTailTurns > 0) actor.magTailTurns -= 1;
      if (actor.anchorTurns > 0) actor.anchorTurns -= 1;
      if (actor.orbitLockTurns > 0) actor.orbitLockTurns -= 1;
    }

    for (let i = 0; i < state.pens.length; i++) {
      Physics.resetTurnModifiers(state.pens[i]);
    }

    // ---- SANTA'S ROOFTOP MAYHEM RESOLUTION ----
    if (isRooftopMode() && Rooftop) {
      const r = Rooftop.getSnapshot();
      const p1Fell = state.pens[0].fellOff;
      const p2Fell = state.pens[1].fellOff;

      // Act III Krampus Boss armor break on ring-out!
      if (p2Fell && r && r.maxBossArmor > 0 && r.bossArmor > 1) {
        const left = Rooftop.damageBossArmor();
        const desk = getActiveDesk();
        const boss = state.pens[1];
        boss.fellOff = false;
        boss.voidFell = false;
        boss.fallTime = 0;
        boss.fallScale = 1;
        boss.x = desk.cx + 180;
        boss.y = desk.cy;
        boss.vx = 0;
        boss.vy = 0;
        boss.angVel = 0;
        boss.spawnAnim = 1;
        Audio.playArmorShatter();
        triggerRadialBlast(boss.x, boss.y, 200, 290, 1, "#fde047", "ARMOR CRACKED! (" + left + " LEFT)");
        state.activeIdx = 0;
        state.turnPhase = "aim";
        resetAimInputs();
        updateHud();
        return;
      }

      if (p1Fell && p2Fell) {
        if (isRooftopAdventure()) {
          replayTable("DOUBLE KO • REPLAY!");
        } else {
          resolveDoubleRingOut("DOUBLE KO • REPLAY!");
        }
        return;
      }

      if (p1Fell || p2Fell) {
        const winnerIdx = p2Fell ? 0 : 1;
        if (r && r.adventureMode && winnerIdx === 0 && Rooftop.hasNextAct()) {
          state.roundOutcome = { winnerIdx: 0, replay: false, advanceAct: true };
          state.turnPhase = "round_end";
          state.roundEndTimer = 1.6;
          particles.spawnConfetti(state.pens[0].x, state.pens[0].y, "#fde047");
          particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.34, r.actShort + " CLEARED!", "#fef08a");
          Audio.playSleighBells();
          updateHud();
          return;
        }
        if (r && r.adventureMode && winnerIdx === 0 && Rooftop.isFinalAct()) {
          state.pens[0].crowned = true;
          state.turnPhase = "grand_celebration";
          state.celebrationTimer = 3.0;
          state.fireworkTimer = 0;
          Audio.playHolidayVictory();
          triggerSlowMo(state.pens[0].x, state.pens[0].y);
          particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.34, "CHRISTMAS SAVED!", "#fde047");
          updateHud();
          return;
        }
        state.scores[winnerIdx] = (state.scores[winnerIdx] || 0) + 1;
        state.roundOutcome = { winnerIdx, replay: false };
        state.turnPhase = "round_end";
        state.roundEndTimer = 1.35;
        const winPen = state.pens[winnerIdx];
        if (winPen) particles.spawnConfetti(winPen.x, winPen.y, winPen.palette.body);
        Audio.playRoundWin();
        updateHud();
        return;
      }

      const ev = Rooftop.onTurnResolved(state.openingProtected);
      if (ev.wind && (ev.wind.levelId === "howl" || ev.wind.levelId === "squall")) {
        Audio.playWindGust();
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.25, ev.wind.levelLabel + " WIND " + ev.wind.dirLabel + "!", "#bae6fd");
      }
      if (ev.midnightChime) {
        Audio.playMidnightBell();
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.32, "12:00 AM • MIDNIGHT CHIME!", "#fde047");
        triggerShake(10);
      } else if (ev.sleighStarted) {
        Audio.playSleighBells();
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.22, "SANTA'S SLEIGH INCOMING!", "#fef08a");
      }
      state.activeIdx = 1 - state.activeIdx;
      state.turnPhase = "aim";
      resetAimInputs();
      if (state.openingProtected && state.roundTurns >= 2) {
        state.openingProtected = false;
        Audio.playUiClick();
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.36, "RING-OUTS LIVE!", "#fde68a");
      }
      updateHud();
      return;
    }

    // ---- LAST BENCH HEIST RESOLUTION (Step 1) ----
    if (isHeistMode() && Heist) {
      const h = Heist.getSnapshot();
      const p1Fell = state.pens[0].fellOff;
      const p2Fell = state.pens[1].fellOff;

      // 3 strikes beats knockout for the culprit
      if (h.strikes[0] >= Heist.CONFIG.maxStrikes) {
        Heist.setOutcomeReason("player_strikes");
        state.scores[1] = 1;
        state.roundOutcome = { winnerIdx: 1, replay: false };
        state.turnPhase = "round_end";
        state.roundEndTimer = 1.35;
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.34, "3 STRIKES! PEN CONFISCATED", "#fca5a5");
        Audio.playTimeUp();
        updateHud();
        return;
      }

      if (h.strikes[1] >= Heist.CONFIG.maxStrikes) {
        Heist.setOutcomeReason("cpu_strikes");
        state.scores[0] = 1;
        state.roundOutcome = { winnerIdx: 0, replay: false };
        state.turnPhase = "round_end";
        state.roundEndTimer = 1.35;
        particles.spawnConfetti(state.pens[0].x, state.pens[0].y, state.pens[0].palette.body);
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.34, "RIVAL CAUGHT 3×!", "#bbf7d0");
        Audio.playRoundWin();
        updateHud();
        return;
      }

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
        Heist.setOutcomeReason("ko");
        state.scores[winnerIdx] = 1;
        state.roundOutcome = { winnerIdx, replay: false };
        state.turnPhase = "round_end";
        state.roundEndTimer = 1.35;
        const winPen = state.pens[winnerIdx];
        particles.spawnConfetti(winPen.x, winPen.y, winPen.palette.body);
        Audio.playRoundWin();
        updateHud();
        return;
      }

      const next = Heist.nextTurnIndex(state.activeIdx);
      if (next.skippedIdx !== null) {
        const who = next.skippedIdx === 0 ? "YOU" : "RIVAL";
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.34, who + " SKIPPED (CAUGHT)", "#fde68a");
      }
      state.activeIdx = next.nextIdx;
      state.turnPhase = "aim";
      resetAimInputs();

      if (state.openingProtected && state.roundTurns >= 2) {
        state.openingProtected = false;
        Audio.playUiClick();
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.36, "RING-OUTS LIVE!", "#fde68a");
      }

      updateHud();
      return;
    }

    // ---- PAINT TANK ADVENTURE / RISING TIDE RESOLUTION ----
    if (isPaintTankMode() && PaintTank) {
      const pt = PaintTank.getSnapshot();
      const p1Fell = state.pens[0].fellOff;
      const p2Fell = state.pens[1].fellOff;

      // Act III Boss Armor break on splash-out!
      if (p2Fell && pt && pt.maxBossArmor > 0 && pt.bossArmor > 1) {
        const left = PaintTank.damageBossArmor();
        const desk = getActiveDesk();
        const boss = state.pens[1];
        boss.fellOff = false;
        boss.voidFell = false;
        boss.fallTime = 0;
        boss.fallScale = 1;
        boss.x = desk.right - 220;
        boss.y = PaintTank.getSurfaceY(desk) - 6;
        boss.vx = 0;
        boss.vy = 0;
        boss.angVel = 0;
        boss.spawnAnim = 1;
        PaintTank.spawnSplash(boss.x, "#fbbf24", 1.35, true);
        Audio.playArmorShatter();
        triggerShake(11);
        particles.spawnCallout(boss.x, boss.y - 36, "ARMOR CRACKED! (" + left + " LEFT)", "#fde047");
        state.activeIdx = 0;
        state.turnPhase = "aim";
        resetAimInputs();
        updateHud();
        return;
      }

      if (p1Fell && p2Fell) {
        if (isPaintTankAdventure()) {
          replayTable("DOUBLE SPLASH • REPLAY!");
        } else {
          resolveDoubleRingOut("DOUBLE SPLASH • REPLAY!");
        }
        return;
      }

      if (p1Fell || p2Fell) {
        const winnerIdx = p2Fell ? 0 : 1;
        if (isPaintTankAdventure() && winnerIdx === 0 && !PaintTank.isLastAct()) {
          state.roundOutcome = { winnerIdx: 0, replay: false, advancePaintAct: true };
          state.turnPhase = "round_end";
          state.roundEndTimer = 1.45;
          particles.spawnConfetti(state.pens[0].x, state.pens[0].y, state.pens[0].palette.body);
          particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.34, pt.shortTitle + " CLEARED!", "#fde047");
          Audio.playRoundWin();
          updateHud();
          return;
        }
        if (isPaintTankAdventure() && winnerIdx === 0 && PaintTank.isLastAct()) {
          state.pens[0].crowned = true;
          state.turnPhase = "grand_celebration";
          state.celebrationTimer = 2.6;
          state.fireworkTimer = 0;
          Audio.playGrandVictory();
          particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.34, "TANK ESCAPED!", "#fde047");
          updateHud();
          return;
        }
        state.scores[winnerIdx] = (state.scores[winnerIdx] || 0) + 1;
        state.roundOutcome = { winnerIdx, replay: false };
        state.turnPhase = "round_end";
        state.roundEndTimer = 1.35;
        const winPen = state.pens[winnerIdx];
        if (winPen) particles.spawnConfetti(winPen.x, winPen.y, winPen.palette.body);
        Audio.playRoundWin();
        updateHud();
        return;
      }

      const ev = PaintTank.onTurnResolved(state.roundTurns, getActiveDesk());
      if (ev.lidUnlocked) {
        state.openingProtected = false;
        Audio.playUiClick();
        triggerShake(8);
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.32, "OPEN TOP KO — TIDE RISING!", "#f472b6");
      } else if (ev.spillover) {
        // Guaranteed dramatic finish: blast the higher brush out on Flick 7+!
        const p0 = state.pens[0];
        const p1 = state.pens[1];
        const loser = p0.y < p1.y ? p0 : p1;
        const loserIdx = loser === p0 ? 0 : 1;
        const winnerIdx = 1 - loserIdx;
        PaintTank.triggerChromaGeyser(state.pens, getActiveDesk(), loser.x, "#f43f5e");
        loser.fellOff = true;
        loser.fallTime = 0;
        loser.fallSpin = 8.0;
        loser.vy = -560;
        Audio.playPaintSplash(1.6);
        triggerShake(13);
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.28, "SPILLOVER SURGE!", "#fde047");
        if (isPaintTankAdventure() && winnerIdx === 0 && !PaintTank.isLastAct()) {
          state.roundOutcome = { winnerIdx: 0, replay: false, advancePaintAct: true };
        } else {
          state.scores[winnerIdx] = (state.scores[winnerIdx] || 0) + 1;
          state.roundOutcome = { winnerIdx, replay: false };
        }
        state.turnPhase = "round_end";
        state.roundEndTimer = 1.45;
        updateHud();
        return;
      } else if (ev.tideRose) {
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.26, "TIDE " + ev.tidePct + "%", "#67e8f9");
      }

      state.activeIdx = 1 - state.activeIdx;
      state.turnPhase = "aim";
      resetAimInputs();
      updateHud();
      return;
    }

    // ---- PEN FOOTBALL RESOLUTION ----
    if (isFootballMode()) {
      if (state.ball && state.ball.goalFor !== null) {
        const goalTeam = state.ball.goalFor;
        state.scores[goalTeam] = (state.scores[goalTeam] || 0) + 1;
        state.roundOutcome = { winnerIdx: goalTeam, replay: false };
        state.turnPhase = "round_end";
        state.roundEndTimer = 1.35;
        const winPen = state.pens.find((p) => p.team === goalTeam) || state.pens[0];
        particles.spawnConfetti(winPen.x, winPen.y, winPen.palette.body);
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.32, "GOAL!", "#fef08a");
        Audio.playRoundWin();
        updateHud();
        return;
      }

      if (state.ballTouched) {
        state.ballIdleTurns = 0;
      } else {
        state.ballIdleTurns += 1;
        if (state.ballIdleTurns >= Physics.FOOTBALL.idleTurnLimit) {
          const desk = Physics.DESK;
          state.ball.x = desk.cx;
          state.ball.y = desk.cy;
          state.ball.vx = 0;
          state.ball.vy = 0;
          state.ball.goalFor = null;
          state.ballIdleTurns = 0;
          particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.36, "BALL RESET", "#bbf7d0");
        }
      }

      state.ballTouched = false;
      const actor = state.pens[state.activeIdx];
      state.activeIdx = nextFootballPen(actor ? 1 - actor.team : 0);
      state.turnPhase = "aim";
      resetAimInputs();
      if (areOrbsEnabled() && state.orbs.length < 2 && Math.random() < Physics.FOOTBALL.orbChance) {
        spawnOrb();
      }
      updateHud();
      return;
    }

    // ---- TITAN BOSS RESOLUTION ----
    if (isTitanMode()) {
      const bossIdx = getTitanBossIndex();
      const boss = state.pens[bossIdx];
      const aliveHumans = getAliveHumans();

      if (boss.fellOff && state.bossArmor > 0) {
        // Knocking Titan off shatters 1 armor plate!
        damageTitanBoss(boss.x, boss.y);
      }

      if (state.bossArmor <= 0) {
        // TITAN DEFEATED -> GRAND CELEBRATION!
        for (const hIdx of aliveHumans) state.pens[hIdx].crowned = true;
        state.turnPhase = "grand_celebration";
        state.celebrationTimer = 2.9;
        state.fireworkTimer = 0;
        Audio.playGrandVictory();
        const focusPen = state.pens[aliveHumans[0] || 0];
        triggerSlowMo(focusPen.x, focusPen.y);
        state.camera.targetZoom = 1.07;
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.34, "TITAN DEFEATED!", "#fde047");
        updateHud();
        return;
      }

      if (boss.fellOff && state.bossArmor > 0) {
        // Respawn Titan back into center forge with dramatic slam
        const desk = getActiveDesk();
        boss.fellOff = false;
        boss.fallTime = 0;
        boss.fallScale = 1;
        boss.x = desk.cx;
        boss.y = desk.cy;
        boss.vx = 0;
        boss.vy = 0;
        boss.angVel = 0;
        boss.spawnAnim = 1;
        triggerRadialBlast(desk.cx, desk.cy, 220, 320, bossIdx, "#fbbf24", "TITAN REFORGED!");
      }

      if (aliveHumans.length === 0) {
        state.roundOutcome = { winnerIdx: 1, replay: false };
        state.turnPhase = "round_end";
        state.roundEndTimer = 1.25;
        updateHud();
        return;
      }

      // Titan Quake Slam if armed at end of Titan's own turn
      if (state.activeIdx === bossIdx && state.bossQuakeArmed) {
        state.bossQuakeArmed = false;
        Audio.playBlast();
        triggerRadialBlast(boss.x, boss.y, 230, 310, bossIdx, "#a5b4fc", "TITAN QUAKE!");
        state.turnPhase = "simulating";
        updateHud();
        return;
      }

      // Advance Titan turn cycle
      let nextIdx = (state.activeIdx + 1) % state.pens.length;
      while (nextIdx !== bossIdx && state.pens[nextIdx].fellOff) {
        nextIdx = (nextIdx + 1) % state.pens.length;
      }
      if (state.openingProtected && state.activeIdx === bossIdx) {
        state.openingProtected = false;
        Audio.playUiClick();
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.36, "RING-OUTS LIVE!", "#fde68a");
        spawnOrb("breaker");
      } else if (!state.openingProtected && state.activeIdx === bossIdx && state.orbs.length < 2) {
        spawnOrb();
      }
      if (nextIdx === bossIdx && !state.openingProtected) {
        state.bossQuakeArmed = Math.random() < 0.55;
      }
      state.activeIdx = nextIdx;
      state.turnPhase = "aim";
      resetAimInputs();
      updateHud();
      return;
    }

    // ---- HELL MODE 1v5 RESOLUTION ----
    if (isHellMode()) {
      const playerFell = state.pens[0].fellOff;
      const aliveCpus = getAliveCpus();

      if (aliveCpus.length === 0 && !playerFell) {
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
        state.cpuQueue = aliveCpus.slice();
      }

      state.cpuQueue = state.cpuQueue.filter((idx) => !state.pens[idx].fellOff);
      if (state.cpuQueue.length > 0) {
        state.activeIdx = state.cpuQueue.shift();
        state.turnPhase = "aim";
        resetAimInputs();
        updateHud();
        return;
      }

      if (state.openingProtected) {
        state.openingProtected = false;
        Audio.playUiClick();
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.35, "RING-OUTS LIVE!", "#fde68a");
        spawnOrb("skip");
        spawnOrb("magTip");
      } else if (areOrbsEnabled() && (state.orbs.length < 2 || Math.random() < 0.7)) {
        spawnOrb();
      }

      if (aliveCpus.length <= 2 && !state.batch1.hellfireRing.active) {
        state.batch1.hellfireRing.active = true;
        state.batch1.hellfireRing.radius = 290;
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.24, "HELLFIRE RING CLOSING!", "#fca5a5");
        Audio.playBlast();
      } else if (state.batch1.hellfireRing.active) {
        state.batch1.hellfireRing.radius = Math.max(150, state.batch1.hellfireRing.radius - 32);
      }

      state.activeIdx = 0;
      state.turnPhase = "aim";
      resetAimInputs();
      updateHud();
      return;
    }

    // ---- TRAINING GROUND RESOLUTION ----
    if (isTrainingMode() && Training) {
      const ev = Training.evaluateShot(state.pens);
      if (ev && ev.text) {
        particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.25, ev.text, ev.color);
        if (ev.success) Audio.playRoundWin();
      }
      if (ev && ev.shouldReset) {
        const sp = Training.getSpawnConfig(getActiveDesk());
        const p0 = state.pens[0];
        if (p0) {
          p0.fellOff = false; p0.voidFell = false; p0.fallTime = 0; p0.fallScale = 1;
          p0.x = sp.player.x; p0.y = sp.player.y; p0.angle = sp.player.angle;
          p0.vx = 0; p0.vy = 0; p0.angVel = 0;
        }
        if (sp.cpu && state.pens[1]) {
          const c = state.pens[1];
          c.fellOff = false; c.voidFell = false; c.fallTime = 0; c.fallScale = 1;
          c.x = sp.cpu.x; c.y = sp.cpu.y; c.angle = sp.cpu.angle;
          c.vx = 0; c.vy = 0; c.angVel = 0;
        } else {
          for (let i = 0; i < sp.dummies.length; i++) {
            const d = state.pens[i + 1];
            if (!d) continue;
            d.fellOff = false; d.voidFell = false; d.fallTime = 0; d.fallScale = 1;
            d.x = sp.dummies[i].x; d.y = sp.dummies[i].y; d.angle = sp.dummies[i].angle;
            d.vx = 0; d.vy = 0; d.angVel = 0;
          }
        }
        state.activeIdx = 0;
      } else if (ev && ev.swapTurn && state.pens.length >= 2) {
        state.activeIdx = 1 - state.activeIdx;
      } else {
        state.activeIdx = 0;
      }
      state.turnPhase = "aim";
      resetAimInputs();
      updateHud();
      return;
    }

    // ---- CLASSIC PRACTICE: solo target or 3–5 pen last-pen-standing ----
    if (isClassicBrawl()) {
      resolveClassicBrawl();
      return;
    }

    // ---- STANDARD 2-PEN RESOLUTION (Classic 1v1, Arena, Ice, Black Hole, Shrinking Lava) ----
    handleEventTurnTicks();

    const p1Fell = state.pens[0].fellOff;
    const p2Fell = state.pens[1].fellOff;

    if (p1Fell && p2Fell) {
      resolveDoubleRingOut("DOUBLE KO • REPLAY!");
      return;
    }

    if (p1Fell || p2Fell) {
      const winnerIdx = p2Fell ? 0 : 1;
      state.scores[winnerIdx] = (state.scores[winnerIdx] || 0) + 1;
      noteArenaSpinKo(winnerIdx);
      state.roundOutcome = { winnerIdx, replay: false };
      state.turnPhase = "round_end";
      state.roundEndTimer = isEndlessClassic() ? 0.75 : 1.35;

      const winPen = state.pens[winnerIdx];
      particles.spawnConfetti(winPen.x, winPen.y, winPen.palette.body);
      Audio.playRoundWin();
      updateHud();
      return;
    }

    state.activeIdx = 1 - state.activeIdx;
    state.turnPhase = "aim";
    resetAimInputs();

    if (state.openingProtected && state.roundTurns >= 2) {
      state.openingProtected = false;
      Audio.playUiClick();
      particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.36, "RING-OUTS LIVE!", "#fde68a");
      if (areOrbsEnabled()) spawnOrb();
    } else if (!state.openingProtected && areOrbsEnabled() && (state.orbs.length === 0 || Math.random() < 0.65)) {
      spawnOrb();
    }

    updateHud();
  }

  function buildRenderAimState() {
    if (state.screen !== "playing" || state.turnPhase !== "aim") return null;

    const activePen = state.pens[state.activeIdx];
    const freezeMult = activePen && activePen.frozenTurns > 0 ? 0.55 : 1;
    const effectiveSpin = activePen && activePen.frozenTurns > 0 ? 0 : state.spinLevel;

    if (!isHumanTurn()) {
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
        spin: effectiveSpin,
        dragPoint: { x: state.mouseDrag.x, y: state.mouseDrag.y }
      };
    }

    if (state.kbd.active || state.spinLevel !== 0) {
      return {
        active: true,
        angle: state.kbd.angle,
        power: (state.kbd.charging ? state.kbd.power : 0.45) * freezeMult,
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
      const targetScale = state.slowMoTimer > 0 ? 0.26 : 1;
      state.timeScale += (targetScale - state.timeScale) * Math.min(1, realDt * 10);

      if (state.clackCooldown > 0) state.clackCooldown -= realDt;

      // Heist teacher clock follows game speed (slow motion & pause stay fair)
      if (isHeistMode() && Heist && (state.turnPhase === "aim" || state.turnPhase === "simulating")) {
        const tTick = Heist.tickTeacher(realDt * state.timeScale);
        if (tTick.changed) {
          if (tTick.newState === Heist.TEACHER_STATES.WARNING) {
            Audio.playUiClick();
          } else if (tTick.newState === Heist.TEACHER_STATES.WATCHING) {
            Audio.playTick(true);
          }
        }
        if (state.turnPhase === "aim") {
          Heist.drainNoise(realDt * state.timeScale);
        }
        updateHeistHud();
      }

      if (isRooftopMode() && Rooftop) {
        const roofDesk = getActiveDesk();
        Rooftop.tickVisuals(realDt * state.timeScale, roofDesk, state.pens, (spawned) => {
          Audio.playSleighBells();
          for (const g of spawned) {
            particles.spawnCosmicBurst(g.x, g.y, g.ribbon, 65);
          }
        });
      }

      if (state.turnPhase === "aim") {
        if (isPaintTankMode() && PaintTank) {
          PaintTank.stepTank(state.pens, realDt * state.timeScale, getActiveDesk(), false, state.time);
        }
        if (isPiratesMode() && Pirates) {
          Pirates.stepVisuals(realDt * state.timeScale, getActiveDesk());
        }
        if (isHumanTurn()) {
          updateHumanAim(realDt);
          if (isTurnTimed()) {
            state.turnTimeLeft -= realDt;
            if (state.turnTimeLeft <= 0) {
              expireTurn();
            } else {
              let mark = null;
              if (state.turnTimeLeft <= 3) {
                mark = Math.ceil(state.turnTimeLeft * 2) / 2; // 3.0, 2.5, 2.0, 1.5, 1.0, 0.5
              } else if (state.turnTimeLeft <= 5) {
                mark = Math.ceil(state.turnTimeLeft); // 5, 4
              }
              if (mark !== null && mark !== state.lastTickMark) {
                state.lastTickMark = mark;
                Audio.playTick(state.turnTimeLeft <= 3);
              }
            }
          }
        } else {
          updateCpuTurn(realDt);
        }
      } else if (state.turnPhase === "simulating") {
        const simDt = realDt * state.timeScale;
        const roofSnap = isRooftopMode() && Rooftop ? Rooftop.getSnapshot() : null;
        const paintMode = isPaintTankMode();
        const { collisions, newRingOuts, wallBounces, shieldSaves, warps, ballHits, presentHits } = Physics.stepWorld(
          state.pens,
          simDt,
          {
            allowRingOut: isFootballMode() || paintMode || isPiratesMode() ? false : !state.openingProtected,
            openTopTank: paintMode,
            frictionProfile: paintMode ? { linearDrag: 0.05, dryFriction: 0, angularDrag: 0.05, angularDryFriction: 0 } : getActiveFrictionProfile(),
            desk: getActiveDesk(),
            blackHole: state.blackHole,
            wormholes: state.wormholes,
            ball: state.ball,
            wind: roofSnap ? roofSnap.wind : null,
            terrainPatches: roofSnap ? roofSnap.patches : null,
            presents: roofSnap ? roofSnap.presents : null
          }
        );

        // Paint Tank buoyancy, surface waves, paint-string ribbons & open-top KO
        if (isTrainingMode() && Training) {
          const trRes = Training.step(state.pens, simDt);
          for (const ph of trRes.postHits) {
            Audio.playWallBounce(ph.speed);
            particles.spawnImpact(ph.x, ph.y, ph.nx, ph.ny, ph.speed * 0.7);
            triggerShake(4);
          }
          for (const bh of trRes.bumperHits) {
            Audio.playClack(bh.speed);
            particles.spawnImpact(bh.x, bh.y, bh.nx, bh.ny, bh.speed * 0.75);
            triggerShake(5);
          }
          updateEventMeter();
        }
        if (isPiratesMode() && Pirates) {
          const pRes = Pirates.step(state.pens, simDt, getActiveDesk(), !state.openingProtected, state.time);
          for (const kp of pRes.ringOuts) {
            noteRingOutTime(kp);
            Audio.playFall(); haptic([28, 35, 18]);
            triggerShake(10);
            triggerSlowMo(kp.x, kp.y);
            particles.spawnCallout(kp.x, kp.y - 26, "OVERBOARD!", "#bae6fd");
          }
          for (const gp of pRes.goldPickups) {
            Audio.playGoldCoin();
            particles.spawnCallout(gp.x, gp.y - 26, gp.kind === "dash" ? "SWASHBUCKLER DASH!" : "ROPE SAVE ARMED!", "#fde047");
          }
          if (pRes.anchorLatch) {
            Audio.playAnchorClank();
            particles.spawnCallout(pRes.anchorLatch.x, pRes.anchorLatch.y - 28, "ANCHOR LATCHED!", "#e2e8f0");
          }
          if (pRes.ropeSave) {
            Audio.playShieldSave();
            particles.spawnCallout(pRes.ropeSave.x, pRes.ropeSave.y - 28, "ROPE SAVE!", "#67e8f9");
          }
          if (pRes.cannonHit && state.clackCooldown <= 0) {
            Audio.playCannonBoom();
            triggerShake(9);
            state.clackCooldown = 0.2;
          }
          if (pRes.krakenHit && state.clackCooldown <= 0) {
            triggerShake(6);
            state.clackCooldown = 0.25;
          }
        }
        if (paintMode && PaintTank) {
          const tRes = PaintTank.stepTank(state.pens, simDt, getActiveDesk(), !state.openingProtected, state.time);
          for (const sp of tRes.splashes) {
            if (state.clackCooldown <= 0) {
              Audio.playPaintSplash(sp.strength);
              state.clackCooldown = 0.07;
            }
          }
          for (const koPen of tRes.topKOs) {
            noteRingOutTime(koPen);
            Audio.playPaintSplash(1.4);
            Audio.playFall(); haptic([28, 35, 18]);
            triggerShake(12);
            triggerSlowMo(koPen.x, getActiveDesk().top);
            particles.spawnCallout(koPen.x, getActiveDesk().top - 28, "SPLASH OUT!", "#f472b6");
          }
          if (tRes.capsulePickups) {
            for (const cp of tRes.capsulePickups) {
              Audio.playOrbPickup("shield");
              const label = cp.kind === "gold" ? "GOLD BURST!" : cp.kind === "aqua" ? "AQUA LIFT!" : "CHROMA WAVE!";
              const col = cp.kind === "gold" ? "#fde047" : cp.kind === "aqua" ? "#67e8f9" : "#e879f9";
              particles.spawnCallout(cp.x, cp.y - 26, label, col);
            }
          }
          updateEventMeter();
        }

        // Rooftop Chimney Portals / Furnace Drop & Present Bombs
        if (isRooftopMode() && Rooftop) {
          checkRooftopChimneys();
          if (presentHits && presentHits.length > 0) {
            for (const ph of presentHits) {
              const hardHit = ph.impactSpeed >= 220 || ph.pen.meteorBoost || ph.pen.boostActive || ph.pen.giantTurns > 0;
              if (hardHit) {
                applyPresentEffect(ph.pen.id, ph.present);
              } else if (state.clackCooldown <= 0) {
                Audio.playClack(ph.impactSpeed);
                state.clackCooldown = 0.06;
              }
            }
          }
        }

        // Cosmic Wormhole Warps
        for (const w of warps) {
          Audio.playWormholeWarp();
          particles.spawnCosmicBurst(w.from.x, w.from.y, "#67e8f9", 95);
          particles.spawnCosmicBurst(w.to.x, w.to.y, "#67e8f9", 115);
          particles.spawnCallout(w.to.x, w.to.y - 30, "WORMHOLE WARP!", "#a5f3fc");
          triggerShake(7);
        }

        // Cosmic Orb pickups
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

        // Stasis Shield saves
        for (const save of shieldSaves) {
          Audio.playShieldSave();
          particles.spawnCosmicBurst(save.x, save.y, "#34d399", 145);
          particles.spawnCallout(save.x, save.y - 30, "SHIELD SAVE!", "#a7f3d0");
          triggerShake(9);
        }

        // Opening rail bounces / Paint Tank glass wall bounces
        for (const wb of wallBounces) {
          if (state.clackCooldown <= 0) {
            particles.spawnImpact(wb.x, wb.y, wb.nx, wb.ny, wb.impactSpeed * 0.7);
            triggerShake(Math.min(7, wb.impactSpeed * 0.01));
            if (isPaintTankMode()) Audio.playTankBounce(wb.impactSpeed);
            else Audio.playWallBounce(wb.impactSpeed);
            state.clackCooldown = 0.06;
          }
        }

        if (ballHits) {
          for (const hit of ballHits) {
            state.ballTouched = true;
            const team = hit.pen ? hit.pen.team : 0;
            if (isFootballMode() && state.ball && typeof team === "number") {
              if (state.batch1.footStrike[team] >= 3) {
                state.batch1.footStrike[team] = 0;
                const bSpd = Math.hypot(state.ball.vx, state.ball.vy);
                const goalX = team === 0 ? Physics.DESK.right : Physics.DESK.left;
                const aimA = Math.atan2(Physics.DESK.cy - state.ball.y, goalX - state.ball.x);
                const curA = bSpd > 20 ? Math.atan2(state.ball.vy, state.ball.vx) : aimA;
                const blendA = curA + Math.sin(aimA - curA) * 0.45;
                const boostSpd = Math.max(660, bSpd * 1.48);
                state.ball.vx = Math.cos(blendA) * boostSpd;
                state.ball.vy = Math.sin(blendA) * boostSpd;
                particles.spawnCosmicBurst(state.ball.x, state.ball.y, "#f59e0b", 135);
                particles.spawnCallout(state.ball.x, state.ball.y - 30, "SUPER STRIKE!", "#fde047");
                Audio.playBlast();
                triggerShake(10);
              } else {
                state.batch1.footStrike[team] = Math.min(3, (state.batch1.footStrike[team] || 0) + 1);
                if (state.batch1.footStrike[team] === 3) {
                  particles.spawnCallout(hit.pen.x, hit.pen.y - 28, "STRIKE READY!", "#fde047");
                }
              }
            }
            particles.spawnImpact(hit.x, hit.y, hit.nx, hit.ny, hit.impactSpeed);
            if (state.clackCooldown <= 0) {
              Audio.playClack(hit.impactSpeed);
              state.clackCooldown = 0.05;
            }
          }
        }

        // Pen-to-pen collisions + Boost Blast + Titan Breaker hits
        for (const c of collisions) {
          const hitPct = Math.min(100, Math.round((c.impactSpeed / 900) * 100));
          if (hitPct > state.stats.strongestHit) state.stats.strongestHit = hitPct;
          if (
            isArenaMode() &&
            hitPct >= 90 &&
            ((c.penA && c.penA.id === 0) || (c.penB && c.penB.id === 0))
          ) {
            state.stats.playerHeavy = true;
          }

          particles.spawnImpact(c.x, c.y, c.nx, c.ny, c.impactSpeed);
          triggerShake(Math.min(14, c.impactSpeed * 0.016));
          if (isTrainingMode() && Training && ((c.penA && c.penA.isTarget) || (c.penB && c.penB.isTarget))) {
            Training.recordDummyHit(hitPct);
          }

          if (state.clackCooldown <= 0) {
            Audio.playClack(c.impactSpeed);
            state.clackCooldown = 0.05;
          }

          if (isPaintTankMode() && PaintTank && c.impactSpeed > 70) {
            const mixRes = PaintTank.spawnMixBloom(c.x, c.y, c.penA, c.penB);
            if (mixRes && mixRes.color) {
              Audio.playPaintMix();
              particles.spawnCallout(c.x, c.y - 26, "PAINT MIX!", mixRes.color);
              if (mixRes.geyserReady) {
                PaintTank.triggerChromaGeyser(state.pens, getActiveDesk(), c.x, mixRes.color);
                triggerShake(9);
                particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.36, "CHROMA GEYSER!", "#fde047");
              }
            }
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
            triggerRadialBlast(c.x, c.y, 240, 390, booster.id, "#fb7185", "BOOST BLAST!");
          }

          if (isTitanMode()) {
            const breakerHit =
              (c.penA.breakerActive && c.penB.isBoss) ||
              (c.penB.breakerActive && c.penA.isBoss);
            if (breakerHit) {
              c.penA.breakerActive = false;
              c.penB.breakerActive = false;
              damageTitanBoss(c.x, c.y);
            }
          }

          if (c.impactSpeed > 620 && !booster) {
            particles.spawnCallout(c.x, c.y - 24, "SMASH!", "#fde68a");
          }

          if (isHeistMode() && Heist) {
            Heist.onCollision(c.impactSpeed);
            const nMax = Heist.checkNoiseMax();
            if (nMax) {
              Audio.playTimeUp();
              triggerShake(12);
              particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.28, "TOO LOUD! STRIKE " + nMax.strikes + "/3", "#fca5a5");
            }
          }
        }

        // Slide trails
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

        // Batch 1 live physics interactions (Ice, Hell, Football)
        if (getActiveEvent() === "frozen") {
          const b1 = state.batch1;
          for (let ci = 0; ci < b1.iceCrystals.length; ci++) {
            const cr = b1.iceCrystals[ci];
            if (cr.hitFlash > 0) cr.hitFlash = Math.max(0, cr.hitFlash - simDt * 3);
            for (let pi = 0; pi < state.pens.length; pi++) {
              const p = state.pens[pi];
              if (p.fellOff) continue;
              const dx = p.x - cr.x;
              const dy = p.y - cr.y;
              const d = Math.hypot(dx, dy);
              const minD = cr.r + 22;
              if (d < minD && d > 0.01) {
                const nx = dx / d;
                const ny = dy / d;
                p.x = cr.x + nx * minD;
                p.y = cr.y + ny * minD;
                const vn = p.vx * nx + p.vy * ny;
                if (vn < 0) {
                  p.vx -= 2.15 * vn * nx;
                  p.vy -= 2.15 * vn * ny;
                  cr.hitFlash = 1;
                  Audio.playClack(460);
                  particles.spawnImpact(cr.x + nx * cr.r, cr.y + ny * cr.r, nx, ny, 420);
                  triggerShake(5);
                }
              }
            }
          }
          for (let ki = 0; ki < b1.iceCracks.length; ki++) {
            const ck = b1.iceCracks[ki];
            if (ck.cooldown > 0) ck.cooldown = Math.max(0, ck.cooldown - simDt);
            for (let pi = 0; pi < state.pens.length; pi++) {
              const p = state.pens[pi];
              if (p.fellOff) continue;
              const d = Math.hypot(p.x - ck.x, p.y - ck.y);
              if (d < ck.r) {
                const spd = Math.hypot(p.vx, p.vy);
                if (ck.stage >= 2 && !state.openingProtected && d < ck.r * 0.72) {
                  p.fellOff = true;
                  p.voidFell = true;
                  p.voidCenter = { x: ck.x, y: ck.y };
                  p.fallTime = 0;
                  noteRingOutTime(p);
                  Audio.playFall(); haptic([28, 35, 18]);
                  triggerShake(10);
                  particles.spawnCallout(ck.x, ck.y - 26, "ICE SHATTER KO!", "#bae6fd");
                } else if (spd > 170 && ck.cooldown <= 0 && ck.stage < 2) {
                  ck.stage += 1;
                  ck.cooldown = 0.65;
                  particles.spawnCosmicBurst(ck.x, ck.y, "#bae6fd", 95);
                  particles.spawnCallout(ck.x, ck.y - 26, ck.stage === 2 ? "ICE ABYSS OPEN!" : "ICE CRACKED!", "#e0f2fe");
                  Audio.playClack(500);
                }
              }
            }
          }
          if (b1.solarWind && b1.solarWind.active) {
            const wx = Math.cos(b1.solarWind.angle) * 78;
            const wy = Math.sin(b1.solarWind.angle) * 78;
            for (let pi = 0; pi < state.pens.length; pi++) {
              const p = state.pens[pi];
              if (!p.fellOff && Math.hypot(p.vx, p.vy) > 12) {
                p.vx += wx * simDt;
                p.vy += wy * simDt;
              }
            }
          }
        } else if (isHellMode()) {
          const b1 = state.batch1;
          for (let ei = b1.soulEmbers.length - 1; ei >= 0; ei--) {
            const em = b1.soulEmbers[ei];
            const p0 = state.pens[0];
            if (p0 && !p0.fellOff && Math.hypot(p0.x - em.x, p0.y - em.y) < em.r + 28) {
              b1.soulEmbers.splice(ei, 1);
              p0.meteorBoost = true;
              Physics.updatePenInertia(p0, 1.5);
              state.powerMode.heavy = true;
              state.powerMode.boost = true;
              Audio.playOrbPickup("meteor");
              particles.spawnCosmicBurst(em.x, em.y, "#fb923c", 120);
              particles.spawnCallout(p0.x, p0.y - 30, "SOUL HARVEST! RAGE!", "#fde047");
            }
          }
          if (b1.hellfireRing.active) {
            const desk = Physics.DESK;
            for (let pi = 0; pi < state.pens.length; pi++) {
              const p = state.pens[pi];
              if (p.fellOff || Math.hypot(p.vx, p.vy) <= 12) continue;
              const dx = p.x - desk.cx;
              const dy = p.y - desk.cy;
              const d = Math.hypot(dx, dy);
              if (d > b1.hellfireRing.radius && d > 0.01) {
                p.vx += (dx / d) * 115 * simDt;
                p.vy += (dy / d) * 115 * simDt;
              }
            }
          }
        } else if (isFootballMode() && state.ball) {
          const b1 = state.batch1;
          const ball = state.ball;
          for (let si = 0; si < b1.footPads.length; si++) {
            const pad = b1.footPads[si];
            if (Math.abs(ball.x - pad.x) < pad.w * 0.5 && Math.abs(ball.y - pad.y) < pad.h * 0.5) {
              ball.vx += pad.dir * 380 * simDt;
            }
          }
          for (let ci = 0; ci < b1.footCorners.length; ci++) {
            const fc = b1.footCorners[ci];
            const dx = ball.x - fc.x;
            const dy = ball.y - fc.y;
            const d = Math.hypot(dx, dy);
            const minD = fc.r + (ball.radius || 14);
            if (d < minD && d > 0.01) {
              const nx = dx / d;
              const ny = dy / d;
              ball.x = fc.x + nx * minD;
              ball.y = fc.y + ny * minD;
              const vn = ball.vx * nx + ball.vy * ny;
              if (vn < 0) {
                ball.vx -= 1.85 * vn * nx;
                ball.vy -= 1.85 * vn * ny;
              }
            }
          }
        }

        // Batch 2 live physics interactions (Black Hole, Lava, Titan)
    if (isBlackHoleMode() && state.blackHole) {
          const bh = state.blackHole;
          const b2 = state.batch2;
          // Slingshot Boost when grazing near event horizon
          for (let pi = 0; pi < state.pens.length; pi++) {
            const p = state.pens[pi];
            if (p.fellOff) continue;
            if (b2.slingshotCooldown[p.id] > 0) b2.slingshotCooldown[p.id] -= simDt;
            const d = Math.hypot(p.x - bh.x, p.y - bh.y);
            const spd = Math.hypot(p.vx, p.vy);
            if (d > bh.horizon + 12 && d < bh.horizon + 62 && spd > 210 && !(b2.slingshotCooldown[p.id] > 0)) {
              p.vx *= 1.38;
              p.vy *= 1.38;
              b2.slingshotCooldown[p.id] = 1.6;
              Audio.playWormholeWarp();
              particles.spawnCosmicBurst(p.x, p.y, "#67e8f9", 105);
              particles.spawnCallout(p.x, p.y - 28, "HYPER-SLINGSHOT!", "#fde047");
            }
          }
          // Orbiting Twin Micro-Singularity (Collapse Phase 2+)
          if (b2.twinHole) {
            const th = b2.twinHole;
            th.angle += simDt * 1.15;
            th.x = bh.x + Math.cos(th.angle) * th.dist;
            th.y = bh.y + Math.sin(th.angle) * th.dist;
            for (let pi = 0; pi < state.pens.length; pi++) {
              const p = state.pens[pi];
              if (p.fellOff || Math.hypot(p.vx, p.vy) <= 12) continue;
              const dx = th.x - p.x;
              const dy = th.y - p.y;
              const d = Math.hypot(dx, dy);
              if (d > 22 && d < 180) {
                const pull = (bh.whiteHole ? -1 : 1) * 195 / Math.max(45, d);
                p.vx += (dx / d) * pull * 40 * simDt;
                p.vy += (dy / d) * pull * 40 * simDt;
              }
            }
          }
        } else if (isLavaMode()) {
          const b2 = state.batch2;
          for (let bi = 0; bi < b2.basaltPillars.length; bi++) {
            const pl = b2.basaltPillars[bi];
            if (pl.hitFlash > 0) pl.hitFlash = Math.max(0, pl.hitFlash - simDt * 3);
            for (let pi = 0; pi < state.pens.length; pi++) {
              const p = state.pens[pi];
              if (p.fellOff) continue;
              const dx = p.x - pl.x;
              const dy = p.y - pl.y;
              const d = Math.hypot(dx, dy);
              const minD = pl.r + 22;
              if (d < minD && d > 0.01) {
                const nx = dx / d;
                const ny = dy / d;
                p.x = pl.x + nx * minD;
                p.y = pl.y + ny * minD;
                const vn = p.vx * nx + p.vy * ny;
                if (vn < 0) {
                  p.vx -= 2.0 * vn * nx;
                  p.vy -= 2.0 * vn * ny;
                  pl.hitFlash = 1;
                  Audio.playClack(420);
                  particles.spawnImpact(pl.x + nx * pl.r, pl.y + ny * pl.r, nx, ny, 380);
                  triggerShake(5);
                }
              }
            }
          }
        } else if (isTitanMode() && state.batch2.titanCore) {
          const bossIdx = getTitanBossIndex();
          const boss = state.pens[bossIdx];
          const core = state.batch2.titanCore;
          if (boss && !boss.fellOff) {
            core.angle += simDt * 2.2;
            core.x = boss.x + Math.cos(core.angle) * 66;
            core.y = boss.y + Math.sin(core.angle) * 44;
            for (let pi = 0; pi < bossIdx; pi++) {
              const hp = state.pens[pi];
              if (!hp || hp.fellOff) continue;
              if (Math.hypot(hp.x - core.x, hp.y - core.y) < core.r + 24) {
                state.batch2.titanCore = null;
                state.titanCharges = Math.min(8, (state.titanCharges || 0) + 1);
                Audio.playOrbPickup("shield");
                triggerRadialBlast(boss.x, boss.y, 210, 320, pi, "#fde047", "CORE HIT! +1 POWER!");
                updateHud();
                break;
              }
            }
          }
        }

        // Ring-out / Void KO juice & slow-mo finisher
        if (newRingOuts.length >= 2 && isHellMode()) {
          state.stats.multiKOs += 1;
          particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.28, "MULTI KO!", "#fde047");
        }
        for (const fellPen of newRingOuts) {
          noteRingOutTime(fellPen);
          if (isHellMode() && fellPen.id > 0) {
            state.batch1.soulEmbers.push({
              x: Math.max(Physics.DESK.left + 80, Math.min(Physics.DESK.right - 80, fellPen.x)),
              y: Math.max(Physics.DESK.top + 80, Math.min(Physics.DESK.bottom - 80, fellPen.y)),
              r: 18
            });
          }
          if (fellPen.voidFell) {
            Audio.playVoidSuck();
            particles.spawnCosmicBurst(fellPen.x, fellPen.y, "#c084fc", 150);
          } else {
            Audio.playFall(); haptic([28, 35, 18]);
          }
          triggerShake(10);
          triggerSlowMo(fellPen.x, fellPen.y);
          particles.spawnCallout(
            Math.max(120, Math.min(WIDTH - 120, fellPen.x)),
            Math.max(100, Math.min(HEIGHT - 100, fellPen.y)),
            fellPen.voidFell ? "VOID KO!" : isLavaMode() ? "LAVA KO!" : "RING OUT!",
            fellPen.id === 0 ? "#93c5fd" : "#fca5a5"
          );
        }

        // Settle check
        let anyMoving = false;
        if (isPaintTankMode() && PaintTank) {
          for (let i = 0; i < state.pens.length; i++) {
            if (PaintTank.isPenActiveInTank(state.pens[i], getActiveDesk())) {
              anyMoving = true;
              break;
            }
          }
        } else if (isPiratesMode() && Pirates) {
          for (let i = 0; i < state.pens.length; i++) {
            if (Pirates.isPenActiveOnShip(state.pens[i])) {
              anyMoving = true;
              break;
            }
          }
          const prSnap = Pirates.getSnapshot();
          if (prSnap && prSnap.cannonballs && prSnap.cannonballs.length > 0) {
            anyMoving = true;
          }
        } else {
          for (let i = 0; i < state.pens.length; i++) {
            if (Physics.isPenMoving(state.pens[i])) {
              anyMoving = true;
              break;
            }
          }
        }
        if (isFootballMode() && Physics.isBallMoving(state.ball)) anyMoving = true;
        if (isRooftopMode() && Rooftop) {
          const rs = Rooftop.getSnapshot();
          if (rs && rs.presents) {
            for (let i = 0; i < rs.presents.length; i++) {
              if (Physics.isPresentMoving(rs.presents[i])) {
                anyMoving = true;
                break;
              }
            }
          }
        }
        if (isHeistMode() && Heist && anyMoving) {
          const caught = Heist.checkCaught(true);
          if (caught) {
            const who = caught.culpritIdx === 0 ? "CAUGHT!" : "RIVAL CAUGHT!";
            Audio.playTimeUp();
            triggerShake(12);
            particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.30, who + " STRIKE " + caught.strikes + "/3", "#fca5a5");
          }
          const nMax = Heist.checkNoiseMax();
          if (nMax) {
            Audio.playTimeUp();
            triggerShake(12);
            particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.24, "TOO LOUD! STRIKE " + nMax.strikes + "/3", "#fca5a5");
          }
        }
        if (!anyMoving) {
          if (isPiratesMode()) {
            for (let i = 0; i < state.pens.length; i++) {
              if (!state.pens[i].fellOff) {
                state.pens[i].vx = 0;
                state.pens[i].vy = 0;
                state.pens[i].angVel = 0;
              }
            }
          }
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
          if (isRooftopMode() && Rooftop && state.roundOutcome && state.roundOutcome.advanceAct) {
            Rooftop.advanceAct();
            state.rooftopKeepStats = true;
            state.roundNum += 1;
            startRound();
          } else if (isPaintTankMode() && PaintTank && state.roundOutcome && state.roundOutcome.advancePaintAct) {
            PaintTank.advanceAct();
            state.roundNum += 1;
            startRound();
          } else if (isHellMode() || isTitanMode() || isHeistMode() || isRooftopAdventure() || isPaintTankAdventure()) {
            if (state.roundOutcome && state.roundOutcome.replay) {
              startRound();
            } else {
              const winIdx = state.roundOutcome && state.roundOutcome.winnerIdx === 0 ? 0 : 1;
              finishMatch(isHeistMode() || isRooftopAdventure() || isPaintTankAdventure() ? winIdx : 1);
            }
          } else {
            const need = getActiveRoundsToWin();
            let winner = -1;
            if (need > 0) {
              for (let i = 0; i < state.scores.length; i++) {
                if ((state.scores[i] || 0) >= need) {
                  winner = i;
                  break;
                }
              }
            }
            if (winner >= 0) {
              finishMatch(winner);
            } else if (state.roundOutcome && state.roundOutcome.replay) {
              startRound();
            } else {
              state.roundNum += 1;
              if (isFootballMode() && state.roundOutcome) {
                state.footballKickoff = 1 - state.roundOutcome.winnerIdx;
              } else {
                const span = Math.max(1, state.pens.length);
                let nextStart = (state.startingIdx + 1) % span;
                if (state.pens[nextStart] && state.pens[nextStart].isTarget) nextStart = 0;
                state.startingIdx = nextStart;
              }
              startRound();
            }
          }
        }
      }

      particles.update(realDt * (state.turnPhase === "simulating" ? state.timeScale : 1));
    }

    updateCamera(realDt);

    if (state.screen === "menu" && isPaintTankMode() && PaintTank) {
      PaintTank.stepTank(state.pens, realDt, getActiveDesk(), false, state.time);
    }

    const lavaWarn =
      isLavaMode() && !state.openingProtected && state.lavaDelayTurns <= 0 ? 28 : 0;

    Renderer.renderFrame(ctx, {
      width: WIDTH,
      height: HEIGHT,
      desk: getActiveDesk(),
      pens: state.pens,
      orbs: state.orbs,
      blackHole: state.blackHole,
      wormholes: state.wormholes,
      lavaWarningPad: lavaWarn,
      theme: getActiveTheme(),
      ball: state.ball,
      activeIdx: state.activeIdx,
      showTurnRing: state.screen === "playing" && state.turnPhase === "aim",
      aimState: buildRenderAimState(),
      particles,
      camera: state.camera,
      time: state.time,
      openingShield: state.screen === "playing" && state.openingProtected,
      turnTimer: isTurnTimed() ? { timeLeft: state.turnTimeLeft, total: getActiveTurnSeconds() } : null,
      heist: isHeistMode() && Heist ? Heist.getSnapshot() : null,
      rooftop: isRooftopMode() && Rooftop ? Rooftop.getSnapshot() : null,
      paintTank: isPaintTankMode() && PaintTank ? PaintTank.getSnapshot() : null,
      pirates: isPiratesMode() && Pirates ? Pirates.getSnapshot() : null,
      training: isTrainingMode() && Training ? Training.getSnapshot() : null,
      batch1: state.batch1,
      batch2: state.batch2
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

  const EVENT_SPOTLIGHTS = {
    frozen: {
      emblem: "❄️",
      title: "Interstellar Ice",
      sub: "Slick cosmic ice arena with built-in power orbs.",
      badge: "COSMIC ICE",
      badgeClass: "ice",
      cta: "LAUNCH INTERSTELLAR ICE",
      highlights: ["Low-Friction Ice Glide", "Cryo Freeze & Meteor Orbs", "Gravity Nova & Stasis Shield"]
    },
    hell: {
      emblem: "🔥",
      title: "Hell Mode Gauntlet",
      sub: "Bigger volcanic arena against a 5-CPU swarm. Knock all 5 out!",
      badge: "1 VS 5 SURVIVAL",
      badgeClass: "fire",
      cta: "ENTER HELL MODE",
      highlights: ["Toggle [1] Heavy & [2] Boost", "Skip Wave, Magnet & Giant Orbs", "Grand Fireworks Victory"]
    },
    blackhole: {
      emblem: "🕳️",
      title: "Black Hole Singularity",
      sub: "Bend shots around a growing center singularity & warp through portals.",
      badge: "ORBITAL • NEW",
      badgeClass: "void",
      cta: "LAUNCH BLACK HOLE",
      highlights: ["Orbital Gravity & Void KOs", "Cosmic Wormhole Web (A ↔ B)", "White Hole Flip & Orbit Lock"]
    },
    lava: {
      emblem: "🌋",
      title: "Shrinking Lava Desk",
      sub: "Outer borders melt into magma every cycle—hold the shrinking island!",
      badge: "CRUMBLE • NEW",
      badgeClass: "magma",
      cta: "ENTER LAVA ARENA",
      highlights: ["Telegraphed Shrinking Arena", "Cool Lava & Anchor Grip Orbs", "Magma Surge & Stasis Shield"]
    },
    titan: {
      emblem: "🛡️",
      title: "Titan Boss Fight",
      sub: "Battle the Giant Colossus Solo or in 2P / 3P Co-Op with 5 Squad Powers.",
      badge: "1–3P BOSS",
      badgeClass: "titan",
      cta: "CHALLENGE THE TITAN",
      highlights: ["Solo, 2P & 3P Co-Op", "5 Powers (Heavy, Long, Boost, Breaker, Shield)", "Uses: 6 Normal / 4 Hard / 2 Nightmare"]
    },
    football: {
      emblem: "⚽",
      title: "Pen Football",
      sub: "Flick the ball • Score goals",
      badge: "PITCH • NEW",
      badgeClass: "pitch",
      cta: "KICK OFF",
      highlights: ["1v1, 2v1 & 2v2 Teams", "Goals, Kickoffs & Rotating Turns", "Friend / CPU Slot Controls"]
    },
    heist: {
      emblem: "🕵️",
      title: "Last Bench Heist",
      sub: "Win the desk fight without getting caught by the teacher.",
      badge: "STEALTH • STEP 1",
      badgeClass: "heist",
      cta: "START HEIST",
      highlights: ["Teacher Writing / Warning / Watching", "Noise Meter (0–100) & 3 Strikes", "Stage 1: Bench Rival (Solo vs CPU)"]
    },
    rooftop: {
      emblem: "🎅",
      title: "Santa's Rooftop Mayhem",
      sub: "3-Act Christmas adventure: blizzard wind, sleigh gift drops & chimney portals!",
      badge: "XMAS ADVENTURE",
      badgeClass: "festive",
      cta: "LAUNCH ROOFTOP ADVENTURE",
      highlights: ["3 Acts + Midnight Chime Boss", "Sleigh Gift Bombs & TNT Coal", "Dual Chimney Warp → Furnace KO"]
    },
    painttank: {
      emblem: "🎨",
      title: "Paint Tank",
      sub: "3-Act glass tank adventure! Round vs Flat brushes, rising tide & paint mixing.",
      badge: "3-ACT • NEW",
      badgeClass: "paint",
      cta: "DIVE INTO PAINT TANK",
      highlights: ["3 Acts: Basin • Vortex • Spill", "Player Round vs CPU Flat Brush", "Rising Tide + Chroma Geysers"]
    },
    pirates: {
      emblem: "🏴‍☠️",
      title: "Corsair's Galleon",
      sub: "Pointed-bow mirrored-hyperbola ship deck rolling on stormy ocean waves!",
      badge: "SEA • NEW",
      badgeClass: "pirate",
      cta: "SET SAIL!",
      highlights: ["Wave Tilt & Ship Anchor Grapple", "Broadside Cannons & Gold Coins", "Maelstrom Storm & Kraken Swipe"]
    }
  };

  function syncEventOptionsBar() {
    const ev = settings.eventId;
    const isHell = ev === "hell";
    const isTitan = ev === "titan";
    const isFootball = ev === "football";
    const isHeist = ev === "heist";
    const isRooftop = ev === "rooftop";
    const meta = EVENT_SPOTLIGHTS[ev] || EVENT_SPOTLIGHTS.frozen;

    evSpotlightEl.className = "event-spotlight theme-" + ev;
    evSpotEmblemEl.textContent = meta.emblem;
    evSpotTitleEl.textContent = meta.title;
    evSpotSubEl.textContent = meta.sub;
    evSpotBadgeEl.className = "event-badge " + meta.badgeClass;
    evSpotBadgeEl.textContent = meta.badge;
    btnStartEvent.textContent = meta.cta;

    evSpotHighlightsEl.innerHTML = "";
    for (let i = 0; i < meta.highlights.length; i++) {
      const span = document.createElement("span");
      span.className = "hl-chip";
      span.textContent = meta.highlights[i];
      evSpotHighlightsEl.appendChild(span);
    }

    evModeWrap.classList.toggle("hidden", isHell || isFootball || isHeist);
    evRoundsWrap.classList.toggle("hidden", isHell || isTitan || isHeist || (isRooftop && settings.eventMode === "cpu"));
    evDiffWrap.classList.toggle("hidden", isHeist || (isRooftop && settings.eventMode === "cpu"));
    evFormatWrap.classList.toggle("hidden", !isFootball);
    evSlotsWrap.classList.toggle("hidden", !isFootball);
    btnEvModeP3.classList.toggle("hidden", !isTitan && !isRooftop);

    const modeBtns = evModeSelector.querySelectorAll(".seg-btn");
    if (!isTitan && !isRooftop && settings.eventMode === "p3") {
      settings.eventMode = "cpu";
      modeBtns.forEach((b) => b.classList.toggle("active", b.getAttribute("data-mode") === "cpu"));
    }

    if (isTitan) {
      evModeLabel.textContent = "Squad";
      modeBtns[0].textContent = "Solo";
      modeBtns[1].textContent = "2P Co-Op";
      modeBtns[2].textContent = "3P Co-Op";
      evDiffWrap.style.opacity = "1";
      evDiffWrap.style.pointerEvents = "auto";
    } else if (isRooftop) {
      evModeLabel.textContent = "Format";
      modeBtns[0].textContent = "Adventure (3 Acts)";
      modeBtns[1].textContent = "2P Duel";
      modeBtns[2].textContent = "Quick CPU";
      const showDiff = settings.eventMode === "p3";
      evDiffWrap.style.opacity = showDiff ? "1" : "0.4";
      evDiffWrap.style.pointerEvents = showDiff ? "auto" : "none";
      btnStartEvent.textContent = settings.eventMode === "cpu" ? "START 3-ACT ADVENTURE" : "START ROOFTOP DUEL";
    } else {
      evModeLabel.textContent = "Mode";
      modeBtns[0].textContent = "VS CPU";
      modeBtns[1].textContent = "2 Players";
      const showDiff = isHell || settings.eventMode === "cpu";
      evDiffWrap.style.opacity = showDiff ? "1" : "0.4";
      evDiffWrap.style.pointerEvents = showDiff ? "auto" : "none";
    }

    if (isFootball) {
      const format = settings.footballFormat;
      const slotBtns = Array.from(evSlotsSelector.querySelectorAll("[data-slot]"));
      slotBtns.forEach((btn) => {
        const slot = Number(btn.getAttribute("data-slot"));
        const role = settings.footballSlots[slot] === "friend" ? "friend" : "cpu";
        const used =
          slot === 0 || slot === 1 ||
          (slot === 2 && format !== "1v1") ||
          (slot === 3 && format === "2v2");
        btn.classList.toggle("hidden", !used);
        btn.classList.toggle("is-friend", role === "friend");
        btn.classList.toggle("is-cpu", role === "cpu");
        const roleEl = btn.querySelector(".slot-role");
        if (roleEl) roleEl.textContent = role === "friend" ? "Friend" : "CPU";
      });
      const hasVisibleCpu = slotBtns.some((btn) => !btn.classList.contains("hidden") &&
        settings.footballSlots[Number(btn.getAttribute("data-slot"))] === "cpu");
      evDiffWrap.style.opacity = hasVisibleCpu ? "1" : "0.4";
      evDiffWrap.style.pointerEvents = hasVisibleCpu ? "auto" : "none";
    }

    const setupCard = document.querySelector(".event-setup-card");
    if (setupCard) setupCard.classList.toggle("compact-football", isFootball);

    const roundsLabelEl = document.getElementById("ev-rounds-label");
    const roundsBtns = document.querySelectorAll("#ev-rounds-selector .seg-btn");
    if (isFootball) {
      if (roundsLabelEl) roundsLabelEl.textContent = "Goals to Win";
      if (roundsBtns.length >= 3) {
        roundsBtns[0].textContent = "1 Goal";
        roundsBtns[1].textContent = "3 Goals";
        roundsBtns[2].textContent = "5 Goals";
      }
    } else {
      if (roundsLabelEl) roundsLabelEl.textContent = "Match Length (First To)";
      if (roundsBtns.length >= 3) {
        roundsBtns[0].textContent = "1 Win";
        roundsBtns[1].textContent = "3 Wins";
        roundsBtns[2].textContent = "5 Wins";
      }
    }

    const diffBtns = evDiffSelector.querySelectorAll(".seg-btn");
    if (isTitan) {
      evDiffLabel.textContent = "Boss Difficulty";
      diffBtns[0].textContent = "Normal (6⚡)";
      diffBtns[1].textContent = "Hard (4⚡)";
      diffBtns[2].textContent = "Nightmare (2⚡)";
    } else {
      evDiffLabel.textContent = "CPU Difficulty";
      diffBtns[0].textContent = "Easy";
      diffBtns[1].textContent = "Medium";
      diffBtns[2].textContent = "Hard";
    }
  }

  function badgeById(id) {
    for (let i = 0; i < ARENA_BADGES.length; i++) {
      if (ARENA_BADGES[i].id === id) return ARENA_BADGES[i];
    }
    return null;
  }

  function tryUnlockBadge(id, bucket) {
    if (arenaProfile.badges.indexOf(id) !== -1) return;
    arenaProfile.badges.push(id);
    const def = badgeById(id);
    if (bucket && def) bucket.push(def);
  }

  function grantRankBadges(bucket) {
    const best = arenaProfile.bestTrophies;
    if (best >= 100) tryUnlockBadge("rank_2", bucket);
    if (best >= 250) tryUnlockBadge("rank_3", bucket);
    if (best >= 450) tryUnlockBadge("rank_4", bucket);
    if (best >= 700) tryUnlockBadge("rank_5", bucket);
    if (best >= 1000) tryUnlockBadge("rank_6", bucket);
  }

  function pumpBadgeToast() {
    if (badgeToastTimer || badgeToastQueue.length === 0) return;
    const badge = badgeToastQueue.shift();
    badgeToastIconEl.textContent = badge.icon;
    badgeToastNameEl.textContent = badge.name;
    badgeToastEl.classList.remove("hidden");
    badgeToastTimer = global.setTimeout(() => {
      badgeToastEl.classList.add("hidden");
      badgeToastTimer = null;
      if (badgeToastQueue.length) global.setTimeout(pumpBadgeToast, 240);
    }, 1500);
  }

  function queueBadgeToasts(badges) {
    for (let i = 0; i < badges.length; i++) badgeToastQueue.push(badges[i]);
    pumpBadgeToast();
  }

  function settleArena(playerWon) {
    const beforeTier = getArenaTier();
    const previous = arenaProfile.trophies;
    const fresh = [];
    let bonus = 0;

    if (playerWon) {
      arenaProfile.wins += 1;
      arenaProfile.streak += 1;
      bonus = Math.min(15, Math.max(0, (arenaProfile.streak - 1) * 5));
      arenaProfile.trophies += beforeTier.winPts + bonus;
      tryUnlockBadge("first_win", fresh);
      if (arenaProfile.streak >= 3) tryUnlockBadge("streak_3", fresh);
      if (arenaProfile.streak >= 5) tryUnlockBadge("streak_5", fresh);
      if ((state.scores[0] || 0) >= 3 && (state.scores[1] || 0) === 0) tryUnlockBadge("sweep", fresh);
      if (state.stats.playerHeavy) tryUnlockBadge("heavy_hit", fresh);
      if (state.arenaSpinKo) tryUnlockBadge("spin_ko", fresh);
    } else {
      arenaProfile.losses += 1;
      arenaProfile.streak = 0;
      arenaProfile.trophies = Math.max(0, arenaProfile.trophies - beforeTier.lossPts);
    }

    arenaProfile.bestTrophies = Math.max(arenaProfile.bestTrophies, arenaProfile.trophies);
    grantRankBadges(fresh);
    writeArenaSave();
    renderArenaHub();
    if (fresh.length) queueBadgeToasts(fresh);

    const afterTier = getArenaTier();
    return {
      delta: arenaProfile.trophies - previous,
      bonus: bonus,
      beforeTier: beforeTier,
      afterTier: afterTier,
      promoted: afterTier.tier > beforeTier.tier,
      demoted: afterTier.tier < beforeTier.tier
    };
  }

  function showArenaResult(result, playerWon) {
    arenaResultBannerEl.classList.remove("hidden");
    arenaResultBannerEl.classList.toggle("win", playerWon);
    arenaResultBannerEl.classList.toggle("loss", !playerWon);
    let line = (result.delta > 0 ? "+" : "") + result.delta + " 🏆";
    if (playerWon && result.bonus > 0) line += "   streak +" + result.bonus;
    if (!playerWon && result.delta === 0) line = "0 🏆   already at 0";
    if (result.promoted) line += "\nPROMOTED  •  " + result.afterTier.name;
    if (result.demoted) line += "\nDEMOTED  •  " + result.afterTier.name;
    arenaResultBannerEl.textContent = line;
  }

  function renderArenaHub() {
    const tier = getArenaTier();
    arenaRankIconEl.textContent = tier.icon;
    arenaTierTagEl.textContent = "ARENA " + tier.tier;
    arenaRankNameEl.textContent = tier.name;
    arenaCpuLabelEl.textContent = "Opponent: " + tier.cpuName + " • First to 3";
    arenaTrophyValEl.textContent = String(arenaProfile.trophies);
    tabTrophyCount.textContent = arenaProfile.trophies + " 🏆";

    const span = tier.next > tier.min ? tier.next - tier.min : 1;
    const pct = tier.tier >= 6
      ? 100
      : Math.max(0, Math.min(100, ((arenaProfile.trophies - tier.min) / span) * 100));
    arenaProgressFillEl.style.width = pct + "%";
    arenaProgCurEl.textContent = arenaProfile.trophies + " 🏆";
    arenaProgNextEl.textContent = tier.tier >= 6
      ? "Peak rank"
      : "Next: " + ARENA_TIERS[tier.tier].name + " (" + tier.next + " 🏆)";

    arenaWlEl.textContent = arenaProfile.wins + " / " + arenaProfile.losses;
    arenaStreakEl.textContent = arenaProfile.streak + " 🔥";
    arenaBestEl.textContent = arenaProfile.bestTrophies + " 🏆";
    const nextBonus = Math.min(15, arenaProfile.streak * 5);
    arenaStakesEl.textContent = "+" + (tier.winPts + nextBonus) + " / -" + tier.lossPts;
    if (arenaBadgesCountEl) arenaBadgesCountEl.textContent = arenaProfile.badges.length + " / " + ARENA_BADGES.length;

    arenaLadderStripEl.innerHTML = "";
    for (let i = 0; i < ARENA_TIERS.length; i++) {
      const row = ARENA_TIERS[i];
      const chip = document.createElement("div");
      chip.className = "ladder-chip";
      if (arenaProfile.bestTrophies >= row.min) chip.classList.add("reached");
      if (row.tier === tier.tier) chip.classList.add("current");
      chip.title = row.name + " • " + row.cpuName + " • +" + row.winPts + " / -" + row.lossPts;
      const icon = document.createElement("span");
      icon.className = "lc-icon";
      icon.textContent = row.icon;
      chip.appendChild(icon);
      chip.appendChild(document.createTextNode(String(row.min)));
      arenaLadderStripEl.appendChild(chip);
    }

    // Render ONLY earned badges as compact icon-only buttons in the topbar
    const topBadgesEl = document.getElementById("topbar-badges");
    const popEl = document.getElementById("topbar-badge-popover");
    const tbpIcon = document.getElementById("tbp-icon");
    const tbpName = document.getElementById("tbp-name");
    const tbpReq = document.getElementById("tbp-req");
    if (topBadgesEl) {
      topBadgesEl.innerHTML = "";
      for (let i = 0; i < ARENA_BADGES.length; i++) {
        const badge = ARENA_BADGES[i];
        if (arenaProfile.badges.indexOf(badge.id) === -1) continue;
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "topbar-badge-btn";
        btn.textContent = badge.icon;
        btn.title = badge.name + " (double-tap for condition)";
        const showInfo = () => {
          if (!popEl) return;
          if (tbpIcon) tbpIcon.textContent = badge.icon;
          if (tbpName) tbpName.textContent = badge.name;
          if (tbpReq) tbpReq.textContent = "Earned: " + badge.req;
          popEl.classList.remove("hidden");
          Audio.playUiClick();
          clearTimeout(popEl._hideTimer);
          popEl._hideTimer = setTimeout(() => popEl.classList.add("hidden"), 3200);
        };
        let lastTap = 0;
        btn.addEventListener("dblclick", showInfo);
        btn.addEventListener("touchend", () => {
          const now = Date.now();
          if (now - lastTap < 320) showInfo();
          lastTap = now;
        });
        topBadgesEl.appendChild(btn);
      }
    }
    if (arenaBadgesGridEl) {
      arenaBadgesGridEl.innerHTML = "";
    }
  }

  function markSeg(containerId, attr, value) {
    const container = document.getElementById(containerId);
    if (!container) return;
    const buttons = container.querySelectorAll(".seg-btn");
    buttons.forEach((btn) => {
      btn.classList.toggle("active", btn.getAttribute(attr) === value);
    });
  }

  function syncClassicSummary() {
    settings.classicHumans = Math.max(1, Math.min(5, settings.classicHumans | 0));
    settings.classicCpus = Math.max(0, Math.min(4, settings.classicCpus | 0));
    if (settings.classicHumans + settings.classicCpus > 5) {
      settings.classicCpus = 5 - settings.classicHumans;
    }
    markSeg("classic-humans-selector", "data-humans", String(settings.classicHumans));
    markSeg("classic-cpus-selector", "data-cpus", String(settings.classicCpus));

    const total = settings.classicHumans + settings.classicCpus;
    const shown = total <= 1 ? 2 : total;
    const deskName = shown >= 5 ? "Large Desk" : shown >= 3 ? "Medium Desk" : "Compact Desk";
    const humanLabel = settings.classicHumans === 1 ? "1 Player" : settings.classicHumans + " Players";
    const cpuLabel = settings.classicCpus === 0 ? "0 CPU" : settings.classicCpus === 1 ? "1 CPU" : settings.classicCpus + " CPUs";
    let rules = settings.classicRounds === 0 ? "Endless" : "First to " + settings.classicRounds;
    if (total <= 1) rules = "Target Practice • " + rules;
    else if (total >= 3) rules = "Last Pen Standing • " + rules;

    classicSetupSummary.textContent =
      humanLabel + " + " + cpuLabel + " • " + deskName + " (" + shown + " pens) • " + rules +
      (settings.classicOpening ? " • Safe Opening" : " • Open Rails");

    document.getElementById("btn-start").textContent =
      settings.classicRounds === 0 ? "START ENDLESS PRACTICE" : "START PRACTICE MATCH";

    const hasCpu = settings.classicCpus > 0;
    classicDiffSection.style.opacity = hasCpu ? "1" : "0.4";
    classicDiffSection.style.pointerEvents = hasCpu ? "auto" : "none";
  }

  function syncSectionPanels() {
    const section = settings.section;
    const isArena = section === "arena";
    const multiPanelEl = document.getElementById("multi-panel");
    const isMulti = section !== "events";
    if (multiPanelEl) multiPanelEl.classList.toggle("hidden", !isMulti);
    classicPanel.classList.toggle("hidden", !isMulti);
    arenaPanel.classList.toggle("hidden", !isMulti);
    const secSel = document.getElementById("section-selector");
    if (secSel) {
      secSel.querySelectorAll(".tab-btn").forEach((btn) => {
        const s = btn.getAttribute("data-section");
        btn.classList.toggle("active", s === "multi" ? isMulti : s === section);
      });
    }
    eventsPanel.classList.toggle("hidden", section !== "events");
    menuCard.classList.add("events-wide");

    const timerBar = document.getElementById("turn-timer-bar");
    const arenaTimerLock = document.getElementById("arena-timer-lock");
    if (timerBar) timerBar.classList.toggle("hidden", isArena);
    if (arenaTimerLock) arenaTimerLock.classList.toggle("hidden", !isArena);

    if (section === "events") syncEventOptionsBar();
    if (section === "arena") renderArenaHub();
    syncClassicSummary();
    refreshMenuPreview();
  }

  function refreshMenuPreview() {
    if (state.screen === "menu") {
      if (isRooftopMode() && Rooftop) {
        Rooftop.resetMatch(isRooftopAdventure(), 0);
        Rooftop.setupAct(getActiveDesk(), false);
      }
      if (isPaintTankMode() && PaintTank) {
        PaintTank.reset(getActiveDesk());
      }
      setupEventArena();
      spawnRoundPens();
    }
  }

  bindGroup("section-selector", ".tab-btn", "data-section", (section) => {
    settings.section = section === "multi" ? "classic" : section;
    syncSectionPanels();
  });

  // Training Ground Setup Modal & Live Guides Button
  const tsOverlay = document.getElementById("training-setup-overlay");
  const tsOpts = {
    drillId: "spin",
    cpuEnabled: false,
    cpuLevel: "beginner",
    showSpinGuides: true,
    showGhost: true,
    showRuler: true,
    usePost: true,
    useBumpers: false,
    dummyCount: 1
  };
  function syncTrainingSetupUI() {
    document.querySelectorAll("#ts-drill-selector .ts-btn").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-ts-drill") === tsOpts.drillId);
    });
    document.querySelectorAll("#ts-cpu-toggle .ts-btn").forEach((b) => {
      b.classList.toggle("active", (b.getAttribute("data-ts-cpu") === "on") === tsOpts.cpuEnabled);
    });
    document.querySelectorAll("#ts-cpu-level .ts-btn").forEach((b) => {
      b.classList.toggle("active", b.getAttribute("data-ts-level") === tsOpts.cpuLevel);
    });
    document.querySelectorAll("#ts-dummy-count .ts-btn").forEach((b) => {
      b.classList.toggle("active", Number(b.getAttribute("data-ts-dummies")) === tsOpts.dummyCount);
    });
    const lvWrap = document.getElementById("ts-cpu-level-wrap");
    if (lvWrap) lvWrap.classList.toggle("disabled", !tsOpts.cpuEnabled);
    const dumRow = document.getElementById("ts-dummy-row");
    if (dumRow) dumRow.classList.toggle("disabled", tsOpts.cpuEnabled);
    const chkPost = document.getElementById("ts-chk-post");
    const chkBump = document.getElementById("ts-chk-bumpers");
    const chkSpin = document.getElementById("ts-chk-spin");
    const chkGhost = document.getElementById("ts-chk-ghost");
    const chkRuler = document.getElementById("ts-chk-ruler");
    if (chkPost) chkPost.checked = tsOpts.usePost;
    if (chkBump) chkBump.checked = tsOpts.useBumpers;
    if (chkSpin) chkSpin.checked = tsOpts.showSpinGuides;
    if (chkGhost) chkGhost.checked = tsOpts.showGhost;
    if (chkRuler) chkRuler.checked = tsOpts.showRuler;
  }

  const btnOpenTraining = document.getElementById("btn-open-training");
  if (btnOpenTraining && tsOverlay) {
    btnOpenTraining.addEventListener("click", () => {
      Audio.playUiClick();
      syncTrainingSetupUI();
      tsOverlay.classList.remove("hidden");
    });
  }
  const closeTraining = () => {
    Audio.playUiClick();
    if (tsOverlay) tsOverlay.classList.add("hidden");
  };
  const btnCloseTs = document.getElementById("btn-close-training");
  const btnBackTs = document.getElementById("btn-back-training");
  if (btnCloseTs) btnCloseTs.addEventListener("click", closeTraining);
  if (btnBackTs) btnBackTs.addEventListener("click", closeTraining);

  document.querySelectorAll("#ts-drill-selector .ts-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      Audio.playUiClick();
      tsOpts.drillId = btn.getAttribute("data-ts-drill") || "spin";
      tsOpts.usePost = tsOpts.drillId === "spin";
      tsOpts.useBumpers = tsOpts.drillId === "free";
      tsOpts.dummyCount = tsOpts.drillId === "power" ? 0 : tsOpts.drillId === "free" ? 2 : 1;
      syncTrainingSetupUI();
    });
  });
  document.querySelectorAll("#ts-cpu-toggle .ts-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      Audio.playUiClick();
      tsOpts.cpuEnabled = btn.getAttribute("data-ts-cpu") === "on";
      syncTrainingSetupUI();
    });
  });
  document.querySelectorAll("#ts-cpu-level .ts-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      Audio.playUiClick();
      tsOpts.cpuLevel = btn.getAttribute("data-ts-level") || "beginner";
      syncTrainingSetupUI();
    });
  });
  document.querySelectorAll("#ts-dummy-count .ts-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      Audio.playUiClick();
      tsOpts.dummyCount = Number(btn.getAttribute("data-ts-dummies")) || 0;
      syncTrainingSetupUI();
    });
  });

  const btnStartTs = document.getElementById("btn-start-training");
  if (btnStartTs) {
    btnStartTs.addEventListener("click", () => {
      Audio.playUiClick();
      tsOpts.showSpinGuides = !!(document.getElementById("ts-chk-spin") && document.getElementById("ts-chk-spin").checked);
      tsOpts.showGhost = !!(document.getElementById("ts-chk-ghost") && document.getElementById("ts-chk-ghost").checked);
      tsOpts.showRuler = !!(document.getElementById("ts-chk-ruler") && document.getElementById("ts-chk-ruler").checked);
      tsOpts.usePost = !!(document.getElementById("ts-chk-post") && document.getElementById("ts-chk-post").checked);
      tsOpts.useBumpers = !!(document.getElementById("ts-chk-bumpers") && document.getElementById("ts-chk-bumpers").checked);
      if (tsOverlay) tsOverlay.classList.add("hidden");
      settings.trainingOptions = { ...tsOpts };
      settings.trainingDrill = tsOpts.drillId;
      settings.section = "training";
      startNewMatch();
      const dr = Training ? Training.getDrill(tsOpts.drillId) : null;
      if (dr) {
        const opp = tsOpts.cpuEnabled ? " • VS " + tsOpts.cpuLevel.toUpperCase() + " CPU" : "";
        controlBarEl.textContent = dr.icon + " " + dr.label + opp + " — " + dr.hint + "  •  G Guides  •  R Reset  •  Esc Menu";
      }
    });
  }

  const btnHudGuides = document.getElementById("btn-hud-guides");
  if (btnHudGuides) {
    btnHudGuides.addEventListener("click", () => {
      if (!isTrainingMode() || !Training) return;
      const on = Training.toggleGuides();
      Audio.playUiClick();
      const dot = btnHudGuides.querySelector(".state-dot");
      if (dot) dot.classList.toggle("on", on);
      updateEventMeter();
      particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.22, on ? "SPIN GUIDES ON" : "SPIN GUIDES OFF", on ? "#fde047" : "#cbd5e1");
    });
  }

  bindGroup("event-selector", ".event-row", "data-event", (evId) => {
    settings.eventId = evId;
    syncEventOptionsBar();
    refreshMenuPreview();
  });

  bindGroup("classic-humans-selector", ".seg-btn", "data-humans", (value) => {
    settings.classicHumans = Number(value) || 1;
    if (settings.classicHumans + settings.classicCpus > 5) {
      settings.classicCpus = 5 - settings.classicHumans;
    }
    syncClassicSummary();
    refreshMenuPreview();
  });

  bindGroup("classic-cpus-selector", ".seg-btn", "data-cpus", (value) => {
    settings.classicCpus = Number(value);
    if (!Number.isFinite(settings.classicCpus)) settings.classicCpus = 0;
    if (settings.classicHumans + settings.classicCpus > 5) {
      settings.classicHumans = Math.max(1, 5 - settings.classicCpus);
    }
    syncClassicSummary();
    refreshMenuPreview();
  });

  bindGroup("classic-diff-selector", ".seg-btn", "data-diff", (diff) => {
    settings.classicDifficulty = diff;
  });

  bindGroup("classic-theme-selector", ".seg-btn", "data-ctheme", (theme) => {
    settings.classicTheme = theme;
    refreshMenuPreview();
  });

  bindGroup("classic-rounds-selector", ".seg-btn", "data-rounds", (rounds) => {
    const parsed = Number(rounds);
    settings.classicRounds = Number.isFinite(parsed) ? parsed : 3;
    syncClassicSummary();
  });

  bindGroup("classic-opening-selector", ".seg-btn", "data-opening", (opening) => {
    settings.classicOpening = opening !== "off";
    syncClassicSummary();
  });

  bindGroup("ev-mode-selector", ".seg-btn", "data-mode", (mode) => {
    settings.eventMode = mode;
    syncEventOptionsBar();
    refreshMenuPreview();
  });

  bindGroup("ev-diff-selector", ".seg-btn", "data-diff", (diff) => {
    settings.eventDifficulty = diff;
  });

  bindGroup("ev-rounds-selector", ".seg-btn", "data-rounds", (rounds) => {
    settings.eventRounds = Number(rounds) || 3;
  });

  bindGroup("ev-format-selector", ".seg-btn", "data-format", (format) => {
    settings.footballFormat = format;
    syncEventOptionsBar();
    refreshMenuPreview();
  });

  bindGroup("turn-timer-selector", ".seg-btn", "data-timer", (sec) => {
    settings.turnSeconds = Number(sec);
    if (Number.isNaN(settings.turnSeconds)) settings.turnSeconds = 8;
  });

  evSlotsSelector.querySelectorAll("[data-slot]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const slot = Number(btn.getAttribute("data-slot"));
      settings.footballSlots[slot] = settings.footballSlots[slot] === "friend" ? "cpu" : "friend";
      syncEventOptionsBar();
      refreshMenuPreview();
    });
  });

  btnPwrHeavy.addEventListener("click", toggleHeavyMode);
  btnPwrBoost.addEventListener("click", toggleBoostMode);

  titanPowersHudEl.querySelectorAll(".titan-pwr").forEach((btn) => {
    btn.addEventListener("click", () => {
      selectTitanPower(btn.getAttribute("data-tpower"));
    });
  });

  document.getElementById("btn-start").addEventListener("click", () => {
    Audio.playUiClick();
    startNewMatch();
  });

  btnStartEvent.addEventListener("click", () => {
    Audio.playUiClick();
    startNewMatch();
  });

  document.getElementById("btn-start-arena").addEventListener("click", () => {
    settings.section = "arena";
    Audio.playUiClick();
    startNewMatch();
  });

  document.getElementById("btn-reset-arena").addEventListener("click", () => {
    Audio.playUiClick();
    const ok = global.confirm("Reset Arena trophies, win record, and badges?");
    if (!ok) return;
    arenaProfile = { trophies: 0, bestTrophies: 0, wins: 0, losses: 0, streak: 0, badges: [] };
    writeArenaSave();
    renderArenaHub();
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

  // Game Guide Dashboard tab switcher
  document.querySelectorAll("#gd-tabs .gd-tab").forEach((tabBtn) => {
    tabBtn.addEventListener("click", () => {
      Audio.playUiClick();
      const target = tabBtn.getAttribute("data-gd-tab");
      document.querySelectorAll("#gd-tabs .gd-tab").forEach((b) => {
        b.classList.toggle("active", b === tabBtn);
      });
      document.querySelectorAll("#guide-dashboard .gd-pane").forEach((pane) => {
        pane.classList.toggle("active", pane.getAttribute("data-gd-pane") === target);
      });
    });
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
    if (isRooftopMode() && Rooftop && state.rooftopRetryAct) {
      const snap = Rooftop.getSnapshot();
      state.rooftopStartAct = snap ? Math.max(0, snap.actId - 1) : 0;
    }
    startNewMatch();
  });

  document.getElementById("btn-over-menu").addEventListener("click", () => {
    Audio.playUiClick();
    returnToMenu();
  });

  firstHintEl.addEventListener("click", dismissFirstHint);

  if (btnSpinMinusEl) {
    btnSpinMinusEl.addEventListener("click", (ev) => {
      ev.stopPropagation();
      Audio.unlock();
      adjustSpin(-1);
    });
  }

  if (btnSpinPlusEl) {
    btnSpinPlusEl.addEventListener("click", (ev) => {
      ev.stopPropagation();
      Audio.unlock();
      adjustSpin(1);
    });
  }

  if (mobileCancelAimEl) {
    mobileCancelAimEl.addEventListener("pointerdown", (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
      Audio.unlock();
      cancelActiveAim();
      haptic(10);
    });
  }

  if (btnDismissRotateEl && rotateOverlayEl) {
    btnDismissRotateEl.addEventListener("click", () => {
      Audio.unlock();
      Audio.playUiClick();
      document.body.classList.add("rotate-dismissed");
    });
  }

  // Hide fullscreen button gracefully if browser does not support it (e.g., iOS Safari)
  const fsBtnEl = document.getElementById("btn-menu-fs");
  if (fsBtnEl && isTouchDevice && !document.fullscreenEnabled && !(global.electronAPI && global.electronAPI.toggleFullscreen)) {
    fsBtnEl.classList.add("hidden");
  }

  // ---------------- BOOT ----------------

  global.addEventListener("resize", fitStage);
  if (global.visualViewport) {
    global.visualViewport.addEventListener("resize", fitStage);
  }
  global.addEventListener("orientationchange", () => {
    setTimeout(fitStage, 120);
  });
  fitStage();
  syncAudioButtons();
  syncEventOptionsBar();
  grantRankBadges(null);
  writeArenaSave();
  renderArenaHub();
  syncClassicSummary();
  setupEventArena();
  spawnRoundPens();
  global.requestAnimationFrame(gameLoop);
})(window);
