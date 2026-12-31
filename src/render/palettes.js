/**
 * src/render/palettes.js
 * Color palettes, seeded background data, orb styles, and shared path helpers.
 * Attached to internal namespace PenFight._Render.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const R = (PenFight._Render = PenFight._Render || {});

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

  R.PEN_PALETTES = PEN_PALETTES;
  R.HELL_CPU_PALETTES = HELL_CPU_PALETTES;
  R.TITAN_PALETTE = TITAN_PALETTE;
  R.ROOFTOP_PALETTES = ROOFTOP_PALETTES;
  R.COOP_PALETTES = COOP_PALETTES;
  R.PRACTICE_PALETTES = PRACTICE_PALETTES;
  R.STARFIELD = STARFIELD;
  R.SNOW_FLAKES = SNOW_FLAKES;
  R.VILLAGE_HOUSES = VILLAGE_HOUSES;
  R.ORB_STYLES = ORB_STYLES;
  R.roundRectPath = roundRectPath;
})(window);
