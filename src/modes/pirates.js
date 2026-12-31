/**
 * pirates.js
 * Corsair's Galleon — Swashbuckling Mirrored-Hyperbola Ship Deck Event.
 * Features pointed (conical) bow/stern + rounded sides, tilting ocean waves,
 * ship anchor grapple, broadside cannonballs, cursed gold doubloons,
 * Kraken tentacle swipe, and 3-stage weather escalation (Breeze -> Swell -> Maelstrom).
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});

  const WEATHERS = [
    { id: "breeze", label: "CARIBBEAN BREEZE", tiltMax: 0.018, waveForce: 52, rain: false },
    { id: "swell", label: "ROLLING SWELL", tiltMax: 0.036, waveForce: 108, rain: false },
    { id: "maelstrom", label: "MAELSTROM STORM", tiltMax: 0.056, waveForce: 155, rain: true }
  ];

  const CONFIG = {
    hullA: 0.48,       // half-length ratio of desk width
    hullB: 0.44,       // half-beam ratio of desk height
    bowSharpness: 1.55,// >1 gives conical/pointed bow & stern + rounded curved flanks
    anchorRadius: 24,
    doubloonRadius: 17,
    cannonRadius: 18
  };

  let st = null;

  /**
   * Mirrored-hyperbola hull half-width at normalized x in [-1, 1].
   * At x = +/-1 (bow & stern), width tapers cleanly to a conical point.
   * At x = 0 (midship), hull reaches its fullest rounded curve.
   */
  function getHullHalfHeightAt(nx, desk) {
    const t = Math.abs(nx);
    if (t >= 1) return 0;
    const baseB = desk.height * CONFIG.hullB;
    return baseB * Math.pow(1 - Math.pow(t, CONFIG.bowSharpness), 0.72);
  }

  function isInsideHull(x, y, desk) {
    const halfW = desk.width * CONFIG.hullA;
    const nx = (x - desk.cx) / halfW;
    if (Math.abs(nx) >= 1) return false;
    const maxY = getHullHalfHeightAt(nx, desk);
    return Math.abs(y - desk.cy) <= maxY;
  }

  function getHullPoints(desk, segments) {
    const n = segments || 28;
    const halfW = desk.width * CONFIG.hullA;
    const topPts = [];
    const botPts = [];
    for (let i = 0; i <= n; i++) {
      const nx = -1 + (2 * i) / n;
      const px = desk.cx + nx * halfW;
      const hy = getHullHalfHeightAt(nx, desk);
      topPts.push({ x: px, y: desk.cy - hy });
      botPts.push({ x: px, y: desk.cy + hy });
    }
    return topPts.concat(botPts.reverse());
  }

  function spawnDoubloon(desk) {
    if (!st) return;
    const side = Math.random() < 0.5 ? -1 : 1;
    const nx = (Math.random() - 0.5) * 1.1;
    const halfW = desk.width * CONFIG.hullA;
    const x = desk.cx + nx * halfW;
    const maxY = getHullHalfHeightAt(nx, desk);
    const y = desk.cy + side * Math.max(24, maxY * 0.62);
    st.doubloons.push({
      x,
      y,
      r: CONFIG.doubloonRadius,
      kind: Math.random() < 0.55 ? "dash" : "rope",
      phase: Math.random() * Math.PI * 2
    });
  }

  function reset(desk) {
    const rain = [];
    for (let i = 0; i < 48; i++) {
      rain.push({
        x: Math.random() * 1280,
        y: Math.random() * 720,
        len: 14 + Math.random() * 16,
        spd: 520 + Math.random() * 240
      });
    }
    st = {
      weatherIdx: 0,
      turnCount: 0,
      tiltAngle: 0,
      waveDir: 1,       // +1 tilts downward/right, -1 upward/left
      wavePhase: 0,
      waveCrestX: desk.left - 180,
      anchor: {
        x: desk.cx - desk.width * 0.19,
        y: desk.cy,
        r: CONFIG.anchorRadius,
        latchedPenId: -1,
        latchTimer: 0
      },
      ropeSaves: {},    // pen.id -> true
      doubloons: [],
      cannonTelegraph: null, // { y, fromRight, warnTurns }
      cannonballs: [],       // [{ x, y, vx, vy, r }]
      kraken: null,          // { active, side, phase, x, y, reach }
      lightningAlpha: 0,
      splashes: 0,
      cannonsFired: 0,
      goldGrabbed: 0,
      rain
    };
    spawnDoubloon(desk);
  }

  function onTurnResolved(roundTurns, desk) {
    if (!st) reset(desk);
    st.turnCount = roundTurns;
    const events = {
      weatherChanged: false,
      weatherLabel: WEATHERS[st.weatherIdx].label,
      cannonFired: false,
      krakenSpawned: false,
      waveFlipped: false
    };

    // 3-Stage Weather Escalation
    const nextW = roundTurns >= 6 ? 2 : roundTurns >= 3 ? 1 : 0;
    if (nextW > st.weatherIdx) {
      st.weatherIdx = nextW;
      events.weatherChanged = true;
      events.weatherLabel = WEATHERS[nextW].label;
      if (nextW === 2) {
        st.lightningAlpha = 0.85;
        st.kraken = {
          active: true,
          side: Math.random() < 0.5 ? -1 : 1,
          phase: 0,
          x: desk.cx + (Math.random() - 0.5) * 140,
          y: desk.cy,
          reach: 0
        };
        events.krakenSpawned = true;
      }
    }

    // Flip wave tilt direction every 2 turns
    if (roundTurns % 2 === 0) {
      st.waveDir = -st.waveDir;
      st.waveCrestX = st.waveDir > 0 ? desk.left - 140 : desk.right + 140;
      events.waveFlipped = true;
    }

    // Broadside Cannonball telegraph -> fire cycle
    if (st.cannonTelegraph) {
      const ct = st.cannonTelegraph;
      ct.warnTurns -= 1;
      if (ct.warnTurns <= 0) {
        st.cannonTelegraph = null;
        const startX = ct.fromRight ? desk.right + 28 : desk.left - 28;
        st.cannonballs.push({
          x: startX,
          y: ct.y,
          vx: (ct.fromRight ? -1 : 1) * 640,
          vy: 0,
          r: CONFIG.cannonRadius
        });
        st.cannonsFired += 1;
        events.cannonFired = true;
      }
    } else if (roundTurns >= 2 && roundTurns % 3 === 2) {
      st.cannonTelegraph = {
        y: desk.cy + (Math.random() - 0.5) * desk.height * 0.5,
        fromRight: Math.random() < 0.5,
        warnTurns: 1
      };
    }

    // Keep 1-2 doubloons on deck
    if (st.doubloons.length < 1 && roundTurns % 2 === 1) {
      spawnDoubloon(desk);
    }

    return events;
  }

  function step(pens, dt, desk, allowRingOut, time) {
    if (!st) reset(desk);
    const w = WEATHERS[st.weatherIdx];
    const events = { ringOuts: [], goldPickups: [], anchorLatch: null, cannonHit: false, krakenHit: false, ropeSave: null };

    st.wavePhase += dt * (w.rain ? 2.8 : 1.7);
    const targetTilt = Math.sin(st.wavePhase) * w.tiltMax * st.waveDir;
    st.tiltAngle += (targetTilt - st.tiltAngle) * Math.min(1, dt * 4);
    st.waveCrestX += st.waveDir * (w.rain ? 210 : 120) * dt;
    if (st.waveCrestX > desk.right + 240) st.waveCrestX = desk.left - 200;
    if (st.waveCrestX < desk.left - 240) st.waveCrestX = desk.right + 200;
    if (st.lightningAlpha > 0) st.lightningAlpha = Math.max(0, st.lightningAlpha - dt * 2.2);

    // Rain update during Maelstrom
    if (w.rain) {
      for (let i = 0; i < st.rain.length; i++) {
        const r = st.rain[i];
        r.y += r.spd * dt;
        r.x -= r.spd * 0.28 * dt;
        if (r.y > 740) {
          r.y = -20;
          r.x = Math.random() * 1450;
        }
      }
    }

    // Anchor grapple latch cooldown
    if (st.anchor.latchTimer > 0) {
      st.anchor.latchTimer -= dt;
      if (st.anchor.latchTimer <= 0) st.anchor.latchedPenId = -1;
    }

    // Wave tilt push + Anchor + Mirrored-Hyperbola Hull check
    const pushY = Math.sin(st.tiltAngle) * 14 * w.waveForce;
    for (let i = 0; i < pens.length; i++) {
      const p = pens[i];
      if (p.fellOff) continue;
      const spd = Math.hypot(p.vx, p.vy);

      const distA = Math.hypot(p.x - st.anchor.x, p.y - st.anchor.y);
      if (distA < st.anchor.r + 24 && spd > 45 && st.anchor.latchedPenId !== p.id) {
        st.anchor.latchedPenId = p.id;
        st.anchor.latchTimer = 0.85;
        p.vx *= 0.82;
        p.vy *= 0.82;
        events.anchorLatch = { x: st.anchor.x, y: st.anchor.y, penId: p.id };
      } else if (st.anchor.latchedPenId === p.id && spd > 16) {
        // Tether resists wave tilt only while actively moving
        const dx = st.anchor.x - p.x;
        const dy = st.anchor.y - p.y;
        p.vx += dx * 2.0 * dt;
        p.vy += dy * 2.0 * dt;
      } else if (spd > 18) {
        // Apply wave slide only while sliding so resting pens settle cleanly for next turn!
        p.vy += pushY * dt;
      }

      // Snap tiny residual drift to a crisp stop so turn hands off to CPU reliably
      if (spd < 18 && Math.abs(p.angVel) < 0.16 && Math.abs(pushY) < 420) {
        p.vx *= Math.exp(-9 * dt);
        p.vy *= Math.exp(-9 * dt);
        if (spd < 8) {
          p.vx = 0;
          p.vy = 0;
        }
        if (Math.abs(p.angVel) < 0.12) p.angVel = 0;
      }

      // Hull boundary check (Mirrored Hyperbola)
      if (!isInsideHull(p.x, p.y, desk)) {
        if (!allowRingOut) {
          // Opening shield: bounce back toward midship center
          const ang = Math.atan2(desk.cy - p.y, desk.cx - p.x);
          p.x += Math.cos(ang) * 16;
          p.y += Math.sin(ang) * 16;
          const spd = Math.max(120, Math.hypot(p.vx, p.vy) * 0.72);
          p.vx = Math.cos(ang) * spd;
          p.vy = Math.sin(ang) * spd;
        } else if (st.ropeSaves[p.id]) {
          delete st.ropeSaves[p.id];
          const ang = Math.atan2(desk.cy - p.y, desk.cx - p.x);
          p.x = desk.cx + Math.cos(ang) * 120;
          p.y = desk.cy + Math.sin(ang) * 80;
          p.vx = Math.cos(ang) * 320;
          p.vy = Math.sin(ang) * 320;
          events.ropeSave = { x: p.x, y: p.y, penId: p.id };
        } else {
          p.fellOff = true;
          p.voidFell = false;
          p.fallTime = 0;
          st.splashes += 1;
          events.ringOuts.push(p);
        }
      }
    }

    // Gold Doubloon pickups
    for (let di = st.doubloons.length - 1; di >= 0; di--) {
      const d = st.doubloons[di];
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        if (Math.hypot(p.x - d.x, p.y - d.y) < d.r + 24) {
          st.doubloons.splice(di, 1);
          st.goldGrabbed += 1;
          if (d.kind === "dash") {
            p.vx *= 1.38;
            p.vy *= 1.38;
          } else {
            st.ropeSaves[p.id] = true;
          }
          events.goldPickups.push({ kind: d.kind, x: d.x, y: d.y, penId: p.id });
          break;
        }
      }
    }

    // Broadside Cannonballs rolling across deck
    for (let ci = st.cannonballs.length - 1; ci >= 0; ci--) {
      const cb = st.cannonballs[ci];
      cb.x += cb.vx * dt;
      cb.y += cb.vy * dt;
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        const d = Math.hypot(p.x - cb.x, p.y - cb.y);
        if (d < cb.r + 24) {
          const dirX = cb.vx >= 0 ? 1 : -1;
          p.vx += dirX * 420;
          p.vy += (p.y >= cb.y ? 1 : -1) * 190;
          events.cannonHit = true;
        }
      }
      if (cb.x < desk.left - 80 || cb.x > desk.right + 80) {
        st.cannonballs.splice(ci, 1);
      }
    }

    // Kraken Tentacle sweeping in during Maelstrom Storm
    if (st.kraken && st.kraken.active) {
      st.kraken.phase += dt * 1.4;
      st.kraken.reach = Math.max(0, Math.sin(st.kraken.phase)) * 165;
      const tipY = (st.kraken.side < 0 ? desk.top + 35 : desk.bottom - 35) - st.kraken.side * st.kraken.reach;
      for (let pi = 0; pi < pens.length; pi++) {
        const p = pens[pi];
        if (p.fellOff) continue;
        if (st.kraken.reach > 45 && Math.hypot(p.x - st.kraken.x, p.y - tipY) < 42) {
          p.vy += -st.kraken.side * 280 * dt;
          p.vx += (p.x >= st.kraken.x ? 1 : -1) * 210 * dt;
          events.krakenHit = true;
        }
      }
    }

    void time;
    return events;
  }

  function isPenActiveOnShip(pen) {
    if (pen.fellOff) return pen.fallTime < 0.72;
    return Math.hypot(pen.vx, pen.vy) > 16 || Math.abs(pen.angVel) > 0.14;
  }

  function stepVisuals(dt, desk) {
    if (!st) reset(desk);
    const w = WEATHERS[st.weatherIdx];
    st.wavePhase += dt * (w.rain ? 2.4 : 1.35);
    const targetTilt = Math.sin(st.wavePhase) * w.tiltMax * st.waveDir * 0.65;
    st.tiltAngle += (targetTilt - st.tiltAngle) * Math.min(1, dt * 3);
    st.waveCrestX += st.waveDir * (w.rain ? 170 : 95) * dt;
    if (st.waveCrestX > desk.right + 240) st.waveCrestX = desk.left - 200;
    if (st.waveCrestX < desk.left - 240) st.waveCrestX = desk.right + 200;
    if (st.lightningAlpha > 0) st.lightningAlpha = Math.max(0, st.lightningAlpha - dt * 2.0);
    if (w.rain) {
      for (let i = 0; i < st.rain.length; i++) {
        const r = st.rain[i];
        r.y += r.spd * dt;
        r.x -= r.spd * 0.28 * dt;
        if (r.y > 740) {
          r.y = -20;
          r.x = Math.random() * 1450;
        }
      }
    }
  }

  function getSnapshot() {
    if (!st) return null;
    const w = WEATHERS[st.weatherIdx];
    return {
      weatherIdx: st.weatherIdx,
      weatherId: w.id,
      weatherLabel: w.label,
      rainOn: w.rain,
      rain: st.rain,
      tiltAngle: st.tiltAngle,
      waveDir: st.waveDir,
      wavePhase: st.wavePhase,
      waveCrestX: st.waveCrestX,
      anchor: st.anchor,
      ropeSaves: st.ropeSaves,
      doubloons: st.doubloons,
      cannonTelegraph: st.cannonTelegraph,
      cannonballs: st.cannonballs,
      kraken: st.kraken,
      lightningAlpha: st.lightningAlpha,
      splashes: st.splashes,
      cannonsFired: st.cannonsFired,
      goldGrabbed: st.goldGrabbed
    };
  }

  PenFight.Pirates = {
    WEATHERS,
    CONFIG,
    getHullHalfHeightAt,
    isInsideHull,
    getHullPoints,
    reset,
    onTurnResolved,
    step,
    stepVisuals,
    isPenActiveOnShip,
    getSnapshot
  };
})(window);
