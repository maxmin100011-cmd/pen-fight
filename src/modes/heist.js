/**
 * src/modes/heist.js
 * Last Bench Heist 2.0 — "OPERATION EXAM PAPER"
 * Ocean's Eleven x GTA Wanted Stars x Hitman back-bench heist mode.
 *
 * Systems:
 * - 3-Act live heist flow:
 *     Act 1 (CRACK): Hit the 3 spinning lock pegs on the Teacher's Briefcase
 *     Act 2 (SWAP):  Grab the fluttering Golden Exam Paper & haul it (or frame rival!)
 *     Act 3 (ESCAPE): 15s Final Bell alarm! Reach the Open Window Escape Chute!
 * - 5-Star GTA Wanted Heat (1..5): escalates vision cones, Duster Sniper, Principal, Riot
 * - 3 Living NPCs: The Snitch (Topper), Back-Bench Bro, Sleepy Kid (wakes screaming!)
 * - 5 Gadgets (1-5): Smoke Eraser, Paper Plane Decoy, Rubber-Band Yoink, Fake Cough, Samosa Toss
 * - Mid-slide Space/Click Dual Clutch: PANIC FREEZE (ICE COLD!) & CHALK PARRY!
 * - Act-Innocent QTE during "EYES FRONT!"
 * - 4 Crew Roles: Phantom, Mastermind, Daredevil, Chaos Gremlin
 * - 3 Locations: Math Lab (Period 6), Principal's Office (Midnight), Exam Board Truck (Moving)
 * - Persistent Black-Market Canteen Vault (penfight_heist_v2) + Polaroid BUSTED! crimes
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});

  const STORAGE_KEY = "penfight_heist_v2";

  const CREWS = [
    { id: "phantom", name: "The Phantom", short: "Phantom", icon: "👻", perk: "Quiet + Big Smoke", noiseMult: 0.62, hookMult: 1.0, smokeMult: 1.5, parryBonus: 0, startSamosa: 1, startSmoke: 2, startPlane: 1, coinMult: 1.0 },
    { id: "mastermind", name: "Mastermind", short: "Mastermind", icon: "🧠", perk: "2× Frame + 2 Samosas", noiseMult: 0.9, hookMult: 1.05, smokeMult: 1.0, parryBonus: 0.05, startSamosa: 2, startSmoke: 1, startPlane: 1, coinMult: 1.15 },
    { id: "daredevil", name: "Daredevil", short: "Daredevil", icon: "⚡", perk: "+60% Hook + Parry", noiseMult: 1.0, hookMult: 1.6, smokeMult: 1.0, parryBonus: 0.14, startSamosa: 1, startSmoke: 1, startPlane: 1, coinMult: 1.1 },
    { id: "gremlin", name: "Chaos Gremlin", short: "Gremlin", icon: "💣", perk: "3× Planes + Riot ₹", noiseMult: 1.15, hookMult: 1.15, smokeMult: 1.0, parryBonus: 0.08, startSamosa: 1, startSmoke: 1, startPlane: 3, coinMult: 1.35 }
  ];

  const LOCATIONS = [
    { id: "math_lab", name: "Math Lab", short: "Math Lab", icon: "📐", desc: "Briefcase lock • Fan breeze • Window escape", fanForce: 42, joltFreq: 0, cctv: false, mult: 1.0 },
    { id: "office", name: "Principal Office", short: "Office", icon: "🕶️", desc: "Rotating CCTV • Trophy vault • Dark raid", fanForce: 20, joltFreq: 0, cctv: true, mult: 1.45 },
    { id: "truck", name: "Exam Truck", short: "Truck", icon: "🚚", desc: "Moving crate • Road jolts • High payout", fanForce: 78, joltFreq: 4.5, cctv: true, mult: 1.9 }
  ];

  const VAULT_PENS = [
    { id: "bic_black", name: "Stealth Ink", cost: 0, body: "#1e293b", accent: "#38bdf8" },
    { id: "carbon_spy", name: "Carbon Spy", cost: 1500, body: "#09090b", accent: "#22c55e" },
    { id: "gold_nib", name: "Gold Nib", cost: 3500, body: "#92400e", accent: "#fde047" },
    { id: "laser_pen", name: "Laser Pen", cost: 6500, body: "#7f1d1d", accent: "#f43f5e" }
  ];

  const CONFIG = {
    writingMin: 2.8,
    writingMax: 5.4,
    writingMinAtMaxNoise: 1.3,
    warningDuration: 0.85,
    watchingMin: 2.0,
    watchingMax: 3.1,
    noiseMax: 100,
    noiseResetAfterMax: 38,
    noisePerFlickMin: 5,
    noisePerFlickMax: 17,
    noisePerImpactScale: 0.044,
    noisePerImpactMax: 42,
    noiseDrainPerSec: 8.5,
    maxStrikes: 3,
    cpuMistakeChance: 0.14,
    escapeBellDuration: 18.0,
    stages: [
      { id: 1, name: "Bench Rival", cpuDiff: "B", noiseMult: 1.0, cycleMult: 1.0 }
    ]
  };

  const TEACHER_STATES = {
    WRITING: "writing",
    FAKEOUT: "fakeout",
    WARNING: "warning",
    WATCHING: "watching",
    PATROL: "patrol"
  };

  function getCrewDef(id) { return CREWS.find((c) => c.id === id) || CREWS[0]; }
  function getLocationDef(id) { return LOCATIONS.find((l) => l.id === id) || LOCATIONS[0]; }

  function loadVault() {
    const fallback = { coins: 0, bestPayout: 0, escapes: 0, busted: 0, unlockedPens: ["bic_black"], selectedPen: "bic_black" };
    try {
      const raw = global.localStorage && global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return fallback;
      const p = JSON.parse(raw);
      return {
        coins: Math.max(0, Number(p.coins) || 0),
        bestPayout: Math.max(0, Number(p.bestPayout) || 0),
        escapes: Math.max(0, Number(p.escapes) || 0),
        busted: Math.max(0, Number(p.busted) || 0),
        unlockedPens: Array.isArray(p.unlockedPens) && p.unlockedPens.length ? p.unlockedPens : ["bic_black"],
        selectedPen: typeof p.selectedPen === "string" ? p.selectedPen : "bic_black"
      };
    } catch (_) {
      return fallback;
    }
  }

  function saveVault() {
    try {
      if (global.localStorage) global.localStorage.setItem(STORAGE_KEY, JSON.stringify(vault));
    } catch (_) {}
  }

  let vault = loadVault();
  let st = null;

  function randomRange(min, max) {
    return min + Math.random() * (max - min);
  }

  function makeInitialGadgets(crewDef) {
    return {
      smoke: crewDef.startSmoke,
      plane: crewDef.startPlane,
      hook: 2,
      cough: 2,
      samosa: crewDef.startSamosa
    };
  }

  function makeProps(desk) {
    const cx = desk ? desk.cx : 640;
    const cy = desk ? desk.cy : 360;
    const left = desk ? desk.left : 140;
    const right = desk ? desk.right : 1140;
    const top = desk ? desk.top : 120;
    const bot = desk ? desk.bottom : 600;
    return {
      briefcase: { x: cx, y: top + 92, r: 30, locksLeft: 3, maxLocks: 3, lockAngle: 0, opened: false, hitFlash: 0 },
      paper: null, // spawns when briefcase pops: { x, y, vx, vy, r, holderIdx, flutterPhase }
      escapeWindow: { x: left + 36, y: top + 72, w: 68, h: 120, open: false },
      backupBag: { x: right - 64, y: bot - 72, r: 30 },
      covers: [
        { x: left + 225, y: cy + 128, w: 128, h: 74, label: "MATH BOOK" },
        { x: right - 235, y: cy - 118, w: 128, h: 74, label: "ATLAS" }
      ],
      geomBoxes: [
        { x: cx - 150, y: cy - 45, r: 22, hitFlash: 0 },
        { x: cx + 155, y: cy + 62, r: 22, hitFlash: 0 }
      ],
      gumSpots: [],
      loot: [
        { id: "l1", kind: "coupon", x: cx - 260, y: cy - 125, r: 16, taken: false, label: "COUPON" },
        { id: "l2", kind: "samosa", x: cx + 250, y: cy + 135, r: 17, taken: false, label: "SAMOSA" },
        { id: "l3", kind: "gold", x: cx, y: cy + 160, r: 16, taken: false, label: "PASS" }
      ],
      npcs: {
        snitch: { x: right + 54, y: cy - 70, bribedTurns: 0, alertTimer: 0, name: "TOPPER" },
        bro: { x: left - 54, y: cy + 95, cooldown: 0, pulse: 0, name: "BRO" },
        sleepy: { x: left + 105, y: bot - 38, r: 26, awakeTimer: 0, zzzPhase: 0, name: "SLEEPY" }
      }
    };
  }

  function createState(desk, opts) {
    const o = opts || {};
    const crewId = o.crewId || (st ? st.crewId : "phantom");
    const locId = o.locationId || (st ? st.locationId : "math_lab");
    const mode2p = typeof o.mode2p === "boolean" ? o.mode2p : false;
    const crewDef = getCrewDef(crewId);
    const props = makeProps(desk);

    return {
      stageIndex: 0,
      crewId: crewDef.id,
      locationId: getLocationDef(locId).id,
      mode2p,
      // 3-Act live heist state
      act: 1, // 1 = CRACK, 2 = SWAP, 3 = ESCAPE
      actBannerTimer: 1.5,
      actBannerText: "ACT I — CRACK THE BRIEFCASE!",
      blueprintIntro: 1.45,
      // Teacher & Principal
      teacherState: TEACHER_STATES.WRITING,
      teacherTimer: 0,
      teacherDuration: 4.0,
      coneAngle: Math.PI * 0.5,
      coneDir: 1,
      coneHalfSpan: 0.28,
      coneTargetOverride: null, // Paper Plane decoy
      smokeCloud: null, // { x, y, r, timer }
      principalActive: false,
      principalAngle: 0,
      cctvAngle: 0,
      // Heat & Scoring
      noise: 0,
      stars: 1, // 1..5 Wanted Stars
      strikes: [0, 0],
      skipTurns: [0, 0],
      culpritIdx: 0,
      caughtThisFlick: false,
      noiseStrikeThisTurn: false,
      cpuMistakeArmed: false,
      escapeBellLeft: CONFIG.escapeBellDuration,
      lootCount: 0,
      combo: 1,
      cashEarned: 0,
      parries: 0,
      closeCalls: 0,
      timesCaughtPlayer: 0,
      timesCaughtCpu: 0,
      maxNoiseReached: 0,
      crimes: [],
      outcomeReason: null, // "escaped" | "ko" | "player_strikes" | "cpu_strikes" | "bell_timeout"
      // Props & Dynamic Hazards
      props,
      dusters: [],      // flying chalk/dusters [{ x, y, vx, vy, r, kind, parried, owner }]
      planes: [],       // decoy paper planes [{ x, y, vx, vy, life }]
      hookLine: null,   // rubber-band yoink visual [{ x1,y1,x2,y2,timer }]
      qte: null,        // Act-Innocent QTE { timer, duration, owner, resolved, success }
      slowMoFlash: null,// { text, color, timer }
      sniperCooldown: 2.8,
      joltTimer: 4.2,
      joltFlash: 0,
      alarmPulse: 0,
      // Sound queue drained by loop/input
      pendingSounds: [],
      // Player gadgets [p0, p1]
      gadgets: [makeInitialGadgets(crewDef), makeInitialGadgets(CREWS[1])],
      whisperTape: [false, false],
      frameArmed: [false, false]
    };
  }

  function pushSound(type, data) {
    if (!st) return;
    st.pendingSounds.push({ type, data: data || {} });
  }

  function drainSounds() {
    if (!st || !st.pendingSounds.length) return [];
    const copy = st.pendingSounds;
    st.pendingSounds = [];
    return copy;
  }

  function logCrime(text) {
    if (!st || st.crimes.indexOf(text) !== -1) return;
    st.crimes.push(text);
    if (st.crimes.length > 5) st.crimes.shift();
  }

  function recomputeStars() {
    if (!st) return;
    let s = 1;
    if (st.noise >= 25 || st.act >= 2) s = 2;
    if (st.noise >= 52 || st.act >= 3) s = 3;
    if (st.noise >= 76 || (st.act >= 3 && st.escapeBellLeft < 11)) s = 4;
    if (st.noise >= 92 || (st.act >= 3 && st.escapeBellLeft < 5) || st.strikes[0] >= 2) s = 5;
    if (s > st.stars) {
      st.stars = s;
      pushSound(s >= 4 ? "siren_rise" : "star_up", { stars: s });
    } else {
      st.stars = s;
    }
    st.principalActive = st.stars >= 4 || st.act === 3;
  }

  function getStage() {
    return CONFIG.stages[st ? st.stageIndex : 0] || CONFIG.stages[0];
  }

  function computeWritingDuration() {
    const noiseRatio = Math.max(0, Math.min(1, st.noise / CONFIG.noiseMax));
    const base = randomRange(CONFIG.writingMin, CONFIG.writingMax);
    const shortened = base - noiseRatio * (base - CONFIG.writingMinAtMaxNoise);
    return Math.max(0.95, shortened);
  }

  function enterTeacherState(nextState) {
    st.teacherState = nextState;
    st.teacherTimer = 0;
    if (nextState === TEACHER_STATES.WRITING) {
      st.teacherDuration = computeWritingDuration();
    } else if (nextState === TEACHER_STATES.FAKEOUT) {
      st.teacherDuration = 0.55;
      pushSound("fakeout", {});
    } else if (nextState === TEACHER_STATES.WARNING) {
      st.teacherDuration = CONFIG.warningDuration;
      pushSound("ruler_tap", {});
    } else if (nextState === TEACHER_STATES.PATROL) {
      st.teacherDuration = 2.6;
      pushSound("footsteps", {});
    } else {
      st.teacherDuration = randomRange(CONFIG.watchingMin, CONFIG.watchingMax);
    }
  }

  function resetMatch(opts, desk) {
    st = createState(desk || null, opts || {});
    enterTeacherState(TEACHER_STATES.WRITING);
    pushSound("blueprint", {});
    return st;
  }

  function resetRound(desk) {
    const prevOpts = st ? { crewId: st.crewId, locationId: st.locationId, mode2p: st.mode2p } : {};
    st = createState(desk || null, prevOpts);
    enterTeacherState(TEACHER_STATES.WRITING);
    return st;
  }

  function skipIntro() {
    if (!st) return;
    st.blueprintIntro = 0;
  }

  function isInCover(pen) {
    if (!st || !pen) return false;
    const covers = st.props.covers;
    for (let i = 0; i < covers.length; i++) {
      const c = covers[i];
      if (Math.abs(pen.x - c.x) <= c.w * 0.5 && Math.abs(pen.y - c.y) <= c.h * 0.5) return true;
    }
    return false;
  }

  function isInsideVisionCone(pen, desk) {
    if (!st || !pen) return false;
    if (isInCover(pen)) return false;
    // Smoke cloud blinds vision cone!
    if (st.smokeCloud && Math.hypot(pen.x - st.smokeCloud.x, pen.y - st.smokeCloud.y) < st.smokeCloud.r + 36) {
      return false;
    }
    const tx = desk ? desk.cx : 640;
    const ty = desk ? desk.top - 20 : 100;
    const ang = Math.atan2(pen.y - ty, pen.x - tx);
    const diff = Math.abs(Math.atan2(Math.sin(ang - st.coneAngle), Math.cos(ang - st.coneAngle)));
    const dist = Math.hypot(pen.x - tx, pen.y - ty);
    if (st.teacherState === TEACHER_STATES.WATCHING && diff <= st.coneHalfSpan && dist < 680) {
      return true;
    }
    // Principal doorway cone from right side when active!
    if (st.principalActive) {
      const px = desk ? desk.right + 40 : 1220;
      const py = desk ? desk.cy : 360;
      const pa = Math.atan2(pen.y - py, pen.x - px);
      const pd = Math.abs(Math.atan2(Math.sin(pa - st.principalAngle), Math.cos(pa - st.principalAngle)));
      if (pd <= 0.16 && Math.hypot(pen.x - px, pen.y - py) < 580) return true;
    }
    // Rotating CCTV cone in Office / Truck
    const loc = getLocationDef(st.locationId);
    if (loc.cctv) {
      const cx = desk ? desk.left + 20 : 140;
      const cy = desk ? desk.top + 20 : 140;
      const ca = Math.atan2(pen.y - cy, pen.x - cx);
      const cd = Math.abs(Math.atan2(Math.sin(ca - st.cctvAngle), Math.cos(ca - st.cctvAngle)));
      if (cd <= 0.14 && Math.hypot(pen.x - cx, pen.y - cy) < 500) return true;
    }
    return false;
  }

  function addNoise(amount) {
    if (!st || amount <= 0) return false;
    st.noise = Math.min(CONFIG.noiseMax, st.noise + amount);
    if (st.noise > st.maxNoiseReached) st.maxNoiseReached = st.noise;
    recomputeStars();
    return st.noise >= CONFIG.noiseMax;
  }

  function tickTeacher(dt) {
    if (!st || dt <= 0) return { changed: false, prevState: st ? st.teacherState : "writing", newState: st ? st.teacherState : "writing" };
    if (st.blueprintIntro > 0) st.blueprintIntro = Math.max(0, st.blueprintIntro - dt);
    if (st.actBannerTimer > 0) st.actBannerTimer = Math.max(0, st.actBannerTimer - dt);
    if (st.slowMoFlash) {
      st.slowMoFlash.timer -= dt;
      if (st.slowMoFlash.timer <= 0) st.slowMoFlash = null;
    }
    if (st.hookLine) {
      st.hookLine.timer -= dt;
      if (st.hookLine.timer <= 0) st.hookLine = null;
    }
    if (st.joltFlash > 0) st.joltFlash = Math.max(0, st.joltFlash - dt * 2.5);
    st.alarmPulse += dt * (st.act === 3 ? 8 : 3);

    // Smoke cloud decay
    if (st.smokeCloud) {
      st.smokeCloud.timer -= dt;
      if (st.smokeCloud.timer <= 0) st.smokeCloud = null;
    }

    // Sweeping Teacher cone angle (or decoy snap!)
    if (st.coneTargetOverride) {
      st.coneTargetOverride.timer -= dt;
      const dx = st.coneTargetOverride.x - 640;
      const dy = st.coneTargetOverride.y - 100;
      const desired = Math.atan2(dy, dx);
      st.coneAngle += (desired - st.coneAngle) * Math.min(1, dt * 8);
      if (st.coneTargetOverride.timer <= 0) st.coneTargetOverride = null;
    } else if (st.teacherState === TEACHER_STATES.WATCHING) {
      st.coneAngle += st.coneDir * (0.95 + st.stars * 0.14) * dt;
      if (st.coneAngle > Math.PI * 0.84) { st.coneAngle = Math.PI * 0.84; st.coneDir = -1; }
      if (st.coneAngle < Math.PI * 0.16) { st.coneAngle = Math.PI * 0.16; st.coneDir = 1; }
    } else {
      st.coneAngle += (Math.PI * 0.5 - st.coneAngle) * Math.min(1, dt * 3);
    }

    // Principal & CCTV cones
    st.principalAngle = Math.PI + Math.sin(st.alarmPulse * 0.25) * 0.42;
    st.cctvAngle = Math.PI * 0.25 + Math.sin(st.alarmPulse * 0.22) * 0.38;

    // Sleepy kid zzz + Briefcase lock rotation
    st.props.npcs.sleepy.zzzPhase += dt * 2.4;
    if (st.props.npcs.sleepy.awakeTimer > 0) st.props.npcs.sleepy.awakeTimer -= dt;
    if (st.props.npcs.snitch.bribedTurns > 0) st.props.npcs.snitch.bribedTurns -= dt * 0.18;
    if (st.props.npcs.snitch.alertTimer > 0) st.props.npcs.snitch.alertTimer -= dt;
    if (!st.props.briefcase.opened) {
      st.props.briefcase.lockAngle += dt * (1.2 + st.stars * 0.35);
      if (st.props.briefcase.hitFlash > 0) st.props.briefcase.hitFlash -= dt * 4;
    }
    for (let i = 0; i < st.props.geomBoxes.length; i++) {
      if (st.props.geomBoxes[i].hitFlash > 0) st.props.geomBoxes[i].hitFlash -= dt * 4;
    }

    // Act-Innocent QTE decay
    if (st.qte && !st.qte.resolved) {
      st.qte.timer -= dt;
      if (st.qte.timer <= 0) {
        st.qte.resolved = true;
        st.qte = null;
        addNoise(16);
        logCrime("Failed Eyes-Front Bluff");
      }
    }

    // Final Bell Countdown in Act 3!
    if (st.act === 3 && !st.outcomeReason) {
      st.escapeBellLeft = Math.max(0, st.escapeBellLeft - dt);
      recomputeStars();
      if (st.escapeBellLeft <= 0) {
        st.outcomeReason = "bell_timeout";
        st.strikes[0] = CONFIG.maxStrikes;
        logCrime("Locked In After Final Bell");
        pushSound("school_bell", {});
      }
    }

    // Teacher state machine
    st.teacherTimer += dt;
    if (st.teacherTimer < st.teacherDuration) {
      return { changed: false, prevState: st.teacherState, newState: st.teacherState };
    }
    const prevState = st.teacherState;
    if (prevState === TEACHER_STATES.WRITING) {
      if (Math.random() < 0.28) enterTeacherState(TEACHER_STATES.FAKEOUT);
      else enterTeacherState(TEACHER_STATES.WARNING);
    } else if (prevState === TEACHER_STATES.FAKEOUT) {
      if (Math.random() < 0.5) enterTeacherState(TEACHER_STATES.WRITING);
      else enterTeacherState(TEACHER_STATES.WARNING);
    } else if (prevState === TEACHER_STATES.WARNING) {
      enterTeacherState(TEACHER_STATES.WATCHING);
      // Spawn quick Act-Innocent QTE chance!
      if (!st.qte && Math.random() < 0.45) {
        st.qte = { timer: 1.05, duration: 1.05, owner: 0, resolved: false, success: false };
      }
    } else {
      enterTeacherState(TEACHER_STATES.WRITING);
    }
    return { changed: true, prevState, newState: st.teacherState };
  }

  function stepWorld(pens, dt, desk) {
    if (!st || dt <= 0) return { callouts: [], bellEscaped: false };
    const out = { callouts: [], bellEscaped: false };
    const loc = getLocationDef(st.locationId);
    const crewDef = getCrewDef(st.crewId);

    // Exam Board Truck moving road jolts!
    if (loc.joltFreq > 0) {
      st.joltTimer -= dt;
      if (st.joltTimer <= 0) {
        st.joltTimer = loc.joltFreq + Math.random() * 1.6;
        st.joltFlash = 1;
        const jDir = Math.random() < 0.5 ? -1 : 1;
        for (let i = 0; i < pens.length; i++) {
          if (!pens[i].fellOff) pens[i].vy += jDir * 145;
        }
        out.callouts.push({ x: desk.cx, y: desk.top + 36, text: "TRUCK BUMP!", color: "#fde047" });
        pushSound("geom_clang", {});
      }
    }

    // Duster / Chalk Sniper at Stars >= 3!
    if (st.stars >= 3) {
      st.sniperCooldown -= dt;
      if (st.sniperCooldown <= 0) {
        st.sniperCooldown = Math.max(2.1, 5.2 - st.stars * 0.55);
        const targetIdx = st.frameArmed[0] ? 1 : (Math.random() < 0.72 ? 0 : 1);
        st.frameArmed[0] = false;
        const tgt = pens[targetIdx] || pens[0];
        if (tgt && !tgt.fellOff) {
          const sx = desk.cx + (Math.random() - 0.5) * 180;
          const sy = desk.top - 26;
          const ang = Math.atan2(tgt.y - sy, tgt.x - sx);
          const spd = 430 + st.stars * 36;
          st.dusters.push({
            x: sx, y: sy,
            vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
            r: Math.random() < 0.5 ? 16 : 12,
            kind: Math.random() < 0.5 ? "duster" : "chalk",
            parried: false,
            owner: -1
          });
          out.callouts.push({ x: sx, y: sy + 36, text: "DUSTER INCOMING! [SPACE PARRY]", color: "#fca5a5" });
          pushSound("chalk_throw", {});
        }
      }
    }

    // Move flying dusters/chalk
    for (let i = st.dusters.length - 1; i >= 0; i--) {
      const d = st.dusters[i];
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        if (Math.hypot(p.x - d.x, p.y - d.y) < d.r + 22) {
          if (d.parried && pi === d.owner) continue;
          p.vx += d.vx * 0.72;
          p.vy += d.vy * 0.72;
          addNoise(14);
          out.callouts.push({ x: p.x, y: p.y - 26, text: d.parried ? "PARRIED HIT!" : "BONKED!", color: "#fda4af" });
          if (pi === 0 && !d.parried) logCrime("Bonked By Teacher's Duster");
          pushSound("geom_clang", {});
          st.dusters.splice(i, 1);
          break;
        }
      }
      if (st.dusters[i] && (d.y > 760 || d.y < -60 || d.x < -60 || d.x > 1340)) {
        st.dusters.splice(i, 1);
      }
    }

    // Paper Plane decoys
    for (let i = st.planes.length - 1; i >= 0; i--) {
      const pl = st.planes[i];
      pl.life -= dt;
      pl.x += pl.vx * dt;
      pl.y += pl.vy * dt;
      if (pl.life <= 0) st.planes.splice(i, 1);
    }

    // ACT I: Teacher Briefcase 3-Lock Crack!
    const bc = st.props.briefcase;
    if (!bc.opened) {
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        const d = Math.hypot(p.x - bc.x, p.y - bc.y);
        if (d < bc.r + 24 && Math.hypot(p.vx, p.vy) > 90) {
          const nx = (p.x - bc.x) / (d || 1);
          const ny = (p.y - bc.y) / (d || 1);
          const bs = Math.max(200, Math.hypot(p.vx, p.vy) * 0.75);
          p.vx = nx * bs;
          p.vy = ny * bs;
          bc.locksLeft -= 1;
          bc.hitFlash = 1;
          addNoise(8);
          st.cashEarned += 350 * st.combo;
          pushSound("lock_pop", {});
          if (bc.locksLeft <= 0) {
            bc.opened = true;
            st.act = 2;
            st.actBannerText = "ACT II — STEAL THE EXAM PAPER!";
            st.actBannerTimer = 1.65;
            st.props.paper = {
              x: bc.x, y: bc.y + 68,
              vx: (Math.random() - 0.5) * 90, vy: 115,
              r: 20, holderIdx: -1, flutterPhase: 0
            };
            st.combo = Math.min(5, st.combo + 1);
            recomputeStars();
            out.callouts.push({ x: bc.x, y: bc.y - 34, text: "VAULT CRACKED! +₹" + (750 * st.combo), color: "#fde047" });
            st.cashEarned += 750 * st.combo;
            pushSound("vault_open", {});
          } else {
            out.callouts.push({ x: bc.x, y: bc.y - 32, text: "LOCK " + (3 - bc.locksLeft) + "/3 POPPED!", color: "#67e8f9" });
          }
        }
      }
    }

    // ACT II & III: Golden Exam Paper fluttering & Escape Window!
    const pp = st.props.paper;
    if (pp) {
      pp.flutterPhase += dt * 3.8;
      if (pp.holderIdx >= 0 && pens[pp.holderIdx] && !pens[pp.holderIdx].fellOff) {
        const hp = pens[pp.holderIdx];
        pp.x = hp.x;
        pp.y = hp.y - 16;
        // Carry noise pulse
        if (Math.hypot(hp.vx, hp.vy) > 40) addNoise(3 * dt);
        // Escape through open window!
        const ew = st.props.escapeWindow;
        if (st.act === 3 && ew.open && hp.x < ew.x + ew.w * 0.8 && Math.abs(hp.y - (ew.y + ew.h * 0.5)) < ew.h * 0.65) {
          st.outcomeReason = pp.holderIdx === 0 ? "escaped" : "ko";
          const payout = Math.round((2500 + st.cashEarned + st.escapeBellLeft * 120) * crewDef.coinMult * loc.mult);
          st.cashEarned = payout;
          if (pp.holderIdx === 0) {
            vault.coins += payout;
            vault.escapes += 1;
            vault.bestPayout = Math.max(vault.bestPayout, payout);
            saveVault();
          }
          pushSound("school_bell", {});
          out.bellEscaped = true;
          out.callouts.push({ x: ew.x + 60, y: ew.y + 40, text: "ESCAPED! +₹" + payout, color: "#4ade80" });
        }
      } else {
        // Paper drifts in ceiling fan wind
        pp.vx += Math.sin(pp.flutterPhase) * loc.fanForce * dt;
        pp.x = Math.max(desk.left + 44, Math.min(desk.right - 44, pp.x + pp.vx * dt));
        pp.y = Math.max(desk.top + 44, Math.min(desk.bottom - 44, pp.y + pp.vy * dt));
        pp.vx *= Math.exp(-1.5 * dt);
        pp.vy *= Math.exp(-1.5 * dt);
        for (let pi = 0; pi < pens.length; pi++) {
          const p = pens[pi];
          if (p.fellOff) continue;
          if (Math.hypot(p.x - pp.x, p.y - pp.y) < pp.r + 24) {
            pp.holderIdx = pi;
            if (st.act < 3) {
              st.act = 3;
              st.props.escapeWindow.open = true;
              st.actBannerText = "ACT III — ESCAPE OUT THE WINDOW!";
              st.actBannerTimer = 1.85;
              st.escapeBellLeft = CONFIG.escapeBellDuration;
              pushSound("siren_rise", {});
            }
            recomputeStars();
            out.callouts.push({ x: p.x, y: p.y - 30, text: "PAPER STOLEN! RUN TO WINDOW!", color: "#fde047" });
            if (pi === 0) logCrime("Stole Final Exam Paper");
            break;
          }
        }
      }
    }

    // Loot pickups (Coupon, Samosa, Gold Pass)
    for (let i = 0; i < st.props.loot.length; i++) {
      const l = st.props.loot[i];
      if (l.taken) continue;
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        if (Math.hypot(p.x - l.x, p.y - l.y) < l.r + 22) {
          l.taken = true;
          st.lootCount += 1;
          st.combo = Math.min(5, st.combo + 1);
          if (l.kind === "coupon") {
            st.noise = Math.max(0, st.noise - 28);
            st.cashEarned += 400 * st.combo;
            out.callouts.push({ x: l.x, y: l.y - 24, text: "COUPON! -28 NOISE", color: "#4ade80" });
          } else if (l.kind === "samosa") {
            st.gadgets[pi].samosa += 1;
            st.cashEarned += 350 * st.combo;
            out.callouts.push({ x: l.x, y: l.y - 24, text: "+1 SAMOSA BRIBE!", color: "#fde047" });
          } else {
            st.gadgets[pi].hook += 1;
            st.cashEarned += 900 * st.combo;
            out.callouts.push({ x: l.x, y: l.y - 24, text: "GOLD PASS! +₹" + (900 * st.combo), color: "#facc15" });
          }
          pushSound("cash_ding", {});
          break;
        }
      }
    }

    // Geometry Boxes (CLANG! +32 Noise pinball bombs!)
    for (let i = 0; i < st.props.geomBoxes.length; i++) {
      const gb = st.props.geomBoxes[i];
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        const d = Math.hypot(p.x - gb.x, p.y - gb.y);
        if (d < gb.r + 22) {
          const nx = (p.x - gb.x) / (d || 1);
          const ny = (p.y - gb.y) / (d || 1);
          const mult = st.crewId === "gremlin" ? 1.45 : 1.05;
          const spd = Math.max(250, Math.hypot(p.vx, p.vy) * mult);
          p.vx = nx * spd;
          p.vy = ny * spd;
          gb.hitFlash = 1;
          addNoise(28);
          if (pi === 0) logCrime("Slammed Geometry Box");
          out.callouts.push({ x: gb.x, y: gb.y - 28, text: "CLANG! +28 NOISE", color: "#fb923c" });
          pushSound("geom_clang", {});
        }
      }
    }

    // Gum traps (pin rival!)
    for (let i = 0; i < st.props.gumSpots.length; i++) {
      const g = st.props.gumSpots[i];
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        if (Math.hypot(p.x - g.x, p.y - g.y) < g.r + 18) {
          p.vx *= Math.exp(-9 * dt);
          p.vy *= Math.exp(-9 * dt);
        }
      }
    }

    // Sleepy Kid ticking bomb!
    const sk = st.props.npcs.sleepy;
    for (let pi = 0; pi < pens.length; pi++) {
      const p = pens[pi];
      if (p.fellOff) continue;
      if (sk.awakeTimer <= 0 && Math.hypot(p.x - sk.x, p.y - sk.y) < sk.r + 24 && Math.hypot(p.vx, p.vy) > 190) {
        sk.awakeTimer = 4.0;
        addNoise(40);
        logCrime("Woke Sleepy Kid Screaming!");
        out.callouts.push({ x: sk.x, y: sk.y - 38, text: "AAAAAH! +40 HEAT!", color: "#ef4444" });
        pushSound("siren_rise", {});
      }
    }

    return out;
  }

  // ---- DUAL CLUTCH: PANIC FREEZE & CHALK PARRY ----

  function tryClutchAction(pens, slot, desk) {
    if (!st) return null;
    const pen = pens[slot];
    if (!pen || pen.fellOff) return null;
    const crew = getCrewDef(st.crewId);

    // 1. Check Act-Innocent QTE first
    if (st.qte && !st.qte.resolved) {
      st.qte.resolved = true;
      st.qte.success = true;
      st.qte = null;
      st.noise = Math.max(0, st.noise - 22);
      st.combo = Math.min(5, st.combo + 1);
      st.cashEarned += 450 * st.combo;
      st.slowMoFlash = { text: "SMOOTH BLUFF! -22 HEAT", color: "#4ade80", timer: 0.7 };
      pushSound("cash_ding", {});
      return { kind: "bluff", text: "SMOOTH BLUFF! -22 HEAT", color: "#4ade80" };
    }

    // 2. Check CHALK PARRY (deflect nearby duster straight into rival!)
    const parryDist = 82 + crew.parryBonus * 140;
    for (let i = 0; i < st.dusters.length; i++) {
      const d = st.dusters[i];
      if (!d.parried && Math.hypot(d.x - pen.x, d.y - pen.y) <= parryDist) {
        d.parried = true;
        d.owner = slot;
        const rival = pens[1 - slot];
        const ang = rival && !rival.fellOff ? Math.atan2(rival.y - d.y, rival.x - d.x) : -Math.PI * 0.5;
        d.vx = Math.cos(ang) * 760;
        d.vy = Math.sin(ang) * 760;
        st.parries += 1;
        st.combo = Math.min(5, st.combo + 1);
        st.cashEarned += 650 * st.combo;
        st.slowMoFlash = { text: "PARRY!!", color: "#facc15", timer: 0.45 };
        pushSound("parry_clang", {});
        return { kind: "parry", text: "CHALK PARRY!! +₹" + (650 * st.combo), color: "#fde047" };
      }
    }

    // 3. PANIC FREEZE BRAKE (stop dead mid-slide!)
    if (Math.hypot(pen.vx, pen.vy) > 45) {
      pen.vx = 0;
      pen.vy = 0;
      pen.angVel = 0;
      addNoise(4);
      const closeCall = st.teacherState === TEACHER_STATES.WATCHING || st.teacherState === TEACHER_STATES.WARNING;
      if (closeCall) {
        st.closeCalls += 1;
        st.cashEarned += 500;
        st.slowMoFlash = { text: "ICE COLD!", color: "#67e8f9", timer: 0.5 };
        pushSound("cash_ding", {});
        return { kind: "ice_cold", text: "ICE COLD! +₹500", color: "#67e8f9" };
      }
      pushSound("brake_squeak", {});
      return { kind: "freeze", text: "FREEZE BRAKE!", color: "#bae6fd" };
    }
    void desk;
    return null;
  }

  // ---- 5 GADGETS (1-5) ----

  function useGadget(slot, key, pens, desk) {
    if (!st) return null;
    const g = st.gadgets[slot];
    const pen = pens[slot];
    const rival = pens[1 - slot];
    const crew = getCrewDef(st.crewId);
    if (!g || !pen) return null;

    if (key === "smoke" && g.smoke > 0) {
      g.smoke -= 1;
      st.smokeCloud = { x: pen.x, y: pen.y, r: 96 * crew.smokeMult, timer: 4.5 };
      pushSound("smoke_poof", {});
      return { text: "SMOKE ERASER CLOUD!", color: "#e2e8f0" };
    }
    if (key === "plane" && g.plane > 0) {
      g.plane -= 1;
      const targetX = pen.x < desk.cx ? desk.right - 90 : desk.left + 90;
      const count = st.crewId === "gremlin" ? 3 : 1;
      for (let i = 0; i < count; i++) {
        st.planes.push({
          x: pen.x, y: pen.y + (i - 1) * 20,
          vx: (targetX - pen.x) * 1.15, vy: -90 + i * 32,
          life: 1.5
        });
      }
      st.coneTargetOverride = { x: targetX, y: desk.cy, timer: 2.6 };
      pushSound("plane_whoosh", {});
      return { text: count > 1 ? "TRIPLE PLANE DECOY!" : "PAPER PLANE DECOY!", color: "#7dd3fc" };
    }
    if (key === "hook" && g.hook > 0) {
      g.hook -= 1;
      const range = 340 * crew.hookMult;
      const pp = st.props.paper;
      if (pp && Math.hypot(pp.x - pen.x, pp.y - pen.y) <= range) {
        st.hookLine = { x1: pen.x, y1: pen.y, x2: pp.x, y2: pp.y, timer: 0.35 };
        pp.holderIdx = slot;
        pp.x = pen.x;
        pp.y = pen.y - 16;
        if (st.act < 3) {
          st.act = 3;
          st.props.escapeWindow.open = true;
          st.actBannerText = "ACT III — ESCAPE OUT THE WINDOW!";
          st.actBannerTimer = 1.85;
          st.escapeBellLeft = CONFIG.escapeBellDuration;
        }
        recomputeStars();
        pushSound("hook_yoink", {});
        return { text: "YOINKED EXAM PAPER!", color: "#fde047" };
      }
      if (rival && !rival.fellOff && Math.hypot(rival.x - pen.x, rival.y - pen.y) <= range) {
        const ang = Math.atan2(pen.y - rival.y, pen.x - rival.x);
        st.hookLine = { x1: pen.x, y1: pen.y, x2: rival.x, y2: rival.y, timer: 0.35 };
        rival.vx += Math.cos(ang) * 320;
        rival.vy += Math.sin(ang) * 320;
        pushSound("hook_yoink", {});
        return { text: "RUBBER-BAND YOINK!", color: "#f472b6" };
      }
      // Pull nearest loot!
      for (let i = 0; i < st.props.loot.length; i++) {
        const l = st.props.loot[i];
        if (!l.taken && Math.hypot(l.x - pen.x, l.y - pen.y) <= range) {
          st.hookLine = { x1: pen.x, y1: pen.y, x2: l.x, y2: l.y, timer: 0.35 };
          l.x = pen.x;
          l.y = pen.y;
          pushSound("hook_yoink", {});
          return { text: "YOINKED " + l.label + "!", color: "#fde047" };
        }
      }
      pushSound("hook_yoink", {});
      return { text: "BAND SNAPPED (NO TARGET)", color: "#cbd5e1" };
    }
    if (key === "cough" && g.cough > 0) {
      g.cough -= 1;
      const dump = st.crewId === "mastermind" ? 32 : 20;
      st.noise = Math.max(0, st.noise - dump);
      st.frameArmed[slot] = true;
      st.culpritIdx = 1 - slot;
      logCrime("Framed The Rival!");
      pushSound("fake_cough", {});
      return { text: "FAKE COUGH! FRAMED RIVAL", color: "#fb923c" };
    }
    if (key === "samosa" && g.samosa > 0) {
      g.samosa -= 1;
      st.props.npcs.snitch.bribedTurns = 3.0;
      st.noise = Math.max(0, st.noise - 18);
      st.combo = Math.min(5, st.combo + 1);
      pushSound("cash_ding", {});
      return { text: "SNITCH BRIBED! -18 HEAT", color: "#4ade80" };
    }
    return null;
  }

  function onFlick(actorIdx, power) {
    if (!st) return false;
    st.culpritIdx = actorIdx === 1 ? 1 : 0;
    st.caughtThisFlick = false;
    st.noiseStrikeThisTurn = false;
    st.cpuMistakeArmed = false;

    if (st.whisperTape[st.culpritIdx]) {
      st.whisperTape[st.culpritIdx] = false;
      return false;
    }

    const p = Math.max(0, Math.min(1, power || 0));
    const crew = getCrewDef(st.crewId);
    const base = CONFIG.noisePerFlickMin + (CONFIG.noisePerFlickMax - CONFIG.noisePerFlickMin) * p;
    const mult = st.culpritIdx === 0 ? crew.noiseMult : 1;
    return addNoise(base * mult);
  }

  function onCollision(impactSpeed) {
    if (!st) return false;
    const raw = Math.min(CONFIG.noisePerImpactMax, Math.max(0, impactSpeed) * CONFIG.noisePerImpactScale);
    const crew = getCrewDef(st.crewId);
    const mult = st.culpritIdx === 0 ? crew.noiseMult : 1;
    return addNoise(raw * mult);
  }

  function drainNoise(dt) {
    if (!st || dt <= 0 || st.noise <= 0) return;
    st.noise = Math.max(0, st.noise - CONFIG.noiseDrainPerSec * dt);
    recomputeStars();
  }

  function checkCaught(anyMoving, pens, desk) {
    if (!st || !anyMoving) return null;
    if (st.teacherState !== TEACHER_STATES.WATCHING && st.teacherState !== TEACHER_STATES.PATROL) return null;
    if (st.caughtThisFlick) return null;

    const idx = st.culpritIdx === 1 ? 1 : 0;
    // Check cover & sweeping vision cone if pens provided!
    if (pens && pens[idx] && !pens[idx].fellOff && !isInsideVisionCone(pens[idx], desk)) {
      return null;
    }

    st.caughtThisFlick = true;
    st.strikes[idx] = Math.min(CONFIG.maxStrikes, st.strikes[idx] + 1);
    st.skipTurns[idx] += 1;
    if (idx === 0) {
      st.timesCaughtPlayer += 1;
      logCrime("Caught Moving In Vision Cone");
      if (st.strikes[0] >= CONFIG.maxStrikes) {
        vault.busted += 1;
        saveVault();
      }
    } else {
      st.timesCaughtCpu += 1;
    }
    pushSound("busted_sting", {});
    return { caught: true, culpritIdx: idx, strikes: st.strikes[idx] };
  }

  function checkNoiseMax() {
    if (!st || st.noise < CONFIG.noiseMax || st.noiseStrikeThisTurn) return null;
    st.noiseStrikeThisTurn = true;
    st.strikes[0] = Math.min(CONFIG.maxStrikes, st.strikes[0] + 1);
    st.noise = CONFIG.noiseResetAfterMax;
    st.timesCaughtPlayer += 1;
    logCrime("Max Noise -> Aisle Patrol!");
    enterTeacherState(TEACHER_STATES.PATROL);
    if (st.strikes[0] >= CONFIG.maxStrikes) {
      vault.busted += 1;
      saveVault();
    }
    return { triggered: true, culpritIdx: 0, strikes: st.strikes[0], newNoise: st.noise };
  }

  function nextTurnIndex(actorIdx) {
    const actor = actorIdx === 1 ? 1 : 0;
    const other = 1 - actor;
    if (st.skipTurns[0] > 0 && st.skipTurns[1] > 0) {
      st.skipTurns[0] -= 1;
      st.skipTurns[1] -= 1;
      return { nextIdx: other, skippedIdx: null, bothCleared: true };
    }
    if (st.skipTurns[other] > 0) {
      st.skipTurns[other] -= 1;
      return { nextIdx: actor, skippedIdx: other, bothCleared: false };
    }
    return { nextIdx: other, skippedIdx: null, bothCleared: false };
  }

  function isWatching() { return !!(st && (st.teacherState === TEACHER_STATES.WATCHING || st.teacherState === TEACHER_STATES.PATROL)); }
  function isWarning() { return !!(st && st.teacherState === TEACHER_STATES.WARNING); }
  function isWriting() { return !!(st && st.teacherState === TEACHER_STATES.WRITING); }
  function shouldCpuReleaseNow() { return !st || st.teacherState === TEACHER_STATES.WRITING || st.cpuMistakeArmed; }
  function maybeArmCpuMistake(chanceOverride) { if (!st) return false; const ch = typeof chanceOverride === "number" ? chanceOverride : CONFIG.cpuMistakeChance; st.cpuMistakeArmed = Math.random() < ch; return st.cpuMistakeArmed; }
  function setOutcomeReason(reason) { if (st) st.outcomeReason = reason; }
  function getVault() { return { ...vault }; }

  function getSnapshot() {
    if (!st) resetMatch();
    const stage = getStage();
    const progress = st.teacherDuration > 0 ? Math.max(0, Math.min(1, st.teacherTimer / st.teacherDuration)) : 0;
    return {
      stageId: stage.id,
      stageName: stage.name,
      crewId: st.crewId,
      crew: getCrewDef(st.crewId),
      locationId: st.locationId,
      location: getLocationDef(st.locationId),
      mode2p: st.mode2p,
      act: st.act,
      actBannerText: st.actBannerText,
      actBannerTimer: st.actBannerTimer,
      blueprintIntro: st.blueprintIntro,
      teacherState: st.teacherState,
      teacherTimer: st.teacherTimer,
      teacherDuration: st.teacherDuration,
      teacherProgress: progress,
      coneAngle: st.coneAngle,
      coneHalfSpan: st.coneHalfSpan,
      principalActive: st.principalActive,
      principalAngle: st.principalAngle,
      cctvAngle: st.cctvAngle,
      smokeCloud: st.smokeCloud,
      noise: st.noise,
      noiseMax: CONFIG.noiseMax,
      stars: st.stars,
      strikes: [st.strikes[0], st.strikes[1]],
      maxStrikes: CONFIG.maxStrikes,
      skipTurns: [st.skipTurns[0], st.skipTurns[1]],
      escapeBellLeft: st.escapeBellLeft,
      lootCount: st.lootCount,
      combo: st.combo,
      cashEarned: Math.round(st.cashEarned),
      parries: st.parries,
      closeCalls: st.closeCalls,
      timesCaughtPlayer: st.timesCaughtPlayer,
      timesCaughtCpu: st.timesCaughtCpu,
      maxNoiseReached: Math.round(st.maxNoiseReached),
      crimes: st.crimes.slice(),
      outcomeReason: st.outcomeReason,
      props: st.props,
      dusters: st.dusters,
      planes: st.planes,
      hookLine: st.hookLine,
      qte: st.qte,
      slowMoFlash: st.slowMoFlash,
      joltFlash: st.joltFlash,
      alarmPulse: st.alarmPulse,
      gadgets: [{ ...st.gadgets[0] }, { ...st.gadgets[1] }],
      vault: { ...vault }
    };
  }

  PenFight.Heist = {
    CONFIG,
    CREWS,
    LOCATIONS,
    VAULT_PENS,
    TEACHER_STATES,
    getCrewDef,
    getLocationDef,
    getVault,
    resetMatch,
    resetRound,
    skipIntro,
    drainSounds,
    tickTeacher,
    stepWorld,
    tryClutchAction,
    useGadget,
    onFlick,
    onCollision,
    drainNoise,
    checkCaught,
    checkNoiseMax,
    nextTurnIndex,
    isInCover,
    isInsideVisionCone,
    isWatching,
    isWarning,
    isWriting,
    shouldCpuReleaseNow,
    maybeArmCpuMistake,
    getStage,
    getSnapshot,
    setOutcomeReason
  };
})(window);
