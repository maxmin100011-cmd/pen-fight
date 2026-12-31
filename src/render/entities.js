/**
 * src/render/entities.js
 * Pens, brushes, balls, orbs, hazards, props, overlays, aim & HUD widgets.
 * Depends on: src/render/palettes.js
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const R = (PenFight._Render = PenFight._Render || {});

  function drawHeistTeacher(ctx, desk, heist, time) {
    if (!heist) return;
    const st = heist.teacherState; // "writing" | "warning" | "watching"
    const cx = desk.cx;
    const boardW = 280;
    const boardH = 56;
    const boardX = cx - boardW * 0.5;
    const boardY = desk.top - 64;

    ctx.save();

    // Subtle red tint over top desk edge when WATCHING so cue is unmistakable
    if (st === "watching") {
      const pulse = 0.14 + 0.06 * Math.sin(time * 10);
      const cone = ctx.createLinearGradient(cx, boardY + boardH, cx, desk.bottom);
      cone.addColorStop(0, "rgba(239, 68, 68, " + (pulse + 0.1).toFixed(3) + ")");
      cone.addColorStop(1, "rgba(239, 68, 68, 0.04)");
      ctx.fillStyle = cone;
      ctx.fillRect(desk.left, desk.top, desk.width, desk.height);
    }

    // Compact blackboard strip behind the bench
    R.roundRectPath(ctx, boardX, boardY, boardW, boardH, 8);
    ctx.fillStyle = st === "watching" ? "#451a1a" : st === "warning" ? "#3b2f16" : "#1e3a2b";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = st === "watching" ? "#ef4444" : st === "warning" ? "#f59e0b" : "#926c44";
    ctx.stroke();

    // Teacher bust icon positioned on the left side of the board
    const tx = boardX + 38;
    const ty = boardY + 34;

    // Shoulders
    ctx.fillStyle = "#334155";
    ctx.beginPath();
    ctx.ellipse(tx, ty + 16, 17, 11, 0, Math.PI, 0, false);
    ctx.fill();

    // Head
    ctx.fillStyle = st === "writing" ? "#1e293b" : "#f5d0a9";
    ctx.beginPath();
    ctx.arc(tx, ty - 2, 11, 0, Math.PI * 2);
    ctx.fill();

    if (st === "writing") {
      // Bun / hair from behind + moving chalk dot
      ctx.fillStyle = "#0f172a";
      ctx.beginPath();
      ctx.arc(tx, ty - 11, 5, 0, Math.PI * 2);
      ctx.fill();
      const chalkX = tx + 22 + Math.sin(time * 9) * 8;
      const chalkY = ty - 4 + Math.cos(time * 13) * 3;
      ctx.strokeStyle = "rgba(255,255,255,0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(tx + 14, ty - 4);
      ctx.lineTo(chalkX, chalkY);
      ctx.stroke();
    } else if (st === "warning") {
      // Sideways turning silhouette + pulsing "!"
      ctx.fillStyle = "#1e293b";
      ctx.beginPath();
      ctx.arc(tx + 4, ty - 4, 2, 0, Math.PI * 2);
      ctx.fill();
      const bob = Math.sin(time * 18) * 2;
      ctx.font = "900 22px system-ui, sans-serif";
      ctx.fillStyle = "#fde047";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", tx + 20, ty - 10 + bob);
    } else {
      // Watching: glasses + eyes locked onto desk
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 1.6;
      ctx.strokeRect(tx - 8, ty - 6, 6, 5);
      ctx.strokeRect(tx + 2, ty - 6, 6, 5);
      ctx.beginPath();
      ctx.moveTo(tx - 2, ty - 4);
      ctx.lineTo(tx + 2, ty - 4);
      ctx.stroke();
      ctx.fillStyle = "#dc2626";
      ctx.beginPath();
      ctx.arc(tx - 5, ty - 3.5, 1.5, 0, Math.PI * 2);
      ctx.arc(tx + 5, ty - 3.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Chalk label on right side of board
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.font = "900 13px system-ui, sans-serif";
    ctx.fillStyle = st === "watching" ? "#fecaca" : st === "warning" ? "#fde68a" : "#bbf7d0";
    const label = st === "watching" ? "WATCHING! HOLD!" : st === "warning" ? "TURNING AROUND..." : "WRITING (SAFE)";
    ctx.fillText(label, boardX + 74, boardY + 23);

    // State progress bar on blackboard
    const barX = boardX + 74;
    const barY = boardY + 37;
    const barW = boardW - 92;
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.fillRect(barX, barY, barW, 5);
    ctx.fillStyle = st === "watching" ? "#ef4444" : st === "warning" ? "#f59e0b" : "#4ade80";
    const pct = Math.max(0, Math.min(1, heist.teacherProgress || 0));
    ctx.fillRect(barX, barY, barW * pct, 5);

    ctx.restore();
  }

  function drawRooftopPatches(ctx, patches, time) {
    if (!patches || patches.length === 0) return;
    ctx.save();
    for (let i = 0; i < patches.length; i++) {
      const p = patches[i];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);

      if (p.kind === "ice") {
        const g = ctx.createRadialGradient(-10, -8, 6, 0, 0, p.rx);
        g.addColorStop(0, "rgba(224, 242, 254, 0.72)");
        g.addColorStop(0.6, "rgba(56, 189, 248, 0.42)");
        g.addColorStop(1, "rgba(14, 165, 233, 0.12)");
        ctx.fillStyle = g;
        ctx.fill();
        ctx.strokeStyle = "rgba(224, 242, 254, 0.72)";
        ctx.lineWidth = 2;
        ctx.stroke();
        // Gloss sheen
        ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(-p.rx * 0.45, -p.ry * 0.2);
        ctx.lineTo(-p.rx * 0.1, -p.ry * 0.45);
        ctx.stroke();
        ctx.font = "900 10px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(224, 242, 254, 0.9)";
        ctx.fillText("BLACK ICE", 0, p.ry * 0.55);
      } else if (p.kind === "snow") {
        ctx.fillStyle = "rgba(241, 245, 249, 0.62)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([8, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.font = "900 10px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(30, 41, 59, 0.75)";
        ctx.fillText("DEEP SNOW", 0, 4);
      } else if (p.kind === "glue") {
        const pulse = 1 + Math.sin(time * 4) * 0.025;
        ctx.scale(pulse, pulse);
        ctx.fillStyle = "rgba(244, 114, 182, 0.68)";
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
        ctx.lineWidth = 3;
        ctx.stroke();
        // Peppermint swirl
        ctx.strokeStyle = "rgba(255, 255, 255, 0.75)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, Math.min(p.rx, p.ry) * 0.45, 0, Math.PI * 1.4);
        ctx.stroke();
        ctx.font = "900 10px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "#fff1f2";
        ctx.fillText("GLUE (" + (p.turnsLeft || 1) + ")", 0, 4);
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function drawChimneys(ctx, chimneys, mode, time) {
    if (!chimneys || chimneys.length === 0) return;
    const isFurnace = mode === "furnace";
    const isWarn = mode === "warning";

    ctx.save();
    // Subtle dotted link between dual portals in portal mode
    if (!isFurnace && chimneys.length === 2) {
      ctx.strokeStyle = isWarn ? "rgba(251, 146, 60, 0.42)" : "rgba(103, 232, 249, 0.35)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([7, 7]);
      ctx.lineDashOffset = -time * 24;
      ctx.beginPath();
      ctx.moveTo(chimneys[0].x, chimneys[0].y);
      ctx.lineTo(chimneys[1].x, chimneys[1].y);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    for (let i = 0; i < chimneys.length; i++) {
      const ch = chimneys[i];
      const r = ch.radius;
      ctx.save();
      ctx.translate(ch.x, ch.y);

      // Outer glow ring
      const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 1.9);
      if (isFurnace) {
        glow.addColorStop(0, "rgba(249, 115, 22, 0.72)");
        glow.addColorStop(1, "rgba(239, 68, 68, 0)");
      } else if (isWarn) {
        glow.addColorStop(0, "rgba(251, 191, 36, 0.55)");
        glow.addColorStop(1, "rgba(251, 146, 60, 0)");
      } else {
        glow.addColorStop(0, "rgba(56, 189, 248, 0.45)");
        glow.addColorStop(1, "rgba(56, 189, 248, 0)");
      }
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Brick rim (rounded square for Brick Chimney, circle for Roof Vent)
      if (i === 0) {
        R.roundRectPath(ctx, -r - 4, -r - 4, (r + 4) * 2, (r + 4) * 2, 10);
        ctx.fillStyle = "#9a3412";
        ctx.fill();
        ctx.strokeStyle = isFurnace ? "#fde047" : "#f1f5f9";
        ctx.lineWidth = 3;
        ctx.stroke();
        R.roundRectPath(ctx, -r + 5, -r + 5, (r - 5) * 2, (r - 5) * 2, 6);
        ctx.fillStyle = isFurnace ? "#450a0a" : "#0f172a";
        ctx.fill();
      } else {
        ctx.fillStyle = "#64748b";
        ctx.strokeStyle = isFurnace ? "#fde047" : "#e2e8f0";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, r + 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isFurnace ? "#450a0a" : "#0f172a";
        ctx.beginPath();
        ctx.arc(0, 0, r - 6, 0, Math.PI * 2);
        ctx.fill();
      }

      // Inner portal swirl or furnace flame
      const spin = time * (isFurnace ? 8 : 3.2) * (i === 0 ? 1 : -1);
      ctx.save();
      ctx.rotate(spin);
      ctx.strokeStyle = isFurnace ? "#fb923c" : isWarn ? "#fde047" : "#67e8f9";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.45, 0, Math.PI * 1.4);
      ctx.stroke();
      ctx.strokeStyle = isFurnace ? "#fef08a" : "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.24, Math.PI, Math.PI * 2.3);
      ctx.stroke();
      ctx.restore();

      // Label
      ctx.font = "900 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "rgba(15, 23, 42, 0.85)";
      const tag = isFurnace ? "FURNACE KO!" : ch.label;
      ctx.strokeText(tag, 0, r + 15);
      ctx.fillStyle = isFurnace ? "#fde047" : "#e0f2fe";
      ctx.fillText(tag, 0, r + 15);
      ctx.restore();
    }
    ctx.restore();
  }

  function drawPresents(ctx, presents, time) {
    if (!presents || presents.length === 0) return;
    ctx.save();
    for (let i = 0; i < presents.length; i++) {
      const p = presents[i];
      if (p.opened) continue;
      const dropY = p.parachute > 0 ? -p.parachute * 190 : 0;
      const scale = p.parachute > 0 ? 0.82 + (1 - p.parachute) * 0.18 : 1;
      const bob = p.parachute > 0 ? Math.sin(time * 9 + p.bobPhase) * 0.14 : 0;
      const r = p.radius;

      ctx.save();
      ctx.translate(p.x, p.y + dropY);
      ctx.scale(scale, scale);

      // Ground target ring while parachuting
      if (p.parachute > 0) {
        ctx.save();
        ctx.translate(0, -dropY);
        ctx.strokeStyle = "rgba(253, 224, 71, 0.7)";
        ctx.lineWidth = 2.5;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Cute white parachute canopy
        ctx.strokeStyle = "rgba(255,255,255,0.7)";
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(-14, -r - 24);
        ctx.lineTo(-8, -r + 2);
        ctx.moveTo(14, -r - 24);
        ctx.lineTo(8, -r + 2);
        ctx.stroke();
        ctx.fillStyle = "#f8fafc";
        ctx.beginPath();
        ctx.arc(0, -r - 24, 18, Math.PI, 0, false);
        ctx.closePath();
        ctx.fill();
      }

      ctx.rotate(p.angle + bob);

      // Soft special glow for star or TNT coal
      if (p.type === "star" || p.type === "coal_tnt") {
        const halo = ctx.createRadialGradient(0, 0, 6, 0, 0, r * 1.9);
        halo.addColorStop(0, p.type === "star" ? "rgba(253, 224, 71, 0.65)" : "rgba(249, 115, 22, 0.5)");
        halo.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Drop shadow
      R.roundRectPath(ctx, -r + 3, -r + 5, r * 2, r * 2, 7);
      ctx.fillStyle = "rgba(2, 6, 23, 0.38)";
      ctx.fill();

      // Gift box
      R.roundRectPath(ctx, -r, -r, r * 2, r * 2, 7);
      ctx.fillStyle = p.color;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2.2;
      ctx.stroke();

      // Cross ribbons
      ctx.fillStyle = p.ribbon;
      ctx.fillRect(-4, -r, 8, r * 2);
      ctx.fillRect(-r, -4, r * 2, 8);

      // Bow center
      ctx.fillStyle = p.type === "coal_tnt" ? "#fde047" : "#ffffff";
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fill();

      // Tiny sparkling fuse for TNT coal
      if (p.type === "coal_tnt") {
        const sp = 4 + Math.sin(time * 24) * 2;
        ctx.fillStyle = "#fde047";
        ctx.beginPath();
        ctx.arc(r - 2, -r + 2, sp, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

      // Label below landed box
      if (p.parachute <= 0) {
        ctx.font = "900 9.5px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.lineWidth = 3;
        ctx.strokeStyle = "rgba(15, 23, 42, 0.85)";
        ctx.strokeText(p.label, p.x, p.y + r + 11);
        ctx.fillStyle = p.type === "star" ? "#fde047" : "#f8fafc";
        ctx.fillText(p.label, p.x, p.y + r + 11);
      }
    }
    ctx.restore();
  }

  function drawSleighFlyby(ctx, flyby, width, time) {
    if (!flyby) return;
    const x = -180 + flyby.progress * (width + 360);
    const y = (flyby.y || 78) + Math.sin(time * 6.5) * 7;

    ctx.save();
    ctx.translate(x, y);

    // Golden sparkle trail behind sleigh
    for (let i = 1; i <= 7; i++) {
      ctx.globalAlpha = 0.65 - i * 0.08;
      ctx.fillStyle = i % 2 === 0 ? "#fde047" : "#ffffff";
      ctx.beginPath();
      ctx.arc(-44 - i * 16, Math.sin(time * 12 + i) * 5, 4 - i * 0.35, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Sleigh silhouette
    ctx.fillStyle = "#b91c1c";
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-36, 4);
    ctx.lineTo(14, 4);
    ctx.quadraticCurveTo(24, 4, 24, -10);
    ctx.lineTo(14, -10);
    ctx.lineTo(10, -2);
    ctx.lineTo(-26, -2);
    ctx.quadraticCurveTo(-36, -14, -40, -6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Sleigh runners
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-34, 10);
    ctx.lineTo(26, 10);
    ctx.stroke();

    // Santa cap silhouette
    ctx.fillStyle = "#fef2f2";
    ctx.beginPath();
    ctx.arc(-10, -11, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#dc2626";
    ctx.beginPath();
    ctx.moveTo(-17, -13);
    ctx.lineTo(-8, -26);
    ctx.lineTo(-2, -13);
    ctx.closePath();
    ctx.fill();

    // Reins + 2 Reindeer + glowing Rudolph red nose!
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(22, -4);
    ctx.lineTo(96, -2);
    ctx.stroke();

    for (let r = 0; r < 2; r++) {
      const rx = 56 + r * 36;
      const ry = -2 + Math.sin(time * 12 + r * 2) * 3;
      ctx.fillStyle = "#78350f";
      ctx.beginPath();
      ctx.ellipse(rx, ry, 11, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(rx + 10, ry - 6, 4.5, 0, Math.PI * 2);
      ctx.fill();
      if (r === 1) {
        // Rudolph's glowing red nose
        ctx.fillStyle = "#ef4444";
        ctx.beginPath();
        ctx.arc(rx + 15, ry - 6, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawWindStreaks(ctx, wind, width, height, time) {
    if (!wind || wind.accel < 90) return;
    const count = wind.accel > 220 ? 18 : wind.accel > 150 ? 12 : 7;
    const cx = Math.cos(wind.angle);
    const sy = Math.sin(wind.angle);
    const len = 34 + (wind.accel / 270) * 58;
    const speed = 280 + wind.accel * 1.9;

    ctx.save();
    ctx.strokeStyle = "rgba(224, 242, 254, " + Math.min(0.32, wind.accel / 760).toFixed(3) + ")";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    for (let i = 0; i < count; i++) {
      const baseX = (i * 211 + 80) % width;
      const baseY = (i * 137 + 60) % height;
      const x = ((baseX + cx * speed * time) % width + width) % width;
      const y = ((baseY + sy * speed * time) % height + height) % height;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - cx * len, y - sy * len);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawRooftopBanner(ctx, width, height, rooftop) {
    if (!rooftop || !rooftop.actBanner) return;
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, rooftop.actBannerAlpha || 0));
    const y = height * 0.28;
    R.roundRectPath(ctx, width * 0.5 - 230, y - 28, 460, 56, 18);
    ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
    ctx.fill();
    ctx.strokeStyle = "#fde047";
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.font = "900 22px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fef9c3";
    ctx.fillText(rooftop.actBanner, width * 0.5, y);
    ctx.restore();
  }

  function drawPaintRibbons(ctx, pt) {
    if (!pt || !pt.ribbons || pt.ribbons.length === 0) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (let i = 0; i < pt.ribbons.length; i++) {
      const r = pt.ribbons[i];
      if (!r.points || r.points.length < 2) continue;
      const alpha = Math.max(0, 1 - r.life / r.maxLife);
      // Draw tapered glowing paint-string curve
      ctx.beginPath();
      ctx.moveTo(r.points[0].x, r.points[0].y);
      for (let p = 1; p < r.points.length - 1; p++) {
        const xc = (r.points[p].x + r.points[p + 1].x) * 0.5;
        const yc = (r.points[p].y + r.points[p + 1].y) * 0.5;
        ctx.quadraticCurveTo(r.points[p].x, r.points[p].y, xc, yc);
      }
      const last = r.points[r.points.length - 1];
      ctx.lineTo(last.x, last.y);

      ctx.globalAlpha = alpha * 0.28;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = r.width + 6;
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.72;
      ctx.strokeStyle = r.color;
      ctx.lineWidth = r.width;
      ctx.stroke();

      ctx.globalAlpha = alpha * 0.45;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = Math.max(1.5, r.width * 0.28);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawBlackHole(ctx, bh, time) {
    if (!bh) return;
    ctx.save();
    ctx.translate(bh.x, bh.y);

    const isWhite = !!bh.whiteHole;
    const outerR = bh.horizon * 2.8;

    // Accretion glow
    const glow = ctx.createRadialGradient(0, 0, bh.horizon * 0.4, 0, 0, outerR);
    if (isWhite) {
      glow.addColorStop(0, "rgba(255, 255, 255, 0.9)");
      glow.addColorStop(0.45, "rgba(56, 189, 248, 0.5)");
      glow.addColorStop(1, "rgba(56, 189, 248, 0)");
    } else {
      glow.addColorStop(0, "rgba(15, 23, 42, 1)");
      glow.addColorStop(0.45, "rgba(139, 92, 246, 0.55)");
      glow.addColorStop(1, "rgba(139, 92, 246, 0)");
    }
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, outerR, 0, Math.PI * 2);
    ctx.fill();

    // Swirling accretion arcs
    ctx.rotate(time * (isWhite ? -3.4 : 2.6));
    ctx.strokeStyle = isWhite ? "#bae6fd" : "#c084fc";
    ctx.lineWidth = 3.5;
    for (let i = 0; i < 3; i++) {
      const start = (i * Math.PI * 2) / 3;
      ctx.beginPath();
      ctx.arc(0, 0, bh.horizon + 10, start, start + 1.25);
      ctx.stroke();
    }

    // Core horizon circle
    ctx.fillStyle = isWhite ? "#f0f9ff" : "#020617";
    ctx.strokeStyle = isWhite ? "#38bdf8" : "#e9d5ff";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, bh.horizon, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  function drawWormholes(ctx, wormholes, time) {
    if (!wormholes || wormholes.length < 2) return;
    const a = wormholes[0];
    const b = wormholes[1];

    // Cosmic Wormhole Web tether connecting both portals
    ctx.save();
    ctx.strokeStyle = "rgba(56, 189, 248, 0.24)";
    ctx.lineWidth = 2.5;
    ctx.setLineDash([10, 8]);
    ctx.lineDashOffset = -time * 42;
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(
      (a.x + b.x) * 0.5,
      (a.y + b.y) * 0.5 - 45,
      b.x,
      b.y
    );
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.quadraticCurveTo(
      (a.x + b.x) * 0.5,
      (a.y + b.y) * 0.5 + 45,
      b.x,
      b.y
    );
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    for (let i = 0; i < wormholes.length; i++) {
      const wh = wormholes[i];
      ctx.save();
      ctx.translate(wh.x, wh.y);

      const g = ctx.createRadialGradient(0, 0, 4, 0, 0, wh.radius * 1.7);
      g.addColorStop(0, "rgba(6, 182, 212, 0.65)");
      g.addColorStop(1, "rgba(6, 182, 212, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, wh.radius * 1.7, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(time * (i === 0 ? 3.2 : -3.2));
      ctx.strokeStyle = "#67e8f9";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, wh.radius, 0, Math.PI * 1.5);
      ctx.stroke();

      ctx.fillStyle = "#083344";
      ctx.beginPath();
      ctx.arc(0, 0, wh.radius * 0.58, 0, Math.PI * 2);
      ctx.fill();

      ctx.rotate(-time * (i === 0 ? 3.2 : -3.2));
      ctx.font = '900 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#cffafe";
      ctx.fillText(i === 0 ? "WARP A" : "WARP B", 0, wh.radius + 12);
      ctx.restore();
    }
  }

  function drawBall(ctx, ball) {
    if (!ball) return;
    const r = ball.radius;
    ctx.save();

    // Soft ground shadow
    ctx.fillStyle = "rgba(0, 0, 0, 0.28)";
    ctx.beginPath();
    ctx.ellipse(ball.x + 3, ball.y + 7, r * 0.98, r * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Clipped soccer ball sphere
    ctx.save();
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
    const bodyGrad = ctx.createRadialGradient(ball.x - r * 0.35, ball.y - r * 0.35, r * 0.15, ball.x, ball.y, r);
    bodyGrad.addColorStop(0, "#ffffff");
    bodyGrad.addColorStop(0.75, "#f1f5f9");
    bodyGrad.addColorStop(1, "#cbd5e1");
    ctx.fillStyle = bodyGrad;
    ctx.fill();
    ctx.clip();

    // Classic center pentagon & seam lines
    const cx = ball.x - 1;
    const cy = ball.y - 1;
    const pr = r * 0.38;
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 5; i++) {
      const a = -Math.PI * 0.5 + (i * Math.PI * 2) / 5;
      const px = cx + Math.cos(a) * pr;
      const py = cy + Math.sin(a) * pr;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 5; i++) {
      const a = -Math.PI * 0.5 + (i * Math.PI * 2) / 5;
      const ix = cx + Math.cos(a) * pr;
      const iy = cy + Math.sin(a) * pr;
      const ox = cx + Math.cos(a) * (r * 0.92);
      const oy = cy + Math.sin(a) * (r * 0.92);
      ctx.beginPath();
      ctx.moveTo(ix, iy);
      ctx.lineTo(ox, oy);
      ctx.stroke();

      // Edge patch hint
      ctx.beginPath();
      ctx.arc(ox + Math.cos(a) * (r * 0.18), oy + Math.sin(a) * (r * 0.18), r * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle top-left gloss
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.beginPath();
    ctx.ellipse(ball.x - r * 0.34, ball.y - r * 0.36, r * 0.24, r * 0.14, -0.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Outer crisp stroke
    ctx.strokeStyle = "#0f172a";
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.restore();
  }

  function drawPaintTankBanner(ctx, width, height, pt) {
    if (!pt || !pt.bannerText || pt.bannerTimer <= 0) return;
    const alpha = Math.min(1, pt.bannerTimer * 1.4);
    ctx.save();
    ctx.globalAlpha = alpha;
    const by = height * 0.24;
    const bw = Math.min(480, Math.max(260, pt.bannerText.length * 14 + 60));
    R.roundRectPath(ctx, width * 0.5 - bw * 0.5, by - 22, bw, 44, 22);
    ctx.fillStyle = "rgba(15, 23, 42, 0.84)";
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.fillStyle = "#fde68a";
    ctx.font = "900 18px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(pt.bannerText, width * 0.5, by + 1);
    ctx.restore();
  }

  /**
   * Draws a Paint Tank artist brush matching the exact 140x20 hitbox footprint.
   * Player brushes (!pen.isCpu) use a Round Tip; CPU brushes (pen.isCpu) use a Flat Tip.
   */
  function drawPaintBrush(ctx, pen, isActiveTurn, pulseTime, pt) {
    const pal = pen.palette;
    const isCpu = !!pen.isCpu;
    const scale = pen.fellOff ? pen.fallScale : 1 + Math.sin((1 - pen.spawnAnim) * Math.PI) * 0.12;
    const alpha = pen.fellOff ? Math.max(0, 1 - Math.max(0, pen.fallTime - 0.35) * 2.5) : 1;
    if (alpha <= 0.01) return;

    const sx = (pen.length / 140) * scale;
    const sy = (pen.width / 20) * scale;
    const tintObj = pt && pt.penTint ? pt.penTint[pen.id] : null;
    const tipColor = tintObj ? tintObj.color : pal.body;
    const hasGold = pt && pt.goldBurst && pt.goldBurst[pen.id];
    const hasAqua = pt && pt.aquaLift && pt.aquaLift[pen.id];
    const outline = hasGold ? "#fde047" : hasAqua ? "#67e8f9" : "#2b1e16";

    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Active turn glow ring
    if (isActiveTurn && !pen.fellOff) {
      const pulse = 1 + Math.sin(pulseTime * 4.2) * 0.06;
      ctx.save();
      ctx.translate(pen.x, pen.y);
      ctx.rotate(pen.angle);
      ctx.scale(sx * pulse, sy * pulse);
      R.roundRectPath(ctx, -79, -19, 160, 38, 19);
      ctx.strokeStyle = pal.ring || "rgba(96, 165, 250, 0.85)";
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    // 2. Soft shadow inside tank
    const shadowShift = pen.fellOff ? 12 + pen.fallTime * 48 : 5;
    ctx.save();
    ctx.translate(pen.x + shadowShift * 0.45, pen.y + shadowShift);
    ctx.rotate(pen.angle);
    ctx.scale(sx, sy);
    R.roundRectPath(ctx, -70, -10, 140, 20, 10);
    ctx.fillStyle = "rgba(18, 10, 5, 0.24)";
    ctx.fill();
    ctx.restore();

    ctx.translate(pen.x, pen.y);
    ctx.rotate(pen.angle);
    ctx.scale(sx, sy);

    // 3. Tapered wooden handle
    ctx.beginPath();
    ctx.moveTo(-70, -3.5);
    ctx.quadraticCurveTo(-50, -7.5, -18, -8.5);
    ctx.lineTo(14, -9.2);
    ctx.lineTo(14, 9.2);
    ctx.lineTo(-18, 8.5);
    ctx.quadraticCurveTo(-50, 7.5, -70, 3.5);
    ctx.quadraticCurveTo(-72, 0, -70, -3.5);
    ctx.closePath();

    const woodGrad = ctx.createLinearGradient(0, -10, 0, 10);
    woodGrad.addColorStop(0, "#f5d0a9");
    woodGrad.addColorStop(0.55, "#d8a46f");
    woodGrad.addColorStop(1, "#a66c38");
    ctx.fillStyle = woodGrad;
    ctx.fill();
    ctx.lineWidth = hasGold || hasAqua ? 2.8 : 2;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Player color grip band & tail cap on handle
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(-70, -3.5);
    ctx.quadraticCurveTo(-50, -7.5, -18, -8.5);
    ctx.lineTo(14, -9.2);
    ctx.lineTo(14, 9.2);
    ctx.lineTo(-18, 8.5);
    ctx.quadraticCurveTo(-50, 7.5, -70, 3.5);
    ctx.closePath();
    ctx.clip();
    ctx.fillStyle = pal.body;
    ctx.fillRect(-44, -12, 58, 24);
    ctx.fillStyle = pal.bodyShade;
    ctx.fillRect(-44, 2, 58, 10);
    ctx.fillStyle = pal.body;
    ctx.fillRect(-74, -8, 12, 16);
    ctx.fillStyle = "rgba(255,255,255,0.42)";
    R.roundRectPath(ctx, -40, -6.5, 48, 3.5, 1.8);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-44, -6.8);
    ctx.lineTo(-44, 6.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-62, -5.2);
    ctx.lineTo(-62, 5.2);
    ctx.stroke();

    // 4. Metallic crimped ferrule collar
    R.roundRectPath(ctx, 14, -9.8, 26, 19.6, 2.5);
    const metalGrad = ctx.createLinearGradient(0, -10, 0, 10);
    metalGrad.addColorStop(0, "#f8fafc");
    metalGrad.addColorStop(0.35, "#cbd5e1");
    metalGrad.addColorStop(0.75, "#94a3b8");
    metalGrad.addColorStop(1, "#64748b");
    ctx.fillStyle = metalGrad;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = outline;
    ctx.stroke();

    ctx.strokeStyle = "rgba(30,41,59,0.5)";
    ctx.lineWidth = 1.3;
    [20, 25, 34].forEach((gx) => {
      ctx.beginPath();
      ctx.moveTo(gx, -8.5);
      ctx.lineTo(gx, 8.5);
      ctx.stroke();
    });

    // 5. Bristle head: CPU = Flat Brush, Player = Round Tip Brush
    ctx.beginPath();
    if (isCpu) {
      ctx.moveTo(40, -9.2);
      ctx.quadraticCurveTo(56, -12.8, 70, -11.5);
      ctx.quadraticCurveTo(73, 0, 70, 11.5);
      ctx.quadraticCurveTo(56, 12.8, 40, 9.2);
    } else {
      ctx.moveTo(40, -9.2);
      ctx.quadraticCurveTo(54, -12.5, 62, -7.2);
      ctx.quadraticCurveTo(72, -1.8, 74, 0);
      ctx.quadraticCurveTo(72, 1.8, 62, 7.2);
      ctx.quadraticCurveTo(54, 12.5, 40, 9.2);
    }
    ctx.closePath();

    const bristleGrad = ctx.createLinearGradient(40, 0, 73, 0);
    bristleGrad.addColorStop(0, "#d6c3a5");
    bristleGrad.addColorStop(0.55, "#efe3cf");
    bristleGrad.addColorStop(1, "#fffaf0");
    ctx.fillStyle = bristleGrad;
    ctx.fill();

    // Paint-dipped tip color (dynamically reflects Paint Mix!)
    ctx.save();
    ctx.clip();
    const dipGrad = ctx.createLinearGradient(50, 0, 74, 0);
    dipGrad.addColorStop(0, "rgba(255,255,255,0)");
    dipGrad.addColorStop(0.32, tipColor);
    dipGrad.addColorStop(1, tipColor);
    ctx.fillStyle = dipGrad;
    ctx.fillRect(46, -16, 32, 32);

    ctx.strokeStyle = "rgba(43,30,22,0.22)";
    ctx.lineWidth = 1;
    for (let i = -7; i <= 7; i += 2.8) {
      ctx.beginPath();
      ctx.moveTo(40, i * 0.9);
      const endX = isCpu ? 70 : 73 - Math.abs(i) * 0.8;
      ctx.quadraticCurveTo(56, i * (isCpu ? 1.35 : 0.75), endX, i * (isCpu ? 1.15 : 0.25));
      ctx.stroke();
    }
    ctx.restore();

    ctx.lineWidth = 2;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Glossy wet paint droplet on player round tip
    if (!isCpu) {
      ctx.fillStyle = tipColor;
      ctx.beginPath();
      ctx.arc(73, 1.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Act III Boss Armor bands on CPU brush
    if (pen.isBoss && pt && pt.bossArmor > 0) {
      ctx.fillStyle = "#fbbf24";
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 1.6;
      for (let b = 0; b < pt.bossArmor; b++) {
        R.roundRectPath(ctx, -38 + b * 18, -11, 9, 22, 3);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  /**
   * Draws the Cozy Ballpoint Pen in flat-vector style with soft shadow.
   */
  function drawPen(ctx, pen, isActiveTurn, pulseTime) {
    const pal = pen.palette;
    const scale = pen.fellOff ? pen.fallScale : 1 + Math.sin((1 - pen.spawnAnim) * Math.PI) * 0.12;
    const alpha = pen.fellOff ? Math.max(0, 1 - Math.max(0, pen.fallTime - 0.35) * 2.5) : 1;
    if (alpha <= 0.01) return;

    const sx = (pen.length / 140) * scale;
    const sy = (pen.width / 20) * scale;
    const hl = 70;
    const hw = 10;

    ctx.save();
    ctx.globalAlpha = alpha;

    // 1. Active turn soft glow ring under the pen
    if (isActiveTurn && !pen.fellOff) {
      const pulse = 1 + Math.sin(pulseTime * 4.2) * 0.06;
      ctx.save();
      ctx.translate(pen.x, pen.y);
      ctx.rotate(pen.angle);
      ctx.scale(sx * pulse, sy * pulse);
      R.roundRectPath(ctx, -hl - 10, -hw - 8, 160, 36, 18);
      ctx.strokeStyle = pal.ring;
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    // 2. Soft pen shadow on the desk (separates further when falling)
    const shadowShift = pen.fellOff ? 12 + pen.fallTime * 48 : 5;
    ctx.save();
    ctx.translate(pen.x + shadowShift * 0.45, pen.y + shadowShift);
    ctx.rotate(pen.angle);
    ctx.scale(sx, sy);
    R.roundRectPath(ctx, -hl, -hw, 140, 20, hw);
    ctx.fillStyle = pen.fellOff ? "rgba(18, 10, 5, 0.22)" : "rgba(18, 10, 5, 0.28)";
    ctx.fill();
    ctx.restore();

    // 3. Pen body transform (proportional scaling supports Giant Pen cleanly)
    ctx.translate(pen.x, pen.y);
    ctx.rotate(pen.angle);
    ctx.scale(sx, sy);

    const outline = pen.heavyActive ? "#fef08a" : "#2b1e16";

    // Tail clicker button
    R.roundRectPath(ctx, -hl, -5.5, 14, 11, 4);
    ctx.fillStyle = "#e2e8f0";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Main pen barrel
    const barrelStart = -hl + 8;
    const barrelLen = 140 - 36;
    R.roundRectPath(ctx, barrelStart, -hw, barrelLen, 20, 6);
    ctx.fillStyle = pal.body;
    ctx.fill();

    // Bottom shading band on barrel
    ctx.save();
    R.roundRectPath(ctx, barrelStart, -hw, barrelLen, 20, 6);
    ctx.clip();
    ctx.fillStyle = pal.bodyShade;
    ctx.fillRect(barrelStart, 2, barrelLen, hw);

    // Glossy cartoon top highlight stripe
    ctx.fillStyle = pal.highlight;
    R.roundRectPath(ctx, barrelStart + 6, -hw + 3, barrelLen - 14, 4, 2);
    ctx.fill();
    ctx.restore();

    // Barrel outline
    R.roundRectPath(ctx, barrelStart, -hw, barrelLen, 20, 6);
    ctx.lineWidth = pen.heavyActive ? 3.2 : 2.2;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Cozy rubber grip band near the front
    const gripStart = hl - 54;
    R.roundRectPath(ctx, gripStart, -hw - 0.5, 26, 21, 3);
    ctx.fillStyle = pal.grip;
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Grip ribs
    ctx.strokeStyle = "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1.5;
    for (let gx = gripStart + 6; gx <= gripStart + 20; gx += 7) {
      ctx.beginPath();
      ctx.moveTo(gx, -hw + 3);
      ctx.lineTo(gx, hw - 3);
      ctx.stroke();
    }

    // Tapered metallic tip cone
    ctx.beginPath();
    ctx.moveTo(hl - 28, -hw + 1);
    ctx.lineTo(hl - 4, -3.5);
    ctx.lineTo(hl - 4, 3.5);
    ctx.lineTo(hl - 28, hw - 1);
    ctx.closePath();
    ctx.fillStyle = "#f1f5f9";
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Ballpoint nib
    ctx.beginPath();
    ctx.arc(hl - 2, 0, 3.3, 0, Math.PI * 2);
    ctx.fillStyle = pal.grip;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Sleek pocket clip along upper-tail side
    R.roundRectPath(ctx, barrelStart + 10, -hw - 3, 42, 6, 3);
    ctx.fillStyle = pal.clip;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // 4. Superpower status overlays
    if (pen.isBoss) {
      // Gold Titan Armor Bands
      ctx.fillStyle = "#fbbf24";
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 1.8;
      R.roundRectPath(ctx, -hl + 14, -hw - 1, 12, 22, 3);
      ctx.fill();
      ctx.stroke();
      R.roundRectPath(ctx, -6, -hw - 1, 12, 22, 3);
      ctx.fill();
      ctx.stroke();
    }

    if (pen.breakerActive) {
      R.roundRectPath(ctx, -hl - 5, -hw - 5, 150, 30, 14);
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    if (pen.anchorTurns > 0) {
      R.roundRectPath(ctx, -hl - 4, -hw - 4, 148, 28, 12);
      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    if (pen.orbitLockTurns > 0) {
      R.roundRectPath(ctx, -hl - 6, -hw - 6, 152, 32, 14);
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    if (pen.meteorBoost || pen.boostActive) {
      R.roundRectPath(ctx, -hl - 5, -hw - 5, 150, 30, 14);
      ctx.strokeStyle = pen.boostActive ? "rgba(244, 63, 94, 0.92)" : "rgba(251, 146, 60, 0.9)";
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    if (pen.magTipTurns > 0) {
      const mp = 10 + ((pulseTime * 22) % 16);
      ctx.strokeStyle = "rgba(56, 189, 248, 0.85)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(hl - 2, 0, mp, -1.2, 1.2);
      ctx.stroke();
    }

    if (pen.magTailTurns > 0) {
      const mp = 10 + ((pulseTime * 22) % 16);
      ctx.strokeStyle = "rgba(232, 121, 249, 0.85)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(-hl + 4, 0, mp, Math.PI - 1.2, Math.PI + 1.2);
      ctx.stroke();
    }

    if (pen.frozenTurns > 0) {
      R.roundRectPath(ctx, -hl - 6, -hw - 7, 152, 34, 10);
      ctx.fillStyle = "rgba(186, 230, 253, 0.56)";
      ctx.fill();
      ctx.strokeStyle = "#e0f2fe";
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    if (pen.shieldActive) {
      const sp = 1 + Math.sin(pulseTime * 5) * 0.04;
      ctx.save();
      ctx.scale(sp, sp);
      R.roundRectPath(ctx, -hl - 12, -hw - 12, 164, 44, 22);
      ctx.fillStyle = "rgba(167, 139, 250, 0.16)";
      ctx.fill();
      ctx.strokeStyle = "#c4b5fd";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();

    // Champion Golden Crown (drawn unrotated above the pen during Grand Celebration)
    if (pen.crowned && !pen.fellOff) {
      ctx.save();
      ctx.translate(pen.x, pen.y - 42 + Math.sin(pulseTime * 5) * 4);
      ctx.fillStyle = "#fbbf24";
      ctx.strokeStyle = "#78350f";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-18, 10);
      ctx.lineTo(-20, -8);
      ctx.lineTo(-8, 0);
      ctx.lineTo(0, -14);
      ctx.lineTo(8, 0);
      ctx.lineTo(20, -8);
      ctx.lineTo(18, 10);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawOrbs(ctx, orbs, time) {
    if (!orbs || orbs.length === 0) return;

    for (let i = 0; i < orbs.length; i++) {
      const orb = orbs[i];
      const style = R.ORB_STYLES[orb.type] || R.ORB_STYLES.cryo;
      const bobY = Math.sin(time * 3.4 + orb.phase) * 3;
      const r = orb.radius;

      ctx.save();
      ctx.translate(orb.x, orb.y + bobY);

      // Soft outer halo
      const halo = ctx.createRadialGradient(0, 0, r * 0.3, 0, 0, r * 1.9);
      halo.addColorStop(0, style.glow);
      halo.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.9, 0, Math.PI * 2);
      ctx.fill();

      // Core orb circle
      ctx.fillStyle = style.fill;
      ctx.strokeStyle = "#fffbeb";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Crisp inner vector symbol
      ctx.strokeStyle = "#ffffff";
      ctx.fillStyle = "#ffffff";
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      if (orb.type === "cryo" || orb.type === "cooldown") {
        for (let a = 0; a < 3; a++) {
          const ang = (a * Math.PI) / 3;
          ctx.beginPath();
          ctx.moveTo(Math.cos(ang) * -8, Math.sin(ang) * -8);
          ctx.lineTo(Math.cos(ang) * 8, Math.sin(ang) * 8);
          ctx.stroke();
        }
      } else if (orb.type === "meteor" || orb.type === "surge" || orb.type === "breaker") {
        ctx.beginPath();
        ctx.moveTo(0, -9);
        ctx.lineTo(3, -3);
        ctx.lineTo(9, 0);
        ctx.lineTo(3, 3);
        ctx.lineTo(0, 9);
        ctx.lineTo(-3, 3);
        ctx.lineTo(-9, 0);
        ctx.lineTo(-3, -3);
        ctx.closePath();
        ctx.fill();
      } else if (orb.type === "nova" || orb.type === "whitehole" || orb.type === "orbitlock") {
        ctx.beginPath();
        ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
        ctx.stroke();
      } else if (orb.type === "skip") {
        // Double fast-forward / time-skip arrows
        ctx.beginPath();
        ctx.moveTo(-7, -6);
        ctx.lineTo(-1, 0);
        ctx.lineTo(-7, 6);
        ctx.moveTo(1, -6);
        ctx.lineTo(7, 0);
        ctx.lineTo(1, 6);
        ctx.stroke();
      } else if (orb.type === "magTip" || orb.type === "magTail") {
        // U-magnet arc
        ctx.beginPath();
        ctx.arc(0, 1, 6.5, Math.PI, 0, false);
        ctx.moveTo(-6.5, 1);
        ctx.lineTo(-6.5, 7);
        ctx.moveTo(6.5, 1);
        ctx.lineTo(6.5, 7);
        ctx.stroke();
      } else if (orb.type === "giant") {
        // Expand outward arrows
        ctx.beginPath();
        ctx.moveTo(-8, 0);
        ctx.lineTo(8, 0);
        ctx.moveTo(4, -4);
        ctx.lineTo(8, 0);
        ctx.lineTo(4, 4);
        ctx.moveTo(-4, -4);
        ctx.lineTo(-8, 0);
        ctx.lineTo(-4, 4);
        ctx.stroke();
      } else {
        // Shield hexagon
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const ang = (k * Math.PI) / 3 - Math.PI / 6;
          const px = Math.cos(ang) * 8;
          const py = Math.sin(ang) * 8;
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }

      // Tiny pill label below orb
      ctx.font = '800 10px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = "rgba(15, 23, 42, 0.85)";
      const label = orb.label || style.label;
      ctx.strokeText(label, 0, r + 11);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(label, 0, r + 11);

      ctx.restore();
    }
  }

  function drawAimOverlay(ctx, pen, aimState) {
    if (!aimState || !aimState.active || pen.fellOff) return;

    const { angle, power, spin, dragPoint } = aimState;
    const pal = pen.palette;

    ctx.save();

    // 1. Curved Spin Arc around the pen whenever spin != 0
    if (spin !== 0) {
      const dir = Math.sign(spin);
      const strength = Math.abs(spin) / 5;
      const arcRadius = 38;
      const startAng = angle - dir * 0.7;
      const endAng = angle + dir * (0.4 + strength * 1.1);

      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(pen.x, pen.y, arcRadius, startAng, endAng, dir < 0);
      ctx.stroke();

      // Arrowhead at end of spin arc
      const tipX = pen.x + Math.cos(endAng) * arcRadius;
      const tipY = pen.y + Math.sin(endAng) * arcRadius;
      const tangentAng = endAng + dir * (Math.PI * 0.5);
      ctx.fillStyle = "#fbbf24";
      ctx.beginPath();
      ctx.moveTo(tipX + Math.cos(tangentAng) * 7, tipY + Math.sin(tangentAng) * 7);
      ctx.lineTo(tipX + Math.cos(tangentAng + 2.4) * 6, tipY + Math.sin(tangentAng + 2.4) * 6);
      ctx.lineTo(tipX + Math.cos(tangentAng - 2.4) * 6, tipY + Math.sin(tangentAng - 2.4) * 6);
      ctx.closePath();
      ctx.fill();
    }

    // 2. Dotted forward trajectory guide (curves slightly when spin != 0)
    if (power > 0.04) {
      const guideLen = 65 + power * 185;
      const dots = 9;
      const curveAmount = spin * 4.5 * power;

      for (let i = 1; i <= dots; i++) {
        const t = i / dots;
        const dist = guideLen * t;
        const perp = curveAmount * t * t * 5;
        const px = pen.x + Math.cos(angle) * dist - Math.sin(angle) * perp;
        const py = pen.y + Math.sin(angle) * dist + Math.cos(angle) * perp;
        const r = 5.2 - t * 2.2;

        ctx.fillStyle = "rgba(255, 250, 240, " + (0.88 - t * 0.45) + ")";
        ctx.strokeStyle = "rgba(43, 30, 22, 0.55)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(px, py, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    // 3. Mouse slingshot pull-back band & power badge
    if (dragPoint) {
      ctx.strokeStyle = "rgba(255, 249, 239, 0.85)";
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.moveTo(pen.x, pen.y);
      ctx.lineTo(dragPoint.x, dragPoint.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Drag knob
      ctx.fillStyle = pal.body;
      ctx.strokeStyle = "#fff9ef";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(dragPoint.x, dragPoint.y, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Floating percentage pill next to drag handle
      const pct = Math.round(power * 100) + "%";
      ctx.font = '800 13px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      const bx = dragPoint.x;
      const by = dragPoint.y + 24;
      R.roundRectPath(ctx, bx - 24, by - 12, 48, 24, 10);
      ctx.fillStyle = "rgba(47, 36, 29, 0.9)";
      ctx.fill();
      ctx.fillStyle = "#fef3c7";
      ctx.fillText(pct, bx, by);
    }

    ctx.restore();
  }

  function drawTurnTimer(ctx, pen, timeLeft, total, pulseTime) {
    if (!pen || pen.fellOff || total <= 0 || timeLeft <= 0) return;
    const ratio = Math.max(0, Math.min(1, timeLeft / total));
    const urgent = timeLeft <= 3;
    const warning = timeLeft <= 5 && !urgent;

    let color = "#38bdf8";
    if (urgent) color = "#ef4444";
    else if (warning) color = "#f97316";

    const pulse = urgent ? 1 + 0.09 * Math.sin(pulseTime * 14) : 1;
    const radius = (pen.halfL + 16) * pulse;
    const startAngle = -Math.PI * 0.5;
    const endAngle = startAngle + Math.PI * 2 * ratio;

    ctx.save();
    // Subtle dark backing track so arc reads cleanly on every desk theme
    ctx.lineWidth = urgent ? 6.5 : 5;
    ctx.strokeStyle = "rgba(15, 23, 42, 0.28)";
    ctx.beginPath();
    ctx.arc(pen.x, pen.y, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Shrinking clockwise arc from top
    ctx.lineWidth = urgent ? 6.5 : 5;
    ctx.lineCap = "round";
    ctx.strokeStyle = color;
    ctx.beginPath();
    ctx.arc(pen.x, pen.y, radius, startAngle, endAngle, false);
    ctx.stroke();

    // Large countdown number above the pen from 3 seconds down (flip below if near top HUD)
    if (urgent) {
      const displayNum = String(Math.max(1, Math.ceil(timeLeft)));
      let textY = pen.y - radius - 14;
      if (textY < 110) {
        textY = pen.y + radius + 22;
      }
      textY = Math.max(110, Math.min(640, textY));
      ctx.font = "900 34px Nunito, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 6;
      ctx.strokeStyle = "rgba(15, 23, 42, 0.85)";
      ctx.strokeText(displayNum, pen.x, textY);
      ctx.fillStyle = "#fecaca";
      ctx.fillText(displayNum, pen.x, textY);
    }

    ctx.restore();
  }

  function drawEdgeDanger(ctx, pen, desk) {
    if (pen.fellOff) return;
    const dist = Math.min(
      pen.x - desk.left,
      desk.right - pen.x,
      pen.y - desk.top,
      desk.bottom - pen.y
    );
    if (dist >= 42) return;

    const t = 1 - dist / 42;
    const radius = 52 + t * 22;
    const glow = ctx.createRadialGradient(pen.x, pen.y, 8, pen.x, pen.y, radius);
    glow.addColorStop(0, "rgba(239, 68, 68, " + (0.16 + t * 0.48).toFixed(3) + ")");
    glow.addColorStop(1, "rgba(239, 68, 68, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(pen.x, pen.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawOpeningBumper(ctx, desk, time) {
    const pulse = 0.65 + Math.sin(time * 4.5) * 0.2;
    ctx.save();
    R.roundRectPath(
      ctx,
      desk.x + 5,
      desk.y + 5,
      desk.width - 10,
      desk.height - 10,
      Math.max(8, desk.cornerRadius - 4)
    );
    ctx.strokeStyle = "rgba(251, 191, 36, " + pulse.toFixed(2) + ")";
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 10]);
    ctx.lineDashOffset = -time * 28;
    ctx.stroke();
    ctx.restore();
  }

  function drawBatch1Overlays(ctx, theme, desk, b1, time) {
    if (!b1) return;
    ctx.save();

    if (theme === "frozen") {
      // Cracking Ice Shelf patches
      if (b1.iceCracks) {
        for (let i = 0; i < b1.iceCracks.length; i++) {
          const ck = b1.iceCracks[i];
          ctx.save();
          ctx.translate(ck.x, ck.y);
          if (ck.stage >= 2) {
            // Open Ice Abyss hazard
            const abyss = ctx.createRadialGradient(0, 0, 4, 0, 0, ck.r);
            abyss.addColorStop(0, "#020617");
            abyss.addColorStop(0.75, "#0c4a6e");
            abyss.addColorStop(1, "rgba(186,230,253,0.4)");
            ctx.fillStyle = abyss;
            ctx.beginPath();
            ctx.arc(0, 0, ck.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "#e0f2fe";
            ctx.lineWidth = 2.5;
            ctx.setLineDash([7, 4]);
            ctx.stroke();
            ctx.setLineDash([]);
          } else {
            ctx.fillStyle = ck.stage === 1 ? "rgba(125,211,252,0.28)" : "rgba(224,242,254,0.22)";
            ctx.beginPath();
            ctx.arc(0, 0, ck.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = ck.stage === 1 ? "#f8fafc" : "rgba(186,230,253,0.65)";
            ctx.lineWidth = ck.stage === 1 ? 2 : 1.3;
            ctx.stroke();
            if (ck.stage === 1) {
              // Crisp fracture lines
              ctx.beginPath();
              for (let a = 0; a < 5; a++) {
                const ang = a * 1.25 + 0.3;
                ctx.moveTo(0, 0);
                ctx.lineTo(Math.cos(ang) * ck.r * 0.9, Math.sin(ang) * ck.r * 0.9);
              }
              ctx.stroke();
            }
          }
          ctx.restore();
        }
      }

      // Faceted Crystal Bumpers
      if (b1.iceCrystals) {
        for (let i = 0; i < b1.iceCrystals.length; i++) {
          const cr = b1.iceCrystals[i];
          const flash = cr.hitFlash || 0;
          ctx.save();
          ctx.translate(cr.x, cr.y);
          ctx.rotate(time * 0.3 + i);
          const s = cr.r * (1 + flash * 0.22);
          ctx.fillStyle = flash > 0.1 ? "rgba(255,255,255,0.65)" : "rgba(56,189,248,0.26)";
          ctx.beginPath();
          ctx.arc(0, 0, s + 6, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          for (let k = 0; k < 6; k++) {
            const ang = (k / 6) * Math.PI * 2;
            const px = Math.cos(ang) * s;
            const py = Math.sin(ang) * s;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fillStyle = flash > 0.1 ? "#ffffff" : "#7dd3fc";
          ctx.fill();
          ctx.strokeStyle = "#e0f2fe";
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.restore();
        }
      }

      // Subtle Solar Wind streaks
      if (b1.solarWind && b1.solarWind.active) {
        ctx.strokeStyle = "rgba(186,230,253,0.42)";
        ctx.lineWidth = 2;
        ctx.lineCap = "round";
        const dx = Math.cos(b1.solarWind.angle);
        const dy = Math.sin(b1.solarWind.angle);
        for (let i = 0; i < 8; i++) {
          const base = ((time * 240 + i * 110) % (desk.width - 80)) + 40;
          const sx = desk.left + base;
          const sy = desk.top + 60 + ((i * 57) % (desk.height - 120));
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(sx + dx * 38, sy + dy * 38);
          ctx.stroke();
        }
      }
    } else if (theme === "hell") {
      // Closing Hellfire Ring (≤ 2 CPUs left)
      if (b1.hellfireRing && b1.hellfireRing.active) {
        const pulse = 0.5 + 0.3 * Math.sin(time * 6);
        ctx.strokeStyle = "rgba(249, 115, 22, " + pulse.toFixed(2) + ")";
        ctx.lineWidth = 6;
        ctx.setLineDash([16, 10]);
        ctx.beginPath();
        ctx.arc(desk.cx, desk.cy, b1.hellfireRing.radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
      }
      // Dropped Soul Embers
      if (b1.soulEmbers) {
        for (let i = 0; i < b1.soulEmbers.length; i++) {
          const em = b1.soulEmbers[i];
          const p = 1 + Math.sin(time * 7 + i) * 0.14;
          ctx.save();
          ctx.translate(em.x, em.y);
          ctx.scale(p, p);
          ctx.fillStyle = "rgba(251, 146, 60, 0.38)";
          ctx.beginPath();
          ctx.arc(0, 0, em.r + 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#f97316";
          ctx.beginPath();
          ctx.arc(0, 0, em.r * 0.72, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#fef08a";
          ctx.beginPath();
          ctx.arc(0, -2, em.r * 0.36, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }
    } else if (theme === "football") {
      // Turf Speed Boost Pads
      if (b1.footPads) {
        for (let i = 0; i < b1.footPads.length; i++) {
          const pad = b1.footPads[i];
          R.roundRectPath(ctx, pad.x - pad.w * 0.5, pad.y - pad.h * 0.5, pad.w, pad.h, 10);
          ctx.fillStyle = "rgba(250, 204, 21, 0.22)";
          ctx.fill();
          ctx.strokeStyle = "rgba(253, 224, 71, 0.78)";
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.strokeStyle = "#fef08a";
          ctx.lineWidth = 2.5;
          for (let c = -1; c <= 1; c++) {
            const cx = pad.x + c * 32 + Math.sin(time * 5) * 4 * pad.dir;
            ctx.beginPath();
            ctx.moveTo(cx - 7 * pad.dir, pad.y - 7);
            ctx.lineTo(cx + 5 * pad.dir, pad.y);
            ctx.lineTo(cx - 7 * pad.dir, pad.y + 7);
            ctx.stroke();
          }
        }
      }
      // Corner Bumpers
      if (b1.footCorners) {
        for (let i = 0; i < b1.footCorners.length; i++) {
          const fc = b1.footCorners[i];
          ctx.fillStyle = "rgba(255,255,255,0.28)";
          ctx.strokeStyle = "#ffffff";
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.arc(fc.x, fc.y, fc.r, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }
      // Compact 3-pip Super Strike indicators near both goals
      if (b1.footStrike) {
        const positions = [
          { x: desk.left + 72, y: desk.top + 24, team: 0, col: "#3b82f6" },
          { x: desk.right - 72, y: desk.top + 24, team: 1, col: "#ef4444" }
        ];
        for (let t = 0; t < 2; t++) {
          const pos = positions[t];
          const ch = b1.footStrike[pos.team] || 0;
          for (let k = 0; k < 3; k++) {
            ctx.fillStyle = k < ch ? (ch === 3 ? "#fde047" : pos.col) : "rgba(15,23,42,0.45)";
            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.arc(pos.x + (k - 1) * 16, pos.y, 5.5, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();
          }
        }
      }
    }

    ctx.restore();
  }

  function drawBatch2Overlays(ctx, theme, desk, b2, time) {
    if (!b2) return;
    ctx.save();

    if (theme === "blackhole" && b2.twinHole) {
      const th = b2.twinHole;
      ctx.save();
      ctx.translate(th.x, th.y);
      ctx.rotate(time * 3.5);
      const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, th.r + 18);
      grad.addColorStop(0, "#020617");
      grad.addColorStop(0.5, "rgba(168, 85, 247, 0.72)");
      grad.addColorStop(1, "rgba(168, 85, 247, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, th.r + 18, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#09090b";
      ctx.beginPath();
      ctx.arc(0, 0, th.r * 0.72, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#e879f9";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, th.r + 4, 0, Math.PI * 1.4);
      ctx.stroke();
      ctx.restore();
    } else if (theme === "lava") {
      // Basalt Pillars
      if (b2.basaltPillars) {
        for (let i = 0; i < b2.basaltPillars.length; i++) {
          const pl = b2.basaltPillars[i];
          const flash = pl.hitFlash || 0;
          ctx.save();
          ctx.translate(pl.x, pl.y);
          const s = pl.r * (1 + flash * 0.16);
          ctx.fillStyle = flash > 0.1 ? "#fed7aa" : "#1f2937";
          ctx.strokeStyle = flash > 0.1 ? "#ffffff" : "#f97316";
          ctx.lineWidth = 3;
          ctx.beginPath();
          for (let k = 0; k < 8; k++) {
            const ang = (k / 8) * Math.PI * 2 + 0.2;
            const px = Math.cos(ang) * s;
            const py = Math.sin(ang) * s;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
        }
      }
      // Telegraphed Magma Geyser
      if (b2.magmaGeyser) {
        const g = b2.magmaGeyser;
        const pulse = 0.55 + 0.35 * Math.sin(time * 9);
        ctx.save();
        ctx.translate(g.x, g.y);
        ctx.fillStyle = "rgba(249, 115, 22, " + (0.24 * pulse).toFixed(2) + ")";
        ctx.beginPath();
        ctx.arc(0, 0, g.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#fde047";
        ctx.lineWidth = 3;
        ctx.setLineDash([8, 6]);
        ctx.beginPath();
        ctx.arc(0, 0, g.r * (0.7 + 0.3 * pulse), 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.restore();
      }
    } else if (theme === "titan") {
      // Exposed Weak-Point Core crystal
      if (b2.titanCore) {
        const c = b2.titanCore;
        const p = 1 + Math.sin(time * 8) * 0.15;
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(p, p);
        ctx.fillStyle = "rgba(253, 224, 71, 0.38)";
        ctx.beginPath();
        ctx.arc(0, 0, c.r + 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fbbf24";
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -c.r);
        ctx.lineTo(c.r * 0.85, 0);
        ctx.lineTo(0, c.r);
        ctx.lineTo(-c.r * 0.85, 0);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
      // Subtle Titan Phase pill at bottom center of arena
      if (b2.titanPhaseLabel) {
        ctx.font = "900 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillStyle = "rgba(254, 240, 138, 0.82)";
        ctx.fillText("PHASE: " + b2.titanPhaseLabel, desk.cx, desk.bottom - 14);
      }
    }

    ctx.restore();
  }

  /**
   * Draws the looping coil/trochoid spiral path (prolate cycloid) traced by a
   * spinning pen's nib as it glides forward along its aim direction.
   */
  function drawLoopingSpiralGuide(ctx, originX, originY, baseAngle, spin, power, time) {
    const absSpin = Math.abs(spin || 0);
    const pwr = Math.max(0.25, Math.min(1, power > 0.05 ? power : 0.7));
    const totalLen = 190 + pwr * 360;
    const steps = 150;
    const cosA = Math.cos(baseAngle);
    const sinA = Math.sin(baseAngle);
    const loops = absSpin * (0.65 + pwr * 0.65);
    const radius = absSpin === 0 ? 0 : Math.min(34, 16 + absSpin * 3.4);
    const dir = spin >= 0 ? 1 : -1;

    const pts = [];
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const sProg = 1 - Math.pow(1 - t, 1.45);
      const along = sProg * totalLen;
      const theta = t * loops * Math.PI * 2 * dir;
      const lx = along + Math.sin(theta) * radius * 0.92;
      const ly = (1 - Math.cos(theta)) * radius * dir * 0.85 - radius * dir * 0.35;
      pts.push({
        x: originX + lx * cosA - ly * sinA,
        y: originY + lx * sinA + ly * cosA
      });
    }

    const last = pts[pts.length - 1];
    const colorStart = absSpin === 0 ? "#38bdf8" : absSpin <= 2 ? "#22d3ee" : "#fbbf24";
    const colorEnd = absSpin === 0 ? "#0ea5e9" : absSpin <= 2 ? "#38bdf8" : "#f472b6";

    ctx.save();
    // Faint straight travel axis for reference
    const endAxisX = originX + totalLen * cosA;
    const endAxisY = originY + totalLen * sinA;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.lineTo(endAxisX, endAxisY);
    ctx.stroke();
    ctx.setLineDash([]);

    // Soft outer glow
    ctx.strokeStyle = colorStart;
    ctx.globalAlpha = 0.22;
    ctx.lineWidth = 9;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();

    // Crisp animated looping spiral stroke
    const grad = ctx.createLinearGradient(originX, originY, last.x, last.y);
    grad.addColorStop(0, colorStart);
    grad.addColorStop(1, colorEnd);
    ctx.globalAlpha = 0.94;
    ctx.strokeStyle = grad;
    ctx.lineWidth = 3.2;
    ctx.setLineDash([10, 6]);
    ctx.lineDashOffset = -(time || 0) * 38;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.stroke();
    ctx.setLineDash([]);

    // End reticle ring + label
    ctx.strokeStyle = colorEnd;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(last.x, last.y, 7 + Math.sin((time || 0) * 5) * 1.4, 0, Math.PI * 2);
    ctx.stroke();

    const lbl = absSpin === 0
      ? "STRAIGHT (NO SPIN)"
      : (spin > 0 ? "CW " : "CCW ") + absSpin + " LOOP" + (absSpin > 1 ? "S" : "");
    ctx.font = "800 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = colorEnd;
    ctx.fillText(lbl, last.x, last.y - 12);
    ctx.restore();
  }

  function drawTrainingOverlays(ctx, desk, tr, time, playerPen, aimState) {
    if (!tr) return;
    const opts = tr.options || { showSpinGuides: true, showGhost: true, showRuler: true };
    ctx.save();

    // Blueprint ruler ticks along bottom edge of big board
    if (opts.showRuler !== false) {
      ctx.strokeStyle = "rgba(186, 230, 253, 0.32)";
      ctx.lineWidth = 1.5;
      ctx.font = "700 10px system-ui, sans-serif";
      ctx.fillStyle = "rgba(224, 242, 254, 0.55)";
      ctx.textAlign = "center";
      for (let i = 1; i < 10; i++) {
        const rx = desk.left + (desk.width * i) / 10;
        ctx.beginPath();
        ctx.moveTo(rx, desk.bottom - 14);
        ctx.lineTo(rx, desk.bottom);
        ctx.stroke();
        ctx.fillText(i * 10 + "%", rx, desk.bottom - 18);
      }
    }

    // Live looping coil/trochoid spiral path matching current Spin & Power!
    if (opts.showSpinGuides && playerPen && !playerPen.fellOff) {
      const baseAngle = aimState && aimState.active ? aimState.angle : playerPen.angle;
      const liveSpin = aimState && aimState.active ? (aimState.spin || 0) : 0;
      const livePower = aimState && aimState.active ? (aimState.power || 0.7) : 0.7;
      R.drawLoopingSpiralGuide(ctx, playerPen.x, playerPen.y, baseAngle, liveSpin, livePower, time);
    }

    // Power Lab: Painted 30% / 60% / 95% landing zones
    if (opts.showRuler !== false && tr.powerZones && tr.powerZones.length > 0) {
      for (let i = 0; i < tr.powerZones.length; i++) {
        const z = tr.powerZones[i];
        const active = i === tr.activeZoneIdx;
        ctx.save();
        ctx.globalAlpha = active ? 0.32 + Math.sin(time * 5) * 0.08 : 0.12;
        ctx.fillStyle = z.color;
        ctx.fillRect(z.x - z.w * 0.5, desk.top + 8, z.w, desk.height - 16);
        ctx.globalAlpha = active ? 0.95 : 0.45;
        ctx.strokeStyle = z.color;
        ctx.lineWidth = active ? 3.5 : 1.5;
        ctx.setLineDash(active ? [10, 6] : [5, 5]);
        ctx.strokeRect(z.x - z.w * 0.5, desk.top + 8, z.w, desk.height - 16);
        ctx.setLineDash([]);
        ctx.fillStyle = "#ffffff";
        ctx.font = active ? "900 14px system-ui, sans-serif" : "700 11px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText((active ? "★ " : "") + z.label, z.x, desk.top + 32);
        ctx.restore();
      }
    }

    // Edge KO Lab: Painted right-side danger apron
    if (tr.drillId === "edge") {
      ctx.fillStyle = "rgba(239, 68, 68, 0.18)";
      ctx.fillRect(desk.right - 135, desk.top + 4, 131, desk.height - 8);
      ctx.strokeStyle = "rgba(248, 113, 113, 0.8)";
      ctx.lineWidth = 2.5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(desk.right - 135, desk.top + 4);
      ctx.lineTo(desk.right - 135, desk.bottom - 4);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#fecaca";
      ctx.font = "900 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("EDGE KO ZONE", desk.right - 68, desk.top + 28);
    }

    // Dotted Ghost Trail from previous flick
    if (opts.showGhost !== false && tr.ghostTrail && tr.ghostTrail.length > 1) {
      ctx.save();
      ctx.strokeStyle = "rgba(253, 224, 71, 0.48)";
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 8]);
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tr.ghostTrail[0].x, tr.ghostTrail[0].y);
      for (let i = 1; i < tr.ghostTrail.length; i++) {
        ctx.lineTo(tr.ghostTrail[i].x, tr.ghostTrail[i].y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    // Live trail for current flick
    if (tr.currentTrail && tr.currentTrail.length > 1) {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 189, 248, 0.72)";
      ctx.lineWidth = 3.5;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tr.currentTrail[0].x, tr.currentTrail[0].y);
      for (let i = 1; i < tr.currentTrail.length; i++) {
        ctx.lineTo(tr.currentTrail[i].x, tr.currentTrail[i].y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Spin Lab central blocking post
    if (tr.posts && tr.posts.length > 0) {
      for (let i = 0; i < tr.posts.length; i++) {
        const p = tr.posts[i];
        const fl = p.hitFlash || 0;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.fillStyle = fl > 0.1 ? "#ffffff" : "#1e293b";
        ctx.strokeStyle = fl > 0.1 ? "#fde047" : "#38bdf8";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(0, 0, p.r * (1 + fl * 0.12), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#e0f2fe";
        ctx.font = "900 10px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("CURVE", 0, -5);
        ctx.fillText("AROUND", 0, 7);
        ctx.restore();
      }
    }

    // Free Sandbox crystal bumpers
    if (tr.bumpers && tr.bumpers.length > 0) {
      for (let i = 0; i < tr.bumpers.length; i++) {
        const b = tr.bumpers[i];
        const fl = b.hitFlash || 0;
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.fillStyle = fl > 0.1 ? "#ffffff" : "rgba(56, 189, 248, 0.35)";
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(0, 0, b.r * (1 + fl * 0.18), 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }
    }

    // Compact live shot result banner
    if (tr.lastResult && tr.resultTimer > 0) {
      ctx.save();
      ctx.globalAlpha = Math.min(1, tr.resultTimer * 1.6);
      R.roundRectPath(ctx, desk.cx - 190, desk.top + 14, 380, 34, 17);
      ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
      ctx.fill();
      ctx.strokeStyle = tr.lastResultColor || "#fde047";
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = tr.lastResultColor || "#fde047";
      ctx.font = "900 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(tr.lastResult, desk.cx, desk.top + 31);
      ctx.restore();
    }

    ctx.restore();
  }

  R.drawHeistTeacher = drawHeistTeacher;
  R.drawRooftopPatches = drawRooftopPatches;
  R.drawChimneys = drawChimneys;
  R.drawPresents = drawPresents;
  R.drawSleighFlyby = drawSleighFlyby;
  R.drawWindStreaks = drawWindStreaks;
  R.drawRooftopBanner = drawRooftopBanner;
  R.drawPaintRibbons = drawPaintRibbons;
  R.drawBlackHole = drawBlackHole;
  R.drawWormholes = drawWormholes;
  R.drawBall = drawBall;
  R.drawPaintTankBanner = drawPaintTankBanner;
  R.drawPaintBrush = drawPaintBrush;
  R.drawPen = drawPen;
  R.drawOrbs = drawOrbs;
  R.drawAimOverlay = drawAimOverlay;
  R.drawTurnTimer = drawTurnTimer;
  R.drawEdgeDanger = drawEdgeDanger;
  R.drawOpeningBumper = drawOpeningBumper;
  R.drawBatch1Overlays = drawBatch1Overlays;
  R.drawBatch2Overlays = drawBatch2Overlays;
  R.drawLoopingSpiralGuide = drawLoopingSpiralGuide;
  R.drawTrainingOverlays = drawTrainingOverlays;
})(window);
