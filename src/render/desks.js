/**
 * src/render/desks.js
 * Desk, arena, pitch, pirate ship deck, and paint tank glass rendering functions.
 * Depends on: src/render/palettes.js
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const R = (PenFight._Render = PenFight._Render || {});

  function drawRooftopDesk(ctx, desk, time, rooftop) {
    const style = (rooftop && rooftop.roofStyle) || "gables";
    const cTop = style === "belltower" ? "#312e59" : style === "clocktower" ? "#263859" : "#3a4f6e";
    const cBot = style === "belltower" ? "#1e1b3a" : style === "clocktower" ? "#1a2842" : "#25344d";

    ctx.save();
    // Deep rooftop drop shadow
    R.roundRectPath(ctx, desk.x + 6, desk.y + 18, desk.width, desk.height, desk.cornerRadius);
    ctx.fillStyle = "rgba(2, 6, 23, 0.58)";
    ctx.fill();

    // Snow-laden wooden eaves frame
    R.roundRectPath(ctx, desk.x - 10, desk.y - 10, desk.width + 20, desk.height + 20, desk.cornerRadius + 7);
    ctx.fillStyle = "#5c3a21";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#cbd5e1";
    ctx.stroke();

    // Main shingle roof surface
    R.roundRectPath(ctx, desk.x, desk.y, desk.width, desk.height, desk.cornerRadius);
    const surfGrad = ctx.createLinearGradient(desk.x, desk.y, desk.x, desk.bottom);
    surfGrad.addColorStop(0, cTop);
    surfGrad.addColorStop(1, cBot);
    ctx.fillStyle = surfGrad;
    ctx.fill();

    // Subtle clipped shingle courses + frosted corners
    ctx.save();
    R.roundRectPath(ctx, desk.x, desk.y, desk.width, desk.height, desk.cornerRadius);
    ctx.clip();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.lineWidth = 2;
    for (let y = desk.top + 38; y < desk.bottom; y += 42) {
      ctx.beginPath();
      ctx.moveTo(desk.left, y);
      ctx.lineTo(desk.right, y);
      ctx.stroke();
      const offset = ((y / 42) | 0) % 2 === 0 ? 0 : 32;
      for (let x = desk.left + offset; x < desk.right; x += 64) {
        ctx.beginPath();
        ctx.moveTo(x, y - 42);
        ctx.lineTo(x, y);
        ctx.stroke();
      }
    }

    // Center snowy ridge highlight
    ctx.strokeStyle = "rgba(226, 232, 240, 0.16)";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(desk.left, desk.cy);
    ctx.lineTo(desk.right, desk.cy);
    ctx.stroke();

    // Snowdrifts frosting the top/bottom eaves
    ctx.fillStyle = "rgba(241, 245, 249, 0.85)";
    for (let x = desk.left; x <= desk.right + 40; x += 58) {
      const r1 = 16 + Math.sin(x * 0.05) * 4;
      ctx.beginPath();
      ctx.arc(x, desk.top - 4, r1, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(x + 22, desk.bottom + 5, r1 * 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Twinkling Christmas Fairy Lights draped around the eaves border
    const lightColors = ["#ef4444", "#fbbf24", "#22c55e", "#38bdf8"];
    const step = 48;
    let idx = 0;
    const drawBulb = (bx, by) => {
      const col = lightColors[idx % lightColors.length];
      const twinkle = 0.65 + 0.35 * Math.sin(time * 4.5 + idx * 0.9);
      ctx.globalAlpha = twinkle * 0.55;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = twinkle;
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(bx, by, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      idx++;
    };
    for (let x = desk.left + 26; x <= desk.right - 26; x += step) {
      drawBulb(x, desk.top - 5);
      drawBulb(x, desk.bottom + 5);
    }
    for (let y = desk.top + 38; y <= desk.bottom - 38; y += step) {
      drawBulb(desk.left - 5, y);
      drawBulb(desk.right + 5, y);
    }

    ctx.restore();
  }

  function buildWavePath(ctx, desk, pt, time, yShift) {
    const sY = (pt ? pt.surfaceY : desk.top + desk.height * 0.42) + (yShift || 0);
    const PaintTank = PenFight.PaintTank;
    ctx.beginPath();
    ctx.moveTo(desk.left, desk.bottom);
    ctx.lineTo(desk.left, sY);
    const steps = 44;
    for (let i = 0; i <= steps; i++) {
      const x = desk.left + (desk.width * i) / steps;
      const off = PaintTank ? PaintTank.getWaveOffsetAt(x, time) : Math.sin(x * 0.02 + time * 2.5) * 5;
      ctx.lineTo(x, sY + off);
    }
    ctx.lineTo(desk.right, desk.bottom);
    ctx.closePath();
  }

  function drawPaintTankBack(ctx, desk, pt, time) {
    ctx.save();
    // Soft grounded shadow under glass tank on wooden shelf
    ctx.fillStyle = "rgba(15, 23, 42, 0.22)";
    ctx.beginPath();
    ctx.ellipse(desk.cx, desk.bottom + 8, desk.width * 0.49, 14, 0, 0, Math.PI * 2);
    ctx.fill();

    // Clear glass upper air cavity
    R.roundRectPath(ctx, desk.x, desk.y, desk.width, desk.height, 14);
    const airGrad = ctx.createLinearGradient(desk.x, desk.top, desk.x, desk.bottom);
    airGrad.addColorStop(0, "rgba(255, 255, 255, 0.55)");
    airGrad.addColorStop(0.45, "rgba(224, 242, 254, 0.32)");
    airGrad.addColorStop(1, "rgba(186, 230, 253, 0.2)");
    ctx.fillStyle = airGrad;
    ctx.fill();

    // Subtle glass tank measurement ruler marks on right side
    ctx.strokeStyle = "rgba(71, 85, 105, 0.28)";
    ctx.lineWidth = 1.5;
    ctx.font = "800 10px system-ui, sans-serif";
    ctx.fillStyle = "rgba(71, 85, 105, 0.48)";
    ctx.textAlign = "right";
    [0.25, 0.5, 0.75].forEach((frac) => {
      const my = desk.bottom - desk.height * frac;
      ctx.beginPath();
      ctx.moveTo(desk.right - 22, my);
      ctx.lineTo(desk.right - 6, my);
      ctx.stroke();
      ctx.fillText(Math.round(frac * 100) + "%", desk.right - 26, my + 3);
    });

    // Clip liquid layers strictly inside the tank
    ctx.save();
    ctx.beginPath();
    ctx.rect(desk.left, desk.top, desk.width, desk.height);
    ctx.clip();

    // Back liquid body (Act-themed luminous paint depth)
    const liq = (pt && pt.liquid) || {
      backTop: "rgba(186, 230, 253, 0.55)",
      backMid: "rgba(147, 197, 253, 0.42)",
      backBot: "rgba(99, 102, 241, 0.38)"
    };
    const sYBack = pt ? pt.surfaceY : desk.top + desk.height * 0.46;
    R.buildWavePath(ctx, desk, pt, time, 2);
    const liqBack = ctx.createLinearGradient(0, sYBack, 0, desk.bottom);
    liqBack.addColorStop(0, liq.backTop);
    liqBack.addColorStop(0.45, liq.backMid);
    liqBack.addColorStop(1, liq.backBot);
    ctx.fillStyle = liqBack;
    ctx.fill();

    // Bubble Geyser vents along tank floor (Acts II & III)
    if (pt && pt.geysers && pt.geysers.length > 0) {
      for (let gi = 0; gi < pt.geysers.length; gi++) {
        const g = pt.geysers[gi];
        const pulse = 0.5 + 0.5 * Math.sin(g.phase);
        if (g.active) {
          const colGrad = ctx.createLinearGradient(0, desk.bottom, 0, sYBack - 10);
          colGrad.addColorStop(0, "rgba(255, 255, 255, " + (0.28 + pulse * 0.18).toFixed(2) + ")");
          colGrad.addColorStop(1, "rgba(255, 255, 255, 0)");
          ctx.fillStyle = colGrad;
          ctx.fillRect(g.x - g.width * 0.42, sYBack, g.width * 0.84, desk.bottom - sYBack);
        }
        ctx.fillStyle = g.active ? "#38bdf8" : "#64748b";
        R.roundRectPath(ctx, g.x - g.width * 0.46, desk.bottom - 13, g.width * 0.92, 13, 5);
        ctx.fill();
        ctx.strokeStyle = g.active ? "#e0f2fe" : "#334155";
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Swirling marble color blooms created when pens collide & mix!
    if (pt && pt.swirls) {
      for (let i = 0; i < pt.swirls.length; i++) {
        const sw = pt.swirls[i];
        const fade = Math.max(0, 1 - sw.life / sw.maxLife);
        ctx.save();
        ctx.translate(sw.x, sw.y);
        ctx.rotate(sw.angle);
        ctx.globalAlpha = sw.alpha * fade;
        const sg = ctx.createRadialGradient(0, 0, 4, 0, 0, sw.rx);
        sg.addColorStop(0, sw.color);
        sg.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.ellipse(0, 0, sw.rx, sw.ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }

    // Gentle rising ambient bubbles inside the paint tank
    if (pt && pt.bubbles) {
      for (let i = 0; i < pt.bubbles.length; i++) {
        const b = pt.bubbles[i];
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.beginPath();
        ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Floating Paint Capsules (Gold Burst, Aqua Lift, Chroma Bomb)
    if (pt && pt.capsules && pt.capsules.length > 0) {
      for (let ci = 0; ci < pt.capsules.length; ci++) {
        const cap = pt.capsules[ci];
        const pulse = 1 + Math.sin(time * 5 + cap.phase) * 0.08;
        const mainCol = cap.kind === "gold" ? "#f59e0b" : cap.kind === "aqua" ? "#06b6d4" : "#d946ef";
        const glowCol = cap.kind === "gold" ? "rgba(251, 191, 36, 0.45)" : cap.kind === "aqua" ? "rgba(34, 211, 238, 0.45)" : "rgba(232, 121, 249, 0.45)";
        const glyph = cap.kind === "gold" ? "★" : cap.kind === "aqua" ? "▲" : "✦";
        ctx.save();
        ctx.translate(cap.x, cap.y);
        ctx.scale(pulse, pulse);
        ctx.fillStyle = glowCol;
        ctx.beginPath();
        ctx.arc(0, 0, cap.r + 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = mainCol;
        ctx.beginPath();
        ctx.arc(0, 0, cap.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#ffffff";
        ctx.lineWidth = 2.5;
        ctx.stroke();
        ctx.fillStyle = "#ffffff";
        ctx.font = "900 15px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(glyph, 0, 1);
        ctx.restore();
      }
    }

    ctx.restore();
    ctx.restore();
  }

  function drawPaintTankFront(ctx, desk, pt, time, openingShield) {
    const PaintTank = PenFight.PaintTank;
    const sY = pt ? pt.surfaceY : desk.top + desk.height * 0.42;

    ctx.save();
    // Clip translucent front paint glaze inside tank (creates real half-sunk illusion!)
    ctx.save();
    ctx.beginPath();
    ctx.rect(desk.left, desk.top, desk.width, desk.height);
    ctx.clip();

    R.buildWavePath(ctx, desk, pt, time, 0);
    const liq = (pt && pt.liquid) || {
      frontTop: "rgba(224, 242, 254, 0.34)",
      frontMid: "rgba(125, 211, 252, 0.2)",
      frontBot: "rgba(30, 58, 138, 0.22)",
      meniscus: "rgba(56, 189, 248, 0.45)"
    };
    const frontGrad = ctx.createLinearGradient(0, sY, 0, desk.bottom);
    frontGrad.addColorStop(0, liq.frontTop);
    frontGrad.addColorStop(0.28, liq.frontMid);
    frontGrad.addColorStop(1, liq.frontBot);
    ctx.fillStyle = frontGrad;
    ctx.fill();

    // Bright surface meniscus wave stroke
    ctx.beginPath();
    const steps = 44;
    for (let i = 0; i <= steps; i++) {
      const x = desk.left + (desk.width * i) / steps;
      const off = PaintTank ? PaintTank.getWaveOffsetAt(x, time) : Math.sin(x * 0.02 + time * 2.5) * 5;
      if (i === 0) ctx.moveTo(x, sY + off);
      else ctx.lineTo(x, sY + off);
    }
    ctx.strokeStyle = "rgba(255, 255, 255, 0.88)";
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.strokeStyle = liq.meniscus;
    ctx.lineWidth = 9;
    ctx.stroke();

    ctx.restore();

    // Flying paint splash droplets (drawn outside clip so they soar freely!)
    if (pt && pt.drops) {
      for (let i = 0; i < pt.drops.length; i++) {
        const d = pt.drops[i];
        const a = Math.max(0, 1 - d.life / d.maxLife);
        ctx.globalAlpha = a;
        ctx.fillStyle = d.color;
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.65)";
        ctx.beginPath();
        ctx.arc(d.x - d.r * 0.3, d.y - d.r * 0.3, d.r * 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Thick Left, Right, and Bottom GLASS walls (NO top wall — open rim!)
    ctx.strokeStyle = "rgba(255, 255, 255, 0.92)";
    ctx.lineWidth = 8;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(desk.left, desk.top);
    ctx.lineTo(desk.left, desk.bottom);
    ctx.lineTo(desk.right, desk.bottom);
    ctx.lineTo(desk.right, desk.top);
    ctx.stroke();

    ctx.strokeStyle = "rgba(51, 65, 85, 0.38)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(desk.left - 4, desk.top);
    ctx.lineTo(desk.left - 4, desk.bottom + 4);
    ctx.lineTo(desk.right + 4, desk.bottom + 4);
    ctx.lineTo(desk.right + 4, desk.top);
    ctx.stroke();

    // Diagonal glass specular sheen
    ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
    ctx.beginPath();
    ctx.moveTo(desk.left + 26, desk.top + 16);
    ctx.lineTo(desk.left + 64, desk.top + 16);
    ctx.lineTo(desk.left + 16, desk.top + 185);
    ctx.lineTo(desk.left + 10, desk.top + 150);
    ctx.closePath();
    ctx.fill();

    // Top Open Rim Indicator vs. Safe Opening Golden Glass Lid
    ctx.save();
    if (openingShield) {
      ctx.strokeStyle = "rgba(251, 191, 36, 0.9)";
      ctx.lineWidth = 5;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.moveTo(desk.left + 4, desk.top + 2);
      ctx.lineTo(desk.right - 4, desk.top + 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = "900 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#92400e";
      const left = pt ? Math.max(0, 2 - pt.flickCount) : 2;
      ctx.fillText("LID LOCKED — " + (left > 0 ? left + " FLICK" + (left > 1 ? "S" : "") + " TO OPEN" : "OPENING NEXT FLICK"), desk.cx, desk.top - 10);
    } else {
      const pulse = 0.5 + 0.4 * Math.sin(time * 4.5);
      const highTide = pt && pt.tidePct >= 72;
      ctx.strokeStyle = highTide
        ? "rgba(244, 63, 94, " + Math.min(1, pulse + 0.15).toFixed(2) + ")"
        : "rgba(236, 72, 153, " + pulse.toFixed(2) + ")";
      ctx.lineWidth = highTide ? 4.5 : 3;
      ctx.setLineDash([10, 8]);
      ctx.beginPath();
      ctx.moveTo(desk.left + 8, desk.top);
      ctx.lineTo(desk.right - 8, desk.top);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = "900 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = highTide ? "#e11d48" : "#be185d";
      ctx.fillText(highTide ? "▲  HIGH TIDE! LAUNCH OVER RIM TO KO  ▲" : "▲  OPEN TOP — LAUNCH OVER RIM TO KO  ▲", desk.cx, desk.top - 10);
    }
    ctx.restore();

    ctx.restore();
  }

  function drawBlackHoleDesk(ctx, desk, time) {
    const { x, y, width, height, cornerRadius } = desk;
    ctx.save();
    R.roundRectPath(ctx, x - 8, y + 14, width + 16, height + 12, cornerRadius + 6);
    ctx.fillStyle = "rgba(139, 92, 246, 0.2)";
    ctx.fill();
    R.roundRectPath(ctx, x, y + 8, width, height, cornerRadius);
    ctx.fillStyle = "#4c1d95";
    ctx.fill();
    ctx.restore();

    ctx.save();
    R.roundRectPath(ctx, x, y, width, height, cornerRadius);
    const grad = ctx.createLinearGradient(x, y, x + width, y + height);
    grad.addColorStop(0, "#1e1b4b");
    grad.addColorStop(0.5, "#171436");
    grad.addColorStop(1, "#0f0d24");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.clip();

    // Faint orbital rings
    ctx.strokeStyle = "rgba(167, 139, 250, 0.14)";
    ctx.lineWidth = 2;
    [110, 175, 240].forEach((r) => {
      ctx.beginPath();
      ctx.arc(desk.cx, desk.cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });

    ctx.strokeStyle = "rgba(196, 181, 253, 0.45)";
    ctx.lineWidth = 4;
    R.roundRectPath(ctx, x + 2, y + 2, width - 4, height - 4, cornerRadius - 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    R.roundRectPath(ctx, x, y, width, height, cornerRadius);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#8b5cf6";
    ctx.stroke();
    ctx.restore();
  }

  function drawLavaDesk(ctx, desk, lavaWarningPad, time) {
    const { x, y, width, height, cornerRadius } = desk;
    ctx.save();
    R.roundRectPath(ctx, x - 6, y + 14, width + 12, height + 10, cornerRadius + 4);
    ctx.fillStyle = "rgba(249, 115, 22, 0.35)";
    ctx.fill();
    R.roundRectPath(ctx, x, y + 8, width, height, cornerRadius);
    ctx.fillStyle = "#7c2d12";
    ctx.fill();
    ctx.restore();

    ctx.save();
    R.roundRectPath(ctx, x, y, width, height, cornerRadius);
    const basalt = ctx.createLinearGradient(x, y, x + width, y + height);
    basalt.addColorStop(0, "#3f3f46");
    basalt.addColorStop(0.5, "#27272a");
    basalt.addColorStop(1, "#18181b");
    ctx.fillStyle = basalt;
    ctx.fill();
    ctx.clip();

    // Telegraph next crumble zone around the perimeter!
    if (lavaWarningPad > 0) {
      const warnAlpha = 0.25 + Math.sin(time * 7) * 0.14;
      ctx.strokeStyle = "rgba(251, 146, 60, " + warnAlpha.toFixed(2) + ")";
      ctx.lineWidth = lavaWarningPad * 2;
      R.roundRectPath(ctx, x, y, width, height, cornerRadius);
      ctx.stroke();

      ctx.strokeStyle = "rgba(253, 186, 116, 0.75)";
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      R.roundRectPath(
        ctx,
        x + lavaWarningPad,
        y + lavaWarningPad,
        width - lavaWarningPad * 2,
        height - lavaWarningPad * 2,
        Math.max(8, cornerRadius - 4)
      );
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.strokeStyle = "rgba(251, 146, 60, 0.35)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(desk.cx, desk.cy, Math.min(58, width * 0.15), 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    R.roundRectPath(ctx, x, y, width, height, cornerRadius);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#f97316";
    ctx.stroke();
    ctx.restore();
  }

  function drawTitanDesk(ctx, desk, time) {
    const { x, y, width, height, cornerRadius } = desk;
    ctx.save();
    R.roundRectPath(ctx, x - 8, y + 14, width + 16, height + 12, cornerRadius + 6);
    ctx.fillStyle = "rgba(99, 102, 241, 0.22)";
    ctx.fill();
    R.roundRectPath(ctx, x, y + 8, width, height, cornerRadius);
    ctx.fillStyle = "#312e81";
    ctx.fill();
    ctx.restore();

    ctx.save();
    R.roundRectPath(ctx, x, y, width, height, cornerRadius);
    const grad = ctx.createLinearGradient(x, y, x + width, y + height);
    grad.addColorStop(0, "#334155");
    grad.addColorStop(0.5, "#1e293b");
    grad.addColorStop(1, "#0f172a");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.clip();

    // Royal forge arena circle + gold trim
    ctx.strokeStyle = "rgba(251, 191, 36, 0.22)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(desk.cx, desk.cy, 96, 0, Math.PI * 2);
    ctx.stroke();

    const pulse = 0.45 + Math.sin(time * 3) * 0.15;
    ctx.strokeStyle = "rgba(251, 191, 36, " + pulse.toFixed(2) + ")";
    ctx.lineWidth = 4;
    R.roundRectPath(ctx, x + 2, y + 2, width - 4, height - 4, cornerRadius - 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    R.roundRectPath(ctx, x, y, width, height, cornerRadius);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#fbbf24";
    ctx.stroke();
    ctx.restore();
  }

  function drawFrozenDesk(ctx, desk, time) {
    const { x, y, width, height, cornerRadius } = desk;

    // 1. Soft cosmic glow shadow under the ice desk
    ctx.save();
    R.roundRectPath(ctx, x - 8, y + 16, width + 16, height + 14, cornerRadius + 6);
    ctx.fillStyle = "rgba(56, 189, 248, 0.18)";
    ctx.fill();
    R.roundRectPath(ctx, x, y + 9, width, height + 5, cornerRadius + 2);
    ctx.fillStyle = "rgba(7, 14, 34, 0.6)";
    ctx.fill();
    ctx.restore();

    // 2. Thick icy crystal edge rim
    ctx.save();
    R.roundRectPath(ctx, x, y + 8, width, height, cornerRadius);
    ctx.fillStyle = "#0284c7";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#082f49";
    ctx.stroke();
    ctx.restore();

    // 3. Frosted ice surface
    ctx.save();
    R.roundRectPath(ctx, x, y, width, height, cornerRadius);
    const iceGrad = ctx.createLinearGradient(x, y, x + width, y + height);
    iceGrad.addColorStop(0, "#e0f2fe");
    iceGrad.addColorStop(0.5, "#bae6fd");
    iceGrad.addColorStop(1, "#7dd3fc");
    ctx.fillStyle = iceGrad;
    ctx.fill();

    ctx.clip();

    // Geometric crystal facets
    ctx.fillStyle = "rgba(255, 255, 255, 0.24)";
    ctx.beginPath();
    ctx.moveTo(x + 40, y);
    ctx.lineTo(x + 260, y);
    ctx.lineTo(x + 120, y + 210);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(14, 165, 233, 0.12)";
    ctx.beginPath();
    ctx.moveTo(x + width, y + 180);
    ctx.lineTo(x + width - 250, y + height);
    ctx.lineTo(x + width, y + height);
    ctx.closePath();
    ctx.fill();

    // Subtle frost cracks
    ctx.strokeStyle = "rgba(255, 255, 255, 0.45)";
    ctx.lineWidth = 2;
    const cracks = [
      [x + 110, y + 80, x + 155, y + 115, x + 140, y + 150],
      [x + width - 140, y + 95, x + width - 190, y + 140, x + width - 175, y + 180],
      [x + 190, y + height - 70, x + 235, y + height - 105, x + 275, y + height - 90]
    ];
    cracks.forEach((pts) => {
      ctx.beginPath();
      ctx.moveTo(pts[0], pts[1]);
      ctx.lineTo(pts[2], pts[3]);
      ctx.lineTo(pts[4], pts[5]);
      ctx.stroke();
    });

    // Center cryo star emblem
    ctx.strokeStyle = "rgba(2, 132, 199, 0.2)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(x + width * 0.5, y + height * 0.5, 62, 0, Math.PI * 2);
    ctx.stroke();

    // Inner frost sheen
    ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    ctx.lineWidth = 4;
    R.roundRectPath(ctx, x + 2, y + 2, width - 4, height - 4, cornerRadius - 2);
    ctx.stroke();

    ctx.restore();

    // Glowing cyan rim outline
    ctx.save();
    R.roundRectPath(ctx, x, y, width, height, cornerRadius);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#0369a1";
    ctx.stroke();
    ctx.restore();
  }

  function drawHellDesk(ctx, desk, time) {
    const { x, y, width, height, cornerRadius } = desk;

    // 1. Ember outer underglow
    ctx.save();
    R.roundRectPath(ctx, x - 8, y + 14, width + 16, height + 12, cornerRadius + 6);
    ctx.fillStyle = "rgba(234, 88, 12, 0.22)";
    ctx.fill();
    R.roundRectPath(ctx, x, y + 9, width, height + 5, cornerRadius + 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
    ctx.fill();
    ctx.restore();

    // 2. Molten rim
    ctx.save();
    R.roundRectPath(ctx, x, y + 8, width, height, cornerRadius);
    ctx.fillStyle = "#9a3412";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1c1917";
    ctx.stroke();
    ctx.restore();

    // 3. Obsidian arena surface
    ctx.save();
    R.roundRectPath(ctx, x, y, width, height, cornerRadius);
    const hellGrad = ctx.createLinearGradient(x, y, x + width, y + height);
    hellGrad.addColorStop(0, "#332927");
    hellGrad.addColorStop(0.5, "#261f1e");
    hellGrad.addColorStop(1, "#1c1717");
    ctx.fillStyle = hellGrad;
    ctx.fill();
    ctx.clip();

    // Subtle hexagonal/grid arena lines
    ctx.strokeStyle = "rgba(251, 146, 60, 0.08)";
    ctx.lineWidth = 2;
    const step = 64;
    for (let gx = x; gx <= x + width; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + height);
      ctx.stroke();
    }
    for (let gy = y; gy <= y + height; gy += step) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + width, gy);
      ctx.stroke();
    }

    // Center Hell arena circle
    ctx.strokeStyle = "rgba(249, 115, 22, 0.22)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + width * 0.5, y + height * 0.5, 84, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + width * 0.5, y + height * 0.5, 44, 0, Math.PI * 2);
    ctx.stroke();

    // Glowing inner magma trim
    const rimAlpha = 0.45 + Math.sin(time * 3.5) * 0.15;
    ctx.strokeStyle = "rgba(251, 146, 60, " + rimAlpha.toFixed(2) + ")";
    ctx.lineWidth = 4;
    R.roundRectPath(ctx, x + 2, y + 2, width - 4, height - 4, cornerRadius - 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    R.roundRectPath(ctx, x, y, width, height, cornerRadius);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ea580c";
    ctx.stroke();
    ctx.restore();
  }

  function drawSlateDesk(ctx, desk) {
    const { x, y, width, height, cornerRadius } = desk;
    ctx.save();
    R.roundRectPath(ctx, x - 6, y + 16, width + 12, height + 10, cornerRadius + 4);
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.fill();
    R.roundRectPath(ctx, x, y + 8, width, height, cornerRadius);
    ctx.fillStyle = "#8a5a32";
    ctx.fill();
    ctx.restore();

    ctx.save();
    R.roundRectPath(ctx, x, y, width, height, cornerRadius);
    const grad = ctx.createLinearGradient(x, y, x, y + height);
    grad.addColorStop(0, "#2c4c3e");
    grad.addColorStop(1, "#1e382d");
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.clip();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(desk.cx, desk.cy, 62, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    ctx.lineWidth = 4;
    R.roundRectPath(ctx, x + 2, y + 2, width - 4, height - 4, cornerRadius - 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    R.roundRectPath(ctx, x, y, width, height, cornerRadius);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#b57c4a";
    ctx.stroke();
    ctx.restore();
  }

  function drawGraphDesk(ctx, desk) {
    const { x, y, width, height, cornerRadius } = desk;
    ctx.save();
    R.roundRectPath(ctx, x - 6, y + 16, width + 12, height + 10, cornerRadius + 4);
    ctx.fillStyle = "rgba(8, 20, 40, 0.45)";
    ctx.fill();
    R.roundRectPath(ctx, x, y + 8, width, height, cornerRadius);
    ctx.fillStyle = "#cbd5e1";
    ctx.fill();
    ctx.restore();

    ctx.save();
    R.roundRectPath(ctx, x, y, width, height, cornerRadius);
    ctx.fillStyle = "#f8fafc";
    ctx.fill();
    ctx.clip();

    const step = 40;
    ctx.strokeStyle = "rgba(59, 130, 246, 0.14)";
    ctx.lineWidth = 1.5;
    for (let gx = x; gx <= x + width; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + height);
      ctx.stroke();
    }
    for (let gy = y; gy <= y + height; gy += step) {
      ctx.beginPath();
      ctx.moveTo(x, gy);
      ctx.lineTo(x + width, gy);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(59, 130, 246, 0.25)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(desk.cx, desk.cy, 62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    R.roundRectPath(ctx, x, y, width, height, cornerRadius);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#334155";
    ctx.stroke();
    ctx.restore();
  }

  function drawFootballDesk(ctx, desk) {
    const cfg = (PenFight.Physics && PenFight.Physics.FOOTBALL) || { goalHalf: 100, goalDepth: 44 };
    const mouth = cfg.goalHalf;
    const depth = cfg.goalDepth;
    const r = desk.cornerRadius || 20;

    ctx.save();

    // 1. Soft floor shadow under the pitch table
    R.roundRectPath(ctx, desk.left - 12, desk.top + 12, desk.width + 24, desk.height + 8, r + 10);
    ctx.fillStyle = "rgba(0, 0, 0, 0.36)";
    ctx.fill();

    // 2. Goal pockets behind the touchlines (Blue left, Red right)
    const goals = [
      { x: desk.left - depth, teamBg: "rgba(37, 99, 235, 0.24)", netBg: "rgba(15, 23, 42, 0.55)", border: "#93c5fd", side: -1 },
      { x: desk.right, teamBg: "rgba(220, 38, 38, 0.24)", netBg: "rgba(15, 23, 42, 0.55)", border: "#fca5a5", side: 1 }
    ];
    for (const g of goals) {
      ctx.fillStyle = g.netBg;
      ctx.fillRect(g.x, desk.cy - mouth, depth, mouth * 2);
      ctx.fillStyle = g.teamBg;
      ctx.fillRect(g.x, desk.cy - mouth, depth, mouth * 2);

      // Crosshatch netting
      ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let y = desk.cy - mouth + 12; y < desk.cy + mouth; y += 14) {
        ctx.moveTo(g.x, y);
        ctx.lineTo(g.x + depth, y);
      }
      for (let x = g.x + 11; x < g.x + depth; x += 11) {
        ctx.moveTo(x, desk.cy - mouth);
        ctx.lineTo(x, desk.cy + mouth);
      }
      ctx.stroke();

      // Goal frame border
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 5;
      ctx.beginPath();
      if (g.side < 0) {
        ctx.moveTo(desk.left, desk.cy - mouth);
        ctx.lineTo(g.x, desk.cy - mouth);
        ctx.lineTo(g.x, desk.cy + mouth);
        ctx.lineTo(desk.left, desk.cy + mouth);
      } else {
        ctx.moveTo(desk.right, desk.cy - mouth);
        ctx.lineTo(g.x + depth, desk.cy - mouth);
        ctx.lineTo(g.x + depth, desk.cy + mouth);
        ctx.lineTo(desk.right, desk.cy + mouth);
      }
      ctx.stroke();
    }

    // 3. Outer stadium rim border
    R.roundRectPath(ctx, desk.left - 10, desk.top - 10, desk.width + 20, desk.height + 20, r + 6);
    ctx.fillStyle = "#163d25";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#2b6b42";
    ctx.stroke();

    // 4. Clipped mowed turf stripes
    ctx.save();
    R.roundRectPath(ctx, desk.left, desk.top, desk.width, desk.height, r * 0.55);
    ctx.clip();
    const stripeCount = 10;
    const stripeW = desk.width / stripeCount;
    for (let i = 0; i < stripeCount; i++) {
      ctx.fillStyle = i % 2 === 0 ? "#2f8543" : "#37964d";
      ctx.fillRect(desk.left + i * stripeW, desk.top, stripeW + 1, desk.height);
    }

    // Subtle team end-zone tints inside pitch
    const leftTint = ctx.createLinearGradient(desk.left, 0, desk.left + 90, 0);
    leftTint.addColorStop(0, "rgba(59, 130, 246, 0.16)");
    leftTint.addColorStop(1, "rgba(59, 130, 246, 0)");
    ctx.fillStyle = leftTint;
    ctx.fillRect(desk.left, desk.cy - mouth - 20, 90, mouth * 2 + 40);

    const rightTint = ctx.createLinearGradient(desk.right, 0, desk.right - 90, 0);
    rightTint.addColorStop(0, "rgba(239, 68, 68, 0.16)");
    rightTint.addColorStop(1, "rgba(239, 68, 68, 0)");
    ctx.fillStyle = rightTint;
    ctx.fillRect(desk.right - 90, desk.cy - mouth - 20, 90, mouth * 2 + 40);

    // 5. Crisp chalk pitch markings
    ctx.strokeStyle = "rgba(255, 255, 255, 0.82)";
    ctx.lineWidth = 3.5;

    // Halfway line & center circle
    ctx.beginPath();
    ctx.moveTo(desk.cx, desk.top);
    ctx.lineTo(desk.cx, desk.bottom);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(desk.cx, desk.cy, 72, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = "#f8fafc";
    ctx.beginPath();
    ctx.arc(desk.cx, desk.cy, 5.5, 0, Math.PI * 2);
    ctx.fill();

    // Penalty boxes & goal areas
    const penBoxW = 112;
    const penBoxH = 264;
    const goalBoxW = 48;
    const goalBoxH = mouth * 2 - 20;
    ctx.strokeRect(desk.left, desk.cy - penBoxH * 0.5, penBoxW, penBoxH);
    ctx.strokeRect(desk.right - penBoxW, desk.cy - penBoxH * 0.5, penBoxW, penBoxH);
    ctx.strokeRect(desk.left, desk.cy - goalBoxH * 0.5, goalBoxW, goalBoxH);
    ctx.strokeRect(desk.right - goalBoxW, desk.cy - goalBoxH * 0.5, goalBoxW, goalBoxH);

    // Penalty spots
    ctx.beginPath();
    ctx.arc(desk.left + 80, desk.cy, 3.5, 0, Math.PI * 2);
    ctx.arc(desk.right - 80, desk.cy, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Corner arcs
    const cr = 18;
    ctx.beginPath();
    ctx.arc(desk.left, desk.top, cr, 0, Math.PI * 0.5);
    ctx.moveTo(desk.right, desk.top + cr);
    ctx.arc(desk.right, desk.top, cr, Math.PI * 0.5, Math.PI);
    ctx.moveTo(desk.right - cr, desk.bottom);
    ctx.arc(desk.right, desk.bottom, cr, Math.PI, Math.PI * 1.5);
    ctx.moveTo(desk.left, desk.bottom - cr);
    ctx.arc(desk.left, desk.bottom, cr, Math.PI * 1.5, Math.PI * 2);
    ctx.stroke();

    ctx.restore();

    // 6. Outer white touchline (with openings at the goal mouths)
    ctx.strokeStyle = "#f8fafc";
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    // Top & bottom walls
    ctx.moveTo(desk.left, desk.top);
    ctx.lineTo(desk.right, desk.top);
    ctx.moveTo(desk.left, desk.bottom);
    ctx.lineTo(desk.right, desk.bottom);
    // Left wall outside goal mouth
    ctx.moveTo(desk.left, desk.top);
    ctx.lineTo(desk.left, desk.cy - mouth);
    ctx.moveTo(desk.left, desk.cy + mouth);
    ctx.lineTo(desk.left, desk.bottom);
    // Right wall outside goal mouth
    ctx.moveTo(desk.right, desk.top);
    ctx.lineTo(desk.right, desk.cy - mouth);
    ctx.moveTo(desk.right, desk.cy + mouth);
    ctx.lineTo(desk.right, desk.bottom);
    ctx.stroke();

    // Subtle dashed goal lines across the mouths
    ctx.save();
    ctx.setLineDash([7, 7]);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
    ctx.beginPath();
    ctx.moveTo(desk.left, desk.cy - mouth);
    ctx.lineTo(desk.left, desk.cy + mouth);
    ctx.moveTo(desk.right, desk.cy - mouth);
    ctx.lineTo(desk.right, desk.cy + mouth);
    ctx.stroke();
    ctx.restore();

    // 7. Round white goal posts matching physics corners
    const posts = [
      { x: desk.left, y: desk.cy - mouth },
      { x: desk.left, y: desk.cy + mouth },
      { x: desk.right, y: desk.cy - mouth },
      { x: desk.right, y: desk.cy + mouth }
    ];
    for (const p of posts) {
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawWoodenDesk(ctx, desk) {
    const { x, y, width, height, cornerRadius } = desk;

    // 1. Soft floor drop shadow under desk
    ctx.save();
    R.roundRectPath(ctx, x - 6, y + 18, width + 12, height + 10, cornerRadius + 4);
    ctx.fillStyle = "rgba(14, 9, 6, 0.45)";
    ctx.fill();
    R.roundRectPath(ctx, x, y + 10, width, height + 6, cornerRadius + 2);
    ctx.fillStyle = "rgba(18, 11, 7, 0.35)";
    ctx.fill();
    ctx.restore();

    // 2. Thick warm oak desk rim/thickness
    ctx.save();
    R.roundRectPath(ctx, x, y + 8, width, height, cornerRadius);
    ctx.fillStyle = "#8a562b";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#3a2414";
    ctx.stroke();
    ctx.restore();

    // 3. Main honey-oak tabletop surface
    ctx.save();
    R.roundRectPath(ctx, x, y, width, height, cornerRadius);
    const woodGrad = ctx.createLinearGradient(x, y, x, y + height);
    woodGrad.addColorStop(0, "#e3ad70");
    woodGrad.addColorStop(0.5, "#d89c5b");
    woodGrad.addColorStop(1, "#cb8b49");
    ctx.fillStyle = woodGrad;
    ctx.fill();

    // Clip wood plank details inside tabletop
    ctx.clip();

    // Subtle horizontal oak plank lines
    const plankCount = 5;
    const plankH = height / plankCount;
    ctx.strokeStyle = "rgba(122, 71, 30, 0.16)";
    ctx.lineWidth = 2;
    for (let i = 1; i < plankCount; i++) {
      const py = y + i * plankH;
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x + width, py);
      ctx.stroke();
    }

    // Cozy subtle wood-grain ribbons
    ctx.strokeStyle = "rgba(255, 236, 204, 0.14)";
    ctx.lineWidth = 3;
    const grainOffsets = [48, 138, 235, 342, 436];
    grainOffsets.forEach((gy, idx) => {
      ctx.beginPath();
      const baseY = y + gy;
      ctx.moveTo(x + 20, baseY);
      ctx.bezierCurveTo(
        x + width * 0.32,
        baseY + (idx % 2 === 0 ? -10 : 10),
        x + width * 0.68,
        baseY + (idx % 2 === 0 ? 10 : -10),
        x + width - 20,
        baseY
      );
      ctx.stroke();
    });

    // Subtle center desk emblem / warm ring
    ctx.strokeStyle = "rgba(122, 71, 30, 0.11)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + width * 0.5, y + height * 0.5, 62, 0, Math.PI * 2);
    ctx.stroke();

    // Top inner highlight bevel
    ctx.strokeStyle = "rgba(255, 243, 218, 0.42)";
    ctx.lineWidth = 4;
    R.roundRectPath(ctx, x + 2, y + 2, width - 4, height - 4, cornerRadius - 2);
    ctx.stroke();

    ctx.restore();

    // Crisp outer tabletop outline
    ctx.save();
    R.roundRectPath(ctx, x, y, width, height, cornerRadius);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#4a2d18";
    ctx.stroke();
    ctx.restore();
  }

  function drawPiratesDeck(ctx, desk, pr, time) {
    const Pirates = PenFight.Pirates;
    const pts = Pirates ? Pirates.getHullPoints(desk, 28) : [];
    if (pts.length < 4) return;
    const tilt = pr ? pr.tiltAngle || 0 : 0;

    ctx.save();
    ctx.translate(desk.cx, desk.cy);
    ctx.rotate(tilt);
    ctx.translate(-desk.cx, -desk.cy);

    ctx.save();
    ctx.translate(0, 12);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.fillStyle = "rgba(2, 6, 23, 0.45)";
    ctx.fill();
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    const wood = ctx.createLinearGradient(0, desk.top, 0, desk.bottom);
    wood.addColorStop(0, "#7c4a21");
    wood.addColorStop(0.5, "#b0743f");
    wood.addColorStop(1, "#6b3e1b");
    ctx.fillStyle = wood;
    ctx.fill();

    ctx.save();
    ctx.clip();
    ctx.strokeStyle = "rgba(43, 24, 10, 0.38)";
    ctx.lineWidth = 2;
    for (let y = desk.top; y <= desk.bottom; y += 26) {
      ctx.beginPath();
      ctx.moveTo(desk.left, y);
      ctx.lineTo(desk.right, y);
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(254, 243, 199, 0.25)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(desk.cx, desk.cy, 44, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    ctx.strokeStyle = "#fde68a";
    ctx.lineWidth = 5;
    ctx.stroke();

    if (pr && pr.anchor) {
      const a = pr.anchor;
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 4;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      ctx.moveTo(desk.left + 32, desk.cy);
      ctx.lineTo(a.x, a.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = a.latchedPenId >= 0 ? "#fde047" : "#334155";
      ctx.strokeStyle = "#f8fafc";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = "#f8fafc";
      ctx.font = "900 18px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("⚓", a.x, a.y + 1);
    }

    if (pr && pr.doubloons) {
      for (let i = 0; i < pr.doubloons.length; i++) {
        const d = pr.doubloons[i];
        const p = 1 + Math.sin(time * 6 + d.phase) * 0.1;
        ctx.save();
        ctx.translate(d.x, d.y);
        ctx.scale(p, p);
        ctx.fillStyle = d.kind === "dash" ? "#fbbf24" : "#38bdf8";
        ctx.strokeStyle = "#fef08a";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(0, 0, d.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#0f172a";
        ctx.font = "900 13px system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(d.kind === "dash" ? "★" : "↺", 0, 1);
        ctx.restore();
      }
    }

    if (pr && pr.cannonTelegraph) {
      const ct = pr.cannonTelegraph;
      const sx = ct.fromRight ? desk.right - 22 : desk.left + 22;
      ctx.strokeStyle = "rgba(248, 113, 113, 0.72)";
      ctx.lineWidth = 3;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.moveTo(desk.left, ct.y);
      ctx.lineTo(desk.right, ct.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#ef4444";
      ctx.beginPath();
      ctx.arc(sx, ct.y, 13, 0, Math.PI * 2);
      ctx.fill();
    }
    if (pr && pr.cannonballs) {
      for (let i = 0; i < pr.cannonballs.length; i++) {
        const cb = pr.cannonballs[i];
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#fb923c";
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cb.x, cb.y, cb.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    if (pr && pr.kraken && pr.kraken.active && pr.kraken.reach > 12) {
      const k = pr.kraken;
      const baseY = k.side < 0 ? desk.top + 10 : desk.bottom - 10;
      const tipY = baseY - k.side * k.reach;
      ctx.strokeStyle = "#6d28d9";
      ctx.lineWidth = 26;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(k.x, baseY);
      ctx.quadraticCurveTo(k.x + Math.sin(time * 4) * 32, (baseY + tipY) * 0.5, k.x, tipY);
      ctx.stroke();
      ctx.strokeStyle = "#c084fc";
      ctx.lineWidth = 8;
      ctx.stroke();
    }

    ctx.restore();

    if (pr && pr.rainOn && pr.rain) {
      ctx.save();
      ctx.strokeStyle = "rgba(186, 230, 253, 0.35)";
      ctx.lineWidth = 1.6;
      for (let i = 0; i < pr.rain.length; i++) {
        const r = pr.rain[i];
        ctx.beginPath();
        ctx.moveTo(r.x, r.y);
        ctx.lineTo(r.x - r.len * 0.28, r.y + r.len);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  R.drawRooftopDesk = drawRooftopDesk;
  R.buildWavePath = buildWavePath;
  R.drawPaintTankBack = drawPaintTankBack;
  R.drawPaintTankFront = drawPaintTankFront;
  R.drawBlackHoleDesk = drawBlackHoleDesk;
  R.drawLavaDesk = drawLavaDesk;
  R.drawTitanDesk = drawTitanDesk;
  R.drawFrozenDesk = drawFrozenDesk;
  R.drawHellDesk = drawHellDesk;
  R.drawSlateDesk = drawSlateDesk;
  R.drawGraphDesk = drawGraphDesk;
  R.drawFootballDesk = drawFootballDesk;
  R.drawWoodenDesk = drawWoodenDesk;
  R.drawPiratesDeck = drawPiratesDeck;
})(window);
