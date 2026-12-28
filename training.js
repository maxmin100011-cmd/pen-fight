/**
 * training.js
 * Big-Board Training Ground — Standalone Skill Lab for Pen Fight.
 * Self-contained IIFE module on window.PenFight.
 *
 * 4 Drills:
 *  - "spin"  : Curve shots around a central blocking post using Q/E or Scroll.
 *  - "power" : Stop inside the highlighted 30% / 60% / 95% landing zone.
 *  - "edge"  : Knock the dummy pen off the edge while staying safely on the desk.
 *  - "free"  : Big open sandbox with crystal bumpers and 2 dummy pens.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});

  const DRILLS = {
    spin: {
      id: "spin",
      label: "Spin Lab",
      short: "Spin",
      icon: "🌀",
      hint: "Use Q/E or Scroll to curve around the post and hit the dummy!"
    },
    power: {
      id: "power",
      label: "Power Lab",
      short: "Power",
      icon: "⚡",
      hint: "Control drag / Space hold to stop inside the glowing target zone!"
    },
    edge: {
      id: "edge",
      label: "Edge KO Lab",
      short: "Edge KO",
      icon: "🎯",
      hint: "Knock the dummy pen off the rim while keeping YOUR pen on the desk!"
    },
    free: {
      id: "free",
      label: "Free Sandbox",
      short: "Free",
      icon: "🧪",
      hint: "Open big board! Experiment with spin, power, bumpers & combos. Press R to reset."
    }
  };

  // Expanded big blueprint-chalk desk (fits comfortably inside 1280x720 stage)
  const BIG_DESK = {
    x: 68,
    y: 96,
    width: 1144,
    height: 556,
    left: 68,
    top: 96,
    right: 68 + 1144,
    bottom: 96 + 556,
    cx: 68 + 1144 / 2,
    cy: 96 + 556 / 2,
    cornerRadius: 22
  };

  let st = null;

  function makePowerZones(desk) {
    return [
      { id: 0, label: "30% SOFT", x: desk.left + desk.width * 0.42, w: 120, color: "#38bdf8" },
      { id: 1, label: "60% MID", x: desk.left + desk.width * 0.64, w: 120, color: "#f59e0b" },
      { id: 2, label: "95% FULL", x: desk.left + desk.width * 0.86, w: 120, color: "#ef4444" }
    ];
  }

  function reset(drillId, deskInput) {
    const desk = deskInput || BIG_DESK;
    const id = DRILLS[drillId] ? drillId : "spin";
    st = {
      drillId: id,
      level: 0,
      hits: 0,
      attempts: 0,
      streak: 0,
      bumpers: [],
      posts: [],
      powerZones: [],
      activeZoneIdx: 0,
      ghostTrail: [],     // Previous flick [{x, y}]
      currentTrail: [],   // Active flick [{x, y}]
      trailSampleAcc: 0,
      bumpFlash: 0,
      lastResult: "",
      lastResultColor: "#fde047",
      resultTimer: 0,
      telemetry: {
        powerPct: 0,
        spin: 0,
        peakSpeed: 0,
        curvePx: 0,
        impactPct: 0
      },
      shotStartX: 0,
      shotStartY: 0,
      shotAngle: 0,
      maxPerpDev: 0,
      dummyHitThisShot: false,
      dummyFellThisShot: false
    };

    if (id === "spin") {
      st.posts = [
        { x: desk.cx - 20, y: desk.cy, r: 38, label: "POST", hitFlash: 0 }
      ];
    } else if (id === "power") {
      st.powerZones = makePowerZones(desk);
      st.activeZoneIdx = 0;
    } else if (id === "free") {
      st.bumpers = [
        { x: desk.cx - 170, y: desk.cy - 115, r: 28, hitFlash: 0 },
        { x: desk.cx + 170, y: desk.cy + 115, r: 28, hitFlash: 0 }
      ];
    }
    return st;
  }

  function getDesk() {
    return BIG_DESK;
  }

  function getDrill(drillId) {
    return DRILLS[drillId || (st ? st.drillId : "spin")] || DRILLS.spin;
  }

  function getSpawnConfig(deskInput) {
    const desk = deskInput || BIG_DESK;
    const id = st ? st.drillId : "spin";
    if (id === "spin") {
      return {
        player: { x: desk.left + 175, y: desk.cy, angle: 0 },
        dummies: [
          { x: desk.right - 220, y: desk.cy + (Math.random() < 0.5 ? -8 : 8), angle: Math.PI }
        ]
      };
    }
    if (id === "power") {
      return {
        player: { x: desk.left + 140, y: desk.cy, angle: 0 },
        dummies: []
      };
    }
    if (id === "edge") {
      return {
        player: { x: desk.cx - 140, y: desk.cy + 10, angle: -0.05 },
        dummies: [
          { x: desk.right - 92, y: desk.cy - 10, angle: Math.PI * 0.5 }
        ]
      };
    }
    // free sandbox
    return {
      player: { x: desk.left + 185, y: desk.cy, angle: 0 },
      dummies: [
        { x: desk.cx + 110, y: desk.cy - 110, angle: Math.PI * 0.8 },
        { x: desk.right - 190, y: desk.cy + 95, angle: -Math.PI * 0.75 }
      ]
    };
  }

  function onShotLaunched(pen, power, spin, angle) {
    if (!st || !pen) return;
    st.attempts += 1;
    // Archive previous flick as the dotted Ghost Trail
    if (st.currentTrail.length > 2) {
      st.ghostTrail = st.currentTrail.slice();
    }
    st.currentTrail = [{ x: pen.x, y: pen.y }];
    st.trailSampleAcc = 0;
    st.shotStartX = pen.x;
    st.shotStartY = pen.y;
    st.shotAngle = typeof angle === "number" ? angle : pen.angle;
    st.maxPerpDev = 0;
    st.dummyHitThisShot = false;
    st.dummyFellThisShot = false;
    st.telemetry.powerPct = Math.round(Math.max(0, Math.min(1, power || 0)) * 100);
    st.telemetry.spin = spin || 0;
    st.telemetry.peakSpeed = Math.round(Math.hypot(pen.vx, pen.vy));
    st.telemetry.curvePx = 0;
    st.telemetry.impactPct = 0;
  }

  function recordDummyHit(impactPct) {
    if (!st) return;
    st.dummyHitThisShot = true;
    if (impactPct > st.telemetry.impactPct) st.telemetry.impactPct = impactPct;
  }

  function recordDummyFall() {
    if (!st) return;
    st.dummyFellThisShot = true;
  }

  function step(pens, dt) {
    if (!st) return { postHits: [], bumperHits: [] };
    if (st.resultTimer > 0) st.resultTimer = Math.max(0, st.resultTimer - dt);
    const postHits = [];
    const bumperHits = [];

    const player = pens[0];
    if (player && !player.fellOff) {
      const spd = Math.round(Math.hypot(player.vx, player.vy));
      if (spd > st.telemetry.peakSpeed) st.telemetry.peakSpeed = spd;

      // Sample live trail & perpendicular curve deviation
      st.trailSampleAcc += dt;
      if (st.trailSampleAcc >= 0.032 && spd > 18) {
        st.trailSampleAcc = 0;
        if (st.currentTrail.length < 110) {
          st.currentTrail.push({ x: player.x, y: player.y });
        }
        const dx = player.x - st.shotStartX;
        const dy = player.y - st.shotStartY;
        const perp = Math.abs(-Math.sin(st.shotAngle) * dx + Math.cos(st.shotAngle) * dy);
        if (perp > st.maxPerpDev) {
          st.maxPerpDev = perp;
          st.telemetry.curvePx = Math.round(perp);
        }
      }
    }

    // Bounce off central blocking posts (Spin Lab)
    for (let i = 0; i < st.posts.length; i++) {
      const post = st.posts[i];
      if (post.hitFlash > 0) post.hitFlash = Math.max(0, post.hitFlash - dt * 3.5);
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        const dx = p.x - post.x;
        const dy = p.y - post.y;
        const d = Math.hypot(dx, dy);
        const minD = post.r + 18;
        if (d < minD && d > 0.01) {
          const nx = dx / d;
          const ny = dy / d;
          p.x = post.x + nx * minD;
          p.y = post.y + ny * minD;
          const vn = p.vx * nx + p.vy * ny;
          if (vn < 0) {
            p.vx -= 1.85 * vn * nx;
            p.vy -= 1.85 * vn * ny;
            post.hitFlash = 1;
            postHits.push({ x: post.x + nx * post.r, y: post.y + ny * post.r, nx, ny, speed: Math.abs(vn) });
          }
        }
      }
    }

    // Bounce off crystal bumpers (Free Sandbox)
    for (let i = 0; i < st.bumpers.length; i++) {
      const b = st.bumpers[i];
      if (b.hitFlash > 0) b.hitFlash = Math.max(0, b.hitFlash - dt * 3.5);
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        const dx = p.x - b.x;
        const dy = p.y - b.y;
        const d = Math.hypot(dx, dy);
        const minD = b.r + 18;
        if (d < minD && d > 0.01) {
          const nx = dx / d;
          const ny = dy / d;
          p.x = b.x + nx * minD;
          p.y = b.y + ny * minD;
          const vn = p.vx * nx + p.vy * ny;
          if (vn < 0) {
            p.vx -= 2.1 * vn * nx;
            p.vy -= 2.1 * vn * ny;
            b.hitFlash = 1;
            bumperHits.push({ x: b.x + nx * b.r, y: b.y + ny * b.r, nx, ny, speed: Math.abs(vn) });
          }
        }
      }
    }

    return { postHits, bumperHits };
  }

  /**
   * Evaluates shot outcome when pens settle.
   * Returns { text, color, success, shouldReset }.
   */
  function evaluateShot(pens) {
    if (!st) return null;
    const p0 = pens[0];
    const id = st.drillId;

    if (id === "spin") {
      if (st.dummyHitThisShot && st.telemetry.curvePx >= 24) {
        st.hits += 1;
        st.streak += 1;
        st.lastResult = "CURVE HIT! +" + st.telemetry.curvePx + "px bend";
        st.lastResultColor = "#4ade80";
        st.resultTimer = 2.0;
        return { text: st.lastResult, color: st.lastResultColor, success: true, shouldReset: true };
      }
      if (st.dummyHitThisShot) {
        st.streak = 0;
        st.lastResult = "HIT! Try more Q/E spin to curve around";
        st.lastResultColor = "#fde047";
        st.resultTimer = 1.9;
        return { text: st.lastResult, color: st.lastResultColor, success: false, shouldReset: true };
      }
      st.streak = 0;
      st.lastResult = "MISS — Adjust spin (Q/E) & follow the ghost!";
      st.lastResultColor = "#fca5a5";
      st.resultTimer = 1.8;
      return { text: st.lastResult, color: st.lastResultColor, success: false, shouldReset: true };
    }

    if (id === "power") {
      const z = st.powerZones[st.activeZoneIdx];
      const inZone = p0 && !p0.fellOff && z && Math.abs(p0.x - z.x) <= z.w * 0.5;
      if (inZone) {
        st.hits += 1;
        st.streak += 1;
        const prevLabel = z.label;
        st.activeZoneIdx = (st.activeZoneIdx + 1) % st.powerZones.length;
        st.lastResult = "NAILED " + prevLabel + "!";
        st.lastResultColor = "#4ade80";
        st.resultTimer = 1.9;
        return { text: st.lastResult, color: st.lastResultColor, success: true, shouldReset: true };
      }
      st.streak = 0;
      st.lastResult = p0 && p0.fellOff ? "OVERSHOT! Less power!" : "MISSED ZONE — Check the ghost trail!";
      st.lastResultColor = "#fca5a5";
      st.resultTimer = 1.8;
      return { text: st.lastResult, color: st.lastResultColor, success: false, shouldReset: true };
    }

    if (id === "edge") {
      const dummy = pens[1];
      const dummyOut = dummy && dummy.fellOff;
      const playerSafe = p0 && !p0.fellOff;
      if (dummyOut && playerSafe) {
        st.hits += 1;
        st.streak += 1;
        st.lastResult = "CLEAN EDGE KO! SAFE!";
        st.lastResultColor = "#4ade80";
        st.resultTimer = 2.0;
        return { text: st.lastResult, color: st.lastResultColor, success: true, shouldReset: true };
      }
      if (dummyOut && !playerSafe) {
        st.streak = 0;
        st.lastResult = "DOUBLE OUT — Ease power or add spin!";
        st.lastResultColor = "#fde047";
        st.resultTimer = 2.0;
        return { text: st.lastResult, color: st.lastResultColor, success: false, shouldReset: true };
      }
      st.streak = 0;
      st.lastResult = p0 && p0.fellOff ? "YOU FELL OFF! Resetting..." : "PUSH FURTHER — Aim toward the edge!";
      st.lastResultColor = "#fca5a5";
      st.resultTimer = 1.8;
      return { text: st.lastResult, color: st.lastResultColor, success: false, shouldReset: true };
    }

    // Free Sandbox — only auto-reset if player fell off
    if (p0 && p0.fellOff) {
      return { text: "SANDBOX RESET", color: "#93c5fd", success: false, shouldReset: true };
    }
    return { text: "", color: "#fde047", success: false, shouldReset: false };
  }

  function getSnapshot() {
    if (!st) return null;
    const drill = getDrill(st.drillId);
    return {
      drillId: st.drillId,
      label: drill.label,
      icon: drill.icon,
      hint: drill.hint,
      hits: st.hits,
      attempts: st.attempts,
      streak: st.streak,
      posts: st.posts,
      bumpers: st.bumpers,
      powerZones: st.powerZones,
      activeZoneIdx: st.activeZoneIdx,
      ghostTrail: st.ghostTrail,
      currentTrail: st.currentTrail,
      lastResult: st.lastResult,
      lastResultColor: st.lastResultColor,
      resultTimer: st.resultTimer,
      telemetry: st.telemetry
    };
  }

  PenFight.Training = {
    DRILLS,
    BIG_DESK,
    reset,
    getDesk,
    getDrill,
    getSpawnConfig,
    onShotLaunched,
    recordDummyHit,
    recordDummyFall,
    step,
    evaluateShot,
    getSnapshot
  };
})(window);
