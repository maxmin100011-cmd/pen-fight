/**
 * src/render/heist-render.js
 * Blockbuster animated visuals for Last Bench Heist 2.0 — "OPERATION EXAM PAPER".
 * Attaches R.drawHeistFloorV2, R.drawHeistDesk, R.drawHeistProps, R.drawHeistFrontOverlays.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const R = (PenFight._Render = PenFight._Render || {});

  function roundRect(ctx, x, y, w, h, r) {
    if (R.roundRectPath) { R.roundRectPath(ctx, x, y, w, h, r); return; }
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawHeistFloorV2(ctx, width, height, heist, time) {
    const loc = heist ? heist.locationId : "math_lab";
    ctx.save();
    if (loc === "office") {
      // Moody Midnight Principal's Office
      const g = ctx.createRadialGradient(width * 0.5, height * 0.45, 90, width * 0.5, height * 0.5, width * 0.72);
      g.addColorStop(0, "#1c2430");
      g.addColorStop(1, "#090d14");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      // Warm brass lamp pool
      const lp = ctx.createRadialGradient(width * 0.5, 90, 20, width * 0.5, 160, 420);
      lp.addColorStop(0, "rgba(251,191,36,0.22)");
      lp.addColorStop(1, "rgba(251,191,36,0)");
      ctx.fillStyle = lp;
      ctx.fillRect(0, 0, width, height);
    } else if (loc === "truck") {
      // Fast-scrolling Night Highway behind moving Exam Board Truck!
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, width, height);
      // Asphalt road strips racing left
      const offset = (time * 520) % 140;
      ctx.fillStyle = "rgba(250,204,21,0.34)";
      for (let x = -offset; x < width + 140; x += 140) {
        ctx.fillRect(x, 34, 72, 6);
        ctx.fillRect(x, height - 40, 72, 6);
      }
      ctx.fillStyle = "rgba(30,41,59,0.65)";
      const treeOff = (time * 320) % 240;
      for (let x = -treeOff; x < width + 240; x += 240) {
        ctx.beginPath(); ctx.arc(x, 12, 34, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x + 90, height - 10, 38, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      // Warm dusk Period 6 Math Lab classroom
      const g = ctx.createRadialGradient(width * 0.5, height * 0.5, 120, width * 0.5, height * 0.5, width * 0.72);
      g.addColorStop(0, "#38473a");
      g.addColorStop(1, "#18211b");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      // Diagonal warm sunlight shafts from left windows
      ctx.fillStyle = "rgba(254,243,199,0.065)";
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(60 + i * 240, 0);
        ctx.lineTo(180 + i * 240, 0);
        ctx.lineTo(420 + i * 240, height);
        ctx.lineTo(260 + i * 240, height);
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawHeistDesk(ctx, desk, heist, time) {
    const loc = heist ? heist.locationId : "math_lab";
    const jolt = heist && heist.joltFlash > 0 ? Math.sin(time * 65) * 6 * heist.joltFlash : 0;
    ctx.save();
    ctx.translate(0, jolt);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.48)";
    roundRect(ctx, desk.left + 8, desk.top + 14, desk.width, desk.height, desk.cornerRadius);
    ctx.fill();

    // Desk wood surface
    const dg = ctx.createLinearGradient(desk.left, desk.top, desk.right, desk.bottom);
    if (loc === "office") {
      dg.addColorStop(0, "#5c2c1f");
      dg.addColorStop(1, "#381810");
    } else if (loc === "truck") {
      dg.addColorStop(0, "#7c5c3e");
      dg.addColorStop(1, "#4f3926");
    } else {
      dg.addColorStop(0, "#b07d4b");
      dg.addColorStop(1, "#7d5530");
    }
    roundRect(ctx, desk.left, desk.top, desk.width, desk.height, desk.cornerRadius);
    ctx.fillStyle = dg;
    ctx.fill();

    // Wood grain + classic carved back-bench doodles
    ctx.save();
    roundRect(ctx, desk.left, desk.top, desk.width, desk.height, desk.cornerRadius);
    ctx.clip();
    ctx.strokeStyle = "rgba(0,0,0,0.09)";
    ctx.lineWidth = 2;
    for (let y = desk.top + 26; y < desk.bottom; y += 34) {
      ctx.beginPath(); ctx.moveTo(desk.left, y); ctx.lineTo(desk.right, y); ctx.stroke();
    }
    if (loc === "math_lab") {
      // Tic-tac-toe carving
      ctx.strokeStyle = "rgba(255,248,230,0.16)";
      ctx.lineWidth = 2;
      const gx = desk.left + 130, gy = desk.cy - 20;
      ctx.beginPath();
      ctx.moveTo(gx, gy + 16); ctx.lineTo(gx + 54, gy + 16);
      ctx.moveTo(gx, gy + 34); ctx.lineTo(gx + 54, gy + 34);
      ctx.moveTo(gx + 18, gy); ctx.lineTo(gx + 18, gy + 50);
      ctx.moveTo(gx + 36, gy); ctx.lineTo(gx + 36, gy + 50);
      ctx.stroke();
    }
    ctx.restore();

    roundRect(ctx, desk.left, desk.top, desk.width, desk.height, desk.cornerRadius);
    ctx.strokeStyle = heist && heist.act === 3 ? "#ef4444" : (loc === "office" ? "#f59e0b" : "#4a2c16");
    ctx.lineWidth = heist && heist.act === 3 ? 5 : 4;
    ctx.stroke();
    ctx.restore();
  }

  function drawHeistProps(ctx, desk, heist, time) {
    if (!heist || !heist.props) return;
    const pr = heist.props;

    // 1. Open Window Escape Chute (left wall)
    const ew = pr.escapeWindow;
    ctx.save();
    roundRect(ctx, ew.x - 10, ew.y, ew.w, ew.h, 8);
    ctx.fillStyle = ew.open ? "rgba(34,197,94,0.34)" : "rgba(15,23,42,0.55)";
    ctx.strokeStyle = ew.open ? "#4ade80" : "#64748b";
    ctx.lineWidth = ew.open ? 4 : 2;
    ctx.fill(); ctx.stroke();
    ctx.font = "900 10px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = ew.open ? "#bbf7d0" : "#94a3b8";
    ctx.fillText(ew.open ? "ESCAPE!" : "WINDOW", ew.x + ew.w * 0.5 - 10, ew.y + ew.h * 0.5 + 3);
    ctx.restore();

    // 2. Open-Textbook Shadow Cover Zones (safe stealth!)
    for (let i = 0; i < pr.covers.length; i++) {
      const c = pr.covers[i];
      ctx.save();
      roundRect(ctx, c.x - c.w * 0.5, c.y - c.h * 0.5, c.w, c.h, 6);
      ctx.fillStyle = "rgba(15,23,42,0.42)";
      ctx.fill();
      ctx.strokeStyle = "rgba(148,163,184,0.65)";
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = "800 10px system-ui, sans-serif";
      ctx.fillStyle = "#e2e8f0";
      ctx.textAlign = "center";
      ctx.fillText("SHADOW COVER • " + c.label, c.x, c.y + 4);
      ctx.restore();
    }

    // 3. Geometry Boxes (pinball clang traps!)
    for (let i = 0; i < pr.geomBoxes.length; i++) {
      const gb = pr.geomBoxes[i];
      ctx.save();
      ctx.translate(gb.x, gb.y);
      ctx.fillStyle = gb.hitFlash > 0 ? "#fde047" : "#94a3b8";
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 3;
      roundRect(ctx, -gb.r, -gb.r * 0.72, gb.r * 2, gb.r * 1.44, 6);
      ctx.fill(); ctx.stroke();
      ctx.font = "900 8px system-ui, sans-serif";
      ctx.fillStyle = "#0f172a";
      ctx.textAlign = "center";
      ctx.fillText("CLANG!", 0, 3);
      ctx.restore();
    }

    // 4. Loot items (Coupon / Samosa / Gold Pass)
    for (let i = 0; i < pr.loot.length; i++) {
      const l = pr.loot[i];
      if (l.taken) continue;
      const bob = Math.sin(time * 4 + i) * 3;
      ctx.save();
      ctx.translate(l.x, l.y + bob);
      ctx.shadowColor = l.kind === "gold" ? "#facc15" : l.kind === "samosa" ? "#fb923c" : "#4ade80";
      ctx.shadowBlur = 12;
      ctx.fillStyle = l.kind === "gold" ? "#facc15" : l.kind === "samosa" ? "#f59e0b" : "#86efac";
      ctx.strokeStyle = "#0f172a";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, l.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      ctx.font = "900 13px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(l.kind === "gold" ? "🎫" : l.kind === "samosa" ? "🥟" : "🎟️", 0, 5);
      ctx.restore();
    }

    // 5. Teacher's Locked Briefcase (Act I)
    const bc = pr.briefcase;
    if (!bc.opened) {
      ctx.save();
      ctx.translate(bc.x, bc.y);
      ctx.shadowColor = "#38bdf8";
      ctx.shadowBlur = 16;
      ctx.fillStyle = bc.hitFlash > 0 ? "#fde047" : "#451a03";
      ctx.strokeStyle = "#fbbf24";
      ctx.lineWidth = 3;
      roundRect(ctx, -34, -22, 68, 44, 7);
      ctx.fill(); ctx.stroke();
      ctx.shadowBlur = 0;
      // 3 padlock dots
      for (let i = 0; i < bc.maxLocks; i++) {
        ctx.fillStyle = i < bc.locksLeft ? "#ef4444" : "#4ade80";
        ctx.beginPath(); ctx.arc(-16 + i * 16, 0, 6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.font = "900 10px system-ui, sans-serif";
      ctx.fillStyle = "#fde047";
      ctx.textAlign = "center";
      ctx.fillText("HIT LOCKS " + (bc.maxLocks - bc.locksLeft) + "/3", 0, -28);
      ctx.restore();
    }

    // 6. Golden Exam Paper!
    const pp = pr.paper;
    if (pp) {
      ctx.save();
      ctx.translate(pp.x, pp.y + Math.sin(pp.flutterPhase) * 3);
      ctx.rotate(Math.sin(pp.flutterPhase * 0.8) * 0.14);
      ctx.shadowColor = "#facc15";
      ctx.shadowBlur = 22;
      ctx.fillStyle = "#fef9c3";
      ctx.strokeStyle = "#d97706";
      ctx.lineWidth = 2.5;
      roundRect(ctx, -16, -20, 32, 40, 3);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#dc2626";
      ctx.beginPath(); ctx.arc(0, 8, 5, 0, Math.PI * 2); ctx.fill();
      ctx.font = "900 7px system-ui, sans-serif";
      ctx.fillStyle = "#78350f";
      ctx.textAlign = "center";
      ctx.fillText("EXAM", 0, -4);
      ctx.restore();
    }

    // 7. Living NPCs (Snitch, Bro, Sleepy Kid)
    const npcs = pr.npcs;
    // Snitch
    ctx.save();
    ctx.fillStyle = npcs.snitch.bribedTurns > 0 ? "#22c55e" : "#ef4444";
    ctx.beginPath(); ctx.arc(npcs.snitch.x, npcs.snitch.y, 18, 0, Math.PI * 2); ctx.fill();
    ctx.font = "900 14px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(npcs.snitch.bribedTurns > 0 ? "😎" : "🤓", npcs.snitch.x, npcs.snitch.y + 5);
    ctx.font = "800 9px system-ui, sans-serif"; ctx.fillStyle = "#f8fafc";
    ctx.fillText(npcs.snitch.bribedTurns > 0 ? "BRIBED" : "SNITCH", npcs.snitch.x, npcs.snitch.y + 28);
    ctx.restore();

    // Back-Bench Bro
    ctx.save();
    ctx.fillStyle = "#3b82f6";
    ctx.beginPath(); ctx.arc(npcs.bro.x, npcs.bro.y, 18, 0, Math.PI * 2); ctx.fill();
    ctx.font = "900 14px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText("🤝", npcs.bro.x, npcs.bro.y + 5);
    ctx.font = "800 9px system-ui, sans-serif"; ctx.fillStyle = "#bfdbfe";
    ctx.fillText("BRO", npcs.bro.x, npcs.bro.y + 28);
    ctx.restore();

    // Sleepy Kid (ticking noise bomb!)
    const sk = npcs.sleepy;
    ctx.save();
    ctx.fillStyle = sk.awakeTimer > 0 ? "#dc2626" : "#475569";
    ctx.strokeStyle = sk.awakeTimer > 0 ? "#fde047" : "#94a3b8";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(sk.x, sk.y, sk.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.font = "900 15px system-ui, sans-serif"; ctx.textAlign = "center";
    ctx.fillText(sk.awakeTimer > 0 ? "😱" : "😴", sk.x, sk.y + 5);
    if (sk.awakeTimer <= 0) {
      ctx.font = "900 11px system-ui, sans-serif"; ctx.fillStyle = "#cbd5e1";
      ctx.fillText("zZz", sk.x + 22, sk.y - 16 - Math.sin(sk.zzzPhase) * 6);
    }
    ctx.restore();
  }

  function drawCone(ctx, x, y, angle, halfSpan, length, color) {
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, length, angle - halfSpan, angle + halfSpan);
    ctx.closePath();
    const g = ctx.createRadialGradient(x, y, 20, x, y, length);
    g.addColorStop(0, color);
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fill();
    ctx.restore();
  }

  function drawHeistFrontOverlays(ctx, width, height, desk, heist, time) {
    if (!heist) return;

    // 1. Live Sweeping Teacher Vision Cone!
    if (heist.teacherState === "watching" || heist.teacherState === "patrol") {
      drawCone(ctx, desk.cx, desk.top - 20, heist.coneAngle, heist.coneHalfSpan, 640, "rgba(239,68,68,0.34)");
    }
    // 2. Principal Doorway Searchlight (Act III / 4★+)
    if (heist.principalActive) {
      drawCone(ctx, desk.right + 40, desk.cy, heist.principalAngle, 0.16, 560, "rgba(250,204,21,0.28)");
    }
    // 3. Rotating CCTV cone (Office / Truck)
    if (heist.location && heist.location.cctv) {
      drawCone(ctx, desk.left + 20, desk.top + 20, heist.cctvAngle, 0.14, 480, "rgba(56,189,248,0.22)");
    }

    // 4. Chalk Smoke Cloud (blinds cones!)
    if (heist.smokeCloud) {
      const sc = heist.smokeCloud;
      ctx.save();
      const sg = ctx.createRadialGradient(sc.x, sc.y, 10, sc.x, sc.y, sc.r);
      sg.addColorStop(0, "rgba(241,245,249,0.88)");
      sg.addColorStop(0.7, "rgba(203,213,225,0.58)");
      sg.addColorStop(1, "rgba(203,213,225,0)");
      ctx.fillStyle = sg;
      ctx.beginPath(); ctx.arc(sc.x, sc.y, sc.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // 5. Flying Dusters / Chalk Stubs
    for (let i = 0; i < heist.dusters.length; i++) {
      const d = heist.dusters[i];
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(time * 14);
      ctx.fillStyle = d.parried ? "#4ade80" : (d.kind === "duster" ? "#92400e" : "#ffffff");
      ctx.strokeStyle = d.parried ? "#fef08a" : "#ef4444";
      ctx.lineWidth = 2.5;
      roundRect(ctx, -d.r, -d.r * 0.55, d.r * 2, d.r * 1.1, 4);
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // 6. Paper Plane Decoys
    for (let i = 0; i < heist.planes.length; i++) {
      const pl = heist.planes[i];
      ctx.save();
      ctx.translate(pl.x, pl.y);
      ctx.rotate(Math.atan2(pl.vy, pl.vx));
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "#38bdf8";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(18, 0); ctx.lineTo(-14, -9); ctx.lineTo(-8, 0); ctx.lineTo(-14, 9); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // 7. Rubber-Band Yoink Line
    if (heist.hookLine) {
      ctx.save();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 4]);
      ctx.beginPath();
      ctx.moveTo(heist.hookLine.x1, heist.hookLine.y1);
      ctx.lineTo(heist.hookLine.x2, heist.hookLine.y2);
      ctx.stroke();
      ctx.restore();
    }

    // 8. Red Alarm Siren edge pulse in Act III!
    if (heist.act === 3) {
      const a = 0.08 + 0.07 * Math.sin(heist.alarmPulse);
      ctx.save();
      ctx.fillStyle = "rgba(239,68,68," + a.toFixed(3) + ")";
      ctx.fillRect(0, 0, width, 18);
      ctx.fillRect(0, height - 18, width, 18);
      ctx.restore();
    }

    // 9. Act-Innocent QTE Ring
    if (heist.qte && !heist.qte.resolved) {
      ctx.save();
      ctx.fillStyle = "rgba(9,9,14,0.86)";
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 3;
      roundRect(ctx, width * 0.5 - 150, height - 160, 300, 56, 12);
      ctx.fill(); ctx.stroke();
      ctx.font = "900 15px system-ui, sans-serif";
      ctx.fillStyle = "#fde047";
      ctx.textAlign = "center";
      ctx.fillText("EYES FRONT! ACT INNOCENT [SPACE]", width * 0.5, height - 127);
      ctx.restore();
    }

    // 10. Slow-Mo Close Call / Parry Flash!
    if (heist.slowMoFlash) {
      ctx.save();
      ctx.font = "900 44px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.strokeStyle = "#09090b";
      ctx.lineWidth = 6;
      ctx.fillStyle = heist.slowMoFlash.color;
      ctx.strokeText(heist.slowMoFlash.text, width * 0.5, height * 0.38);
      ctx.fillText(heist.slowMoFlash.text, width * 0.5, height * 0.38);
      ctx.restore();
    }

    // 11. Blueprint TOP SECRET Intro Stamp!
    if (heist.blueprintIntro > 0) {
      ctx.save();
      ctx.fillStyle = "rgba(12,74,110,0.88)";
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "rgba(186,230,253,0.2)";
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke(); }
      for (let y = 0; y < height; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke(); }
      ctx.translate(width * 0.5, height * 0.5);
      ctx.rotate(-0.08);
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 6;
      roundRect(ctx, -260, -70, 520, 140, 10);
      ctx.stroke();
      ctx.font = "900 18px system-ui, sans-serif";
      ctx.fillStyle = "#bae6fd";
      ctx.textAlign = "center";
      ctx.fillText("OPERATION EXAM PAPER  •  " + heist.location.name.toUpperCase(), 0, -28);
      ctx.font = "900 46px system-ui, sans-serif";
      ctx.fillStyle = "#ef4444";
      ctx.fillText("TOP SECRET", 0, 22);
      ctx.restore();
    } else if (heist.actBannerTimer > 0) {
      ctx.save();
      ctx.font = "900 22px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#09090b";
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 3;
      roundRect(ctx, width * 0.5 - 240, 108, 480, 42, 10);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.fillText(heist.actBannerText, width * 0.5, 136);
      ctx.restore();
    }
  }

  R.drawHeistFloorV2 = drawHeistFloorV2;
  R.drawHeistDesk = drawHeistDesk;
  R.drawHeistProps = drawHeistProps;
  R.drawHeistFrontOverlays = drawHeistFrontOverlays;
})(window);
