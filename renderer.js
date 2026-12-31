/**
 * renderer.js
 * Cozy flat-vector 2D Canvas renderer:
 * - Warm study floor & honey-oak wooden desk with soft shadows
 * - Classic ballpoint pen vector art (P1 Cobalt Blue vs P2 Coral Red)
 * - Active turn ring, curved spin indicator, dotted aim preview & slingshot band
 * - Screen shake + slow-motion subtle camera zoom
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});

  const PEN_PALETTES = {
    p1: {
      body: "#3b82f6",
      bodyShade: "#2563eb",
      highlight: "#93c5fd",
      grip: "#1e3a8a",
      clip: "#dbeafe",
      ring: "rgba(59, 130, 246, 0.45)"
    },
    p2: {
      body: "#ef4444",
      bodyShade: "#dc2626",
      highlight: "#fca5a5",
      grip: "#7f1d1d",
      clip: "#fee2e2",
      ring: "rgba(239, 68, 68, 0.45)"
    }
  };

  // 5 fiery palettes for Hell Mode CPUs
  const HELL_CPU_PALETTES = [
    PEN_PALETTES.p2,
    {
      body: "#f97316",
      bodyShade: "#ea580c",
      highlight: "#fdba74",
      grip: "#7c2d12",
      clip: "#ffedd5",
      ring: "rgba(249, 115, 22, 0.45)"
    },
    {
      body: "#eab308",
      bodyShade: "#ca8a04",
      highlight: "#fef08a",
      grip: "#713f12",
      clip: "#fef9c3",
      ring: "rgba(234, 179, 8, 0.45)"
    },
    {
      body: "#ec4899",
      bodyShade: "#db2777",
      highlight: "#f9a8d4",
      grip: "#831843",
      clip: "#fce7f3",
      ring: "rgba(236, 72, 153, 0.45)"
    },
    {
      body: "#a855f7",
      bodyShade: "#9333ea",
      highlight: "#d8b4fe",
      grip: "#581c87",
      clip: "#f3e8ff",
      ring: "rgba(168, 85, 247, 0.45)"
    }
  ];

  const TITAN_PALETTE = {
    body: "#475569",
    bodyShade: "#1e293b",
    highlight: "#fde68a",
    grip: "#b45309",
    clip: "#fbbf24",
    ring: "rgba(251, 191, 36, 0.55)"
  };

  const ROOFTOP_PALETTES = {
    snowman: {
      body: "#e2e8f0",
      bodyShade: "#94a3b8",
      highlight: "#ffffff",
      grip: "#ea580c",
      clip: "#38bdf8",
      ring: "rgba(186, 230, 253, 0.6)"
    },
    reindeer: {
      body: "#b45309",
      bodyShade: "#78350f",
      highlight: "#fde68a",
      grip: "#dc2626",
      clip: "#f59e0b",
      ring: "rgba(251, 191, 36, 0.55)"
    },
    krampus: {
      body: "#7f1d1d",
      bodyShade: "#450a0a",
      highlight: "#fca5a5",
      grip: "#1f2937",
      clip: "#fbbf24",
      ring: "rgba(239, 68, 68, 0.65)"
    }
  };

  const COOP_PALETTES = [
    PEN_PALETTES.p1,
    {
      body: "#10b981",
      bodyShade: "#059669",
      highlight: "#6ee7b7",
      grip: "#064e3b",
      clip: "#d1fae5",
      ring: "rgba(16, 185, 129, 0.45)"
    },
    {
      body: "#8b5cf6",
      bodyShade: "#7c3aed",
      highlight: "#ddd6fe",
      grip: "#4c1d95",
      clip: "#ede9fe",
      ring: "rgba(139, 92, 246, 0.45)"
    }
  ];

  // 5 distinct cozy flat-vector colors for Classic 1-5 player Practice FFA
  const PRACTICE_PALETTES = [
    PEN_PALETTES.p1,
    PEN_PALETTES.p2,
    COOP_PALETTES[1],
    {
      body: "#f59e0b",
      bodyShade: "#d97706",
      highlight: "#fde68a",
      grip: "#78350f",
      clip: "#fef3c7",
      ring: "rgba(245, 158, 11, 0.45)"
    },
    COOP_PALETTES[2]
  ];

  function roundRectPath(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  // Pre-seeded starfield so interstellar stars twinkle steadily without jitter
  const STARFIELD = Array.from({ length: 88 }, (_, i) => ({
    x: ((i * 197 + 43) % 1280),
    y: ((i * 313 + 71) % 720),
    r: 0.9 + (i % 4) * 0.55,
    phase: i * 0.73,
    tint: i % 5 === 0 ? "#bae6fd" : i % 7 === 0 ? "#fde68a" : "#ffffff"
  }));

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
    for (let i = 0; i < STARFIELD.length; i++) {
      const s = STARFIELD[i];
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
    drawSpaceFloor(ctx, width, height, time);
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
    roundRectPath(ctx, boardX, boardY, boardW, boardH, 8);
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

  const SNOW_FLAKES = Array.from({ length: 72 }, (_, i) => ({
    x: (i * 179 + 31) % 1280,
    y: (i * 251 + 19) % 720,
    r: 1.4 + (i % 4) * 0.85,
    speed: 38 + (i % 5) * 18,
    phase: i * 0.9
  }));

  const VILLAGE_HOUSES = [
    { x: 40, w: 68, h: 48, roof: 22 },
    { x: 118, w: 54, h: 36, roof: 18 },
    { x: 184, w: 76, h: 52, roof: 24 },
    { x: 310, w: 58, h: 40, roof: 20 },
    { x: 890, w: 62, h: 42, roof: 20 },
    { x: 966, w: 80, h: 56, roof: 26 },
    { x: 1062, w: 58, h: 38, roof: 18 },
    { x: 1136, w: 78, h: 50, roof: 22 }
  ];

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
    for (let i = 0; i < STARFIELD.length; i++) {
      const s = STARFIELD[i];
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

    for (let i = 0; i < VILLAGE_HOUSES.length; i++) {
      const h = VILLAGE_HOUSES[i];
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
    for (let i = 0; i < SNOW_FLAKES.length; i++) {
      const f = SNOW_FLAKES[i];
      const sx = ((f.x + driftX * time * (0.4 + (i % 3) * 0.25)) % width + width) % width;
      const sy = ((f.y + (f.speed + Math.max(0, wind.ay * 0.25)) * time) % height + height) % height;
      ctx.beginPath();
      ctx.arc(sx, sy, f.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawRooftopDesk(ctx, desk, time, rooftop) {
    const style = (rooftop && rooftop.roofStyle) || "gables";
    const cTop = style === "belltower" ? "#312e59" : style === "clocktower" ? "#263859" : "#3a4f6e";
    const cBot = style === "belltower" ? "#1e1b3a" : style === "clocktower" ? "#1a2842" : "#25344d";

    ctx.save();
    // Deep rooftop drop shadow
    roundRectPath(ctx, desk.x + 6, desk.y + 18, desk.width, desk.height, desk.cornerRadius);
    ctx.fillStyle = "rgba(2, 6, 23, 0.58)";
    ctx.fill();

    // Snow-laden wooden eaves frame
    roundRectPath(ctx, desk.x - 10, desk.y - 10, desk.width + 20, desk.height + 20, desk.cornerRadius + 7);
    ctx.fillStyle = "#5c3a21";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#cbd5e1";
    ctx.stroke();

    // Main shingle roof surface
    roundRectPath(ctx, desk.x, desk.y, desk.width, desk.height, desk.cornerRadius);
    const surfGrad = ctx.createLinearGradient(desk.x, desk.y, desk.x, desk.bottom);
    surfGrad.addColorStop(0, cTop);
    surfGrad.addColorStop(1, cBot);
    ctx.fillStyle = surfGrad;
    ctx.fill();

    // Subtle clipped shingle courses + frosted corners
    ctx.save();
    roundRectPath(ctx, desk.x, desk.y, desk.width, desk.height, desk.cornerRadius);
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
        roundRectPath(ctx, -r - 4, -r - 4, (r + 4) * 2, (r + 4) * 2, 10);
        ctx.fillStyle = "#9a3412";
        ctx.fill();
        ctx.strokeStyle = isFurnace ? "#fde047" : "#f1f5f9";
        ctx.lineWidth = 3;
        ctx.stroke();
        roundRectPath(ctx, -r + 5, -r + 5, (r - 5) * 2, (r - 5) * 2, 6);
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
      roundRectPath(ctx, -r + 3, -r + 5, r * 2, r * 2, 7);
      ctx.fillStyle = "rgba(2, 6, 23, 0.38)";
      ctx.fill();

      // Gift box
      roundRectPath(ctx, -r, -r, r * 2, r * 2, 7);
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
    roundRectPath(ctx, width * 0.5 - 230, y - 28, 460, 56, 18);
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
    roundRectPath(ctx, desk.x, desk.y, desk.width, desk.height, 14);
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
    buildWavePath(ctx, desk, pt, time, 2);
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
        roundRectPath(ctx, g.x - g.width * 0.46, desk.bottom - 13, g.width * 0.92, 13, 5);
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

  function drawPaintTankFront(ctx, desk, pt, time, openingShield) {
    const PaintTank = PenFight.PaintTank;
    const sY = pt ? pt.surfaceY : desk.top + desk.height * 0.42;

    ctx.save();
    // Clip translucent front paint glaze inside tank (creates real half-sunk illusion!)
    ctx.save();
    ctx.beginPath();
    ctx.rect(desk.left, desk.top, desk.width, desk.height);
    ctx.clip();

    buildWavePath(ctx, desk, pt, time, 0);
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

  function drawFloor(ctx, width, height, theme, time, rooftop) {
    if (theme === "painttank") {
      drawPaintTankFloor(ctx, width, height, time);
      return;
    }
    if (theme === "rooftop") {
      drawRooftopFloor(ctx, width, height, time, rooftop);
      return;
    }
    if (theme === "heist") {
      drawHeistFloor(ctx, width, height);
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
      drawSpaceFloor(ctx, width, height, time);
      return;
    }
    if (theme === "hell") {
      drawHellFloor(ctx, width, height, time);
      return;
    }
    if (theme === "blackhole") {
      drawBlackHoleFloor(ctx, width, height, time);
      return;
    }
    if (theme === "lava") {
      drawLavaFloor(ctx, width, height, time);
      return;
    }
    if (theme === "titan") {
      drawTitanFloor(ctx, width, height, time);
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

  function drawBlackHoleDesk(ctx, desk, time) {
    const { x, y, width, height, cornerRadius } = desk;
    ctx.save();
    roundRectPath(ctx, x - 8, y + 14, width + 16, height + 12, cornerRadius + 6);
    ctx.fillStyle = "rgba(139, 92, 246, 0.2)";
    ctx.fill();
    roundRectPath(ctx, x, y + 8, width, height, cornerRadius);
    ctx.fillStyle = "#4c1d95";
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, x, y, width, height, cornerRadius);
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
    roundRectPath(ctx, x + 2, y + 2, width - 4, height - 4, cornerRadius - 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, x, y, width, height, cornerRadius);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#8b5cf6";
    ctx.stroke();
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

  function drawLavaDesk(ctx, desk, lavaWarningPad, time) {
    const { x, y, width, height, cornerRadius } = desk;
    ctx.save();
    roundRectPath(ctx, x - 6, y + 14, width + 12, height + 10, cornerRadius + 4);
    ctx.fillStyle = "rgba(249, 115, 22, 0.35)";
    ctx.fill();
    roundRectPath(ctx, x, y + 8, width, height, cornerRadius);
    ctx.fillStyle = "#7c2d12";
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, x, y, width, height, cornerRadius);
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
      roundRectPath(ctx, x, y, width, height, cornerRadius);
      ctx.stroke();

      ctx.strokeStyle = "rgba(253, 186, 116, 0.75)";
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 8]);
      roundRectPath(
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
    roundRectPath(ctx, x, y, width, height, cornerRadius);
    ctx.lineWidth = 3.5;
    ctx.strokeStyle = "#f97316";
    ctx.stroke();
    ctx.restore();
  }

  function drawTitanDesk(ctx, desk, time) {
    const { x, y, width, height, cornerRadius } = desk;
    ctx.save();
    roundRectPath(ctx, x - 8, y + 14, width + 16, height + 12, cornerRadius + 6);
    ctx.fillStyle = "rgba(99, 102, 241, 0.22)";
    ctx.fill();
    roundRectPath(ctx, x, y + 8, width, height, cornerRadius);
    ctx.fillStyle = "#312e81";
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, x, y, width, height, cornerRadius);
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
    roundRectPath(ctx, x + 2, y + 2, width - 4, height - 4, cornerRadius - 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, x, y, width, height, cornerRadius);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#fbbf24";
    ctx.stroke();
    ctx.restore();
  }

  function drawFrozenDesk(ctx, desk, time) {
    const { x, y, width, height, cornerRadius } = desk;

    // 1. Soft cosmic glow shadow under the ice desk
    ctx.save();
    roundRectPath(ctx, x - 8, y + 16, width + 16, height + 14, cornerRadius + 6);
    ctx.fillStyle = "rgba(56, 189, 248, 0.18)";
    ctx.fill();
    roundRectPath(ctx, x, y + 9, width, height + 5, cornerRadius + 2);
    ctx.fillStyle = "rgba(7, 14, 34, 0.6)";
    ctx.fill();
    ctx.restore();

    // 2. Thick icy crystal edge rim
    ctx.save();
    roundRectPath(ctx, x, y + 8, width, height, cornerRadius);
    ctx.fillStyle = "#0284c7";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#082f49";
    ctx.stroke();
    ctx.restore();

    // 3. Frosted ice surface
    ctx.save();
    roundRectPath(ctx, x, y, width, height, cornerRadius);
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
    roundRectPath(ctx, x + 2, y + 2, width - 4, height - 4, cornerRadius - 2);
    ctx.stroke();

    ctx.restore();

    // Glowing cyan rim outline
    ctx.save();
    roundRectPath(ctx, x, y, width, height, cornerRadius);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#0369a1";
    ctx.stroke();
    ctx.restore();
  }

  function drawHellDesk(ctx, desk, time) {
    const { x, y, width, height, cornerRadius } = desk;

    // 1. Ember outer underglow
    ctx.save();
    roundRectPath(ctx, x - 8, y + 14, width + 16, height + 12, cornerRadius + 6);
    ctx.fillStyle = "rgba(234, 88, 12, 0.22)";
    ctx.fill();
    roundRectPath(ctx, x, y + 9, width, height + 5, cornerRadius + 2);
    ctx.fillStyle = "rgba(0, 0, 0, 0.65)";
    ctx.fill();
    ctx.restore();

    // 2. Molten rim
    ctx.save();
    roundRectPath(ctx, x, y + 8, width, height, cornerRadius);
    ctx.fillStyle = "#9a3412";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#1c1917";
    ctx.stroke();
    ctx.restore();

    // 3. Obsidian arena surface
    ctx.save();
    roundRectPath(ctx, x, y, width, height, cornerRadius);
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
    roundRectPath(ctx, x + 2, y + 2, width - 4, height - 4, cornerRadius - 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, x, y, width, height, cornerRadius);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ea580c";
    ctx.stroke();
    ctx.restore();
  }

  function drawSlateDesk(ctx, desk) {
    const { x, y, width, height, cornerRadius } = desk;
    ctx.save();
    roundRectPath(ctx, x - 6, y + 16, width + 12, height + 10, cornerRadius + 4);
    ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
    ctx.fill();
    roundRectPath(ctx, x, y + 8, width, height, cornerRadius);
    ctx.fillStyle = "#8a5a32";
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, x, y, width, height, cornerRadius);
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
    roundRectPath(ctx, x + 2, y + 2, width - 4, height - 4, cornerRadius - 2);
    ctx.stroke();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, x, y, width, height, cornerRadius);
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#b57c4a";
    ctx.stroke();
    ctx.restore();
  }

  function drawGraphDesk(ctx, desk) {
    const { x, y, width, height, cornerRadius } = desk;
    ctx.save();
    roundRectPath(ctx, x - 6, y + 16, width + 12, height + 10, cornerRadius + 4);
    ctx.fillStyle = "rgba(8, 20, 40, 0.45)";
    ctx.fill();
    roundRectPath(ctx, x, y + 8, width, height, cornerRadius);
    ctx.fillStyle = "#cbd5e1";
    ctx.fill();
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, x, y, width, height, cornerRadius);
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
    roundRectPath(ctx, x, y, width, height, cornerRadius);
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
    roundRectPath(ctx, desk.left - 12, desk.top + 12, desk.width + 24, desk.height + 8, r + 10);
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
    roundRectPath(ctx, desk.left - 10, desk.top - 10, desk.width + 20, desk.height + 20, r + 6);
    ctx.fillStyle = "#163d25";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#2b6b42";
    ctx.stroke();

    // 4. Clipped mowed turf stripes
    ctx.save();
    roundRectPath(ctx, desk.left, desk.top, desk.width, desk.height, r * 0.55);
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

  function drawWoodenDesk(ctx, desk) {
    const { x, y, width, height, cornerRadius } = desk;

    // 1. Soft floor drop shadow under desk
    ctx.save();
    roundRectPath(ctx, x - 6, y + 18, width + 12, height + 10, cornerRadius + 4);
    ctx.fillStyle = "rgba(14, 9, 6, 0.45)";
    ctx.fill();
    roundRectPath(ctx, x, y + 10, width, height + 6, cornerRadius + 2);
    ctx.fillStyle = "rgba(18, 11, 7, 0.35)";
    ctx.fill();
    ctx.restore();

    // 2. Thick warm oak desk rim/thickness
    ctx.save();
    roundRectPath(ctx, x, y + 8, width, height, cornerRadius);
    ctx.fillStyle = "#8a562b";
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#3a2414";
    ctx.stroke();
    ctx.restore();

    // 3. Main honey-oak tabletop surface
    ctx.save();
    roundRectPath(ctx, x, y, width, height, cornerRadius);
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
    roundRectPath(ctx, x + 2, y + 2, width - 4, height - 4, cornerRadius - 2);
    ctx.stroke();

    ctx.restore();

    // Crisp outer tabletop outline
    ctx.save();
    roundRectPath(ctx, x, y, width, height, cornerRadius);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#4a2d18";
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
    roundRectPath(ctx, width * 0.5 - bw * 0.5, by - 22, bw, 44, 22);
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
      roundRectPath(ctx, -79, -19, 160, 38, 19);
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
    roundRectPath(ctx, -70, -10, 140, 20, 10);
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
    roundRectPath(ctx, -40, -6.5, 48, 3.5, 1.8);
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
    roundRectPath(ctx, 14, -9.8, 26, 19.6, 2.5);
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
        roundRectPath(ctx, -38 + b * 18, -11, 9, 22, 3);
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
      roundRectPath(ctx, -hl - 10, -hw - 8, 160, 36, 18);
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
    roundRectPath(ctx, -hl, -hw, 140, 20, hw);
    ctx.fillStyle = pen.fellOff ? "rgba(18, 10, 5, 0.22)" : "rgba(18, 10, 5, 0.28)";
    ctx.fill();
    ctx.restore();

    // 3. Pen body transform (proportional scaling supports Giant Pen cleanly)
    ctx.translate(pen.x, pen.y);
    ctx.rotate(pen.angle);
    ctx.scale(sx, sy);

    const outline = pen.heavyActive ? "#fef08a" : "#2b1e16";

    // Tail clicker button
    roundRectPath(ctx, -hl, -5.5, 14, 11, 4);
    ctx.fillStyle = "#e2e8f0";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Main pen barrel
    const barrelStart = -hl + 8;
    const barrelLen = 140 - 36;
    roundRectPath(ctx, barrelStart, -hw, barrelLen, 20, 6);
    ctx.fillStyle = pal.body;
    ctx.fill();

    // Bottom shading band on barrel
    ctx.save();
    roundRectPath(ctx, barrelStart, -hw, barrelLen, 20, 6);
    ctx.clip();
    ctx.fillStyle = pal.bodyShade;
    ctx.fillRect(barrelStart, 2, barrelLen, hw);

    // Glossy cartoon top highlight stripe
    ctx.fillStyle = pal.highlight;
    roundRectPath(ctx, barrelStart + 6, -hw + 3, barrelLen - 14, 4, 2);
    ctx.fill();
    ctx.restore();

    // Barrel outline
    roundRectPath(ctx, barrelStart, -hw, barrelLen, 20, 6);
    ctx.lineWidth = pen.heavyActive ? 3.2 : 2.2;
    ctx.strokeStyle = outline;
    ctx.stroke();

    // Cozy rubber grip band near the front
    const gripStart = hl - 54;
    roundRectPath(ctx, gripStart, -hw - 0.5, 26, 21, 3);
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
    roundRectPath(ctx, barrelStart + 10, -hw - 3, 42, 6, 3);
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
      roundRectPath(ctx, -hl + 14, -hw - 1, 12, 22, 3);
      ctx.fill();
      ctx.stroke();
      roundRectPath(ctx, -6, -hw - 1, 12, 22, 3);
      ctx.fill();
      ctx.stroke();
    }

    if (pen.breakerActive) {
      roundRectPath(ctx, -hl - 5, -hw - 5, 150, 30, 14);
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 4;
      ctx.stroke();
    }

    if (pen.anchorTurns > 0) {
      roundRectPath(ctx, -hl - 4, -hw - 4, 148, 28, 12);
      ctx.strokeStyle = "#f97316";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    if (pen.orbitLockTurns > 0) {
      roundRectPath(ctx, -hl - 6, -hw - 6, 152, 32, 14);
      ctx.strokeStyle = "#22d3ee";
      ctx.lineWidth = 3;
      ctx.stroke();
    }

    if (pen.meteorBoost || pen.boostActive) {
      roundRectPath(ctx, -hl - 5, -hw - 5, 150, 30, 14);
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
      roundRectPath(ctx, -hl - 6, -hw - 7, 152, 34, 10);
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
      roundRectPath(ctx, -hl - 12, -hw - 12, 164, 44, 22);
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

  const ORB_STYLES = {
    cryo: { fill: "#38bdf8", glow: "rgba(56, 189, 248, 0.45)", label: "FREEZE" },
    meteor: { fill: "#fb923c", glow: "rgba(251, 146, 60, 0.45)", label: "METEOR" },
    nova: { fill: "#c084fc", glow: "rgba(192, 132, 252, 0.45)", label: "NOVA" },
    shield: { fill: "#34d399", glow: "rgba(52, 211, 153, 0.45)", label: "SHIELD" },
    skip: { fill: "#facc15", glow: "rgba(250, 204, 21, 0.48)", label: "SKIP WAVE" },
    magTip: { fill: "#06b6d4", glow: "rgba(6, 182, 212, 0.48)", label: "MAG TIP" },
    magTail: { fill: "#e879f9", glow: "rgba(232, 121, 249, 0.48)", label: "MAG TAIL" },
    giant: { fill: "#f43f5e", glow: "rgba(244, 63, 94, 0.48)", label: "GIANT" },
    whitehole: { fill: "#e0f2fe", glow: "rgba(186, 230, 253, 0.55)", label: "WHITE HOLE" },
    orbitlock: { fill: "#22d3ee", glow: "rgba(34, 211, 238, 0.48)", label: "ORBIT LOCK" },
    cooldown: { fill: "#38bdf8", glow: "rgba(56, 189, 248, 0.48)", label: "COOL LAVA" },
    anchor: { fill: "#f97316", glow: "rgba(249, 115, 22, 0.48)", label: "ANCHOR" },
    surge: { fill: "#ef4444", glow: "rgba(239, 68, 68, 0.48)", label: "SURGE" },
    breaker: { fill: "#fbbf24", glow: "rgba(251, 191, 36, 0.55)", label: "BREAKER" }
  };

  function drawOrbs(ctx, orbs, time) {
    if (!orbs || orbs.length === 0) return;

    for (let i = 0; i < orbs.length; i++) {
      const orb = orbs[i];
      const style = ORB_STYLES[orb.type] || ORB_STYLES.cryo;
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
      roundRectPath(ctx, bx - 24, by - 12, 48, 24, 10);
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
    roundRectPath(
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

  function renderFrame(ctx, state) {
    const {
      width,
      height,
      desk,
      pens,
      orbs,
      blackHole,
      wormholes,
      lavaWarningPad,
      theme,
      activeIdx,
      aimState,
      particles,
      camera,
      time,
      openingShield,
      ball
    } = state;

    ctx.save();
    ctx.clearRect(0, 0, width, height);

    // Camera zoom + screen shake transform
    const focusX = camera.focusX || width * 0.5;
    const focusY = camera.focusY || height * 0.5;
    ctx.translate(width * 0.5 + camera.shakeX, height * 0.5 + camera.shakeY);
    if (camera.shakeRot) ctx.rotate(camera.shakeRot);
    ctx.scale(camera.zoom, camera.zoom);
    ctx.translate(-focusX, -focusY);

    // 1. Floor
    drawFloor(ctx, width, height, theme, time, state.rooftop);

    // 2. Pens/Brushes that already fell off drop behind the desk surface
    for (let i = 0; i < pens.length; i++) {
      if (pens[i].fellOff) {
        if (theme === "painttank") drawPaintBrush(ctx, pens[i], false, time, state.paintTank);
        else drawPen(ctx, pens[i], false, time);
      }
    }

    // 3. Desk (Classic, Frozen, Hell, Black Hole, Lava, Titan, Football, Rooftop, or Paint Tank)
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

    if (theme === "painttank") {
      drawPaintTankBack(ctx, desk, state.paintTank, time);
      drawPaintRibbons(ctx, state.paintTank);
    } else if (theme === "pirates") {
      drawPiratesOcean(ctx, width, height, state.pirates, time);
      drawPiratesDeck(ctx, desk, state.pirates, time);
    } else if (theme === "rooftop") {
      drawRooftopDesk(ctx, desk, time, state.rooftop);
    } else if (theme === "frozen") {
      drawFrozenDesk(ctx, desk, time);
    } else if (theme === "hell") {
      drawHellDesk(ctx, desk, time);
    } else if (theme === "blackhole") {
      drawBlackHoleDesk(ctx, desk, time);
    } else if (theme === "lava") {
      drawLavaDesk(ctx, desk, lavaWarningPad || 0, time);
    } else if (theme === "titan") {
      drawTitanDesk(ctx, desk, time);
    } else if (theme === "slate") {
      drawSlateDesk(ctx, desk);
    } else if (theme === "graph") {
      drawGraphDesk(ctx, desk);
    } else if (theme === "football") {
      drawFootballDesk(ctx, desk);
    } else {
      drawWoodenDesk(ctx, desk);
    }
    if (openingShield && theme !== "painttank" && theme !== "pirates") {
      drawOpeningBumper(ctx, desk, time);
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
          roundRectPath(ctx, pad.x - pad.w * 0.5, pad.y - pad.h * 0.5, pad.w, pad.h, 10);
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

    // 3a. Black Hole & Cosmic Wormhole Web
    drawBlackHole(ctx, blackHole, time);
    drawWormholes(ctx, wormholes, time);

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
      drawLoopingSpiralGuide(ctx, playerPen.x, playerPen.y, baseAngle, liveSpin, livePower, time);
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
      roundRectPath(ctx, desk.cx - 190, desk.top + 14, 380, 34, 17);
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

    // 3a-1. Batch 1 Enhancements (Ice Crystals/Cracks/Wind, Hell Embers/Ring, Football Pads/Corners/Strike)
    if (state.batch1) {
      drawBatch1Overlays(ctx, theme, desk, state.batch1, time);
    }
    if (state.batch2) {
      drawBatch2Overlays(ctx, theme, desk, state.batch2, time);
    }
    if (state.training) {
      drawTrainingOverlays(ctx, desk, state.training, time, pens[0], aimState);
    }

    // 3a-2. Santa's Rooftop Terrain Patches & Dual Brick Chimneys
    if (theme === "rooftop" && state.rooftop) {
      drawRooftopPatches(ctx, state.rooftop.patches, time);
      drawChimneys(ctx, state.rooftop.chimneys, state.rooftop.chimneyMode, time);
    }

    if (theme !== "football" && theme !== "painttank") {
      for (let i = 0; i < pens.length; i++) {
        drawEdgeDanger(ctx, pens[i], desk);
      }
    }

    // 3b. Cosmic Power Orbs & Rooftop Gift Boxes
    drawOrbs(ctx, orbs, time);
    if (theme === "rooftop" && state.rooftop) {
      drawPresents(ctx, state.rooftop.presents, time);
    }

    if (theme === "football") drawBall(ctx, ball);
    if (theme === "heist" && state.heist) drawHeistTeacher(ctx, desk, state.heist, time);

    // 4. Pens / Paint Brushes currently on the desk / inside the tank
    for (let i = 0; i < pens.length; i++) {
      if (!pens[i].fellOff) {
        if (theme === "painttank") {
          drawPaintBrush(ctx, pens[i], i === activeIdx && state.showTurnRing, time, state.paintTank);
        } else {
          drawPen(ctx, pens[i], i === activeIdx && state.showTurnRing, time);
        }
      }
    }

    // 4a. Paint Tank translucent front glaze, wave meniscus, splash drops, open rim & Act banner
    if (theme === "painttank") {
      drawPaintTankFront(ctx, desk, state.paintTank, time, openingShield);
      drawPaintTankBanner(ctx, width, height, state.paintTank);
    }

    // 4b. Rooftop Santa Sleigh Flyby, Blizzard Wind Streaks & Act Banner
    if (theme === "rooftop" && state.rooftop) {
      drawWindStreaks(ctx, state.rooftop.wind, width, height, time);
      drawSleighFlyby(ctx, state.rooftop.sleighFlyby, width, time);
      drawRooftopBanner(ctx, width, height, state.rooftop);
    }

    // 5. Aiming overlay (for human or CPU wind-up)
    if (aimState && aimState.active && pens[activeIdx]) {
      drawAimOverlay(ctx, pens[activeIdx], aimState);
    }

    // 5b. Turn timer ring around active human pen
    if (state.turnTimer && pens[activeIdx]) {
      drawTurnTimer(ctx, pens[activeIdx], state.turnTimer.timeLeft, state.turnTimer.total, time);
    }

    // 6. Particles & floating callouts
    particles.draw(ctx);

    ctx.restore();
  }

  PenFight.Renderer = {
    PEN_PALETTES,
    HELL_CPU_PALETTES,
    TITAN_PALETTE,
    ROOFTOP_PALETTES,
    COOP_PALETTES,
    PRACTICE_PALETTES,
    renderFrame
  };
})(window);
