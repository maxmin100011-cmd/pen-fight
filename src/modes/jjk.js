/**
 * src/modes/jjk.js
 * Jujutsu Kaisen: Cursed Desk — Full-spectacle anime mode engine.
 * Features:
 * - 6 Cursed Pens/Pencils with live cursing ritual transformation animation
 * - 8 Cursed Energy Techniques (Gojo, Sukuna, Yuji, Megumi, Hakari, Mahito, Yuta, Toji)
 * - 3 Living Arenas (Jujutsu High, Shibuya B5F w/ rushing train, Shinjuku Rooftop)
 * - 4 Curse Escalation Intensities (Grade 2, Shibuya Swarm, Special Grade Cataclysm, 20 Fingers Gauntlet)
 * - Escalating curses: Flyheads, Talismans, Sukuna Fingers, Finger Bearer, Centipede Serpent,
 *   Transfigured Blobs, Disaster Curse strikes (Jogo/Hanami/Dagon), Mahoraga Dharma Wheel
 * - Hollow Purple fusion (Blue + Red), Hakari 777 Slot Machine Fever, Rika orbit, Divine Dog
 * - Skill-based Black Flash timing mini-game + Zone stacking
 * - Mid-match Domain Expansion, Split-Screen Domain Clash, Simple Domain, RCT, Binding Vow
 * - Destructible floor craters & manga impact frames / kanji cut-ins
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});

  const CURSED_PENS = [
    {
      id: "hex_pencil",
      name: "Hex Cursed Pencil",
      short: "Hex Pencil",
      icon: "✏️",
      trait: "Wide Black Flash",
      massMult: 1.0,
      powerMult: 1.05,
      spinMult: 1.05,
      bfWindowBonus: 0.08,
      ceGainMult: 1.05,
      accent: "#ef4444"
    },
    {
      id: "finger_pen",
      name: "Bandaged Finger-Pen",
      short: "Finger-Pen",
      icon: "🩹",
      trait: "1.3× Mass • CE Siphon",
      massMult: 1.3,
      powerMult: 1.0,
      spinMult: 0.92,
      bfWindowBonus: 0.02,
      ceGainMult: 1.25,
      accent: "#dc2626"
    },
    {
      id: "inverted_spear",
      name: "Inverted Spear Pen",
      short: "Inverted Spear",
      icon: "🗡️",
      trait: "Nullifies Shields",
      massMult: 1.12,
      powerMult: 1.1,
      spinMult: 1.0,
      bfWindowBonus: 0.03,
      ceGainMult: 1.0,
      nullifies: true,
      accent: "#5eead4"
    },
    {
      id: "playful_cloud",
      name: "Playful Cloud Pencil",
      short: "Playful Cloud",
      icon: "🥢",
      trait: "1.35× Raw Knockback",
      massMult: 1.22,
      powerMult: 1.32,
      spinMult: 0.95,
      bfWindowBonus: 0.02,
      ceGainMult: 0.9,
      accent: "#f97316"
    },
    {
      id: "split_soul",
      name: "Split-Soul Brush",
      short: "Split-Soul",
      icon: "🖌️",
      trait: "1.3× Curve & Spin",
      massMult: 1.0,
      powerMult: 1.06,
      spinMult: 1.3,
      bfWindowBonus: 0.03,
      ceGainMult: 1.1,
      accent: "#c084fc"
    },
    {
      id: "black_rope",
      name: "Black Rope Fountain",
      short: "Black Rope",
      icon: "✒️",
      trait: "Drains Rival CE",
      massMult: 1.08,
      powerMult: 1.05,
      spinMult: 1.08,
      bfWindowBonus: 0.03,
      ceGainMult: 1.15,
      ceBurn: true,
      accent: "#a78bfa"
    }
  ];

  const TECHNIQUES = [
    {
      id: "gojo",
      name: "Gojo • Limitless",
      short: "Limitless",
      sorcerer: "Satoru Gojo",
      icon: "∞",
      color: "#38bdf8",
      color2: "#f43f5e",
      glow: "rgba(56, 189, 248, 0.72)",
      ceCost: 30,
      skillName: "Blue / Red",
      skillKanji: "蒼 / 赫",
      domainName: "Unlimited Void",
      domainKanji: "無量空処",
      domainDesc: "Cosmic freeze for 2 turns + Infinity speed",
      domainTurns: 3,
      zeroCe: false
    },
    {
      id: "sukuna",
      name: "Sukuna • Shrine",
      short: "Shrine",
      sorcerer: "Ryomen Sukuna",
      icon: "⛩️",
      color: "#ef4444",
      color2: "#fb923c",
      glow: "rgba(239, 68, 68, 0.78)",
      ceCost: 30,
      skillName: "Dismantle",
      skillKanji: "解",
      domainName: "Malevolent Shrine",
      domainKanji: "伏魔御廚子",
      domainDesc: "Open-barrier slash lanes shred the desk",
      domainTurns: 3,
      zeroCe: false
    },
    {
      id: "yuji",
      name: "Yuji • Black Flash",
      short: "Black Flash",
      sorcerer: "Yuji Itadori",
      icon: "⚡",
      color: "#f43f5e",
      color2: "#18181b",
      glow: "rgba(244, 63, 94, 0.78)",
      ceCost: 25,
      skillName: "Divergent Fist",
      skillKanji: "逕庭拳",
      domainName: "Soul Awakening",
      domainKanji: "黒閃覚悟",
      domainDesc: "120% Zone: guaranteed Black Flash crits",
      domainTurns: 3,
      zeroCe: false
    },
    {
      id: "megumi",
      name: "Megumi • Ten Shadows",
      short: "Ten Shadows",
      sorcerer: "Megumi Fushiguro",
      icon: "🐺",
      color: "#818cf8",
      color2: "#1e1b4b",
      glow: "rgba(129, 140, 248, 0.75)",
      ceCost: 30,
      skillName: "Divine Dog",
      skillKanji: "玉犬",
      domainName: "Chimera Shadow Garden",
      domainKanji: "嵌合暗翳庭",
      domainDesc: "Shadow swamp floods desk + shikigami hunt",
      domainTurns: 3,
      zeroCe: false
    },
    {
      id: "hakari",
      name: "Hakari • Death Gamble",
      short: "Death Gamble",
      sorcerer: "Kinji Hakari",
      icon: "🎰",
      color: "#facc15",
      color2: "#4ade80",
      glow: "rgba(250, 204, 21, 0.78)",
      ceCost: 25,
      skillName: "Shutter Doors",
      skillKanji: "鉄扉",
      domainName: "Idle Death Gamble",
      domainKanji: "坐殺博徒",
      domainDesc: "Spin 777 Slot Machine for Immortal Fever!",
      domainTurns: 3,
      zeroCe: false
    },
    {
      id: "mahito",
      name: "Mahito • Transfig.",
      short: "Idle Transfig.",
      sorcerer: "Mahito",
      icon: "✋",
      color: "#c084fc",
      color2: "#a855f7",
      glow: "rgba(192, 132, 252, 0.78)",
      ceCost: 30,
      skillName: "Soul Touch",
      skillKanji: "無為転変",
      domainName: "Self-Embodiment",
      domainKanji: "自閉円頓裹",
      domainDesc: "Giant hand-web warps rival size & spin",
      domainTurns: 3,
      zeroCe: false
    },
    {
      id: "yuta",
      name: "Yuta • Copy & Rika",
      short: "Copy & Rika",
      sorcerer: "Yuta Okkotsu",
      icon: "💍",
      color: "#a5b4fc",
      color2: "#e879f9",
      glow: "rgba(165, 180, 252, 0.76)",
      ceCost: 30,
      skillName: "Copy / Rika",
      skillKanji: "模倣",
      domainName: "Authentic Mutual Love",
      domainKanji: "真贋相愛",
      domainDesc: "Katana field + random copied surges",
      domainTurns: 3,
      zeroCe: false
    },
    {
      id: "toji",
      name: "Toji • Zero CE",
      short: "Heavenly Rest.",
      sorcerer: "Toji Fushiguro",
      icon: "⛓️",
      color: "#2dd4bf",
      color2: "#94a3b8",
      glow: "rgba(45, 212, 191, 0.72)",
      ceCost: 25,
      skillName: "Flash Dash",
      skillKanji: "天与呪縛",
      domainName: "Chain Break Rush",
      domainKanji: "天逆鉾",
      domainDesc: "Shatters enemy Domain + raw 1.5× speed",
      domainTurns: 2,
      zeroCe: true
    }
  ];

  const ARENAS = [
    { id: "jujutsu_high", name: "Jujutsu High", icon: "⛩️", desc: "Dusk courtyard, torii gates & sakura ash" },
    { id: "shibuya", name: "Shibuya B5F", icon: "🚇", desc: "Subway tracks, flickering neon & rushing train" },
    { id: "shinjuku", name: "Shinjuku Roof", icon: "🏙️", desc: "Cracked skyline & floating boulders" }
  ];

  const INTENSITIES = [
    { id: "grade2", name: "Grade 2", icon: "👁️", curseRate: 1, maxFlyheads: 4, trainFreq: 5, fingerGoal: 0, label: "GRADE 2" },
    { id: "swarm", name: "Shibuya Swarm", icon: "🌀", curseRate: 2, maxFlyheads: 7, trainFreq: 3, fingerGoal: 0, label: "SHIBUYA SWARM" },
    { id: "cataclysm", name: "Special Grade", icon: "💀", curseRate: 3, maxFlyheads: 9, trainFreq: 2, fingerGoal: 0, label: "SPECIAL GRADE" },
    { id: "gauntlet", name: "20 Fingers", icon: "🩸", curseRate: 3, maxFlyheads: 10, trainFreq: 2, fingerGoal: 20, label: "20 FINGERS GAUNTLET" }
  ];

  const BINDING_VOWS = [
    { id: "overtime", label: "OVERTIME (+65% PWR / NO SPIN)", short: "OVERTIME" },
    { id: "open_barrier", label: "OPEN BARRIER (+1 DOMAIN TURN)", short: "OPEN BARRIER" },
    { id: "glass_cannon", label: "GLASS CANNON (HUGE BLACK FLASH)", short: "GLASS CANNON" }
  ];

  const CURSE_GRADE_NAMES = [
    "GRADE 3 • CURTAIN FALLS",
    "GRADE 2 • CURSE STIRRING",
    "GRADE 1 • SWARM SURGE",
    "SPECIAL GRADE • CATACLYSM"
  ];

  const RIVAL_PAIRINGS = {
    gojo: "sukuna",
    sukuna: "gojo",
    yuji: "mahito",
    megumi: "sukuna",
    hakari: "mahito",
    mahito: "yuji",
    yuta: "sukuna",
    toji: "gojo"
  };

  function getPenDef(id) {
    return CURSED_PENS.find((p) => p.id === id) || CURSED_PENS[0];
  }

  function getTechDef(id) {
    return TECHNIQUES.find((t) => t.id === id) || TECHNIQUES[0];
  }

  function getArenaDef(id) {
    return ARENAS.find((a) => a.id === id) || ARENAS[0];
  }

  function getIntensityDef(id) {
    return INTENSITIES.find((i) => i.id === id) || INTENSITIES[1];
  }

  let st = null;

  function makeFighter(slot, penId, techId) {
    const pen = getPenDef(penId);
    const tech = getTechDef(techId);
    return {
      slot,
      penId: pen.id,
      techId: tech.id,
      ce: tech.zeroCe ? 50 : 35, // Toji starts with Stamina=50
      maxCe: 100,
      fingers: 0,
      zoneStacks: 0,
      feverTimer: 0,
      feverTurns: 0,
      burnoutTurns: 0,
      simpleDomainTurns: 0,
      simpleDomainPos: null,
      rctArmed: false,
      vowUsed: false,
      activeVow: null,
      divergentPending: false,
      shutterUsed: false,
      warpedTurns: 0,
      spinInvertedTurns: 0,
      ceLockedTurns: 0,
      lastSkillUsed: null,
      curseAnim: 0, // 0 = normal pen, 1 = fully cursed black pen
      gojoOrbNext: "blue", // alternates blue -> red
      domainBonusTurn: 0,
      blackFlashes: 0,
      skillArmed: false,
      openBarrierBoost: false,
      glassCannon: false
    };
  }

  function seedArenaProps(desk, arenaId) {
    const pillars = [];
    const floatingRocks = [];
    if (arenaId === "jujutsu_high") {
      pillars.push(
        { x: desk.cx - desk.width * 0.22, y: desk.top + desk.height * 0.27, r: 22, hp: 3, maxHp: 3, hitFlash: 0, kind: "torii" },
        { x: desk.cx + desk.width * 0.22, y: desk.bottom - desk.height * 0.27, r: 22, hp: 3, maxHp: 3, hitFlash: 0, kind: "torii" }
      );
    } else if (arenaId === "shibuya") {
      pillars.push(
        { x: desk.left + desk.width * 0.28, y: desk.cy - 105, r: 24, hp: 3, maxHp: 3, hitFlash: 0, kind: "concrete" },
        { x: desk.right - desk.width * 0.28, y: desk.cy + 105, r: 24, hp: 3, maxHp: 3, hitFlash: 0, kind: "concrete" }
      );
    } else {
      floatingRocks.push(
        { x: desk.cx - 190, y: desk.cy - 95, r: 20, phase: 0.4, hitFlash: 0 },
        { x: desk.cx + 195, y: desk.cy + 88, r: 22, phase: 2.1, hitFlash: 0 },
        { x: desk.cx, y: desk.top + 82, r: 17, phase: 3.9, hitFlash: 0 }
      );
    }
    return { pillars, floatingRocks };
  }

  function makeAmbientParticles() {
    const arr = [];
    for (let i = 0; i < 42; i++) {
      arr.push({
        x: Math.random() * 1280,
        y: Math.random() * 720,
        sz: 2 + Math.random() * 3.5,
        vx: -18 - Math.random() * 28,
        vy: 14 + Math.random() * 32,
        phase: Math.random() * Math.PI * 2,
        rot: Math.random() * Math.PI * 2
      });
    }
    return arr;
  }

  function reset(desk, opts) {
    const o = opts || {};
    const p1Pen = o.p1Pen || "hex_pencil";
    const p1Tech = o.p1Tech || "gojo";
    const p2Pen = o.p2Pen || (p1Pen === "finger_pen" ? "inverted_spear" : "finger_pen");
    const p2Tech = o.p2Tech || RIVAL_PAIRINGS[p1Tech] || "sukuna";
    const arenaId = o.arena || "shibuya";
    const intensityId = o.intensity || "swarm";
    const props = seedArenaProps(desk, arenaId);

    st = {
      arenaId,
      intensityId,
      curseGrade: 0,
      turnCount: 0,
      gauntletFingers: 0,
      curtainProgress: 0, // 0 -> 1 drops down at start
      introTimer: 2.35,   // curtain + sequential pen cursing ritual
      introSkipped: false,
      fighters: [
        makeFighter(0, p1Pen, p1Tech),
        makeFighter(1, p2Pen, p2Tech)
      ],
      // Entities on desk
      flyheads: [],
      talismans: [],
      blobs: [],
      serpent: null,
      fingerBearer: null,
      pillars: props.pillars,
      floatingRocks: props.floatingRocks,
      craters: [],
      // Technique projectiles & summons
      limitlessOrbs: [],  // { kind:"blue"|"red"|"purple", owner, x, y, vx, vy, r, life }
      slashLanes: [],     // { x1, y1, x2, y2, owner, warnTimer, activeTimer, hitIds, width, isFuga }
      divineDogs: [],     // { owner, x, y, vx, vy, life, hitCooldown }
      shutterDoors: [],   // { x, y, w, h, owner, life }
      katanaSwords: [],   // Yuta domain field
      mahoraga: null,     // { active, wheelAngle, adapted: {}, targetType, lastClang, x, y, r, owner }
      disaster: null,     // { kind:"jogo"|"hanami"|"dagon", x, y, r, warnTurns, activeTimer }
      train: null,        // Shibuya subway train { active, warnTimer, y, x, w, h, dir }
      // Domain / Clash state
      domain: null,       // { owner, techId, turnsLeft, expandAnim, intensity }
      domainClash: null,  // { active, p1Tech, p2Tech, tug, timer, winner, shatterAnim }
      domainCutIn: null,  // { text, kanji, sub, color, timer, duration, techId, owner }
      // Hakari slot machine overlay
      slotMachine: null,  // { owner, timer, duration, reels:[7,7,7], result, settled }
      // Black Flash interactive timing window
      blackFlashWindow: null, // { owner, targetIdx, x, y, timer, duration, resolved, success }
      impactFrame: null,      // { timer, duration, invert, color, kanji, cx, cy }
      lightningArcs: [],      // [{ pts, color, life, maxLife }]
      divergentQueue: [],     // [{ targetIdx, x, y, nx, ny, speed, timer, owner }]
      lastAttackTypes: {},    // track for Mahoraga wheel adaptation
      // Visuals
      ambient: makeAmbientParticles(),
      screenFlash: 0,
      screenFlashColor: "#ef4444",
      pendingSoundEvents: [],
      totalCursesSlain: 0,
      totalBlackFlashes: 0
    };

    // Seed initial curses immediately so the board feels ALIVE on frame 1!
    spawnFlyhead(desk, 2);
    spawnTalisman(desk, "ce");
    return st;
  }

  function pushSound(type, data) {
    if (!st) return;
    st.pendingSoundEvents.push({ type, data: data || {} });
  }

  function drainSounds() {
    if (!st || st.pendingSoundEvents.length === 0) return [];
    const copy = st.pendingSoundEvents;
    st.pendingSoundEvents = [];
    return copy;
  }

  function addCe(slot, amount) {
    if (!st) return;
    const f = st.fighters[slot];
    if (!f) return;
    const pen = getPenDef(f.penId);
    const mult = pen.ceGainMult * (f.zoneStacks > 0 ? 1.25 : 1) * (f.feverTurns > 0 ? 2 : 1);
    f.ce = Math.max(0, Math.min(f.maxCe, f.ce + amount * mult));
  }

  function spawnFlyhead(desk, count) {
    if (!st) return;
    const intDef = getIntensityDef(st.intensityId);
    const n = count || 1;
    for (let i = 0; i < n; i++) {
      if (st.flyheads.length >= intDef.maxFlyheads) return;
      const side = Math.random() < 0.5 ? -1 : 1;
      const x = desk.cx + (Math.random() - 0.5) * desk.width * 0.72;
      const y = desk.cy + side * (55 + Math.random() * (desk.height * 0.34));
      st.flyheads.push({
        x,
        y,
        homeX: x,
        homeY: y,
        r: 15 + Math.random() * 5,
        phase: Math.random() * Math.PI * 2,
        orbitR: 22 + Math.random() * 28,
        speed: 1.8 + Math.random() * 1.4,
        hitFlash: 0
      });
    }
  }

  function spawnTalisman(desk, kind) {
    if (!st) return;
    if (st.talismans.length >= 4) return;
    const pad = 80;
    const x = desk.left + pad + Math.random() * (desk.width - pad * 2);
    const y = desk.top + pad + Math.random() * (desk.height - pad * 2);
    st.talismans.push({
      x,
      y,
      r: kind === "finger" ? 21 : 17,
      kind: kind || (Math.random() < 0.4 ? "finger" : "ce"),
      phase: Math.random() * Math.PI * 2
    });
  }

  function spawnBlob(desk) {
    if (!st || st.blobs.length >= 2) return;
    st.blobs.push({
      x: desk.cx + (Math.random() - 0.5) * desk.width * 0.55,
      y: desk.cy + (Math.random() - 0.5) * desk.height * 0.5,
      vx: (Math.random() - 0.5) * 35,
      vy: (Math.random() - 0.5) * 35,
      r: 23,
      phase: Math.random() * Math.PI * 2
    });
  }

  function spawnFingerBearer(desk) {
    if (!st || st.fingerBearer) return;
    st.fingerBearer = {
      x: desk.cx + (Math.random() - 0.5) * 140,
      y: desk.cy + (Math.random() < 0.5 ? -100 : 100),
      r: 30,
      hp: 2,
      maxHp: 2,
      phase: 0,
      hitFlash: 0
    };
  }

  function spawnSerpent(desk) {
    if (!st || st.serpent) return;
    const segs = [];
    for (let i = 0; i < 6; i++) {
      segs.push({ x: desk.cx - i * 22, y: desk.top + 60 });
    }
    st.serpent = {
      angle: 0,
      rx: desk.width * 0.37,
      ry: desk.height * 0.36,
      segments: segs,
      r: 14
    };
  }

  function spawnCrater(x, y, radius, desk) {
    if (!st || st.craters.length >= 6) return;
    const cx = Math.max(desk.left + 44, Math.min(desk.right - 44, x));
    const cy = Math.max(desk.top + 44, Math.min(desk.bottom - 44, y));
    st.craters.push({ x: cx, y: cy, r: radius || 36, seed: Math.random() * 100 });
  }

  function makeLightning(x1, y1, x2, y2, color, segs) {
    if (!st) return;
    const n = segs || 7;
    const pts = [{ x: x1, y: y1 }];
    for (let i = 1; i < n; i++) {
      const t = i / n;
      const jitter = (Math.random() - 0.5) * 34;
      const ang = Math.atan2(y2 - y1, x2 - x1) + Math.PI * 0.5;
      pts.push({
        x: x1 + (x2 - x1) * t + Math.cos(ang) * jitter,
        y: y1 + (y2 - y1) * t + Math.sin(ang) * jitter
      });
    }
    pts.push({ x: x2, y: y2 });
    st.lightningArcs.push({ pts, color: color || "#ef4444", life: 0.28, maxLife: 0.28 });
  }

  function triggerImpactFrame(kanji, color, cx, cy, invert, duration) {
    if (!st) return;
    const dur = duration || 0.26;
    st.impactFrame = {
      timer: dur,
      duration: dur,
      invert: invert !== false,
      color: color || "#ef4444",
      kanji: kanji || "黒閃",
      cx: cx || 640,
      cy: cy || 360
    };
  }

  function triggerDomainCutIn(text, kanji, sub, color, techId, owner) {
    if (!st) return;
    st.domainCutIn = {
      text,
      kanji,
      sub,
      color,
      techId,
      owner,
      timer: 1.25,
      duration: 1.25
    };
  }

  function skipIntro() {
    if (!st) return;
    st.introTimer = 0;
    st.introSkipped = true;
    st.curtainProgress = 1;
    st.fighters[0].curseAnim = 1;
    st.fighters[1].curseAnim = 1;
  }

  // ---- MID-MATCH ACTIONS: [1] Domain, [2] Skill, [3] Simple, [4] RCT, [5] Vow ----

  function canExpandDomain(slot) {
    if (!st) return false;
    const f = st.fighters[slot];
    if (!f || f.burnoutTurns > 0 || f.ceLockedTurns > 0) return false;
    if (st.domain && st.domain.owner === slot && !st.domainClash) return false;
    return f.ce >= 100 || f.feverTurns > 0;
  }

  function activateDomain(slot, desk, pens) {
    if (!canExpandDomain(slot)) return null;
    const f = st.fighters[slot];
    const tech = getTechDef(f.techId);
    f.ce = tech.zeroCe ? 20 : 0;

    // Toji's "Chain Break Rush" shatters an active enemy Domain immediately!
    if (tech.id === "toji" && st.domain && st.domain.owner !== slot) {
      st.domain = null;
      st.domainClash = null;
      st.fighters[1 - slot].burnoutTurns = 2;
      triggerDomainCutIn("DOMAIN SHATTERED!", tech.domainKanji, "HEAVENLY RESTRICTION", tech.color, tech.id, slot);
      triggerImpactFrame("破", tech.color, pens[slot] ? pens[slot].x : desk.cx, pens[slot] ? pens[slot].y : desk.cy, true, 0.34);
      pushSound("domain_shatter", {});
      return { kind: "shatter", tech, text: "DOMAIN SHATTERED!" };
    }

    // Check for SPLIT-SCREEN DOMAIN CLASH!
    if (st.domain && st.domain.owner !== slot) {
      const otherSlot = st.domain.owner;
      const otherTech = getTechDef(st.fighters[otherSlot].techId);
      st.domainClash = {
        active: true,
        p1Tech: st.fighters[0].techId,
        p2Tech: st.fighters[1].techId,
        initiator: slot,
        tug: slot === 0 ? 0.14 : -0.14, // positive favors P1, negative favors P2
        timer: 4.0,
        winner: -1,
        shatterAnim: 0
      };
      triggerDomainCutIn("DOMAIN CLASH!", "領域衝突", tech.domainName + " VS " + otherTech.domainName, "#f43f5e", tech.id, slot);
      triggerImpactFrame("衝", "#fde047", desk.cx, desk.cy, true, 0.32);
      pushSound("domain_clash", {});
      return { kind: "clash", tech, text: "DOMAIN CLASH!" };
    }

    // Regular Domain Expansion!
    const turns = tech.domainTurns + (f.openBarrierBoost ? 1 : 0);
    f.openBarrierBoost = false;
    st.domain = {
      owner: slot,
      techId: tech.id,
      turnsLeft: turns,
      expandAnim: 0,
      color: tech.color,
      color2: tech.color2,
      name: tech.domainName,
      kanji: tech.domainKanji
    };

    // Hakari: launch spinning 777 Pachinko Slot Machine!
    if (tech.id === "hakari") {
      st.slotMachine = {
        owner: slot,
        timer: 1.9,
        duration: 1.9,
        reels: [3, 5, 7],
        result: "spinning",
        settled: false
      };
      pushSound("hakari_spin", {});
    }

    // Yuta: populate katana-pen graveyard across the desk
    if (tech.id === "yuta") {
      st.katanaSwords = [];
      for (let i = 0; i < 6; i++) {
        st.katanaSwords.push({
          x: desk.left + 90 + Math.random() * (desk.width - 180),
          y: desk.top + 80 + Math.random() * (desk.height - 160),
          angle: -0.6 + (Math.random() - 0.5) * 0.6,
          r: 22,
          used: false
        });
      }
    }

    // Sukuna: immediately queue Malevolent Shrine slash lanes
    if (tech.id === "sukuna") {
      spawnShrineVolley(slot, desk, 3);
    }

    // Gojo: Unlimited Void freezes enemy (unless Toji!)
    if (tech.id === "gojo" && pens) {
      const opp = pens[1 - slot];
      const oppF = st.fighters[1 - slot];
      if (opp && !opp.fellOff && oppF.techId !== "toji" && oppF.simpleDomainTurns <= 0) {
        opp.frozenTurns = Math.max(opp.frozenTurns || 0, 2);
      }
    }

    // Yuji: Soul Awakening boosts zone stacks
    if (tech.id === "yuji") {
      f.zoneStacks = Math.min(4, f.zoneStacks + 2);
    }

    triggerDomainCutIn("DOMAIN EXPANSION", tech.domainKanji, tech.domainName.toUpperCase(), tech.color, tech.id, slot);
    triggerImpactFrame(tech.domainKanji[0] || "領", tech.color, pens && pens[slot] ? pens[slot].x : desk.cx, pens && pens[slot] ? pens[slot].y : desk.cy, true, 0.34);
    st.screenFlash = 0.7;
    st.screenFlashColor = tech.color;
    pushSound("domain_expand", { techId: tech.id });

    return { kind: "expand", tech, text: tech.domainName.toUpperCase() + "!" };
  }

  function spawnShrineVolley(owner, desk, count) {
    if (!st) return;
    const n = count || 2;
    for (let i = 0; i < n; i++) {
      const horizontal = i % 2 === 0;
      if (horizontal) {
        const y = desk.top + 85 + Math.random() * (desk.height - 170);
        st.slashLanes.push({
          x1: desk.left - 30, y1: y + (Math.random() - 0.5) * 90,
          x2: desk.right + 30, y2: y + (Math.random() - 0.5) * 90,
          owner, warnTimer: 0.45 + i * 0.16, activeTimer: 0, hitIds: {}, width: 22, isFuga: false
        });
      } else {
        const x = desk.left + 110 + Math.random() * (desk.width - 220);
        st.slashLanes.push({
          x1: x + (Math.random() - 0.5) * 110, y1: desk.top - 30,
          x2: x + (Math.random() - 0.5) * 110, y2: desk.bottom + 30,
          owner, warnTimer: 0.45 + i * 0.16, activeTimer: 0, hitIds: {}, width: 22, isFuga: false
        });
      }
    }
  }

  function canUseSkill(slot) {
    if (!st) return false;
    const f = st.fighters[slot];
    if (!f || f.burnoutTurns > 0 || f.ceLockedTurns > 0) return false;
    const tech = getTechDef(f.techId);
    return f.feverTurns > 0 || f.ce >= tech.ceCost;
  }

  function activateSkill(slot, desk, pens, aimAngle) {
    if (!canUseSkill(slot)) return null;
    const f = st.fighters[slot];
    const tech = getTechDef(f.techId);
    const me = pens && pens[slot];
    if (!me) return null;
    if (f.feverTurns <= 0) f.ce = Math.max(0, f.ce - tech.ceCost);
    f.lastSkillUsed = tech.id;
    st.fighters[1 - slot].copiedTech = tech.id;

    const ang = typeof aimAngle === "number" ? aimAngle : me.angle;
    const dirX = Math.cos(ang);
    const dirY = Math.sin(ang);

    let callout = tech.skillName.toUpperCase() + "!";

    if (tech.id === "gojo") {
      const kind = f.gojoOrbNext;
      f.gojoOrbNext = kind === "blue" ? "red" : "blue";
      st.limitlessOrbs.push({
        kind,
        owner: slot,
        x: me.x + dirX * 52,
        y: me.y + dirY * 52,
        vx: dirX * 260,
        vy: dirY * 260,
        r: kind === "blue" ? 24 : 22,
        life: 6.5
      });
      callout = kind === "blue" ? "LAPSE: BLUE!" : "REVERSAL: RED!";
      pushSound(kind === "blue" ? "blue_orb" : "red_orb", {});
    } else if (tech.id === "sukuna") {
      const isFuga = f.fingers >= 2;
      const dist = 580;
      st.slashLanes.push({
        x1: me.x + dirX * 24,
        y1: me.y + dirY * 24,
        x2: me.x + dirX * dist,
        y2: me.y + dirY * dist,
        owner: slot,
        warnTimer: 0.22,
        activeTimer: 0,
        hitIds: {},
        width: isFuga ? 42 : 24 + f.fingers * 5,
        isFuga
      });
      callout = isFuga ? "FŪGA: OPEN!" : "DISMANTLE!";
      pushSound(isFuga ? "fuga" : "slash", {});
    } else if (tech.id === "yuji") {
      f.divergentPending = true;
      callout = "DIVERGENT FIST ARMED!";
      pushSound("curse_ignite", {});
    } else if (tech.id === "megumi") {
      // Summon Divine Dog toward nearest enemy
      const opp = pens[1 - slot];
      const tAng = opp && !opp.fellOff ? Math.atan2(opp.y - me.y, opp.x - me.x) : ang;
      st.divineDogs.push({
        owner: slot,
        x: me.x + Math.cos(tAng) * 42,
        y: me.y + Math.sin(tAng) * 42,
        vx: Math.cos(tAng) * 340,
        vy: Math.sin(tAng) * 340,
        life: 2.8,
        hitCooldown: 0
      });
      callout = "DIVINE DOG!";
      pushSound("curse_ignite", {});
    } else if (tech.id === "hakari") {
      st.shutterDoors.push({
        x: me.x - dirX * 48,
        y: me.y - dirY * 48,
        w: 22,
        h: 118,
        angle: ang + Math.PI * 0.5,
        owner: slot,
        life: 7.5
      });
      callout = "SHUTTER DOORS!";
      pushSound("wheel_clang", {});
    } else if (tech.id === "mahito") {
      f.skillArmed = true;
      callout = "SOUL TOUCH ARMED!";
      pushSound("curse_ignite", {});
    } else if (tech.id === "yuta") {
      // If Yuta has copied rival tech, fire a shockwave burst + boost Rika
      const opp = pens[1 - slot];
      if (opp && !opp.fellOff) {
        const rx = me.x + Math.cos(ang) * 90;
        const ry = me.y + Math.sin(ang) * 90;
        makeLightning(rx, ry, opp.x, opp.y, "#e879f9", 6);
        const da = Math.atan2(opp.y - ry, opp.x - rx);
        opp.vx += Math.cos(da) * 260;
        opp.vy += Math.sin(da) * 260;
      }
      callout = "RIKA, STRIKE!";
      pushSound("domain_expand", { techId: "yuta" });
    } else if (tech.id === "toji") {
      me.vx += dirX * 460;
      me.vy += dirY * 460;
      makeLightning(me.x, me.y, me.x + dirX * 120, me.y + dirY * 120, "#2dd4bf", 5);
      callout = "FLASH STEP!";
      pushSound("slash", {});
    }

    noteAttackType(1 - slot, "technique");
    return { tech, callout };
  }

  function canUseSimpleDomain(slot) {
    if (!st) return false;
    const f = st.fighters[slot];
    return f && f.simpleDomainTurns <= 0 && (f.ce >= 30 || f.feverTurns > 0);
  }

  function activateSimpleDomain(slot, pens) {
    if (!canUseSimpleDomain(slot)) return false;
    const f = st.fighters[slot];
    const me = pens && pens[slot];
    if (!me) return false;
    if (f.feverTurns <= 0) f.ce -= 30;
    f.simpleDomainTurns = 1;
    f.simpleDomainPos = { x: me.x, y: me.y, r: 92 };
    pushSound("simple_domain", {});
    return true;
  }

  function canUseRct(slot) {
    if (!st) return false;
    const f = st.fighters[slot];
    return f && !f.rctArmed && (f.ce >= 45 || f.feverTurns > 0);
  }

  function activateRct(slot) {
    if (!canUseRct(slot)) return false;
    const f = st.fighters[slot];
    if (f.feverTurns <= 0) f.ce -= 45;
    f.rctArmed = true;
    f.warpedTurns = 0;
    f.spinInvertedTurns = 0;
    f.ceLockedTurns = 0;
    pushSound("rct", {});
    return true;
  }

  function canUseVow(slot) {
    if (!st) return false;
    const f = st.fighters[slot];
    return f && !f.vowUsed;
  }

  function activateBindingVow(slot, vowId) {
    if (!canUseVow(slot)) return null;
    const f = st.fighters[slot];
    const idx = st.turnCount % BINDING_VOWS.length;
    const vow = vowId ? (BINDING_VOWS.find((v) => v.id === vowId) || BINDING_VOWS[idx]) : BINDING_VOWS[idx];
    f.vowUsed = true;
    f.activeVow = vow.id;
    if (vow.id === "overtime") {
      addCe(slot, 35);
    } else if (vow.id === "open_barrier") {
      f.openBarrierBoost = true;
    } else if (vow.id === "glass_cannon") {
      f.glassCannon = true;
    }
    pushSound("wheel_clang", {});
    return vow;
  }

  // ---- BLACK FLASH TIMING MINI-GAME ----

  function tryOpenBlackFlashWindow(ownerIdx, targetIdx, x, y, launchPower) {
    if (!st || st.blackFlashWindow) return false;
    if (launchPower < 0.72) return false;
    const f = st.fighters[ownerIdx];
    if (!f) return false;
    const pen = getPenDef(f.penId);

    // Yuji's Domain guarantees instant Black Flash!
    if (st.domain && st.domain.owner === ownerIdx && st.domain.techId === "yuji") {
      return "instant";
    }

    const dur = 0.42 + pen.bfWindowBonus + (f.glassCannon ? 0.14 : 0);
    st.blackFlashWindow = {
      owner: ownerIdx,
      targetIdx,
      x,
      y,
      timer: dur,
      duration: dur,
      sweetStart: 0.16,
      sweetEnd: 0.48 + pen.bfWindowBonus,
      resolved: false,
      success: false
    };
    return true;
  }

  function attemptBlackFlashInput(pens) {
    if (!st || !st.blackFlashWindow || st.blackFlashWindow.resolved) return null;
    const bw = st.blackFlashWindow;
    bw.resolved = true;
    const ratio = bw.timer / bw.duration;
    const hit = ratio >= bw.sweetStart && ratio <= bw.sweetEnd + 0.18;
    bw.success = hit;
    st.blackFlashWindow = null;
    if (!hit) return { success: false };

    const f = st.fighters[bw.owner];
    f.zoneStacks = Math.min(4, f.zoneStacks + 1);
    f.blackFlashes += 1;
    st.totalBlackFlashes += 1;
    addCe(bw.owner, 35);

    const tgt = pens && pens[bw.targetIdx];
    const me = pens && pens[bw.owner];
    if (tgt && !tgt.fellOff && me) {
      const ang = Math.atan2(tgt.y - me.y, tgt.x - me.x);
      tgt.vx += Math.cos(ang) * 440;
      tgt.vy += Math.sin(ang) * 440;
      makeLightning(me.x, me.y, tgt.x, tgt.y, "#09090b", 8);
      makeLightning(me.x, me.y, tgt.x, tgt.y, "#ef4444", 7);
    }

    triggerImpactFrame("黒閃", "#ef4444", bw.x, bw.y, true, 0.34);
    st.screenFlash = 0.85;
    st.screenFlashColor = "#ef4444";
    pushSound("black_flash", {});
    return { success: true, zoneStacks: f.zoneStacks, x: bw.x, y: bw.y };
  }

  function noteAttackType(defenderSlot, atkType) {
    if (!st || !st.mahoraga || !st.mahoraga.active) return;
    if (st.mahoraga.adapted[atkType]) return;
    st.mahoraga.wheelTargetAngle += Math.PI * 0.25;
    st.mahoraga.adapted[atkType] = true;
    st.mahoraga.lastClang = 1.0;
    st.mahoraga.lastAdaptedLabel = atkType.toUpperCase();
    pushSound("wheel_clang", {});
  }

  function isAdapted(atkType) {
    return !!(st && st.mahoraga && st.mahoraga.active && st.mahoraga.adapted[atkType]);
  }

  // ---- TURN RESOLUTION & ESCALATION ----

  function onTurnResolved(roundTurns, desk, pens) {
    if (!st) reset(desk);
    st.turnCount = roundTurns;
    const intDef = getIntensityDef(st.intensityId);
    const ev = {
      gradeChanged: false,
      gradeLabel: CURSE_GRADE_NAMES[st.curseGrade],
      disasterTriggered: null,
      mahoragaSpawned: false,
      trainWarned: false,
      domainEnded: false,
      domainClashWinner: -1,
      katanaBonus: false
    };

    // Passive CE tick per turn
    for (let i = 0; i < 2; i++) {
      const f = st.fighters[i];
      addCe(i, f.feverTurns > 0 ? 100 : 12);
      if (f.burnoutTurns > 0) f.burnoutTurns -= 1;
      if (f.simpleDomainTurns > 0) {
        f.simpleDomainTurns -= 1;
        if (f.simpleDomainTurns <= 0) f.simpleDomainPos = null;
      }
      if (f.warpedTurns > 0) f.warpedTurns -= 1;
      if (f.spinInvertedTurns > 0) f.spinInvertedTurns -= 1;
      if (f.ceLockedTurns > 0) f.ceLockedTurns -= 1;
      if (f.feverTurns > 0) f.feverTurns -= 1;
    }

    // Domain duration tick
    if (st.domain && !st.domainClash) {
      if (st.domain.techId === "sukuna") {
        spawnShrineVolley(st.domain.owner, desk, 2);
      }
      st.domain.turnsLeft -= 1;
      if (st.domain.turnsLeft <= 0) {
        const owner = st.domain.owner;
        st.domain = null;
        st.katanaSwords = [];
        st.fighters[owner].burnoutTurns = Math.max(st.fighters[owner].burnoutTurns, 1);
        ev.domainEnded = true;
      }
    }

    // Escalate Curse Grade (0 -> 3)
    const mult = intDef.curseRate;
    const nextGrade =
      roundTurns * mult >= 12 ? 3 :
      roundTurns * mult >= 6 ? 2 :
      roundTurns * mult >= 2 ? 1 : 0;
    if (nextGrade > st.curseGrade) {
      st.curseGrade = nextGrade;
      ev.gradeChanged = true;
      ev.gradeLabel = CURSE_GRADE_NAMES[nextGrade];
      st.screenFlash = 0.45;
      st.screenFlashColor = nextGrade === 3 ? "#dc2626" : "#7c3aed";
    }

    // Escalating Curse Spawns!
    spawnFlyhead(desk, intDef.curseRate >= 3 ? 2 : 1);
    if (roundTurns % 2 === 1) spawnTalisman(desk, Math.random() < 0.48 ? "finger" : "ce");
    if (st.curseGrade >= 1 && roundTurns % 3 === 0) spawnSerpent(desk);
    if (st.curseGrade >= 1 && !st.fingerBearer && roundTurns >= 3) spawnFingerBearer(desk);
    if (st.curseGrade >= 2 && st.blobs.length < 2) spawnBlob(desk);

    // Special Grade: Mahoraga Dharma Wheel awakens!
    if (st.curseGrade >= 3 && !st.mahoraga) {
      st.mahoraga = {
        active: true,
        wheelAngle: 0,
        wheelTargetAngle: Math.PI * 0.25,
        adapted: {},
        lastClang: 1.0,
        lastAdaptedLabel: "AWAKENED",
        x: desk.cx,
        y: desk.top + 56,
        r: 42
      };
      ev.mahoragaSpawned = true;
      pushSound("wheel_clang", {});
    }

    // Shibuya rushing subway train telegraph!
    if (st.arenaId === "shibuya" && !st.train && roundTurns >= 2 && roundTurns % intDef.trainFreq === 0) {
      st.train = {
        active: false,
        warnTimer: 1.35,
        y: desk.cy + (Math.random() < 0.5 ? -85 : 85),
        x: -460,
        w: 440,
        h: 72,
        dir: Math.random() < 0.5 ? 1 : -1
      };
      if (st.train.dir < 0) st.train.x = 1280 + 40;
      ev.trainWarned = true;
      pushSound("train_horn", {});
    }

    // Disaster Curse Strikes!
    if (st.disaster) {
      st.disaster.warnTurns -= 1;
      if (st.disaster.warnTurns <= 0) {
        const dz = st.disaster;
        ev.disasterTriggered = dz;
        if (dz.kind === "jogo") {
          spawnCrater(dz.x, dz.y, 48, desk);
        }
        st.disaster = null;
      }
    } else if (st.curseGrade >= 2 && roundTurns % 3 === 1) {
      const kinds = ["jogo", "hanami", "dagon"];
      const kind = kinds[Math.floor(Math.random() * kinds.length)];
      st.disaster = {
        kind,
        x: desk.cx + (Math.random() - 0.5) * desk.width * 0.45,
        y: desk.cy + (Math.random() - 0.5) * desk.height * 0.35,
        r: kind === "jogo" ? 96 : kind === "hanami" ? 84 : 112,
        warnTurns: 1
      };
    }

    // Ensure pens update properly on Hakari Fever or Domain Clash
    void pens;
    return ev;
  }

  // ---- REAL-TIME SIMULATION STEP ----

  function stepVisuals(dt, desk) {
    if (!st) reset(desk);
    if (st.introTimer > 0) {
      st.introTimer = Math.max(0, st.introTimer - dt);
      st.curtainProgress = Math.min(1, 1 - Math.max(0, st.introTimer - 1.4) / 0.95);
      // Cursing transformation waves: P1 first, then P2
      if (st.introTimer < 1.55) {
        st.fighters[0].curseAnim = Math.min(1, st.fighters[0].curseAnim + dt * 1.45);
      }
      if (st.introTimer < 1.15) {
        st.fighters[1].curseAnim = Math.min(1, st.fighters[1].curseAnim + dt * 1.45);
      }
    } else {
      st.curtainProgress = 1;
      st.fighters[0].curseAnim = 1;
      st.fighters[1].curseAnim = 1;
    }

    if (st.screenFlash > 0) st.screenFlash = Math.max(0, st.screenFlash - dt * 2.2);
    if (st.domain && st.domain.expandAnim < 1) st.domain.expandAnim = Math.min(1, st.domain.expandAnim + dt * 1.8);
    if (st.domainCutIn) {
      st.domainCutIn.timer -= dt;
      if (st.domainCutIn.timer <= 0) st.domainCutIn = null;
    }
    if (st.impactFrame) {
      st.impactFrame.timer -= dt;
      if (st.impactFrame.timer <= 0) st.impactFrame = null;
    }
    if (st.blackFlashWindow) {
      st.blackFlashWindow.timer -= dt;
      if (st.blackFlashWindow.timer <= 0) st.blackFlashWindow = null;
    }

    // Hakari slot machine spin & settle
    if (st.slotMachine && !st.slotMachine.settled) {
      st.slotMachine.timer -= dt;
      if (st.slotMachine.timer > 0) {
        st.slotMachine.reels = [
          1 + Math.floor(Math.random() * 7),
          1 + Math.floor(Math.random() * 7),
          1 + Math.floor(Math.random() * 7)
        ];
      } else {
        st.slotMachine.settled = true;
        // Generous 70% Jackpot chance so players actually experience FEVER!
        const jackpot = Math.random() < 0.7;
        st.slotMachine.reels = jackpot ? [7, 7, 7] : [7, 3, 7];
        st.slotMachine.result = jackpot ? "jackpot" : "miss";
        if (jackpot) {
          const f = st.fighters[st.slotMachine.owner];
          f.feverTurns = 3;
          f.ce = 100;
          st.screenFlash = 0.7;
          st.screenFlashColor = "#facc15";
          pushSound("jackpot", {});
        }
        st.slotMachine.linger = 1.1;
      }
    } else if (st.slotMachine && st.slotMachine.settled) {
      st.slotMachine.linger = (st.slotMachine.linger || 0) - dt;
      if (st.slotMachine.linger <= 0) st.slotMachine = null;
    }

    // Lightning arcs decay
    for (let i = st.lightningArcs.length - 1; i >= 0; i--) {
      st.lightningArcs[i].life -= dt;
      if (st.lightningArcs[i].life <= 0) st.lightningArcs.splice(i, 1);
    }

    // Flyheads bob/orbit
    for (let i = 0; i < st.flyheads.length; i++) {
      const fh = st.flyheads[i];
      fh.phase += dt * fh.speed;
      fh.x = fh.homeX + Math.cos(fh.phase) * fh.orbitR;
      fh.y = fh.homeY + Math.sin(fh.phase * 1.3) * (fh.orbitR * 0.65);
      if (fh.hitFlash > 0) fh.hitFlash = Math.max(0, fh.hitFlash - dt * 4);
    }

    // Centipede Serpent crawls around arena rim
    if (st.serpent) {
      st.serpent.angle += dt * 0.65;
      const head = st.serpent.segments[0];
      head.x = desk.cx + Math.cos(st.serpent.angle) * st.serpent.rx;
      head.y = desk.cy + Math.sin(st.serpent.angle) * st.serpent.ry;
      for (let i = 1; i < st.serpent.segments.length; i++) {
        const prev = st.serpent.segments[i - 1];
        const cur = st.serpent.segments[i];
        const dx = prev.x - cur.x;
        const dy = prev.y - cur.y;
        const d = Math.hypot(dx, dy) || 1;
        const targetD = 22;
        if (d > targetD) {
          cur.x += (dx / d) * (d - targetD);
          cur.y += (dy / d) * (d - targetD);
        }
      }
    }

    // Mahoraga Wheel smooth clang rotation
    if (st.mahoraga) {
      st.mahoraga.wheelAngle += (st.mahoraga.wheelTargetAngle - st.mahoraga.wheelAngle) * Math.min(1, dt * 7);
      if (st.mahoraga.lastClang > 0) st.mahoraga.lastClang = Math.max(0, st.mahoraga.lastClang - dt * 2.2);
    }

    // Floating rocks in Shinjuku
    for (let i = 0; i < st.floatingRocks.length; i++) {
      const fr = st.floatingRocks[i];
      fr.phase += dt * 1.6;
      if (fr.hitFlash > 0) fr.hitFlash = Math.max(0, fr.hitFlash - dt * 4);
    }
    for (let i = 0; i < st.pillars.length; i++) {
      if (st.pillars[i].hitFlash > 0) st.pillars[i].hitFlash = Math.max(0, st.pillars[i].hitFlash - dt * 4);
    }

    // Ambient ash / sakura / sparks
    for (let i = 0; i < st.ambient.length; i++) {
      const p = st.ambient[i];
      p.phase += dt * 1.7;
      p.x += (p.vx + Math.sin(p.phase) * 14) * dt;
      p.y += p.vy * dt;
      p.rot += dt * 1.4;
      if (p.y > 740) { p.y = -20; p.x = Math.random() * 1360; }
      if (p.x < -30) { p.x = 1310; }
    }

    // Domain clash countdown timer
    if (st.domainClash && st.domainClash.active) {
      st.domainClash.timer -= dt;
      if (st.domainClash.timer <= 0) {
        const winSlot = st.domainClash.tug >= 0 ? 0 : 1;
        resolveDomainClashWinner(winSlot);
      }
    } else if (st.domainClash && !st.domainClash.active) {
      st.domainClash.shatterAnim += dt * 1.8;
      if (st.domainClash.shatterAnim >= 1) st.domainClash = null;
    }
  }

  function resolveDomainClashWinner(winSlot) {
    if (!st || !st.domainClash || !st.domainClash.active) return;
    const loser = 1 - winSlot;
    st.domainClash.active = false;
    st.domainClash.winner = winSlot;
    st.domainClash.shatterAnim = 0;
    const tech = getTechDef(st.fighters[winSlot].techId);
    st.domain = {
      owner: winSlot,
      techId: tech.id,
      turnsLeft: tech.domainTurns,
      expandAnim: 0.65,
      color: tech.color,
      color2: tech.color2,
      name: tech.domainName,
      kanji: tech.domainKanji
    };
    st.fighters[loser].burnoutTurns = 2;
    triggerImpactFrame("勝", tech.color, 640, 360, true, 0.32);
    pushSound("domain_shatter", {});
  }

  function pushClashTug(slot, delta) {
    if (!st || !st.domainClash || !st.domainClash.active) return false;
    st.domainClash.tug += slot === 0 ? delta : -delta;
    if (Math.abs(st.domainClash.tug) >= 1) {
      resolveDomainClashWinner(st.domainClash.tug >= 0 ? 0 : 1);
      return true;
    }
    return false;
  }

  function step(pens, dt, desk, allowRingOut) {
    if (!st) reset(desk);
    stepVisuals(dt, desk);

    const out = {
      callouts: [],
      blasts: [],
      fingerPickups: [],
      purpleFused: false,
      divergentHits: [],
      flyheadPops: 0,
      trainHits: 0
    };

    // Divergent Fist delayed second impact
    for (let i = st.divergentQueue.length - 1; i >= 0; i--) {
      const dq = st.divergentQueue[i];
      dq.timer -= dt;
      if (dq.timer <= 0) {
        st.divergentQueue.splice(i, 1);
        const tgt = pens[dq.targetIdx];
        if (tgt && !tgt.fellOff) {
          tgt.vx += dq.nx * 360;
          tgt.vy += dq.ny * 360;
          makeLightning(tgt.x - dq.nx * 24, tgt.y - dq.ny * 24, tgt.x + dq.nx * 24, tgt.y + dq.ny * 24, "#f43f5e", 6);
          out.divergentHits.push({ x: tgt.x, y: tgt.y });
          out.callouts.push({ x: tgt.x, y: tgt.y - 34, text: "DIVERGENT FIST!", color: "#fda4af" });
          pushSound("black_flash", {});
        }
      }
    }

    // Shibuya rushing subway train hazard!
    if (st.train) {
      if (st.train.warnTimer > 0) {
        st.train.warnTimer -= dt;
        if (st.train.warnTimer <= 0) {
          st.train.active = true;
          pushSound("train_pass", {});
        }
      } else if (st.train.active) {
        st.train.x += st.train.dir * 980 * dt;
        for (let i = 0; i < pens.length; i++) {
          const p = pens[i];
          if (p.fellOff) continue;
          if (
            p.x > st.train.x && p.x < st.train.x + st.train.w &&
            Math.abs(p.y - st.train.y) < st.train.h * 0.5 + 22
          ) {
            p.vx += st.train.dir * 660;
            p.vy += (p.y >= st.train.y ? 1 : -1) * 340;
            out.trainHits += 1;
            out.callouts.push({ x: p.x, y: p.y - 30, text: "SHIBUYA EXPRESS!", color: "#fde047" });
          }
        }
        if ((st.train.dir > 0 && st.train.x > 1360) || (st.train.dir < 0 && st.train.x + st.train.w < -80)) {
          st.train = null;
        }
      }
    }

    // Flyhead swarm collisions (pop for +CE!)
    for (let fi = st.flyheads.length - 1; fi >= 0; fi--) {
      const fh = st.flyheads[fi];
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        const d = Math.hypot(p.x - fh.x, p.y - fh.y);
        if (d < fh.r + 22) {
          const spd = Math.hypot(p.vx, p.vy);
          if (spd > 130) {
            st.flyheads.splice(fi, 1);
            st.totalCursesSlain += 1;
            out.flyheadPops += 1;
            addCe(pi, 14);
            makeLightning(p.x, p.y, fh.x, fh.y, "#a855f7", 4);
            out.callouts.push({ x: fh.x, y: fh.y - 20, text: "+CE EXORCISED", color: "#d8b4fe" });
            pushSound("curse_pop", {});
            break;
          } else {
            // Lazy graze nudges pen slightly
            const nx = (p.x - fh.x) / (d || 1);
            const ny = (p.y - fh.y) / (d || 1);
            p.vx += nx * 120;
            p.vy += ny * 120;
            fh.hitFlash = 1;
          }
        }
      }
    }

    // Cursed Talismans & Sukuna Fingers pickups!
    for (let ti = st.talismans.length - 1; ti >= 0; ti--) {
      const t = st.talismans[ti];
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        if (Math.hypot(p.x - t.x, p.y - t.y) < t.r + 24) {
          st.talismans.splice(ti, 1);
          const f = st.fighters[pi];
          if (t.kind === "finger") {
            f.fingers += 1;
            if (pi === 0 && st.intensityId === "gauntlet") st.gauntletFingers += 1;
            addCe(pi, 32);
            f.curseAnim = 1;
            st.screenFlash = 0.45;
            st.screenFlashColor = "#dc2626";
            out.fingerPickups.push({ slot: pi, fingers: f.fingers, x: t.x, y: t.y });
            out.callouts.push({ x: t.x, y: t.y - 28, text: "SUKUNA FINGER +" + f.fingers + "!", color: "#fca5a5" });
            pushSound("curse_ignite", {});
          } else {
            addCe(pi, 24);
            out.callouts.push({ x: t.x, y: t.y - 24, text: "+24% CURSED ENERGY", color: "#67e8f9" });
            pushSound("curse_pop", {});
          }
          break;
        }
      }
    }

    // Finger Bearer Mini-Boss
    if (st.fingerBearer) {
      const fb = st.fingerBearer;
      fb.phase += dt * 1.9;
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        const d = Math.hypot(p.x - fb.x, p.y - fb.y);
        if (d < fb.r + 24 && Math.hypot(p.vx, p.vy) > 95) {
          const nx = (p.x - fb.x) / (d || 1);
          const ny = (p.y - fb.y) / (d || 1);
          const bounceSpd = Math.max(220, Math.hypot(p.vx, p.vy) * 0.72);
          p.vx = nx * bounceSpd;
          p.vy = ny * bounceSpd;
          fb.hp -= 1;
          fb.hitFlash = 1;
          makeLightning(fb.x, fb.y, p.x, p.y, "#dc2626", 6);
          if (fb.hp <= 0) {
            st.fingerBearer = null;
            st.totalCursesSlain += 1;
            const f = st.fighters[pi];
            f.fingers += 1;
            if (pi === 0 && st.intensityId === "gauntlet") st.gauntletFingers += 1;
            addCe(pi, 45);
            triggerImpactFrame("祓", "#dc2626", fb.x, fb.y, true, 0.25);
            out.callouts.push({ x: fb.x, y: fb.y - 34, text: "BEARER EXORCIZED! +FINGER", color: "#fde047" });
            pushSound("black_flash", {});
            break;
          } else {
            out.callouts.push({ x: fb.x, y: fb.y - 34, text: "FINGER BEARER 1 HP!", color: "#fca5a5" });
            pushSound("wheel_clang", {});
          }
        }
      }
    }

    // Transfigured Blobs (bouncy violet angle warpers)
    for (let bi = 0; bi < st.blobs.length; bi++) {
      const b = st.blobs[bi];
      b.phase += dt * 2.5;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      if (b.x < desk.left + 60 || b.x > desk.right - 60) b.vx = -b.vx;
      if (b.y < desk.top + 60 || b.y > desk.bottom - 60) b.vy = -b.vy;
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        const d = Math.hypot(p.x - b.x, p.y - b.y);
        if (d < b.r + 22) {
          const ang = Math.atan2(p.y - b.y, p.x - b.x) + (Math.random() - 0.5) * 0.8;
          const spd = Math.max(300, Math.hypot(p.vx, p.vy) * 1.12);
          p.vx = Math.cos(ang) * spd;
          p.vy = Math.sin(ang) * spd;
          p.angVel += (Math.random() < 0.5 ? -1 : 1) * 5;
          out.callouts.push({ x: b.x, y: b.y - 26, text: "TRANSFIGURED!", color: "#e879f9" });
          pushSound("curse_pop", {});
        }
      }
    }

    // Centipede Serpent bumper
    if (st.serpent) {
      for (let si = 0; si < st.serpent.segments.length; si++) {
        const seg = st.serpent.segments[si];
        for (let pi = 0; pi < pens.length; pi++) {
          const p = pens[pi];
          if (p.fellOff) continue;
          const d = Math.hypot(p.x - seg.x, p.y - seg.y);
          if (d < st.serpent.r + 20) {
            const nx = (p.x - seg.x) / (d || 1);
            const ny = (p.y - seg.y) / (d || 1);
            p.vx += nx * 240;
            p.vy += ny * 240;
          }
        }
      }
    }

    // Arena Pillars & Shinjuku Floating Boulders (destructible!)
    for (let i = st.pillars.length - 1; i >= 0; i--) {
      const pl = st.pillars[i];
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        const d = Math.hypot(p.x - pl.x, p.y - pl.y);
        if (d < pl.r + 24) {
          const nx = (p.x - pl.x) / (d || 1);
          const ny = (p.y - pl.y) / (d || 1);
          const spd = Math.hypot(p.vx, p.vy);
          p.x = pl.x + nx * (pl.r + 26);
          p.y = pl.y + ny * (pl.r + 26);
          p.vx = nx * Math.max(180, spd * 0.85);
          p.vy = ny * Math.max(180, spd * 0.85);
          pl.hitFlash = 1;
          if (spd > 420) {
            pl.hp -= 1;
            if (pl.hp <= 0) {
              spawnCrater(pl.x, pl.y, 44, desk);
              st.pillars.splice(i, 1);
              out.callouts.push({ x: pl.x, y: pl.y - 24, text: "SHATTERED!", color: "#fde047" });
              pushSound("domain_shatter", {});
              break;
            }
          }
        }
      }
    }
    for (let i = 0; i < st.floatingRocks.length; i++) {
      const fr = st.floatingRocks[i];
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        const d = Math.hypot(p.x - fr.x, p.y - fr.y);
        if (d < fr.r + 22) {
          const nx = (p.x - fr.x) / (d || 1);
          const ny = (p.y - fr.y) / (d || 1);
          const rockSpd = Math.max(210, Math.hypot(p.vx, p.vy) * 0.9);
          p.vx = nx * rockSpd;
          p.vy = ny * rockSpd;
          fr.hitFlash = 1;
        }
      }
    }

    // Floor craters apply subtle rough drag
    for (let ci = 0; ci < st.craters.length; ci++) {
      const cr = st.craters[ci];
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        if (Math.hypot(p.x - cr.x, p.y - cr.y) < cr.r) {
          p.vx *= Math.exp(-2.1 * dt);
          p.vy *= Math.exp(-2.1 * dt);
        }
      }
    }

    // Limitless Orbs (Blue pulls, Red blasts, BLUE+RED => HOLLOW PURPLE!)
    for (let oi = st.limitlessOrbs.length - 1; oi >= 0; oi--) {
      const o = st.limitlessOrbs[oi];
      o.life -= dt;
      o.x += o.vx * dt;
      o.y += o.vy * dt;
      o.vx *= Math.exp(-1.1 * dt);
      o.vy *= Math.exp(-1.1 * dt);
      if (o.life <= 0) {
        st.limitlessOrbs.splice(oi, 1);
        continue;
      }

      // Check Blue + Red => HOLLOW PURPLE fusion!
      if (o.kind !== "purple") {
        for (let oj = oi - 1; oj >= 0; oj--) {
          const o2 = st.limitlessOrbs[oj];
          if (o2.kind !== "purple" && o2.kind !== o.kind && Math.hypot(o.x - o2.x, o.y - o2.y) < o.r + o2.r + 14) {
            const mx = (o.x + o2.x) * 0.5;
            const my = (o.y + o2.y) * 0.5;
            const ang = Math.atan2(o.vy + o2.vy || 0, o.vx + o2.vx || 1);
            st.limitlessOrbs.splice(oi, 1);
            st.limitlessOrbs.splice(oj, 1);
            st.limitlessOrbs.push({
              kind: "purple",
              owner: o.owner,
              x: mx,
              y: my,
              vx: Math.cos(ang) * 430,
              vy: Math.sin(ang) * 430,
              r: 44,
              life: 2.8
            });
            out.purpleFused = true;
            triggerImpactFrame("茈", "#a855f7", mx, my, true, 0.36);
            triggerDomainCutIn("HOLLOW PURPLE", "虚式・茈", "IMAGINARY MASS", "#c084fc", "gojo", o.owner);
            out.callouts.push({ x: mx, y: my - 40, text: "HOLLOW PURPLE!", color: "#e9d5ff" });
            pushSound("hollow_purple", {});
            break;
          }
        }
      }
      if (!st.limitlessOrbs[oi]) continue;

      // Apply Blue/Red/Purple forces to pens
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        const f = st.fighters[pi];
        if (f && f.techId === "toji") continue; // Heavenly Restriction ignores CE pulls!
        const dx = o.x - p.x;
        const dy = o.y - p.y;
        const d = Math.hypot(dx, dy) || 1;
        if (o.kind === "blue" && pi !== o.owner && d < 220) {
          p.vx += (dx / d) * 320 * dt;
          p.vy += (dy / d) * 320 * dt;
        } else if (o.kind === "red" && pi !== o.owner && d < 170) {
          p.vx -= (dx / d) * 620 * dt;
          p.vy -= (dy / d) * 620 * dt;
        } else if (o.kind === "purple" && d < 130) {
          if (pi !== o.owner) {
            p.vx += (o.vx * 0.65 - (dx / d) * 420) * dt * 4;
            p.vy += (o.vy * 0.65 - (dy / d) * 420) * dt * 4;
          }
          spawnCrater(o.x, o.y, 40, desk);
        }
      }
    }

    // Sukuna Dismantle / Fūga / Shrine Slash Lanes
    for (let si = st.slashLanes.length - 1; si >= 0; si--) {
      const sl = st.slashLanes[si];
      if (sl.warnTimer > 0) {
        sl.warnTimer -= dt;
        if (sl.warnTimer <= 0) {
          sl.activeTimer = 0.24;
          pushSound(sl.isFuga ? "fuga" : "slash", {});
        }
      } else {
        sl.activeTimer -= dt;
        // Line-segment hit test against pens
        const dx = sl.x2 - sl.x1;
        const dy = sl.y2 - sl.y1;
        const lenSq = dx * dx + dy * dy || 1;
        for (let pi = 0; pi < pens.length; pi++) {
          const p = pens[pi];
          if (p.fellOff || pi === sl.owner || sl.hitIds[pi]) continue;
          const f = st.fighters[pi];
          if (f && f.simpleDomainTurns > 0) continue; // Simple Domain blocks slashes!
          const t = Math.max(0, Math.min(1, ((p.x - sl.x1) * dx + (p.y - sl.y1) * dy) / lenSq));
          const cx = sl.x1 + dx * t;
          const cy = sl.y1 + dy * t;
          if (Math.hypot(p.x - cx, p.y - cy) < sl.width + 18) {
            sl.hitIds[pi] = true;
            const perpAng = Math.atan2(dy, dx) + Math.PI * 0.5;
            const mult = isAdapted("slash") ? 0.45 : 1;
            const force = (sl.isFuga ? 560 : 390) * mult;
            p.vx += Math.cos(perpAng) * force * (Math.random() < 0.5 ? 1 : -1);
            p.vy += Math.sin(perpAng) * force * (Math.random() < 0.5 ? 1 : -1);
            makeLightning(cx, cy, p.x, p.y, sl.isFuga ? "#fb923c" : "#ef4444", 5);
            out.callouts.push({ x: p.x, y: p.y - 28, text: sl.isFuga ? "FŪGA BURN!" : "CLEAVE!", color: "#fca5a5" });
            noteAttackType(pi, "slash");
          }
        }
        if (sl.activeTimer <= 0) st.slashLanes.splice(si, 1);
      }
    }

    // Megumi Divine Dog summon
    for (let di = st.divineDogs.length - 1; di >= 0; di--) {
      const dg = st.divineDogs[di];
      dg.life -= dt;
      if (dg.hitCooldown > 0) dg.hitCooldown -= dt;
      const opp = pens[1 - dg.owner];
      if (opp && !opp.fellOff) {
        const ang = Math.atan2(opp.y - dg.y, opp.x - dg.x);
        dg.vx += Math.cos(ang) * 420 * dt;
        dg.vy += Math.sin(ang) * 420 * dt;
        const spd = Math.hypot(dg.vx, dg.vy);
        if (spd > 430) { dg.vx = (dg.vx / spd) * 430; dg.vy = (dg.vy / spd) * 430; }
        if (dg.hitCooldown <= 0 && Math.hypot(opp.x - dg.x, opp.y - dg.y) < 38) {
          dg.hitCooldown = 0.65;
          opp.vx += Math.cos(ang) * 340;
          opp.vy += Math.sin(ang) * 340;
          out.callouts.push({ x: opp.x, y: opp.y - 26, text: "DIVINE DOG BITE!", color: "#c7d2fe" });
          pushSound("curse_pop", {});
        }
      }
      dg.x += dg.vx * dt;
      dg.y += dg.vy * dt;
      if (dg.life <= 0) st.divineDogs.splice(di, 1);
    }

    // Hakari Shutter Doors bumpers
    for (let hi = st.shutterDoors.length - 1; hi >= 0; hi--) {
      const sd = st.shutterDoors[hi];
      sd.life -= dt;
      if (sd.life <= 0) { st.shutterDoors.splice(hi, 1); continue; }
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        if (Math.hypot(p.x - sd.x, p.y - sd.y) < 42) {
          const ang = Math.atan2(p.y - sd.y, p.x - sd.x);
          const doorSpd = Math.max(260, Math.hypot(p.vx, p.vy) * 1.15);
          p.vx = Math.cos(ang) * doorSpd;
          p.vy = Math.sin(ang) * doorSpd;
          out.callouts.push({ x: sd.x, y: sd.y - 28, text: "SHUTTER SLAM!", color: "#fde047" });
        }
      }
    }

    // Yuta katana graveyard pickups inside Authentic Mutual Love
    for (let ki = 0; ki < st.katanaSwords.length; ki++) {
      const ks = st.katanaSwords[ki];
      if (ks.used) continue;
      const ownerPen = st.domain ? pens[st.domain.owner] : null;
      if (ownerPen && !ownerPen.fellOff && Math.hypot(ownerPen.x - ks.x, ownerPen.y - ks.y) < ks.r + 24) {
        ks.used = true;
        ownerPen.vx *= 1.28;
        ownerPen.vy *= 1.28;
        addCe(st.domain.owner, 22);
        out.callouts.push({ x: ks.x, y: ks.y - 24, text: "BLADE SURGE!", color: "#e879f9" });
        pushSound("slash", {});
      }
    }

    // RCT emergency save from desk edge!
    for (let pi = 0; pi < pens.length; pi++) {
      const p = pens[pi];
      const f = st.fighters[pi];
      if (!p || !f) continue;
      // Simple Domain stationary check (leave circle => breaks!)
      if (f.simpleDomainTurns > 0 && f.simpleDomainPos) {
        const dist = Math.hypot(p.x - f.simpleDomainPos.x, p.y - f.simpleDomainPos.y);
        if (dist > f.simpleDomainPos.r + 12) {
          f.simpleDomainTurns = 0;
          f.simpleDomainPos = null;
          out.callouts.push({ x: p.x, y: p.y - 28, text: "SIMPLE DOMAIN BROKEN!", color: "#93c5fd" });
        }
      }
      // RCT warp-back if pushed out of bounds
      if (allowRingOut && f.rctArmed && (p.x < desk.left + 8 || p.x > desk.right - 8 || p.y < desk.top + 8 || p.y > desk.bottom - 8)) {
        f.rctArmed = false;
        const ang = Math.atan2(desk.cy - p.y, desk.cx - p.x);
        p.x = desk.cx + Math.cos(ang) * 110;
        p.y = desk.cy + Math.sin(ang) * 80;
        p.vx = Math.cos(ang) * 260;
        p.vy = Math.sin(ang) * 260;
        out.callouts.push({ x: p.x, y: p.y - 32, text: "RCT: HEALED!", color: "#fde68a" });
        pushSound("rct", {});
      }
    }

    return out;
  }

  function handlePenCollision(penA, penB, x, y, nx, ny, speed, launchPower, lastOwner) {
    if (!st) return { callouts: [], blackFlash: false };
    const callouts = [];
    const fA = st.fighters[penA.id];
    const fB = st.fighters[penB.id];
    const pA = fA ? getPenDef(fA.penId) : null;
    const pB = fB ? getPenDef(fB.penId) : null;

    // Gain CE on clashes!
    const gain = Math.min(28, Math.round(speed * 0.032));
    if (fA) addCe(penA.id, gain);
    if (fB) addCe(penB.id, gain);

    // Push Domain Clash tug-of-war on clash!
    if (st.domainClash && st.domainClash.active) {
      pushClashTug(lastOwner === 1 ? 1 : 0, 0.38);
    }

    // Black Rope CE burn
    if (pA && pA.ceBurn && fB) {
      fB.ce = Math.max(0, fB.ce - 20);
      fB.ceLockedTurns = 1;
      callouts.push({ x: penB.x, y: penB.y - 26, text: "CE BURN!", color: "#c4b5fd" });
    }
    if (pB && pB.ceBurn && fA) {
      fA.ce = Math.max(0, fA.ce - 20);
      fA.ceLockedTurns = 1;
      callouts.push({ x: penA.x, y: penA.y - 26, text: "CE BURN!", color: "#c4b5fd" });
    }

    // Mahito Soul Touch warp!
    if (fA && fA.skillArmed && fA.techId === "mahito" && fB) {
      fA.skillArmed = false;
      fB.warpedTurns = 2;
      fB.spinInvertedTurns = 2;
      callouts.push({ x: penB.x, y: penB.y - 32, text: "SOUL TRANSFIGURED!", color: "#e879f9" });
    }
    if (fB && fB.skillArmed && fB.techId === "mahito" && fA) {
      fB.skillArmed = false;
      fA.warpedTurns = 2;
      fA.spinInvertedTurns = 2;
      callouts.push({ x: penA.x, y: penA.y - 32, text: "SOUL TRANSFIGURED!", color: "#e879f9" });
    }

    // Yuji Divergent Fist delayed 2nd punch!
    if (fA && fA.divergentPending) {
      fA.divergentPending = false;
      st.divergentQueue.push({ targetIdx: penB.id, x, y, nx, ny, speed, timer: 0.42, owner: penA.id });
    }
    if (fB && fB.divergentPending) {
      fB.divergentPending = false;
      st.divergentQueue.push({ targetIdx: penA.id, x, y, nx: -nx, ny: -ny, speed, timer: 0.42, owner: penB.id });
    }

    // Big hit leaves lightning + crater!
    if (speed > 460) {
      const fAtk = st.fighters[lastOwner === 1 ? 1 : 0];
      const tAtk = fAtk ? getTechDef(fAtk.techId) : null;
      makeLightning(penA.x, penA.y, penB.x, penB.y, tAtk ? tAtk.color : "#ef4444", 7);
    }

    // Black Flash timing window trigger for human attacker!
    const atkSlot = lastOwner === 0 || lastOwner === 1 ? lastOwner : penA.id;
    const defSlot = atkSlot === penA.id ? penB.id : penA.id;
    const res = tryOpenBlackFlashWindow(atkSlot, defSlot, x, y, launchPower || 0.5);
    if (res === "instant") {
      const fAtk = st.fighters[atkSlot];
      fAtk.zoneStacks = Math.min(4, fAtk.zoneStacks + 1);
      fAtk.blackFlashes += 1;
      st.totalBlackFlashes += 1;
      triggerImpactFrame("黒閃", "#ef4444", x, y, true, 0.34);
      makeLightning(penA.x, penA.y, penB.x, penB.y, "#09090b", 8);
      makeLightning(penA.x, penA.y, penB.x, penB.y, "#ef4444", 7);
      pushSound("black_flash", {});
      callouts.push({ x, y: y - 38, text: "ZONE BLACK FLASH!", color: "#fca5a5" });
      return { callouts, blackFlash: true };
    }

    return { callouts, blackFlash: false };
  }

  function getSnapshot() {
    if (!st) return null;
    const f0 = st.fighters[0];
    const f1 = st.fighters[1];
    return {
      arenaId: st.arenaId,
      arena: getArenaDef(st.arenaId),
      intensityId: st.intensityId,
      intensity: getIntensityDef(st.intensityId),
      curseGrade: st.curseGrade,
      curseGradeLabel: CURSE_GRADE_NAMES[st.curseGrade],
      turnCount: st.turnCount,
      gauntletFingers: st.gauntletFingers,
      curtainProgress: st.curtainProgress,
      introTimer: st.introTimer,
      fighters: st.fighters.map((f) => ({
        ...f,
        pen: getPenDef(f.penId),
        tech: getTechDef(f.techId)
      })),
      p1Tech: getTechDef(f0.techId),
      p2Tech: getTechDef(f1.techId),
      flyheads: st.flyheads,
      talismans: st.talismans,
      blobs: st.blobs,
      serpent: st.serpent,
      fingerBearer: st.fingerBearer,
      pillars: st.pillars,
      floatingRocks: st.floatingRocks,
      craters: st.craters,
      limitlessOrbs: st.limitlessOrbs,
      slashLanes: st.slashLanes,
      divineDogs: st.divineDogs,
      shutterDoors: st.shutterDoors,
      katanaSwords: st.katanaSwords,
      mahoraga: st.mahoraga,
      disaster: st.disaster,
      train: st.train,
      domain: st.domain,
      domainClash: st.domainClash,
      domainCutIn: st.domainCutIn,
      slotMachine: st.slotMachine,
      blackFlashWindow: st.blackFlashWindow,
      impactFrame: st.impactFrame,
      lightningArcs: st.lightningArcs,
      ambient: st.ambient,
      screenFlash: st.screenFlash,
      screenFlashColor: st.screenFlashColor,
      totalCursesSlain: st.totalCursesSlain,
      totalBlackFlashes: st.totalBlackFlashes
    };
  }

  PenFight.JJK = {
    CURSED_PENS,
    TECHNIQUES,
    ARENAS,
    INTENSITIES,
    BINDING_VOWS,
    getPenDef,
    getTechDef,
    getArenaDef,
    getIntensityDef,
    reset,
    skipIntro,
    drainSounds,
    addCe,
    canExpandDomain,
    activateDomain,
    canUseSkill,
    activateSkill,
    canUseSimpleDomain,
    activateSimpleDomain,
    canUseRct,
    activateRct,
    canUseVow,
    activateBindingVow,
    attemptBlackFlashInput,
    pushClashTug,
    onTurnResolved,
    step,
    stepVisuals,
    handlePenCollision,
    isAdapted,
    noteAttackType,
    spawnCrater,
    makeLightning,
    getSnapshot
  };
})(window);
