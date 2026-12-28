/**
 * painttank.js
 * Paint Tank — Side-view open-top liquid paint aquarium event.
 * Pens half-sink & half-float in swirling liquid paint, leaving curved paint-string
 * ribbons that blend colors on collision. Left/right/bottom walls bounce; ONLY the
 * open top edge allows a ring-out KO!
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});

  const CONFIG = {
    surfaceRatio: 0.42,       // 0.42 from top => tank is ~58% filled with liquid paint
    gravity: 610,             // px/s^2 downward pull
    buoyancy: 1220,           // px/s^2 upward force at full submersion (eq ~ 0.5 => half-float!)
    submersionBand: 34,       // +/- px transition band around surfaceY for smooth half-float
    airLinDrag: 0.22,
    liquidLinDrag: 1.55,
    airAngDrag: 0.35,
    liquidAngDrag: 2.8,
    uprightTorque: 2.1,       // gentle wave-leveling torque so resting pens float horizontally
    waveAmp: 6.5,
    koTopMargin: 52,          // pen center must clear desk.top - koTopMargin to jump out!
    ribbonMaxPts: 32,
    maxRibbons: 16,
    maxDrops: 90,
    maxSwirls: 10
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

  function createState(desk) {
    const bubbles = [];
    for (let i = 0; i < 24; i++) {
      bubbles.push({
        x: desk.left + 30 + Math.random() * (desk.width - 60),
        y: desk.top + desk.height * (CONFIG.surfaceRatio + 0.08 + Math.random() * 0.46),
        r: 2.5 + Math.random() * 5.5,
        speed: 18 + Math.random() * 28,
        phase: Math.random() * Math.PI * 2,
        color: i % 3 === 0 ? "rgba(255,255,255,0.45)" : "rgba(186,230,253,0.32)"
      });
    }
    return {
      surfaceY: desk.top + desk.height * CONFIG.surfaceRatio,
      waveEnergy: 0.35,
      ribbons: [],        // { points: [{x,y,life}], color, width, maxLife, phase }
      activeRibbonIdx: {},// pen.id -> ribbon ref
      drops: [],          // { x, y, vx, vy, r, color, life, maxLife }
      swirls: [],         // { x, y, rx, ry, angle, color, alpha, life, maxLife, spin }
      ripples: [],        // { x, radius, strength, life, maxLife }
      bubbles,
      penTint: {},        // pen.id -> { color, timer }
      lastSubmerged: {},  // pen.id -> bool
      mixCount: 0,
      splashes: 0,
      peakHeight: 0
    };
  }

  let st = null;

  function reset(desk) {
    st = createState(desk);
    // Seed 2 gentle initial floating paint swirls for immediate visual richness
    addSwirl(desk.left + desk.width * 0.32, st.surfaceY + 95, "#38bdf8", 0.36);
    addSwirl(desk.right - desk.width * 0.32, st.surfaceY + 120, "#f43f5e", 0.36);
  }

  function getSurfaceY(desk) {
    if (desk) return desk.top + desk.height * CONFIG.surfaceRatio;
    return st ? st.surfaceY : 340;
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
    const s = Math.max(0.35, Math.min(1.5, strength || 0.7));
    st.waveEnergy = Math.min(2.4, st.waveEnergy + s * 0.75);
    st.splashes += 1;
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

  function spawnMixBloom(x, y, penA, penB) {
    if (!st) return null;
    const colA = (penA.palette && penA.palette.body) || "#3b82f6";
    const colB = (penB.palette && penB.palette.body) || "#ef4444";
    const mixed = blendColors(colA, colB, 0.5);
    st.mixCount += 1;

    // Tint both pens temporarily with the gorgeous blended hue
    st.penTint[penA.id] = { color: mixed, timer: 2.6 };
    st.penTint[penB.id] = { color: mixed, timer: 2.6 };

    // Add persistent swirling paint veins inside the liquid
    addSwirl(x, Math.max(st.surfaceY + 26, y), mixed, 0.62);
    addSwirl(x + (Math.random() - 0.5) * 40, Math.max(st.surfaceY + 28, y + (Math.random() - 0.5) * 26), blendColors(mixed, "#ffffff", 0.3), 0.4);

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
        maxLife: 2.4,
        phase: Math.random() * Math.PI * 2
      });
    }
    if (st.ribbons.length > CONFIG.maxRibbons) st.ribbons.splice(0, st.ribbons.length - CONFIG.maxRibbons);

    // Paint droplets burst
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

    return mixed;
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

  function appendRibbonPoint(pen, x, y, dt) {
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
    void dt;
  }

  /**
   * Applies side-view half-sink / half-float buoyancy, gravity, splash events,
   * paint-string ribbons, and open-top KO check.
   * Returns { splashes: [{x, color, strength, dirUp}], topKOs: [pen] }.
   */
  function stepTank(pens, dt, desk, allowTopKO, time) {
    if (!st) reset(desk);
    st.surfaceY = getSurfaceY(desk);
    st.waveEnergy = Math.max(0.35, st.waveEnergy * Math.exp(-0.9 * dt));

    const splashes = [];
    const topKOs = [];

    for (let i = 0; i < pens.length; i++) {
      const pen = pens[i];
      if (pen.fellOff) continue;

      if (st.penTint[pen.id]) {
        st.penTint[pen.id].timer -= dt;
        if (st.penTint[pen.id].timer <= 0) delete st.penTint[pen.id];
      }

      const localSurface = st.surfaceY + getWaveOffsetAt(pen.x, time || 0);
      const sub = getSubmersion(pen.y, localSurface);
      const isSub = sub >= 0.42;
      const wasSub = st.lastSubmerged[pen.id];

      // Detect surface crossing (jump out or splash in!)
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

      // Track peak jump height above the liquid surface
      const abovePx = Math.max(0, Math.round(st.surfaceY - pen.y));
      if (abovePx > st.peakHeight) st.peakHeight = abovePx;

      // Apply gravity (down) & paint buoyancy (up) => equilibrium at half-float (sub ≈ 0.5)!
      pen.vy += CONFIG.gravity * dt;
      pen.vy -= CONFIG.buoyancy * sub * dt;

      // Gentle liquid bobbing current when near the surface
      if (sub > 0.15 && sub < 0.85) {
        pen.vy += Math.sin((time || 0) * 3.1 + pen.id * 2.1 + pen.x * 0.02) * 28 * dt;
      }

      // Soft uprighting torque so pens rest naturally half-submerged along the wave
      if (sub > 0.25) {
        const target = Math.sin((time || 0) * 2.2 + pen.id * 1.7) * 0.09;
        let diff = ((pen.angle - target + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
        if (diff > Math.PI * 0.5) diff -= Math.PI;
        else if (diff < -Math.PI * 0.5) diff += Math.PI;
        pen.angVel -= diff * CONFIG.uprightTorque * sub * dt;
      }

      // Blend linear & angular drag smoothly between air and thick liquid paint
      const linDrag = CONFIG.airLinDrag + (CONFIG.liquidLinDrag - CONFIG.airLinDrag) * sub;
      const angDrag = CONFIG.airAngDrag + (CONFIG.liquidAngDrag - CONFIG.airAngDrag) * sub;
      pen.vx *= Math.exp(-linDrag * dt);
      pen.vy *= Math.exp(-linDrag * dt);
      pen.angVel *= Math.exp(-angDrag * dt);

      // Gentle resting settle so turns end smoothly once bobbing stabilizes!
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

      // Spawn swirling paint-string trail while sliding/leaping
      if (spd > 38) {
        appendRibbonPoint(pen, pen.x, pen.y, dt);
      } else if (st.activeRibbonIdx[pen.id]) {
        delete st.activeRibbonIdx[pen.id];
      }

      // Top rim boundary: Safe Opening Lid bounce OR OPEN TOP KO!
      if (pen.y < desk.top + 8) {
        if (!allowTopKO) {
          // Safe Opening golden glass lid
          pen.y = desk.top + 8;
          if (pen.vy < 0) pen.vy = Math.abs(pen.vy) * 0.68;
        } else if (pen.y < desk.top - CONFIG.koTopMargin) {
          // Launched completely out the OPEN TOP of the tank!
          pen.fellOff = true;
          pen.fallTime = 0;
          pen.fallSpin = (pen.vx >= 0 ? 1 : -1) * 7.5;
          spawnSplash(pen.x, pen.palette.body, 1.4, true);
          topKOs.push(pen);
        }
      }
    }

    // Update paint-string ribbons (gentle swirl drift + fade)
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

    // Update paint droplets
    for (let i = st.drops.length - 1; i >= 0; i--) {
      const d = st.drops[i];
      d.life += dt;
      d.vy += 520 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      if (d.life >= d.maxLife || d.y > desk.bottom + 20) st.drops.splice(i, 1);
    }

    // Update liquid marble swirls
    for (let i = st.swirls.length - 1; i >= 0; i--) {
      const sw = st.swirls[i];
      sw.life += dt;
      sw.angle += sw.spin * dt;
      sw.rx += 3.5 * dt;
      sw.ry += 1.2 * dt;
      if (sw.life >= sw.maxLife) st.swirls.splice(i, 1);
    }

    // Update surface ripples
    for (let i = st.ripples.length - 1; i >= 0; i--) {
      const rp = st.ripples[i];
      rp.life += dt;
      rp.radius += 210 * dt;
      if (rp.life >= rp.maxLife) st.ripples.splice(i, 1);
    }

    // Update ambient rising bubbles
    for (let i = 0; i < st.bubbles.length; i++) {
      const b = st.bubbles[i];
      b.y -= b.speed * dt;
      b.x += Math.sin((time || 0) * 2.4 + b.phase) * 8 * dt;
      if (b.y < st.surfaceY + 10) {
        b.y = desk.bottom - 14;
        b.x = desk.left + 26 + Math.random() * (desk.width - 52);
      }
    }

    return { splashes, topKOs };
  }

  function isPenActiveInTank(pen, desk) {
    if (pen.fellOff) return pen.fallTime < 0.72;
    const sY = getSurfaceY(desk);
    // Keep simulating while pen is flying high in air above the surface!
    if (pen.y < sY - CONFIG.submersionBand - 6) return true;
    return Math.hypot(pen.vx, pen.vy) > 12 || Math.abs(pen.angVel) > 0.12;
  }

  function getSnapshot() {
    if (!st) return null;
    return {
      surfaceY: st.surfaceY,
      waveEnergy: st.waveEnergy,
      ribbons: st.ribbons,
      drops: st.drops,
      swirls: st.swirls,
      ripples: st.ripples,
      bubbles: st.bubbles,
      mixCount: st.mixCount,
      splashes: st.splashes,
      peakHeight: st.peakHeight,
      penTint: st.penTint
    };
  }

  PenFight.PaintTank = {
    CONFIG,
    reset,
    getSurfaceY,
    getWaveOffsetAt,
    spawnSplash,
    spawnMixBloom,
    stepTank,
    isPenActiveInTank,
    getSnapshot
  };
})(window);
