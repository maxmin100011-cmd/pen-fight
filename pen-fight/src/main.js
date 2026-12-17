/**
 * main.js
 * Game state machine for Classic Mode and 5 Events:
 * Interstellar Ice, Hell Mode (1v5), Black Hole Singularity, Shrinking Lava Desk, and Titan Boss Fight.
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
    { id: "rank_2", icon: "📘", name: "Varsity Flicker", req: "Reach 100 🏆" },
    { id: "rank_3", icon: "❄️", name: "Frost Striker", req: "Reach 250 🏆" },
    { id: "rank_4", icon: "🌋", name: "Magma Contender", req: "Reach 450 🏆" },
    { id: "rank_5", icon: "🕳️", name: "Void Master", req: "Reach 700 🏆" },
    { id: "rank_6", icon: "👑", name: "Grand Champion", req: "Reach 1000 🏆" },
    { id: "streak_3", icon: "⚡", name: "Hot Streak", req: "3 Win Streak" },
    { id: "streak_5", icon: "🔥", name: "Unstoppable", req: "5 Win Streak" },
    { id: "sweep", icon: "🧹", name: "Clean Sweep", req: "Win 3–0" },
    { id: "heavy_hit", icon: "💥", name: "Heavy Hitter", req: "90%+ Hit" },
    { id: "spin_ko", icon: "🌀", name: "Spin Artist", req: "±4/5 Spin KO" }
  ];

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
    eventRounds: 3
  };

  const particles = Particles.createParticleSystem();

  const state = {
    screen: "menu",     // "menu" | "playing" | "paused" | "gameover"
    turnPhase: "aim",   // "aim" | "simulating" | "round_end" | "grand_celebration"
    roundNum: 1,
    roundTurns: 0,
    openingProtected: true,
    startingIdx: 0,
    activeIdx: 0,
    cpuQueue: [],
    skipNextCpuWave: false,
    scores: [0, 0],
    classicScores: [0, 0, 0, 0, 0],
    lastFlickSpin: 0,
    lastRoundSpinKo: false,
    pens: [],
    orbs: [],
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

  function getActiveTheme() {
    if (isClassicMode()) return settings.classicTheme;
    if (isArenaMode()) return getArenaTier().theme;
    return getActiveEvent();
  }

  function getActiveDesk() {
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
    if (isClassicMode()) return settings.classicCpus > 0 ? "cpu" : "p2";
    if (isArenaMode()) return "cpu";
    if (isHellMode()) return "hell";
    return settings.eventMode;
  }

  function getActiveDifficulty() {
    if (isClassicMode()) return settings.classicDifficulty;
    if (isArenaMode()) return getArenaTier().cpuDiff;
    return settings.eventDifficulty;
  }

  function getActiveRoundsToWin() {
    if (isArenaMode()) return 3;
    if (isHellMode() || isTitanMode()) return 1;
    return isClassicMode() ? settings.classicRounds : settings.eventRounds;
  }

  function areOrbsEnabled() {
    return settings.section === "events";
  }

  function getActiveFrictionProfile() {
    const theme = getActiveTheme();
    if (theme === "frozen" || theme === "blackhole") return Physics.FRICTION_PROFILES.frozen;
    if (theme === "hell") return Physics.FRICTION_PROFILES.hell;
    return Physics.FRICTION_PROFILES.classic;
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

  function updateEventMeter() {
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

    if (hell) {
      p1NameEl.textContent = "You (Challenger)";
      p2NameEl.textContent = "5 CPUs (" + diffCap + ") • " + getAliveCpus().length + "/5";
    } else if (titan) {
      const squadCount = getTitanBossIndex();
      p1NameEl.textContent =
        squadCount === 3 ? "3P Co-Op Squad" : squadCount === 2 ? "P1 + P2 Co-Op" : "Challenger";
      p2NameEl.textContent = "THE TITAN (" + state.bossArmor + "/3 Armor)";
    } else {
      p1NameEl.textContent = "Player 1";
      p2NameEl.textContent =
        getActiveMode() === "cpu" ? "CPU (" + diffCap + ")" : "Player 2";
    }

    buildScorePips();
    updateEventMeter();

    const shieldSuffix = state.openingProtected ? " • SAFE OPENING (NO OUT)" : "";
    if (hell) {
      roundLabelEl.textContent = "HELL MODE (1 VS 5) • SURVIVAL" + shieldSuffix;
    } else if (titan) {
      roundLabelEl.textContent = "TITAN BOSS BATTLE • " + diffCap.toUpperCase() + shieldSuffix;
    } else {
      roundLabelEl.textContent =
        "ROUND " + state.roundNum + " • FIRST TO " + getActiveRoundsToWin() + shieldSuffix;
    }

    if (state.turnPhase === "grand_celebration") {
      turnBannerEl.className = "turn-banner p1-turn";
      turnBannerEl.textContent = titan ? "TITAN DEFEATED!" : "HELL CONQUERED! 5/5!";
    } else if (state.turnPhase === "round_end" && state.roundOutcome) {
      turnBannerEl.className = "turn-banner neutral";
      if (state.roundOutcome.replay) {
        turnBannerEl.textContent = "DOUBLE RING-OUT • REPLAY!";
      } else if (state.roundOutcome.winnerIdx === 0) {
        turnBannerEl.className = "turn-banner p1-turn";
        turnBannerEl.textContent = "PLAYER 1 SCORES!";
      } else {
        turnBannerEl.className = "turn-banner p2-turn";
        turnBannerEl.textContent = hell
          ? "SWARM WINS!"
          : titan
          ? "TITAN CRUSHED YOU!"
          : (getActiveMode() === "cpu" ? "CPU" : "PLAYER 2") + " SCORES!";
      }
    } else if (state.turnPhase === "simulating") {
      turnBannerEl.className = "turn-banner neutral";
      turnBannerEl.textContent = "IN MOTION...";
    } else {
      const isHuman = isHumanTurn();
      turnBannerEl.className = "turn-banner " + (isHuman ? "p1-turn" : "p2-turn");
      if (titan && state.activeIdx === getTitanBossIndex()) {
        turnBannerEl.textContent = state.bossQuakeArmed
          ? "⚠ TITAN CHARGING QUAKE!"
          : "TITAN BOSS TURN!";
      } else if (titan && getTitanBossIndex() > 1) {
        turnBannerEl.textContent = "PLAYER " + (state.activeIdx + 1) + "'S TURN";
      } else if (state.activeIdx === 0) {
        turnBannerEl.textContent = hell || titan ? "YOUR FLICK" : "PLAYER 1'S TURN";
      } else if (hell) {
        turnBannerEl.textContent = "CPU #" + state.activeIdx + " WAVE!";
      } else {
        turnBannerEl.textContent =
          getActiveMode() === "cpu" ? "CPU THINKING..." : "PLAYER 2'S TURN";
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
      triggerSlowMo(bossPen.x, bossPen.y);
      particles.spawnCallout(bossPen.x, bossPen.y - 36, "TITAN SHATTERED!", "#fde047");
    } else {
      particles.spawnCallout(
        bossPen.x,
        bossPen.y - 36,
        "ARMOR BROKEN! (" + state.bossArmor + " LEFT)",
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
    state.blackHole = null;
    state.wormholes = null;
    state.lavaDesk = null;
    state.collapsePhase = 1;
    state.whiteHoleTurns = 0;
    state.lavaCycleCounter = 0;
    state.lavaDelayTurns = 0;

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
  }

  function spawnRoundPens() {
    const desk = getActiveDesk();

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

    // Standard 2-pen setup (Classic, Frozen, Black Hole, Lava)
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
    state.kbd.active = false;
    state.kbd.charging = false;
    state.kbd.power = 0;
    state.kbd.chargeDir = 1;
    state.spinLevel = 0;
    state.titanSelectedPower = null;

    if (state.pens.length >= 2) {
      const me = state.pens[state.activeIdx];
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
    setupEventArena();
    spawnRoundPens();
    state.orbs = [];

    state.turnPhase = "aim";
    state.roundTurns = 0;
    state.openingProtected = true;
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

    state.activeIdx = isHellMode() || isTitanMode() ? 0 : state.startingIdx;
    resetAimInputs();
    updateHud();
  }

  function startNewMatch() {
    Audio.unlock();
    state.scores = [0, 0];
    state.roundNum = 1;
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
      : isTitanMode()
      ? "Drag or Arrows+Space to Flick • Keys [1-5] Squad Powers • Q/E or Scroll for Spin • R Restart • F11 Fullscreen"
      : "Drag back from your pen (or Arrows + hold Space) • Q/E or Scroll for Spin • Right-Click to cancel • R Restart • F11 Fullscreen";

    startRound();
    showFirstHintIfNeeded();
  }

  function returnToMenu() {
    state.screen = "menu";
    hudEl.classList.add("hidden");
    aimHudEl.classList.add("hidden");
    powerModeHudEl.classList.add("hidden");
    titanPowersHudEl.classList.add("hidden");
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
    aimHudEl.classList.add("hidden");
    powerModeHudEl.classList.add("hidden");
    titanPowersHudEl.classList.add("hidden");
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
    if (isTitanMode()) return state.activeIdx < getTitanBossIndex();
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

  function selectTitanPower(powerKey) {
    if (!isTitanMode() || !isHumanTurn() || state.titanCharges <= 0) return;
    state.titanSelectedPower = state.titanSelectedPower === powerKey ? null : powerKey;
    Audio.playUiClick();
    syncTitanPowerButtons();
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
    if (wasFrozen) {
      pen.frozenTurns = Math.max(0, pen.frozenTurns - 1);
      particles.spawnCallout(pen.x, pen.y - 34, "FROSTED FLICK!", "#bae6fd");
    }
    Audio.playFlick(power);

    state.stats.turns += 1;
    state.roundTurns += 1;
    state.turnPhase = "simulating";
    state.mouseDrag.active = false;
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
    state.mouseDrag.active = false;
    state.mouseDrag.power = 0;

    if (power >= 0.06) {
      executeFlick(angle, power, state.spinLevel);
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
    const cpu = state.cpuState;
    const hell = isHellMode();
    const thinkDelay = hell ? 0.18 : 0.48;
    const aimDuration = hell ? 0.25 : 0.52;

    cpu.timer += realDt;

    if (!cpu.planned && cpu.timer >= thinkDelay) {
      const cpuPen = state.pens[state.activeIdx];
      // Pick closest alive human target
      const humans = isTitanMode() ? getAliveHumans() : [0];
      let targetPen = state.pens[humans[0] || 0];
      let bestDist = Infinity;
      for (const hIdx of humans) {
        const d = Math.hypot(state.pens[hIdx].x - cpuPen.x, state.pens[hIdx].y - cpuPen.y);
        if (d < bestDist) {
          bestDist = d;
          targetPen = state.pens[hIdx];
        }
      }

      cpu.planned = CPU.chooseShot(cpuPen, targetPen, getActiveDifficulty(), {
        allowRingOut: !state.openingProtected,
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
        Audio.playFall();
        particles.spawnCallout(p.x, p.y - 26, "LAVA MELT!", "#fca5a5");
      }
    }
  }

  function handleEventTurnTicks() {
    if (isBlackHoleMode() && state.blackHole) {
      if (state.whiteHoleTurns > 0) {
        state.whiteHoleTurns -= 1;
        if (state.whiteHoleTurns === 0) state.blackHole.whiteHole = false;
      }
      if (!state.openingProtected && state.roundTurns % 3 === 0 && state.collapsePhase < 3) {
        state.collapsePhase += 1;
        state.blackHole.horizon += 8;
        state.blackHole.strength += 155;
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

      state.activeIdx = 0;
      state.turnPhase = "aim";
      resetAimInputs();
      updateHud();
      return;
    }

    // ---- STANDARD 2-PEN RESOLUTION (Classic, Ice, Black Hole, Shrinking Lava) ----
    handleEventTurnTicks();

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

      if (state.turnPhase === "aim") {
        if (isHumanTurn()) {
          updateHumanAim(realDt);
        } else {
          updateCpuTurn(realDt);
        }
      } else if (state.turnPhase === "simulating") {
        const simDt = realDt * state.timeScale;
        const { collisions, newRingOuts, wallBounces, shieldSaves, warps } = Physics.stepWorld(
          state.pens,
          simDt,
          {
            allowRingOut: !state.openingProtected,
            frictionProfile: getActiveFrictionProfile(),
            desk: getActiveDesk(),
            blackHole: state.blackHole,
            wormholes: state.wormholes
          }
        );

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

        // Opening rail bounces
        for (const wb of wallBounces) {
          if (state.clackCooldown <= 0) {
            particles.spawnImpact(wb.x, wb.y, wb.nx, wb.ny, wb.impactSpeed * 0.7);
            triggerShake(Math.min(7, wb.impactSpeed * 0.01));
            Audio.playWallBounce(wb.impactSpeed);
            state.clackCooldown = 0.06;
          }
        }

        // Pen-to-pen collisions + Boost Blast + Titan Breaker hits
        for (const c of collisions) {
          const hitPct = Math.min(100, Math.round((c.impactSpeed / 900) * 100));
          if (hitPct > state.stats.strongestHit) state.stats.strongestHit = hitPct;

          particles.spawnImpact(c.x, c.y, c.nx, c.ny, c.impactSpeed);
          triggerShake(Math.min(14, c.impactSpeed * 0.016));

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

        // Ring-out / Void KO juice & slow-mo finisher
        if (newRingOuts.length >= 2 && isHellMode()) {
          state.stats.multiKOs += 1;
          particles.spawnCallout(WIDTH * 0.5, HEIGHT * 0.28, "MULTI KO!", "#fde047");
        }
        for (const fellPen of newRingOuts) {
          if (fellPen.voidFell) {
            Audio.playVoidSuck();
            particles.spawnCosmicBurst(fellPen.x, fellPen.y, "#c084fc", 150);
          } else {
            Audio.playFall();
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
          if (isHellMode() || isTitanMode()) {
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
    }
  };

  function syncEventOptionsBar() {
    const ev = settings.eventId;
    const isHell = ev === "hell";
    const isTitan = ev === "titan";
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

    evModeWrap.classList.toggle("hidden", isHell);
    evRoundsWrap.classList.toggle("hidden", isHell || isTitan);
    btnEvModeP3.classList.toggle("hidden", !isTitan);

    const modeBtns = evModeSelector.querySelectorAll(".seg-btn");
    if (!isTitan && settings.eventMode === "p3") {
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
    } else {
      evModeLabel.textContent = "Mode";
      modeBtns[0].textContent = "VS CPU";
      modeBtns[1].textContent = "2 Players";
      const showDiff = isHell || settings.eventMode === "cpu";
      evDiffWrap.style.opacity = showDiff ? "1" : "0.4";
      evDiffWrap.style.pointerEvents = showDiff ? "auto" : "none";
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

  function refreshMenuPreview() {
    if (state.screen === "menu") {
      setupEventArena();
      spawnRoundPens();
    }
  }

  bindGroup("section-selector", ".tab-btn", "data-section", (section) => {
    settings.section = section;
    classicPanel.classList.toggle("hidden", section !== "classic");
    eventsPanel.classList.toggle("hidden", section !== "events");
    menuCard.classList.toggle("events-wide", section === "events");
    syncEventOptionsBar();
    refreshMenuPreview();
  });

  bindGroup("event-selector", ".event-row", "data-event", (evId) => {
    settings.eventId = evId;
    syncEventOptionsBar();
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
  syncEventOptionsBar();
  setupEventArena();
  spawnRoundPens();
  global.requestAnimationFrame(gameLoop);
})(window);
