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

  function drawFloor(ctx, width, height, theme, time) {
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
      ctx.strokeText(style.label, 0, r + 11);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText(style.label, 0, r + 11);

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
      openingShield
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
    drawFloor(ctx, width, height, theme, time);

    // 2. Pens that already fell off drop behind the desk surface
    for (let i = 0; i < pens.length; i++) {
      if (pens[i].fellOff) {
        drawPen(ctx, pens[i], false, time);
      }
    }

    // 3. Desk (Classic, Frozen, Hell, Black Hole, Lava, or Titan)
    if (theme === "frozen") {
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
    } else {
      drawWoodenDesk(ctx, desk);
    }
    if (openingShield) {
      drawOpeningBumper(ctx, desk, time);
    }

    // 3a. Black Hole & Cosmic Wormhole Web
    drawBlackHole(ctx, blackHole, time);
    drawWormholes(ctx, wormholes, time);

    for (let i = 0; i < pens.length; i++) {
      drawEdgeDanger(ctx, pens[i], desk);
    }

    // 3b. Cosmic Power Orbs
    drawOrbs(ctx, orbs, time);

    // 4. Pens currently on the desk
    for (let i = 0; i < pens.length; i++) {
      if (!pens[i].fellOff) {
        drawPen(ctx, pens[i], i === activeIdx && state.showTurnRing, time);
      }
    }

    // 5. Aiming overlay (for human or CPU wind-up)
    if (aimState && aimState.active && pens[activeIdx]) {
      drawAimOverlay(ctx, pens[activeIdx], aimState);
    }

    // 6. Particles & floating callouts
    particles.draw(ctx);

    ctx.restore();
  }

  PenFight.Renderer = {
    PEN_PALETTES,
    HELL_CPU_PALETTES,
    TITAN_PALETTE,
    COOP_PALETTES,
    PRACTICE_PALETTES,
    renderFrame
  };
})(window);
