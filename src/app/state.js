/**
 * src/app/state.js
 * Constants, config tables, cached DOM elements, shared mutable game/UI state, save/load helpers, and PenFight.App namespace setup.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const App = (PenFight.App = PenFight.App || {});
  const { Particles } = PenFight;

  App.WIDTH = 1280;
  App.HEIGHT = 720;

  // Touch capability detection (evaluated once on boot)
  App.isTouchDevice =
    typeof global.matchMedia === "function"
      ? global.matchMedia("(pointer: coarse)").matches &&
        !global.matchMedia("(hover: hover) and (pointer: fine)").matches
      : "ontouchstart" in global || navigator.maxTouchPoints > 0;
  if (App.isTouchDevice) {
    document.body.classList.add("is-touch");
  }

  // Cached DOM references
  App.els = {
    stageEl: document.getElementById("stage"),
    canvas: document.getElementById("game-canvas"),
    ctx: null,
    hudEl: document.getElementById("hud"),
    aimHudEl: document.getElementById("aim-hud"),
    powerModeHudEl: document.getElementById("power-mode-hud"),
    titanPowersHudEl: document.getElementById("titan-powers-hud"),
    titanChargesLabelEl: document.getElementById("titan-charges-label"),
    controlBarEl: document.getElementById("control-bar"),
    firstHintEl: document.getElementById("first-hint"),
    p1NameEl: document.getElementById("p1-name"),
    p2NameEl: document.getElementById("p2-name"),
    p1PipsEl: document.getElementById("p1-pips"),
    p2PipsEl: document.getElementById("p2-pips"),
    roundLabelEl: document.getElementById("round-label"),
    turnBannerEl: document.getElementById("turn-banner"),
    eventMeterEl: document.getElementById("event-meter"),
    heistHudEl: document.getElementById("heist-hud"),
    heistTeacherPillEl: document.getElementById("heist-teacher-pill"),
    heistNoiseFillEl: document.getElementById("heist-noise-fill"),
    heistNoiseValEl: document.getElementById("heist-noise-val"),
    heistP1StrikesEl: document.getElementById("heist-p1-strikes"),
    heistP2StrikesEl: document.getElementById("heist-p2-strikes"),
    rooftopHudEl: document.getElementById("rooftop-hud"),
    rooftopActPillEl: document.getElementById("rooftop-act-pill"),
    rooftopClockPillEl: document.getElementById("rooftop-clock-pill"),
    rooftopWindArrowEl: document.getElementById("rooftop-wind-arrow"),
    rooftopWindTextEl: document.getElementById("rooftop-wind-text"),
    rooftopChimneyPillEl: document.getElementById("rooftop-chimney-pill"),
    spinValueEl: document.getElementById("spin-value"),
    powerFillEl: document.getElementById("power-fill"),
    powerValueEl: document.getElementById("power-value"),
    btnPwrHeavy: document.getElementById("btn-pwr-heavy"),
    btnPwrBoost: document.getElementById("btn-pwr-boost"),
    menuOverlay: document.getElementById("menu-overlay"),
    menuCard: document.getElementById("menu-card"),
    howtoOverlay: document.getElementById("howto-overlay"),
    pauseOverlay: document.getElementById("pause-overlay"),
    gameoverOverlay: document.getElementById("gameover-overlay"),
    gameoverCard: document.getElementById("gameover-card"),
    classicPanel: document.getElementById("classic-panel"),
    arenaPanel: document.getElementById("arena-panel"),
    eventsPanel: document.getElementById("events-panel"),
    classicDiffSection: document.getElementById("classic-diff-section"),
    classicSetupSummary: document.getElementById("classic-setup-summary"),
    tabTrophyCount: document.getElementById("tab-trophy-count"),
    arenaRankIconEl: document.getElementById("arena-rank-icon"),
    arenaTierTagEl: document.getElementById("arena-tier-tag"),
    arenaRankNameEl: document.getElementById("arena-rank-name"),
    arenaCpuLabelEl: document.getElementById("arena-cpu-label"),
    arenaTrophyValEl: document.getElementById("arena-trophy-val"),
    arenaProgressFillEl: document.getElementById("arena-progress-fill"),
    arenaProgCurEl: document.getElementById("arena-prog-cur"),
    arenaProgNextEl: document.getElementById("arena-prog-next"),
    arenaWlEl: document.getElementById("arena-wl"),
    arenaStreakEl: document.getElementById("arena-streak"),
    arenaBestEl: document.getElementById("arena-best"),
    arenaStakesEl: document.getElementById("arena-stakes"),
    arenaLadderStripEl: document.getElementById("arena-ladder-strip"),
    arenaBadgesCountEl: document.getElementById("arena-badges-count"),
    arenaBadgesGridEl: document.getElementById("arena-badges-grid"),
    arenaResultBannerEl: document.getElementById("arena-result-banner"),
    badgeToastEl: document.getElementById("badge-toast"),
    badgeToastIconEl: document.getElementById("badge-toast-icon"),
    badgeToastNameEl: document.getElementById("badge-toast-name"),
    evModeWrap: document.getElementById("ev-mode-wrap"),
    evModeLabel: document.getElementById("ev-mode-label"),
    evModeSelector: document.getElementById("ev-mode-selector"),
    btnEvModeP3: document.getElementById("btn-ev-mode-p3"),
    evDiffWrap: document.getElementById("ev-diff-wrap"),
    evDiffLabel: document.getElementById("ev-diff-label"),
    evDiffSelector: document.getElementById("ev-diff-selector"),
    evRoundsWrap: document.getElementById("ev-rounds-wrap"),
    evFormatWrap: document.getElementById("ev-format-wrap"),
    evFormatSelector: document.getElementById("ev-format-selector"),
    evSlotsWrap: document.getElementById("ev-slots-wrap"),
    evSlotsSelector: document.getElementById("ev-slots-selector"),
    evSpotlightEl: document.getElementById("ev-spotlight"),
    evSpotEmblemEl: document.getElementById("ev-spot-emblem"),
    evSpotTitleEl: document.getElementById("ev-spot-title"),
    evSpotSubEl: document.getElementById("ev-spot-sub"),
    evSpotBadgeEl: document.getElementById("ev-spot-badge"),
    evSpotHighlightsEl: document.getElementById("ev-spot-highlights"),
    btnStartEvent: document.getElementById("btn-start-event"),
    btnHudSfx: document.getElementById("btn-hud-sfx"),
    btnHudBgm: document.getElementById("btn-hud-bgm"),
    btnMenuSfx: document.getElementById("btn-menu-sfx"),
    btnMenuBgm: document.getElementById("btn-menu-bgm"),
    btnPauseSfx: document.getElementById("btn-pause-sfx"),
    btnPauseBgm: document.getElementById("btn-pause-bgm"),
    mobileCancelAimEl: document.getElementById("mobile-cancel-aim"),
    btnSpinMinusEl: document.getElementById("btn-spin-minus"),
    btnSpinPlusEl: document.getElementById("btn-spin-plus"),
    rotateOverlayEl: document.getElementById("rotate-overlay"),
    btnDismissRotateEl: document.getElementById("btn-dismiss-rotate"),
    tsOverlay: document.getElementById("training-setup-overlay"),
    btnOpenTraining: document.getElementById("btn-open-training"),
    btnCloseTs: document.getElementById("btn-close-training"),
    btnBackTs: document.getElementById("btn-back-training"),
    btnStartTs: document.getElementById("btn-start-training"),
    btnHudGuides: document.getElementById("btn-hud-guides"),
    fsBtnEl: document.getElementById("btn-menu-fs")
  };
  App.els.ctx = App.els.canvas.getContext("2d");

  // Shared immutable configuration tables
  App.cfg = {
    EVENT_ORB_POOLS: {
      football: ["meteor","giant","cryo","magTip"],
      heist: [],
      rooftop: [],
      painttank: [],
      frozen: ["cryo", "meteor", "nova", "shield"],
      hell: ["skip", "magTip", "magTail", "giant", "cryo", "shield"],
      blackhole: ["whitehole", "orbitlock", "nova", "shield"],
      lava: ["cooldown", "anchor", "surge", "shield"],
      titan: ["breaker", "meteor", "shield", "cryo"]
    },

    ARENA_STORAGE_KEY: "penfight_arena_v1",

    ARENA_TIERS: [
      { tier: 1, name: "Rookie Desk", icon: "🪵", min: 0, next: 100, cpuDiff: "easy", cpuName: "Rookie CPU", theme: "classic", winPts: 30, lossPts: 10 },
      { tier: 2, name: "Varsity Study", icon: "📘", min: 100, next: 250, cpuDiff: "challenger", cpuName: "Challenger CPU", theme: "graph", winPts: 30, lossPts: 15 },
      { tier: 3, name: "Cryo Outpost", icon: "❄️", min: 250, next: 450, cpuDiff: "medium", cpuName: "Skilled CPU", theme: "frozen", winPts: 32, lossPts: 20 },
      { tier: 4, name: "Molten Forge", icon: "🌋", min: 450, next: 700, cpuDiff: "tactician", cpuName: "Tactician CPU", theme: "hell", winPts: 35, lossPts: 25 },
      { tier: 5, name: "Void Coliseum", icon: "🕳️", min: 700, next: 1000, cpuDiff: "hard", cpuName: "Master CPU", theme: "blackhole", winPts: 38, lossPts: 28 },
      { tier: 6, name: "Grand Champion Hall", icon: "👑", min: 1000, next: 1000, cpuDiff: "pro", cpuName: "Grandmaster CPU", theme: "titan", winPts: 40, lossPts: 30 }
    ],

    ARENA_BADGES: [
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
    ],

    TITAN_POWER_CHARGES: {
      easy: 6,   // Normal
      medium: 4, // Hard
      hard: 2    // Nightmare
    },

    EVENT_SPOTLIGHTS: {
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
    }
  };

  // Shared mutable runtime fields (always read/write via App.<field>)
  App.badgeToastQueue = [];
  App.badgeToastTimer = null;
  App.activePointerId = null;
  App.lastTimestamp = 0;

  function loadArenaSave() {
    const fallback = { trophies: 0, bestTrophies: 0, wins: 0, losses: 0, streak: 0, badges: [] };
    try {
      const raw = global.localStorage && global.localStorage.getItem(App.cfg.ARENA_STORAGE_KEY);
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
        global.localStorage.setItem(App.cfg.ARENA_STORAGE_KEY, JSON.stringify(App.arenaProfile));
      }
    } catch (_) {}
  }

  App.loadArenaSave = loadArenaSave;
  App.writeArenaSave = writeArenaSave;
  App.arenaProfile = App.loadArenaSave();

  App.settings = {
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

  App.particles = Particles.createParticleSystem();

  App.state = {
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
      focusX: App.WIDTH * 0.5,
      focusY: App.HEIGHT * 0.5,
      targetFocusX: App.WIDTH * 0.5,
      targetFocusY: App.HEIGHT * 0.5,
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

  // Training setup modal draft options
  App.tsOpts = {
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
})(window);
