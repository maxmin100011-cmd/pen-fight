/**
 * painttank.js
 * Paint Tank — "Escape the Tank" 3-Act Side-View Liquid Paint Adventure.
 * Pens render as paintbrushes (Player = Round Tip, CPU = Flat Tip).
 * Medium-length pacing: Lid stays locked for Flicks 1-2 (min 3 flicks to finish),
 * Paint rises each turn from Flick 3+, Paint Mixes charge Updrafts & Chroma Geysers,
 * and Spillover Surge prevents stalemates around Flick 7-8.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});

  const ACTS = [
    {
      id: 1,
      shortTitle: "ACT I",
      title: "ACT I • Pastel Basin",
      banner: "ACT I — PASTEL BASIN",
      rivalName: "Mint Roller",
      cpuDiff: "easy",
      bossArmor: 0,
      currentAmp: 0,
      geyserCount: 0,
      tideSpeed: 1,
      rivalPalette: {
        body: "#10b981",
        bodyShade: "#047857",
        highlight: "#a7f3d0",
        grip: "#064e3b",
        ring: "rgba(52, 211, 153, 0.85)"
      },
      liquid: {
        backTop: "rgba(186, 230, 253, 0.56)",
        backMid: "rgba(147, 197, 253, 0.44)",
        backBot: "rgba(56, 189, 248, 0.42)",
        frontTop: "rgba(224, 242, 254, 0.34)",
        frontMid: "rgba(125, 211, 252, 0.22)",
        frontBot: "rgba(3, 105, 161, 0.24)",
        meniscus: "rgba(56, 189, 248, 0.48)",
        seedA: "#38bdf8",
        seedB: "#10b981"
      }
    },
    {
      id: 2,
      shortTitle: "ACT II",
      title: "ACT II • Acrylic Vortex",
      banner: "ACT II — ACRYLIC VORTEX",
      rivalName: "Violet Scraper",
      cpuDiff: "medium",
      bossArmor: 0,
      currentAmp: 62,
      geyserCount: 1,
      tideSpeed: 1.15,
      rivalPalette: {
        body: "#8b5cf6",
        bodyShade: "#6d28d9",
        highlight: "#ddd6fe",
        grip: "#4c1d95",
        ring: "rgba(192, 132, 252, 0.88)"
      },
      liquid: {
        backTop: "rgba(233, 213, 255, 0.58)",
        backMid: "rgba(192, 132, 252, 0.46)",
        backBot: "rgba(124, 58, 237, 0.46)",
        frontTop: "rgba(250, 232, 255, 0.34)",
        frontMid: "rgba(216, 180, 254, 0.24)",
        frontBot: "rgba(88, 28, 135, 0.28)",
        meniscus: "rgba(232, 121, 249, 0.52)",
        seedA: "#c084fc",
        seedB: "#f472b6"
      }
    },
    {
      id: 3,
      shortTitle: "ACT III",
      title: "ACT III • Masterpiece Spill",
      banner: "ACT III — MASTERPIECE SPILL",
      rivalName: "Obsidian Palette",
      cpuDiff: "hard",
      bossArmor: 2,
      currentAmp: 85,
      geyserCount: 2,
      tideSpeed: 1.3,
      rivalPalette: {
        body: "#334155",
        bodyShade: "#0f172a",
        highlight: "#fbbf24",
        grip: "#b45309",
        ring: "rgba(251, 191, 36, 0.9)"
      },
      liquid: {
        backTop: "rgba(254, 215, 170, 0.48)",
        backMid: "rgba(129, 140, 248, 0.48)",
        backBot: "rgba(30, 27, 75, 0.58)",
        frontTop: "rgba(254, 243, 199, 0.28)",
        frontMid: "rgba(165, 180, 252, 0.22)",
        frontBot: "rgba(15, 23, 42, 0.34)",
        meniscus: "rgba(251, 191, 36, 0.56)",
        seedA: "#f59e0b",
        seedB: "#ef4444"
      }
    }
  ];

  const TIDE_STEPS = [0.46, 0.44, 0.36, 0.27, 0.20, 0.14, 0.10];

  const CONFIG = {
    surfaceRatio: 0.46,
    minFlicksForKO: 3,        // Flicks 1-2 keep lid locked; Flick 3+ opens top rim!
    spilloverTurn: 7,         // Flick 7+ triggers High-Tide Spillover to prevent stalemates
    gravity: 610,
    buoyancy: 1235,
    submersionBand: 34,
    airLinDrag: 0.22,
    liquidLinDrag: 1.48,
    airAngDrag: 0.35,
    liquidAngDrag: 2.7,
    uprightTorque: 2.1,
    waveAmp: 6.5,
    koTopMargin: 44,          // Slightly friendlier rim clearance for exciting KOs
    ribbonMaxPts: 32,
    maxRibbons: 16,
    maxDrops: 100,
    maxSwirls: 12,
    capsuleRadius: 19
  };

  function hexToRgb(hex) {
    const clean = (hex || "#3b82f6").replace("#", "");
    const num = parseInt(clean.length === 3 ? clean.replace(/(.)/g, "$1$1") : clean, 16);
    return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
  }

  function rgbToHex(r, g, b) {
    const to = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
    return "#" + to(r) + to(g) + to(b);
  }

  function blendColors(hexA, hexB, ratio) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const t = ratio === undefined ? 0.5 : ratio;
    return rgbToHex(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t);
  }

  let matchState = {
    adventureMode: true,
    actIdx: 0,
    totalMixes: 0,
    totalSplashes: 0,
    totalPeakHeight: 0,
    totalCapsules: 0,
    totalGeysers: 0
  };

  let st = null;

  function getAct() {
    if (!matchState.adventureMode) return ACTS[0];
    return ACTS[Math.max(0, Math.min(ACTS.length - 1, matchState.actIdx))];
  }

  function isLastAct() {
    return !matchState.adventureMode || matchState.actIdx >= ACTS.length - 1;
  }

  function resetMatch(adventureMode, startActIdx) {
    matchState = {
      adventureMode: adventureMode !== false,
      actIdx: Math.max(0, Math.min(ACTS.length - 1, startActIdx || 0)),
      totalMixes: 0,
      totalSplashes: 0,
      totalPeakHeight: 0,
      totalCapsules: 0,
      totalGeysers: 0
    };
  }

  function advanceAct() {
    if (matchState.adventureMode && matchState.actIdx < ACTS.length - 1) {
      matchState.actIdx += 1;
      return true;
    }
    return false;
  }

  function createGeysers(desk, count) {
    const geysers = [];
    if (count <= 0) return geysers;
    if (count === 1) {
      geysers.push({ x: desk.cx, width: 68, active: false, phase: 0, cooldown: 0.4 });
    } else {
      geysers.push({ x: desk.left + desk.width * 0.30, width: 60, active: false, phase: 0, cooldown: 0.3 });
      geysers.push({ x: desk.right - desk.width * 0.30, width: 60, active: false, phase: Math.PI, cooldown: 0.8 });
    }
    return geysers;
  }

  function spawnCapsule(desk, kindHint) {
    if (!st || !desk) return;
    const kinds = ["gold", "aqua", "chroma"];
    const kind = kindHint || kinds[Math.floor(Math.random() * kinds.length)];
    const marginX = 120;
    const x = desk.left + marginX + Math.random() * Math.max(80, desk.width - marginX * 2);
    const minY = Math.max(desk.top + 60, st.surfaceY - 35);
    const maxY = Math.min(desk.bottom - 65, st.surfaceY + 120);
    const y = minY + Math.random() * Math.max(24, maxY - minY);
    st.capsules.push({
      id: Math.random(),
      kind,
      x,
      y,
      baseY: y,
      r: CONFIG.capsuleRadius,
      phase: Math.random() * Math.PI * 2,
      life: 0
    });
  }

  function createState(desk) {
    const act = getAct();
    const bubbles = [];
    for (let i = 0; i < 26; i++) {
      bubbles.push({
        x: desk.left + 30 + Math.random() * (desk.width - 60),
        y: desk.top + desk.height * (CONFIG.surfaceRatio + 0.06 + Math.random() * 0.46),
        r: 2.5 + Math.random() * 5.5,
        speed: 18 + Math.random() * 28,
        phase: Math.random() * Math.PI * 2,
        color: i % 3 === 0 ? "rgba(255,255,255,0.48)" : "rgba(186,230,253,0.34)"
      });
    }
    return {
      actId: act.id,
      actTitle: act.title,
      shortTitle: act.shortTitle,
      bannerText: matchState.adventureMode ? act.banner : "RISING TIDE DUEL",
      bannerTimer: 2.1,
      surfaceRatio: CONFIG.surfaceRatio,
      targetSurfaceRatio: CONFIG.surfaceRatio,
      surfaceY: desk.top + desk.height * CONFIG.surfaceRatio,
      waveEnergy: 0.45,
      ribbons: [],
      activeRibbonIdx: {},
      drops: [],
      swirls: [],
      ripples: [],
      bubbles,
      geysers: createGeysers(desk, act.geyserCount),
      capsules: [],
      penTint: {},
      aquaLift: {},        // pen.id -> remaining seconds
      goldBurst: {},       // pen.id -> true/false (armed next hit)
      lastSubmerged: {},
      mixCount: 0,
      roundMixCharge: 0,   // 0..3 -> triggers Chroma Geyser!
      flickCount: 0,       // total flicks resolved/launched this round
      updraftArmed: false, // Mix 2+ arms upward knockback pop
      splashes: 0,
      peakHeight: 0,
      bossArmor: matchState.adventureMode ? act.bossArmor : 0,
      maxBossArmor: matchState.adventureMode ? act.bossArmor : 0,
      spilloverTriggered: false,
      lastHitBy: 0
    };
  }

  function reset(desk, keepMatchStats) {
    if (!keepMatchStats && !matchState.adventureMode) {
      matchState.totalMixes = 0;
      matchState.totalSplashes = 0;
      matchState.totalPeakHeight = 0;
      matchState.totalCapsules = 0;
      matchState.totalGeysers = 0;
    }
    st = createState(desk);
    const act = getAct();
    addSwirl(desk.left + desk.width * 0.32, st.surfaceY + 95, act.liquid.seedA, 0.42);
    addSwirl(desk.right - desk.width * 0.32, st.surfaceY + 120, act.liquid.seedB, 0.42);
    // Seed 1 floating capsule right away for immediate visual intrigue
    spawnCapsule(desk, "gold");
  }

  function getSurfaceY(desk) {
    if (st) return st.surfaceY;
    if (desk) return desk.top + desk.height * CONFIG.surfaceRatio;
    return 340;
  }

  function getSurfaceRatio() {
    return st ? st.surfaceRatio : CONFIG.surfaceRatio;
  }

  function getTidePct() {
    const r = getSurfaceRatio();
    return Math.max(0, Math.min(100, Math.round((1 - r) * 100)));
  }

  function addSwirl(x, y, color, alpha) {
    if (!st) return;
    st.swirls.push({
      x,
      y,
      rx: 46 + Math.random() * 44,
      ry: 16 + Math.random() * 14,
      angle: (Math.random() - 0.5) * 0.65,
      color,
      alpha: alpha || 0.45,
      life: 0,
      maxLife: 9.5 + Math.random() * 4,
      spin: (Math.random() < 0.5 ? -1 : 1) * (0.12 + Math.random() * 0.14)
    });
    if (st.swirls.length > CONFIG.maxSwirls) st.swirls.shift();
  }

  function spawnSplash(x, color, strength, dirUp) {
    if (!st) return;
    const s = Math.max(0.35, Math.min(1.6, strength || 0.7));
    st.waveEnergy = Math.min(2.6, st.waveEnergy + s * 0.75);
    st.splashes += 1;
    matchState.totalSplashes += 1;
    st.ripples.push({
      x,
      radius: 10,
      strength: s,
      life: 0,
      maxLife: 0.9
    });
    const count = Math.floor(8 + s * 14);
    for (let i = 0; i < count; i++) {
      if (st.drops.length >= CONFIG.maxDrops) st.drops.shift();
      const spread = (Math.random() - 0.5) * Math.PI * 0.85;
      const spd = (110 + Math.random() * 240) * s;
      st.drops.push({
        x: x + (Math.random() - 0.5) * 28,
        y: st.surfaceY + (dirUp ? -4 : 2),
        vx: Math.sin(spread) * spd * 0.95,
        vy: -Math.cos(spread) * spd * (dirUp ? 1.15 : 0.85) - 60,
        r: 3.5 + Math.random() * 5.5,
        color,
        life: 0,
        maxLife: 0.55 + Math.random() * 0.38
      });
    }
  }

  function triggerChromaGeyser(pens, desk, centerX, color) {
    if (!st) return false;
    matchState.totalGeysers += 1;
    st.waveEnergy = Math.min(3.0, st.waveEnergy + 1.4);
    spawnSplash(centerX, color || "#f472b6", 1.5, true);
    for (let i = 0; i < pens.length; i++) {
      const p = pens[i];
      if (!p || p.fellOff) continue;
      const dist = Math.abs(p.x - centerX);
      if (dist < 280) {
        const boost = 1 - dist / 340;
        p.vy -= (260 + boost * 220);
        p.vx += (p.x >= centerX ? 1 : -1) * 55 * boost;
      }
    }
    return true;
  }

  function spawnMixBloom(x, y, penA, penB) {
    if (!st) return null;
    const colA = (penA.palette && penA.palette.body) || "#3b82f6";
    const colB = (penB.palette && penB.palette.body) || "#ef4444";
    const mixed = blendColors(colA, colB, 0.5);
    st.mixCount += 1;
    matchState.totalMixes += 1;
    st.roundMixCharge = Math.min(3, st.roundMixCharge + 1);

    // Apply gameplay payoff on Paint Mix!
    if (st.roundMixCharge >= 2) {
      st.updraftArmed = true;
    }

    // Apply extra upward pop when updraft or gold burst is active
    const popA = st.goldBurst[penA.id] ? 1.45 : st.updraftArmed ? 1.18 : 1.0;
    const popB = st.goldBurst[penB.id] ? 1.45 : st.updraftArmed ? 1.18 : 1.0;
    if (st.flickCount >= CONFIG.minFlicksForKO) {
      if (penA.vy > -180) penA.vy -= 65 * popB;
      if (penB.vy > -180) penB.vy -= 65 * popA;
    }
    if (st.goldBurst[penA.id]) delete st.goldBurst[penA.id];
    if (st.goldBurst[penB.id]) delete st.goldBurst[penB.id];

    // Tint both brush tips temporarily with the blended hue
    st.penTint[penA.id] = { color: mixed, timer: 3.4 };
    st.penTint[penB.id] = { color: mixed, timer: 3.4 };

    addSwirl(x, Math.max(st.surfaceY + 26, y), mixed, 0.62);
    addSwirl(x + (Math.random() - 0.5) * 40, Math.max(st.surfaceY + 28, y + (Math.random() - 0.5) * 26), blendColors(mixed, "#ffffff", 0.3), 0.42);

    // Burst dual paint-string arcs outward
    for (let k = 0; k < 2; k++) {
      const baseAng = Math.random() * Math.PI * 2;
      const pts = [];
      for (let p = 0; p < 14; p++) {
        const t = p / 13;
        const r = 10 + t * 88;
        const a = baseAng + Math.sin(t * Math.PI * 2) * 0.7 + (k === 0 ? 0.25 : -0.25);
        pts.push({
          x: x + Math.cos(a) * r,
          y: y + Math.sin(a) * r,
          age: t * 0.35
        });
      }
      st.ribbons.push({
        points: pts,
        color: k === 0 ? mixed : blendColors(colA, colB, 0.35),
        width: 9,
        life: 0,
        maxLife: 2.5,
        phase: Math.random() * Math.PI * 2
      });
    }
    if (st.ribbons.length > CONFIG.maxRibbons) st.ribbons.splice(0, st.ribbons.length - CONFIG.maxRibbons);

    for (let i = 0; i < 16; i++) {
      if (st.drops.length >= CONFIG.maxDrops) st.drops.shift();
      const ang = (i / 16) * Math.PI * 2 + Math.random() * 0.3;
      const spd = 85 + Math.random() * 195;
      st.drops.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 45,
        r: 4 + Math.random() * 4.5,
        color: i % 3 === 0 ? colA : i % 3 === 1 ? colB : mixed,
        life: 0,
        maxLife: 0.65 + Math.random() * 0.35
      });
    }

    let geyserReady = false;
    if (st.roundMixCharge >= 3) {
      geyserReady = true;
      st.roundMixCharge = 0;
    }

    return { color: mixed, geyserReady, mixCharge: st.roundMixCharge, updraft: st.updraftArmed };
  }

  function damageBossArmor() {
    if (!st || st.bossArmor <= 0) return 0;
    st.bossArmor = Math.max(0, st.bossArmor - 1);
    return st.bossArmor;
  }

  function onTurnResolved(roundTurns, desk) {
    if (!st) return { lidUnlocked: false, tideRose: false, spillover: false };
    st.flickCount = roundTurns;
    const act = getAct();
    let lidUnlocked = false;
    let tideRose = false;

    // Lid unlocks right after Flick 2 so Flick 3 is the FIRST flick that can KO!
    if (roundTurns === CONFIG.minFlicksForKO - 1) {
      lidUnlocked = true;
      st.bannerText = "OPEN TOP KO — TIDE RISING!";
      st.bannerTimer = 1.85;
      // Activate floor geysers when lid opens
      for (let i = 0; i < st.geysers.length; i++) {
        st.geysers[i].active = true;
      }
    }

    // Advance rising tide smoothly each turn
    const stepIdx = Math.min(TIDE_STEPS.length - 1, Math.floor(roundTurns * act.tideSpeed));
    const nextRatio = TIDE_STEPS[stepIdx];
    if (nextRatio < st.targetSurfaceRatio - 0.005) {
      st.targetSurfaceRatio = nextRatio;
      tideRose = true;
      st.waveEnergy = Math.min(2.6, st.waveEnergy + 0.55);
    }

    // Keep 1 floating Paint Capsule available periodically
    if (st.capsules.length === 0 && roundTurns % 2 === 1 && desk) {
      spawnCapsule(desk);
    }

    const spillover = roundTurns >= CONFIG.spilloverTurn && !st.spilloverTriggered;
    if (spillover) {
      st.spilloverTriggered = true;
      st.targetSurfaceRatio = 0.09;
      st.bannerText = "SPILLOVER SURGE!";
      st.bannerTimer = 2.0;
    }

    return { lidUnlocked, tideRose, spillover, tidePct: Math.round((1 - st.targetSurfaceRatio) * 100) };
  }

  function getSubmersion(y, surfaceY) {
    const t = (y - (surfaceY - CONFIG.submersionBand)) / (CONFIG.submersionBand * 2);
    return Math.max(0, Math.min(1, t));
  }

  function getWaveOffsetAt(x, time) {
    if (!st) return 0;
    let w = Math.sin(x * 0.018 + time * 2.6) * CONFIG.waveAmp * (0.65 + st.waveEnergy * 0.55)
          + Math.sin(x * 0.042 - time * 1.9) * 3.0;
    for (let i = 0; i < st.ripples.length; i++) {
      const rp = st.ripples[i];
      const d = Math.abs(x - rp.x);
      const ring = Math.abs(d - rp.radius);
      if (ring < 42) {
        const fade = (1 - rp.life / rp.maxLife) * (1 - ring / 42);
        w += Math.cos(ring * 0.14) * fade * rp.strength * 14;
      }
    }
    return w;
  }

  function appendRibbonPoint(pen, x, y) {
    const tint = st.penTint[pen.id];
    const col = tint ? tint.color : (pen.palette ? pen.palette.body : "#3b82f6");
    let rib = st.activeRibbonIdx[pen.id];
    if (!rib || rib.color !== col || rib.points.length >= CONFIG.ribbonMaxPts) {
      rib = {
        points: [],
        color: col,
        width: 8.5,
        life: 0,
        maxLife: 2.35,
        phase: Math.random() * Math.PI * 2
      };
      st.ribbons.push(rib);
      st.activeRibbonIdx[pen.id] = rib;
      if (st.ribbons.length > CONFIG.maxRibbons) st.ribbons.shift();
    }
    const last = rib.points[rib.points.length - 1];
    if (!last || Math.hypot(x - last.x, y - last.y) >= 8) {
      rib.points.push({ x, y, age: 0 });
      rib.life = 0;
      if (rib.points.length > CONFIG.ribbonMaxPts) rib.points.shift();
    }
  }

  /**
   * Steps liquid buoyancy, rising tide, geysers, undercurrents, capsules,
   * paint-string ribbons, and open-top KO check.
   */
  function stepTank(pens, dt, desk, allowTopKO, time) {
    if (!st) reset(desk, true);
    const act = getAct();

    // Smoothly rise the paint surface toward targetSurfaceRatio
    const diffR = st.targetSurfaceRatio - st.surfaceRatio;
    if (Math.abs(diffR) > 0.0005) {
      st.surfaceRatio += diffR * Math.min(1, dt * 2.4);
    } else {
      st.surfaceRatio = st.targetSurfaceRatio;
    }
    st.surfaceY = desk.top + desk.height * st.surfaceRatio;
    st.waveEnergy = Math.max(0.35, st.waveEnergy * Math.exp(-0.9 * dt));
    if (st.bannerTimer > 0) st.bannerTimer = Math.max(0, st.bannerTimer - dt);

    const splashes = [];
    const topKOs = [];
    const capsulePickups = [];

    // Update floating Paint Capsules
    for (let ci = st.capsules.length - 1; ci >= 0; ci--) {
      const cap = st.capsules[ci];
      cap.life += dt;
      cap.y = Math.max(st.surfaceY - 38, Math.min(desk.bottom - 48, cap.baseY + Math.sin((time || 0) * 2.4 + cap.phase) * 14));
      let picked = false;
      for (let pi = 0; pi < pens.length; pi++) {
        const pen = pens[pi];
        if (pen.fellOff) continue;
        if (Math.hypot(pen.x - cap.x, pen.y - cap.y) <= cap.r + 34) {
          picked = true;
          matchState.totalCapsules += 1;
          if (cap.kind === "gold") {
            st.goldBurst[pen.id] = true;
            pen.vy -= 140;
          } else if (cap.kind === "aqua") {
            st.aquaLift[pen.id] = 5.5;
            pen.vy -= 180;
          } else if (cap.kind === "chroma") {
            st.waveEnergy = Math.min(2.8, st.waveEnergy + 1.2);
            for (let k = 0; k < pens.length; k++) {
              if (!pens[k].fellOff) pens[k].vy -= 190;
            }
          }
          spawnSplash(cap.x, cap.kind === "gold" ? "#fbbf24" : cap.kind === "aqua" ? "#22d3ee" : "#e879f9", 1.0, true);
          capsulePickups.push({ kind: cap.kind, penId: pen.id, x: cap.x, y: cap.y });
          break;
        }
      }
      if (picked) st.capsules.splice(ci, 1);
    }

    // Update Bubble Geysers (Acts II & III when lid opens)
    for (let gi = 0; gi < st.geysers.length; gi++) {
      const g = st.geysers[gi];
      g.phase += dt * 1.9;
      if (!g.active) continue;
      for (let pi = 0; pi < pens.length; pi++) {
        const pen = pens[pi];
        if (pen.fellOff) continue;
        if (Math.abs(pen.x - g.x) < g.width * 0.65 && pen.y > st.surfaceY - 30) {
          const pulse = 0.55 + 0.45 * Math.sin(g.phase);
          pen.vy -= (140 + 185 * pulse) * dt;
        }
      }
    }

    for (let i = 0; i < pens.length; i++) {
      const pen = pens[i];
      if (pen.fellOff) continue;

      if (st.penTint[pen.id]) {
        st.penTint[pen.id].timer -= dt;
        if (st.penTint[pen.id].timer <= 0) delete st.penTint[pen.id];
      }
      if (st.aquaLift[pen.id]) {
        st.aquaLift[pen.id] -= dt;
        if (st.aquaLift[pen.id] <= 0) delete st.aquaLift[pen.id];
      }

      const localSurface = st.surfaceY + getWaveOffsetAt(pen.x, time || 0);
      const sub = getSubmersion(pen.y, localSurface);
      const isSub = sub >= 0.42;
      const wasSub = st.lastSubmerged[pen.id];

      if (wasSub !== undefined && wasSub !== isSub) {
        const spd = Math.hypot(pen.vx, pen.vy);
        if (spd > 65) {
          const strength = Math.min(1.4, spd / 420);
          const col = st.penTint[pen.id] ? st.penTint[pen.id].color : pen.palette.body;
          spawnSplash(pen.x, col, strength, !isSub);
          splashes.push({ x: pen.x, color: col, strength, dirUp: !isSub });
        }
      }
      st.lastSubmerged[pen.id] = isSub;

      const abovePx = Math.max(0, Math.round(st.surfaceY - pen.y));
      if (abovePx > st.peakHeight) st.peakHeight = abovePx;
      if (abovePx > matchState.totalPeakHeight) matchState.totalPeakHeight = abovePx;

      // Gravity & buoyancy (Aqua Lift capsule boosts buoyancy briefly)
      const buoyBoost = st.aquaLift[pen.id] ? 1.24 : 1.0;
      pen.vy += CONFIG.gravity * dt;
      pen.vy -= CONFIG.buoyancy * buoyBoost * sub * dt;

      // Gentle Act-specific horizontal undercurrent inside the paint
      if (act.currentAmp > 0 && sub > 0.35) {
        pen.vx += Math.sin((time || 0) * 1.15 + pen.y * 0.01) * act.currentAmp * sub * dt;
      }

      if (sub > 0.15 && sub < 0.85) {
        pen.vy += Math.sin((time || 0) * 3.1 + pen.id * 2.1 + pen.x * 0.02) * 28 * dt;
      }

      if (sub > 0.25) {
        const target = Math.sin((time || 0) * 2.2 + pen.id * 1.7) * 0.09;
        let diff = ((pen.angle - target + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        if (diff > Math.PI * 0.5) diff -= Math.PI;
        else if (diff < -Math.PI * 0.5) diff += Math.PI;
        pen.angVel -= diff * CONFIG.uprightTorque * sub * dt;
      }

      const linDrag = CONFIG.airLinDrag + (CONFIG.liquidLinDrag - CONFIG.airLinDrag) * sub;
      const angDrag = CONFIG.airAngDrag + (CONFIG.liquidAngDrag - CONFIG.airAngDrag) * sub;
      pen.vx *= Math.exp(-linDrag * dt);
      pen.vy *= Math.exp(-linDrag * dt);
      pen.angVel *= Math.exp(-angDrag * dt);

      const spd = Math.hypot(pen.vx, pen.vy);
      if (sub > 0.35 && sub < 0.65 && spd < 34 && Math.abs(pen.angVel) < 0.35) {
        pen.vx *= Math.exp(-5.0 * dt);
        pen.vy *= Math.exp(-5.0 * dt);
        pen.angVel *= Math.exp(-5.0 * dt);
        if (spd < 14) {
          pen.vx = 0;
          pen.vy = 0;
        }
        if (Math.abs(pen.angVel) < 0.14) pen.angVel = 0;
      }

      if (spd > 38) {
        appendRibbonPoint(pen, pen.x, pen.y);
      } else if (st.activeRibbonIdx[pen.id]) {
        delete st.activeRibbonIdx[pen.id];
      }

      // Top rim boundary: Safe glass lid (Flicks 1-2) OR OPEN TOP KO (Flick 3+)!
      if (pen.y < desk.top + 8) {
        if (!allowTopKO) {
          pen.y = desk.top + 8;
          if (pen.vy < 0) pen.vy = Math.abs(pen.vy) * 0.68;
        } else if (pen.y < desk.top - CONFIG.koTopMargin) {
          pen.fellOff = true;
          pen.fallTime = 0;
          pen.fallSpin = (pen.vx >= 0 ? 1 : -1) * 7.5;
          spawnSplash(pen.x, pen.palette.body, 1.45, true);
          topKOs.push(pen);
        }
      }
    }

    for (let i = st.ribbons.length - 1; i >= 0; i--) {
      const r = st.ribbons[i];
      r.life += dt;
      for (let p = 0; p < r.points.length; p++) {
        const pt = r.points[p];
        pt.age += dt;
        pt.x += Math.sin((time || 0) * 1.9 + pt.y * 0.03 + r.phase) * 9 * dt;
        pt.y += Math.cos((time || 0) * 1.4 + pt.x * 0.025 + r.phase) * 5 * dt;
      }
      if (r.life >= r.maxLife) st.ribbons.splice(i, 1);
    }

    for (let i = st.drops.length - 1; i >= 0; i--) {
      const d = st.drops[i];
      d.life += dt;
      d.vy += 520 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.life >= d.maxLife || d.y > desk.bottom + 20) st.drops.splice(i, 1);
    }

    for (let i = st.swirls.length - 1; i >= 0; i--) {
      const sw = st.swirls[i];
      sw.life += dt;
      sw.angle += sw.spin * dt;
      sw.rx += 3.5 * dt;
      sw.ry += 1.2 * dt;
      if (sw.life >= sw.maxLife) st.swirls.splice(i, 1);
    }

    for (let i = st.ripples.length - 1; i >= 0; i--) {
      const rp = st.ripples[i];
      rp.life += dt;
      rp.radius += 210 * dt;
      if (rp.life >= rp.maxLife) st.ripples.splice(i, 1);
    }

    for (let i = 0; i < st.bubbles.length; i++) {
      const b = st.bubbles[i];
      b.y -= b.speed * dt;
      b.x += Math.sin((time || 0) * 2.4 + b.phase) * 8 * dt;
      if (b.y < st.surfaceY + 10) {
        b.y = desk.bottom - 14;
        b.x = desk.left + 26 + Math.random() * (desk.width - 52);
      }
    }

    return { splashes, topKOs, capsulePickups };
  }

  function isPenActiveInTank(pen, desk) {
    if (pen.fellOff) return pen.fallTime < 0.72;
    const sY = getSurfaceY(desk);
    if (pen.y < sY - CONFIG.submersionBand - 6) return true;
    return Math.hypot(pen.vx, pen.vy) > 12 || Math.abs(pen.angVel) > 0.12;
  }

  function getSnapshot() {
    if (!st) return null;
    const act = getAct();
    return {
      adventureMode: matchState.adventureMode,
      actId: act.id,
      actIdx: matchState.actIdx,
      actTitle: act.title,
      shortTitle: act.shortTitle,
      rivalName: act.rivalName,
      cpuDiff: act.cpuDiff,
      rivalPalette: act.rivalPalette,
      liquid: act.liquid,
      bannerText: st.bannerText,
      bannerTimer: st.bannerTimer,
      surfaceRatio: st.surfaceRatio,
      targetSurfaceRatio: st.targetSurfaceRatio,
      tidePct: getTidePct(),
      surfaceY: st.surfaceY,
      waveEnergy: st.waveEnergy,
      ribbons: st.ribbons,
      drops: st.drops,
      swirls: st.swirls,
      ripples: st.ripples,
      bubbles: st.bubbles,
      geysers: st.geysers,
      capsules: st.capsules,
      mixCount: st.mixCount,
      roundMixCharge: st.roundMixCharge,
      flickCount: st.flickCount,
      updraftArmed: st.updraftArmed,
      splashes: st.splashes,
      peakHeight: st.peakHeight,
      bossArmor: st.bossArmor,
      maxBossArmor: st.maxBossArmor,
      penTint: st.penTint,
      aquaLift: st.aquaLift,
      goldBurst: st.goldBurst,
      totalMixes: matchState.totalMixes,
      totalSplashes: matchState.totalSplashes,
      totalPeakHeight: matchState.totalPeakHeight,
      totalCapsules: matchState.totalCapsules,
      totalGeysers: matchState.totalGeysers
    };
  }

  PenFight.PaintTank = {
    ACTS,
    CONFIG,
    resetMatch,
    advanceAct,
    isLastAct,
    getAct,
    reset,
    getSurfaceY,
    getSurfaceRatio,
    getTidePct,
    getWaveOffsetAt,
    spawnSplash,
    spawnMixBloom,
    triggerChromaGeyser,
    damageBossArmor,
    onTurnResolved,
    stepTank,
    isPenActiveInTank,
    getSnapshot
  };
})(window);
