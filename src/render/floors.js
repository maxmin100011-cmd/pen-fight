/**
 * src/render/floors.js
 * Background floor, sky, gallery studio, and ocean rendering functions.
 * Depends on: src/render/palettes.js
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const R = (PenFight._Render = PenFight._Render || {});

  function drawSpaceFloor(ctx, width, height, time) {
    const bgGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      90,
      width * 0.5,
      height * 0.5,
      790
    );
    bgGrad.addColorStop(0, "#172554");
    bgGrad.addColorStop(0.55, "#0f172a");
    bgGrad.addColorStop(1, "#050816");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Soft nebula clouds
    ctx.save();
    const neb1 = ctx.createRadialGradient(260, 180, 10, 260, 180, 290);
    neb1.addColorStop(0, "rgba(56, 189, 248, 0.14)");
    neb1.addColorStop(1, "rgba(56, 189, 248, 0)");
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, width, height);

    const neb2 = ctx.createRadialGradient(1020, 560, 10, 1020, 560, 320);
    neb2.addColorStop(0, "rgba(168, 85, 247, 0.15)");
    neb2.addColorStop(1, "rgba(168, 85, 247, 0)");
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, width, height);

    // Twinkling stars
    for (let i = 0; i < R.STARFIELD.length; i++) {
      const s = R.STARFIELD[i];
      const alpha = 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(time * 2.1 + s.phase));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHellFloor(ctx, width, height, time) {
    const bgGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      100,
      width * 0.5,
      height * 0.5,
      800
    );
    bgGrad.addColorStop(0, "#3b1111");
    bgGrad.addColorStop(0.55, "#1b0b0c");
    bgGrad.addColorStop(1, "#090405");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Floating ember sparks in the abyss
    ctx.save();
    for (let i = 0; i < 48; i++) {
      const ex = (i * 173 + 61) % width;
      const ey = ((i * 251 + 97) - time * (18 + (i % 4) * 7)) % height;
      const drawY = ey < 0 ? ey + height : ey;
      const alpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(time * 3 + i));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = i % 2 === 0 ? "#fb923c" : "#f87171";
      ctx.beginPath();
      ctx.arc(ex, drawY, 1.4 + (i % 3) * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBlackHoleFloor(ctx, width, height, time) {
    R.drawSpaceFloor(ctx, width, height, time);
    const voidGlow = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      60,
      width * 0.5,
      height * 0.5,
      540
    );
    voidGlow.addColorStop(0, "rgba(139, 92, 246, 0.28)");
    voidGlow.addColorStop(1, "rgba(139, 92, 246, 0)");
    ctx.fillStyle = voidGlow;
    ctx.fillRect(0, 0, width, height);
  }

  function drawLavaFloor(ctx, width, height, time) {
    const bgGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      120,
      width * 0.5,
      height * 0.5,
      780
    );
    bgGrad.addColorStop(0, "#7c2d12");
    bgGrad.addColorStop(0.55, "#450a0a");
    bgGrad.addColorStop(1, "#1c0505");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Glowing molten magma veins in the pit beneath the shrinking desk
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const bx = ((i * 199 + 80) % (width - 80)) + 40;
      const by = ((i * 137 + 60) % (height - 80)) + 40;
      const r = 18 + Math.sin(time * 2.4 + i) * 7;
      const g = ctx.createRadialGradient(bx, by, 2, bx, by, r * 2.2);
      g.addColorStop(0, "rgba(251, 146, 60, 0.42)");
      g.addColorStop(1, "rgba(251, 146, 60, 0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, r * 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTitanFloor(ctx, width, height, time) {
    const bgGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.5,
      100,
      width * 0.5,
      height * 0.5,
      780
    );
    bgGrad.addColorStop(0, "#312e81");
    bgGrad.addColorStop(0.55, "#1e1b4b");
    bgGrad.addColorStop(1, "#090818");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    ctx.save();
    for (let i = 0; i < 40; i++) {
      const x = (i * 173 + 39) % width;
      const y = (i * 227 + 83) % height;
      ctx.globalAlpha = 0.25 + 0.4 * Math.abs(Math.sin(time * 2 + i));
      ctx.fillStyle = i % 3 === 0 ? "#fde68a" : "#a5b4fc";
      ctx.beginPath();
      ctx.arc(x, y, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawHeistFloor(ctx, width, height) {
    const grad = ctx.createRadialGradient(width * 0.5, height * 0.55, 120, width * 0.5, height * 0.5, width * 0.72);
    grad.addColorStop(0, "#2f3d33");
    grad.addColorStop(1, "#18201b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  function drawRooftopFloor(ctx, width, height, time, rooftop) {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, "#0b132b");
    grad.addColorStop(0.45, "#152547");
    grad.addColorStop(0.82, "#1c3358");
    grad.addColorStop(1, "#0f1c33");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Aurora Borealis ribbons (Act III & Midnight Chime)
    if (rooftop && rooftop.aurora) {
      const boost = rooftop.auroraBoost || 0.7;
      ctx.save();
      for (let b = 0; b < 3; b++) {
        ctx.beginPath();
        const baseY = 66 + b * 36;
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= width; x += 64) {
          const wave = Math.sin(x * 0.006 + time * (0.9 + b * 0.25) + b * 1.4) * 24;
          ctx.lineTo(x, baseY + wave);
        }
        ctx.lineTo(width, baseY + 120);
        ctx.lineTo(0, baseY + 120);
        ctx.closePath();
        const aGrad = ctx.createLinearGradient(0, baseY - 24, 0, baseY + 110);
        const col = b % 2 === 0 ? "52, 211, 153" : "167, 139, 250";
        aGrad.addColorStop(0, "rgba(" + col + ", 0)");
        aGrad.addColorStop(0.45, "rgba(" + col + ", " + (0.14 * boost).toFixed(3) + ")");
        aGrad.addColorStop(1, "rgba(" + col + ", 0)");
        ctx.fillStyle = aGrad;
        ctx.fill();
      }
      ctx.restore();
    }

    // Twinkling stars
    ctx.save();
    for (let i = 0; i < R.STARFIELD.length; i++) {
      const s = R.STARFIELD[i];
      if (s.y > 460) continue;
      const alpha = 0.28 + 0.62 * (0.5 + 0.5 * Math.sin(time * 2.2 + s.phase));
      ctx.globalAlpha = alpha;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Glowing Full Moon
    ctx.save();
    const moonX = 1135;
    const moonY = 98;
    const mGlow = ctx.createRadialGradient(moonX, moonY, 16, moonX, moonY, 128);
    mGlow.addColorStop(0, "rgba(254, 249, 195, 0.45)");
    mGlow.addColorStop(1, "rgba(254, 249, 195, 0)");
    ctx.fillStyle = mGlow;
    ctx.beginPath();
    ctx.arc(moonX, moonY, 128, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#fef9c3";
    ctx.beginPath();
    ctx.arc(moonX, moonY, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Distant snowy hills & lit village silhouettes far below the rooftop
    ctx.save();
    ctx.fillStyle = "#0b172a";
    ctx.beginPath();
    ctx.moveTo(0, height);
    ctx.lineTo(0, height - 88);
    ctx.quadraticCurveTo(320, height - 135, 640, height - 92);
    ctx.quadraticCurveTo(960, height - 140, width, height - 84);
    ctx.lineTo(width, height);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < R.VILLAGE_HOUSES.length; i++) {
      const h = R.VILLAGE_HOUSES[i];
      const base = height - h.h;
      ctx.fillStyle = "#07101f";
      ctx.fillRect(h.x, base, h.w, h.h);
      ctx.beginPath();
      ctx.moveTo(h.x - 6, base);
      ctx.lineTo(h.x + h.w * 0.5, base - h.roof);
      ctx.lineTo(h.x + h.w + 6, base);
      ctx.closePath();
      ctx.fill();
      // Snowy roof cap
      ctx.strokeStyle = "rgba(226, 232, 240, 0.45)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(h.x - 4, base);
      ctx.lineTo(h.x + h.w * 0.5, base - h.roof + 1);
      ctx.lineTo(h.x + h.w + 4, base);
      ctx.stroke();
      // Warm glowing windows
      ctx.fillStyle = "rgba(253, 224, 71, 0.72)";
      ctx.fillRect(h.x + 12, base + 12, 9, 11);
      ctx.fillRect(h.x + h.w - 22, base + 12, 9, 11);
    }
    ctx.restore();

    // Parallax falling snowflakes angled by wind
    const wind = (rooftop && rooftop.wind) || { ax: 24, ay: 10 };
    const driftX = wind.ax * 0.65;
    ctx.save();
    ctx.fillStyle = "rgba(241, 245, 249, 0.72)";
    for (let i = 0; i < R.SNOW_FLAKES.length; i++) {
      const f = R.SNOW_FLAKES[i];
      const sx = ((f.x + driftX * time * (0.4 + (i % 3) * 0.25)) % width + width) % width;
      const sy = ((f.y + (f.speed + Math.max(0, wind.ay * 0.25)) * time) % height + height) % height;
      ctx.beginPath();
      ctx.arc(sx, sy, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawPaintTankFloor(ctx, width, height, time) {
    // Sunlit minimalist art-gallery studio backdrop
    const bg = ctx.createRadialGradient(width * 0.5, 110, 40, width * 0.5, height * 0.5, 860);
    bg.addColorStop(0, "#fdfbf7");
    bg.addColorStop(0.55, "#e6eef5");
    bg.addColorStop(1, "#c7d6e6");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle floating studio light bokeh
    ctx.save();
    for (let i = 0; i < 6; i++) {
      const bx = 180 + i * 185 + Math.sin(time * 0.4 + i) * 18;
      const by = 115 + (i % 2) * 75 + Math.cos(time * 0.35 + i * 1.3) * 14;
      const g = ctx.createRadialGradient(bx, by, 4, bx, by, 72);
      g.addColorStop(0, i % 2 === 0 ? "rgba(56, 189, 248, 0.14)" : "rgba(244, 114, 182, 0.12)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(bx, by, 72, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Warm gallery wooden shelf supporting the tank
    const shelfY = 630;
    const shelfGrad = ctx.createLinearGradient(0, shelfY, 0, height);
    shelfGrad.addColorStop(0, "#8d6342");
    shelfGrad.addColorStop(0.18, "#6f4b2f");
    shelfGrad.addColorStop(1, "#4a301d");
    ctx.fillStyle = shelfGrad;
    ctx.fillRect(0, shelfY, width, height - shelfY);
    ctx.fillStyle = "rgba(255, 244, 224, 0.22)";
    ctx.fillRect(0, shelfY, width, 4);
  }

  function drawPiratesOcean(ctx, width, height, pt, time) {
    ctx.save();
    const storm = pt && pt.weatherId === "maelstrom";
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, storm ? "#020617" : "#0c4a6e");
    bg.addColorStop(0.5, storm ? "#0f172a" : "#0369a1");
    bg.addColorStop(1, storm ? "#020617" : "#082f49");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    ctx.strokeStyle = storm ? "rgba(148, 163, 184, 0.25)" : "rgba(186, 230, 253, 0.28)";
    ctx.lineWidth = 3;
    for (let row = 0; row < 10; row++) {
      const y = 38 + row * 72;
      ctx.beginPath();
      for (let x = 0; x <= width; x += 28) {
        const wy = y + Math.sin(x * 0.015 + time * (storm ? 3.2 : 1.8) + row) * 7;
        if (x === 0) ctx.moveTo(x, wy);
        else ctx.lineTo(x, wy);
      }
      ctx.stroke();
    }

    if (pt && typeof pt.waveCrestX === "number") {
      const g = ctx.createLinearGradient(pt.waveCrestX - 40, 0, pt.waveCrestX + 40, 0);
      g.addColorStop(0, "rgba(255,255,255,0)");
      g.addColorStop(0.5, "rgba(224,242,254,0.38)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(pt.waveCrestX - 40, 0, 80, height);
    }

    if (pt && pt.lightningAlpha > 0.02) {
      ctx.fillStyle = "rgba(248, 250, 252, " + (pt.lightningAlpha * 0.35).toFixed(2) + ")";
      ctx.fillRect(0, 0, width, height);
    }
    ctx.restore();
  }

  function drawFloor(ctx, width, height, theme, time, rooftop) {
    if (theme === "painttank") {
      R.drawPaintTankFloor(ctx, width, height, time);
      return;
    }
    if (theme === "rooftop") {
      R.drawRooftopFloor(ctx, width, height, time, rooftop);
      return;
    }
    if (theme === "heist") {
      R.drawHeistFloor(ctx, width, height);
      return;
    }
    if (theme === "football") {
      const grad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.5,
        140,
        width * 0.5,
        height * 0.5,
        width * 0.68
      );
      grad.addColorStop(0, "#1f5f35");
      grad.addColorStop(1, "#0f2e1b");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);
      return;
    }
    if (theme === "frozen") {
      R.drawSpaceFloor(ctx, width, height, time);
      return;
    }
    if (theme === "hell") {
      R.drawHellFloor(ctx, width, height, time);
      return;
    }
    if (theme === "blackhole") {
      R.drawBlackHoleFloor(ctx, width, height, time);
      return;
    }
    if (theme === "lava") {
      R.drawLavaFloor(ctx, width, height, time);
      return;
    }
    if (theme === "titan") {
      R.drawTitanFloor(ctx, width, height, time);
      return;
    }
    if (theme === "slate") {
      ctx.fillStyle = "#172026";
      ctx.fillRect(0, 0, width, height);
      return;
    }
    if (theme === "graph") {
      ctx.fillStyle = "#1e3a5f";
      ctx.fillRect(0, 0, width, height);
      return;
    }

    const bgGrad = ctx.createRadialGradient(
      width * 0.5,
      height * 0.52,
      120,
      width * 0.5,
      height * 0.52,
      780
    );
    bgGrad.addColorStop(0, "#4a3b30");
    bgGrad.addColorStop(1, "#261d17");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Subtle warm floor tile grid
    ctx.save();
    ctx.strokeStyle = "rgba(255, 232, 200, 0.035)";
    ctx.lineWidth = 2;
    const step = 80;
    for (let x = 0; x <= width; x += step) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y <= height; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    ctx.restore();
  }

  R.drawSpaceFloor = drawSpaceFloor;
  R.drawHellFloor = drawHellFloor;
  R.drawBlackHoleFloor = drawBlackHoleFloor;
  R.drawLavaFloor = drawLavaFloor;
  R.drawTitanFloor = drawTitanFloor;
  R.drawHeistFloor = drawHeistFloor;
  R.drawRooftopFloor = drawRooftopFloor;
  R.drawPaintTankFloor = drawPaintTankFloor;
  R.drawPiratesOcean = drawPiratesOcean;
  R.drawFloor = drawFloor;
})(window);
