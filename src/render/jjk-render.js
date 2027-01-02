/**
 * src/render/jjk-render.js
 * High-spectacle canvas renderers for Jujutsu Kaisen: Cursed Desk.
 * Attaches R.drawJjkFloor, R.drawJjkDesk, R.drawJjkBackEntities, R.drawJjkPen, R.drawJjkFrontOverlays.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const R = (PenFight._Render = PenFight._Render || {});

  function roundRect(ctx, x, y, w, h, r) {
    if (R.roundRectPath) {
      R.roundRectPath(ctx, x, y, w, h, r);
      return;
    }
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawDomainBackground(ctx, width, height, techId, time) {
    if (techId === "gojo") {
      const g = ctx.createRadialGradient(width * 0.5, height * 0.5, 40, width * 0.5, height * 0.5, 760);
      g.addColorStop(0, "#0c4a6e");
      g.addColorStop(0.45, "#090924");
      g.addColorStop(1, "#02030a");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      // Swirling cosmic halo rings
      ctx.save();
      ctx.translate(width * 0.5, height * 0.5);
      for (let i = 0; i < 3; i++) {
        ctx.rotate(time * (0.25 + i * 0.12));
        ctx.strokeStyle = i % 2 === 0 ? "rgba(56,189,248,0.28)" : "rgba(255,255,255,0.22)";
        ctx.lineWidth = 2 + i;
        ctx.beginPath();
        ctx.ellipse(0, 0, 290 + i * 115, 165 + i * 68, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.restore();
    } else if (techId === "sukuna") {
      const g = ctx.createLinearGradient(0, 0, 0, height);
      g.addColorStop(0, "#240308");
      g.addColorStop(0.5, "#5c0612");
      g.addColorStop(1, "#120204");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      // Silhouette shrine roof arches in background
      ctx.fillStyle = "rgba(0,0,0,0.52)";
      ctx.beginPath();
      ctx.moveTo(width * 0.25, height * 0.18);
      ctx.quadraticCurveTo(width * 0.5, height * 0.04, width * 0.75, height * 0.18);
      ctx.lineTo(width * 0.71, height * 0.24);
      ctx.lineTo(width * 0.29, height * 0.24);
      ctx.closePath();
      ctx.fill();
    } else if (techId === "yuji") {
      ctx.fillStyle = "#09090b";
      ctx.fillRect(0, 0, width, height);
      ctx.save();
      ctx.translate(width * 0.5, height * 0.5);
      for (let i = 0; i < 16; i++) {
        const a = (i * Math.PI * 2) / 16 + time * 0.18;
        ctx.strokeStyle = i % 2 === 0 ? "rgba(244,63,94,0.28)" : "rgba(255,255,255,0.08)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * 180, Math.sin(a) * 120);
        ctx.lineTo(Math.cos(a) * 860, Math.sin(a) * 540);
        ctx.stroke();
      }
      ctx.restore();
    } else if (techId === "megumi") {
      const g = ctx.createRadialGradient(width * 0.5, height * 0.5, 60, width * 0.5, height * 0.5, 760);
      g.addColorStop(0, "#1e1b4b");
      g.addColorStop(0.65, "#09061a");
      g.addColorStop(1, "#020108");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "rgba(129,140,248,0.25)";
      ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) {
        const r = ((time * 80 + i * 160) % 640) + 60;
        ctx.beginPath();
        ctx.arc(width * 0.5, height * 0.5, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (techId === "hakari") {
      const pulse = 0.5 + 0.5 * Math.sin(time * 9);
      const g = ctx.createRadialGradient(width * 0.5, height * 0.5, 40, width * 0.5, height * 0.5, 760);
      g.addColorStop(0, pulse > 0.5 ? "#713f12" : "#14532d");
      g.addColorStop(0.55, "#1a1403");
      g.addColorStop(1, "#070709");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      ctx.strokeStyle = "rgba(250,204,21,0.22)";
      ctx.lineWidth = 2;
      for (let x = 0; x < width; x += 64) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
      }
    } else if (techId === "mahito") {
      const g = ctx.createRadialGradient(width * 0.5, height * 0.5, 50, width * 0.5, height * 0.5, 760);
      g.addColorStop(0, "#3b0764");
      g.addColorStop(0.6, "#140424");
      g.addColorStop(1, "#06020d");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
    } else if (techId === "yuta") {
      const g = ctx.createLinearGradient(0, 0, 0, height);
      g.addColorStop(0, "#1e1b4b");
      g.addColorStop(0.5, "#312e81");
      g.addColorStop(1, "#0f0c29");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
    } else {
      const g = ctx.createLinearGradient(0, 0, width, height);
      g.addColorStop(0, "#042f2e");
      g.addColorStop(0.5, "#0f172a");
      g.addColorStop(1, "#020617");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
    }
  }

  function drawJjkFloor(ctx, width, height, jjk, time) {
    if (!jjk) return;

    // Split-Screen DOMAIN CLASH!
    if (jjk.domainClash) {
      const dc = jjk.domainClash;
      const splitX = width * (0.5 + (dc.tug || 0) * 0.36);
      const tilt = 110;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(splitX + tilt, 0);
      ctx.lineTo(splitX - tilt, height);
      ctx.lineTo(0, height);
      ctx.closePath();
      ctx.clip();
      drawDomainBackground(ctx, width, height, dc.p1Tech, time);
      ctx.restore();

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(splitX + tilt, 0);
      ctx.lineTo(width, 0);
      ctx.lineTo(width, height);
      ctx.lineTo(splitX - tilt, height);
      ctx.closePath();
      ctx.clip();
      drawDomainBackground(ctx, width, height, dc.p2Tech, time);
      ctx.restore();

      // Crackling barrier seam!
      ctx.save();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 5;
      ctx.shadowColor = "#fef08a";
      ctx.shadowBlur = 18;
      ctx.beginPath();
      const segs = 12;
      for (let i = 0; i <= segs; i++) {
        const t = i / segs;
        const sx = splitX + tilt * (1 - 2 * t) + Math.sin(time * 28 + i * 3.1) * 14;
        const sy = t * height;
        if (i === 0) ctx.moveTo(sx, sy);
        else ctx.lineTo(sx, sy);
      }
      ctx.stroke();
      ctx.restore();
      return;
    }

    // Active single Domain background takeover
    if (jjk.domain) {
      drawDomainBackground(ctx, width, height, jjk.domain.techId, time);
      return;
    }

    // Standard 3 Arena backdrops
    if (jjk.arenaId === "jujutsu_high") {
      const g = ctx.createLinearGradient(0, 0, 0, height);
      g.addColorStop(0, "#1c1026");
      g.addColorStop(0.48, "#2b1630");
      g.addColorStop(1, "#120c18");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      // Distant torii silhouette behind top edge
      ctx.fillStyle = "rgba(153,27,27,0.34)";
      ctx.fillRect(width * 0.5 - 260, 22, 520, 18);
      ctx.fillRect(width * 0.5 - 210, 40, 20, 130);
      ctx.fillRect(width * 0.5 + 190, 40, 20, 130);
    } else if (jjk.arenaId === "shinjuku") {
      const g = ctx.createLinearGradient(0, 0, 0, height);
      g.addColorStop(0, "#0b0f1e");
      g.addColorStop(0.55, "#1f152d");
      g.addColorStop(1, "#09070f");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      // Cracked skyline towers
      ctx.fillStyle = "rgba(15,23,42,0.78)";
      const bldgs = [40, 130, 220, 990, 1080, 1170];
      bldgs.forEach((bx, idx) => {
        const bh = 180 + (idx % 3) * 90;
        ctx.fillRect(bx, height - bh, 72, bh);
      });
    } else {
      // Shibuya Station B5F
      const g = ctx.createLinearGradient(0, 0, 0, height);
      g.addColorStop(0, "#090b10");
      g.addColorStop(0.5, "#161a26");
      g.addColorStop(1, "#090b10");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, width, height);
      // Subtle flickering fluorescent strips
      const flicker = Math.sin(time * 21) > 0.92 ? 0.14 : 0.34;
      ctx.fillStyle = "rgba(165,243,252," + flicker + ")";
      ctx.fillRect(140, 16, 220, 6);
      ctx.fillRect(530, 16, 220, 6);
      ctx.fillRect(920, 16, 220, 6);
      // Recessed subway tile grid
      ctx.strokeStyle = "rgba(148,163,184,0.08)";
      ctx.lineWidth = 1;
      for (let x = 0; x < width; x += 48) {
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, height); ctx.stroke();
      }
      for (let y = 0; y < height; y += 48) {
        ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(width, y); ctx.stroke();
      }
    }

    // Floating sakura / cursed ash embers
    for (let i = 0; i < jjk.ambient.length; i++) {
      const p = jjk.ambient[i];
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (jjk.arenaId === "jujutsu_high") {
        ctx.fillStyle = "rgba(244,114,182,0.55)";
        ctx.beginPath(); ctx.ellipse(0, 0, p.sz * 1.3, p.sz * 0.7, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = jjk.curseGrade >= 2 ? "rgba(239,68,68,0.45)" : "rgba(168,85,247,0.38)";
        ctx.fillRect(-p.sz * 0.5, -p.sz * 0.5, p.sz, p.sz);
      }
      ctx.restore();
    }
  }

  function drawJjkDesk(ctx, desk, jjk, time) {
    if (!jjk) return;
    ctx.save();
    // Outer drop shadow
    ctx.fillStyle = "rgba(0,0,0,0.55)";
    roundRect(ctx, desk.left + 8, desk.top + 14, desk.width, desk.height, desk.cornerRadius);
    ctx.fill();

    // Main desk slab gradient per arena or Domain!
    let c1 = "#1c1f29", c2 = "#11131a", border = "#7c3aed";
    if (jjk.domain) {
      border = jjk.domain.color || "#ef4444";
      if (jjk.domain.techId === "gojo") { c1 = "#082f49"; c2 = "#030712"; }
      else if (jjk.domain.techId === "sukuna") { c1 = "#450a0a"; c2 = "#170204"; }
      else if (jjk.domain.techId === "yuji") { c1 = "#18181b"; c2 = "#09090b"; }
      else if (jjk.domain.techId === "megumi") { c1 = "#1e1b4b"; c2 = "#09061a"; }
      else if (jjk.domain.techId === "hakari") { c1 = "#292524"; c2 = "#0c0a09"; }
      else if (jjk.domain.techId === "mahito") { c1 = "#2e1065"; c2 = "#0f0524"; }
      else if (jjk.domain.techId === "yuta") { c1 = "#1e1b4b"; c2 = "#0f172a"; }
      else { c1 = "#134e4a"; c2 = "#042f2e"; }
    } else if (jjk.arenaId === "jujutsu_high") {
      c1 = "#272133"; c2 = "#1a1524"; border = "#b91c1c";
    } else if (jjk.arenaId === "shibuya") {
      c1 = "#262b38"; c2 = "#191c26"; border = "#a855f7";
    } else {
      c1 = "#23232c"; c2 = "#15151d"; border = "#64748b";
    }

    const dg = ctx.createLinearGradient(desk.left, desk.top, desk.right, desk.bottom);
    dg.addColorStop(0, c1);
    dg.addColorStop(1, c2);
    roundRect(ctx, desk.left, desk.top, desk.width, desk.height, desk.cornerRadius);
    ctx.fillStyle = dg;
    ctx.fill();

    // Subtle cursed floor seal lines
    ctx.save();
    roundRect(ctx, desk.left, desk.top, desk.width, desk.height, desk.cornerRadius);
    ctx.clip();

    if (jjk.arenaId === "shibuya" && !jjk.domain) {
      // Two yellow warning lines across subway platform
      ctx.fillStyle = "rgba(250,204,21,0.16)";
      ctx.fillRect(desk.left, desk.cy - 126, desk.width, 6);
      ctx.fillRect(desk.left, desk.cy + 120, desk.width, 6);
    }

    // Center cursed circle seal
    const pulse = 0.22 + 0.1 * Math.sin(time * 2.8);
    ctx.strokeStyle = jjk.domain ? jjk.domain.color : (jjk.curseGrade >= 2 ? "rgba(239,68,68," + pulse + ")" : "rgba(168,85,247," + pulse + ")");
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(desk.cx, desk.cy, 128, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(desk.cx, desk.cy, 96, 0, Math.PI * 2);
    ctx.stroke();

    // Corner sealing talisman strips
    const corners = [
      [desk.left + 12, desk.top + 12, -0.78],
      [desk.right - 12, desk.top + 12, 0.78],
      [desk.left + 12, desk.bottom - 12, 0.78],
      [desk.right - 12, desk.bottom - 12, -0.78]
    ];
    corners.forEach(([cx, cy, ang]) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(-16, -5, 32, 10);
      ctx.fillStyle = "#dc2626";
      ctx.fillRect(-10, -2, 20, 4);
      ctx.restore();
    });

    // Destructible floor craters
    for (let i = 0; i < jjk.craters.length; i++) {
      const cr = jjk.craters[i];
      const cg = ctx.createRadialGradient(cr.x, cr.y, 4, cr.x, cr.y, cr.r);
      cg.addColorStop(0, "rgba(0,0,0,0.72)");
      cg.addColorStop(0.65, "rgba(15,23,42,0.5)");
      cg.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = cg;
      ctx.beginPath(); ctx.arc(cr.x, cr.y, cr.r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(148,163,184,0.34)";
      ctx.lineWidth = 1.5;
      for (let k = 0; k < 6; k++) {
        const a = cr.seed + k * 1.05;
        ctx.beginPath();
        ctx.moveTo(cr.x + Math.cos(a) * cr.r * 0.25, cr.y + Math.sin(a) * cr.r * 0.25);
        ctx.lineTo(cr.x + Math.cos(a) * cr.r * 1.08, cr.y + Math.sin(a) * cr.r * 1.08);
        ctx.stroke();
      }
    }

    ctx.restore();

    // Glowing desk border
    roundRect(ctx, desk.left, desk.top, desk.width, desk.height, desk.cornerRadius);
    ctx.strokeStyle = border;
    ctx.lineWidth = jjk.domain ? 5 : 3.5;
    ctx.shadowColor = border;
    ctx.shadowBlur = jjk.domain ? 20 : 10;
    ctx.stroke();
    ctx.restore();
  }

  function drawJjkBackEntities(ctx, desk, jjk, time) {
    if (!jjk) return;

    // Disaster Curse Telegraphs
    if (jjk.disaster) {
      const dz = jjk.disaster;
      ctx.save();
      const pulse = 0.4 + 0.3 * Math.sin(time * 12);
      const col = dz.kind === "jogo" ? "#f97316" : dz.kind === "hanami" ? "#22c55e" : "#38bdf8";
      ctx.fillStyle = col;
      ctx.globalAlpha = 0.16 + pulse * 0.15;
      ctx.beginPath(); ctx.arc(dz.x, dz.y, dz.r, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 0.9;
      ctx.strokeStyle = col;
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(dz.x, dz.y, dz.r, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.font = "900 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fff";
      ctx.fillText(dz.kind.toUpperCase() + " INCOMING!", dz.x, dz.y);
      ctx.restore();
    }

    // Shibuya Train Telegraph Track
    if (jjk.train && jjk.train.warnTimer > 0) {
      const tr = jjk.train;
      const blink = Math.sin(time * 24) > 0;
      ctx.save();
      ctx.fillStyle = blink ? "rgba(250,204,21,0.22)" : "rgba(239,68,68,0.18)";
      ctx.fillRect(0, tr.y - tr.h * 0.5, 1280, tr.h);
      ctx.strokeStyle = blink ? "#fde047" : "#ef4444";
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 10]);
      ctx.strokeRect(0, tr.y - tr.h * 0.5, 1280, tr.h);
      ctx.setLineDash([]);
      ctx.font = "900 18px system-ui, sans-serif";
      ctx.fillStyle = "#fde047";
      ctx.textAlign = "center";
      ctx.fillText(tr.dir > 0 ? "⚠ SHIBUYA EXPRESS >>>" : "<<< SHIBUYA EXPRESS ⚠", 640, tr.y + 6);
      ctx.restore();
    }

    // Yuta Katana Graveyard Swords
    for (let i = 0; i < jjk.katanaSwords.length; i++) {
      const ks = jjk.katanaSwords[i];
      if (ks.used) continue;
      ctx.save();
      ctx.translate(ks.x, ks.y);
      ctx.rotate(ks.angle);
      ctx.strokeStyle = "#e879f9";
      ctx.shadowColor = "#c084fc";
      ctx.shadowBlur = 12;
      ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(-22, 0); ctx.lineTo(18, 0); ctx.stroke();
      ctx.strokeStyle = "#fde047";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-10, -8); ctx.lineTo(-10, 8); ctx.stroke();
      ctx.restore();
    }

    // Hakari Shutter Doors
    for (let i = 0; i < jjk.shutterDoors.length; i++) {
      const sd = jjk.shutterDoors[i];
      ctx.save();
      ctx.translate(sd.x, sd.y);
      ctx.rotate(sd.angle);
      ctx.fillStyle = "#facc15";
      ctx.strokeStyle = "#09090b";
      ctx.lineWidth = 3;
      roundRect(ctx, -sd.w * 0.5, -sd.h * 0.5, sd.w, sd.h, 4);
      ctx.fill();
      ctx.stroke();
      for (let y = -sd.h * 0.4; y < sd.h * 0.45; y += 16) {
        ctx.beginPath(); ctx.moveTo(-sd.w * 0.5, y); ctx.lineTo(sd.w * 0.5, y); ctx.stroke();
      }
      ctx.restore();
    }

    // Arena Pillars & Shinjuku Floating Rocks
    for (let i = 0; i < jjk.pillars.length; i++) {
      const pl = jjk.pillars[i];
      ctx.save();
      ctx.fillStyle = pl.hitFlash > 0 ? "#fde047" : (pl.kind === "torii" ? "#991b1b" : "#475569");
      ctx.strokeStyle = pl.kind === "torii" ? "#450a0a" : "#1e293b";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(pl.x, pl.y, pl.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#e2e8f0";
      ctx.font = "900 11px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(pl.hp + "/" + pl.maxHp, pl.x, pl.y + 4);
      ctx.restore();
    }
    for (let i = 0; i < jjk.floatingRocks.length; i++) {
      const fr = jjk.floatingRocks[i];
      const bob = Math.sin(fr.phase) * 4;
      ctx.save();
      ctx.translate(fr.x, fr.y + bob);
      ctx.fillStyle = fr.hitFlash > 0 ? "#e2e8f0" : "#334155";
      ctx.strokeStyle = "#94a3b8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-fr.r, -4);
      ctx.lineTo(-fr.r * 0.4, -fr.r);
      ctx.lineTo(fr.r * 0.7, -fr.r * 0.7);
      ctx.lineTo(fr.r, 4);
      ctx.lineTo(fr.r * 0.3, fr.r * 0.9);
      ctx.lineTo(-fr.r * 0.7, fr.r * 0.6);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.restore();
    }

    // Talismans & Sukuna Fingers
    for (let i = 0; i < jjk.talismans.length; i++) {
      const t = jjk.talismans[i];
      const bob = Math.sin(time * 4 + t.phase) * 4;
      ctx.save();
      ctx.translate(t.x, t.y + bob);
      if (t.kind === "finger") {
        // Glowing Sukuna Finger relic!
        ctx.shadowColor = "#ef4444";
        ctx.shadowBlur = 18;
        ctx.fillStyle = "#7f1d1d";
        ctx.strokeStyle = "#fca5a5";
        ctx.lineWidth = 2;
        ctx.rotate(-0.45 + Math.sin(time * 3 + t.phase) * 0.1);
        roundRect(ctx, -18, -6, 36, 12, 6);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#09090b";
        ctx.beginPath(); ctx.moveTo(14, -6); ctx.lineTo(24, 0); ctx.lineTo(14, 6); ctx.closePath(); ctx.fill();
        ctx.font = "900 9px system-ui, sans-serif";
        ctx.fillStyle = "#fde047";
        ctx.textAlign = "center";
        ctx.fillText("FINGER", 0, -13);
      } else {
        // CE Talisman (Ofuda)
        ctx.shadowColor = "#38bdf8";
        ctx.shadowBlur = 14;
        ctx.fillStyle = "#fef3c7";
        ctx.strokeStyle = "#dc2626";
        ctx.lineWidth = 2;
        roundRect(ctx, -9, -15, 18, 30, 3);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#b91c1c";
        ctx.fillRect(-3, -10, 6, 20);
      }
      ctx.restore();
    }

    // Centipede Shadow Serpent
    if (jjk.serpent) {
      for (let i = jjk.serpent.segments.length - 1; i >= 0; i--) {
        const s = jjk.serpent.segments[i];
        ctx.save();
        ctx.fillStyle = i === 0 ? "#4c1d95" : "#1e1b4b";
        ctx.strokeStyle = "#c084fc";
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.arc(s.x, s.y, jjk.serpent.r + (i === 0 ? 4 : -i * 0.6), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        if (i === 0) {
          ctx.fillStyle = "#ef4444";
          ctx.beginPath(); ctx.arc(s.x - 4, s.y - 3, 2.5, 0, Math.PI * 2); ctx.arc(s.x + 4, s.y - 3, 2.5, 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
    }

    // Flyhead Swarms
    for (let i = 0; i < jjk.flyheads.length; i++) {
      const fh = jjk.flyheads[i];
      ctx.save();
      ctx.translate(fh.x, fh.y);
      ctx.fillStyle = fh.hitFlash > 0 ? "#f472b6" : "#09090b";
      ctx.strokeStyle = "#a855f7";
      ctx.lineWidth = 2;
      const wing = Math.sin(time * 24 + fh.phase) * 6;
      ctx.beginPath(); ctx.ellipse(-10, -4 + wing * 0.3, 10, 5, -0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.ellipse(10, -4 - wing * 0.3, 10, 5, 0.5, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0, fh.r * 0.85, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f43f5e";
      ctx.beginPath(); ctx.arc(-4, -2, 2.5, 0, Math.PI * 2); ctx.arc(4, -2, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Transfigured Blobs
    for (let i = 0; i < jjk.blobs.length; i++) {
      const b = jjk.blobs[i];
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.fillStyle = "#7e22ce";
      ctx.strokeStyle = "#f0abfc";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      const s = 1 + Math.sin(b.phase) * 0.14;
      ctx.ellipse(0, 0, b.r * s, b.r / s, b.phase * 0.3, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#09090b";
      ctx.beginPath(); ctx.arc(-6, -4, 3, 0, Math.PI * 2); ctx.arc(7, 2, 3.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Finger Bearer Mini-Boss
    if (jjk.fingerBearer) {
      const fb = jjk.fingerBearer;
      ctx.save();
      ctx.translate(fb.x, fb.y);
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 22;
      ctx.fillStyle = fb.hitFlash > 0 ? "#fca5a5" : "#18181b";
      ctx.strokeStyle = "#dc2626";
      ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(0, 0, fb.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      // Cursed crown horns
      ctx.fillStyle = "#fef2f2";
      ctx.beginPath(); ctx.moveTo(-14, -fb.r + 4); ctx.lineTo(-20, -fb.r - 12); ctx.lineTo(-4, -fb.r + 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(14, -fb.r + 4); ctx.lineTo(20, -fb.r - 12); ctx.lineTo(4, -fb.r + 2); ctx.fill();
      ctx.fillStyle = "#ef4444";
      ctx.beginPath(); ctx.arc(-8, -4, 4, 0, Math.PI * 2); ctx.arc(8, -4, 4, 0, Math.PI * 2); ctx.fill();
      ctx.font = "900 10px system-ui, sans-serif";
      ctx.fillStyle = "#fde047";
      ctx.textAlign = "center";
      ctx.fillText("BEARER " + fb.hp + "/" + fb.maxHp, 0, -fb.r - 16);
      ctx.restore();
    }

    // Limitless Orbs (BLUE, RED, HOLLOW PURPLE!)
    for (let i = 0; i < jjk.limitlessOrbs.length; i++) {
      const o = jjk.limitlessOrbs[i];
      ctx.save();
      const col = o.kind === "blue" ? "#38bdf8" : o.kind === "red" ? "#f43f5e" : "#c084fc";
      ctx.shadowColor = col;
      ctx.shadowBlur = o.kind === "purple" ? 36 : 22;
      const g = ctx.createRadialGradient(o.x, o.y, 4, o.x, o.y, o.r * (o.kind === "purple" ? 1.55 : 1.25));
      g.addColorStop(0, o.kind === "purple" ? "#09090b" : "#ffffff");
      g.addColorStop(0.5, col);
      g.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r * (o.kind === "purple" ? 1.55 : 1.25), 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(o.x, o.y, o.r + Math.sin(time * 12) * 3, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    // Megumi Divine Dogs
    for (let i = 0; i < jjk.divineDogs.length; i++) {
      const dg = jjk.divineDogs[i];
      ctx.save();
      ctx.translate(dg.x, dg.y);
      ctx.rotate(Math.atan2(dg.vy, dg.vx));
      ctx.fillStyle = "#09090b";
      ctx.strokeStyle = "#818cf8";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(22, 0); ctx.lineTo(-14, -12); ctx.lineTo(-6, 0); ctx.lineTo(-14, 12);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#fde047";
      ctx.beginPath(); ctx.arc(8, -4, 2.5, 0, Math.PI * 2); ctx.arc(8, 4, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Sukuna Slash Lanes (Dismantle / Cleave / Fūga)
    for (let i = 0; i < jjk.slashLanes.length; i++) {
      const sl = jjk.slashLanes[i];
      ctx.save();
      if (sl.warnTimer > 0) {
        ctx.strokeStyle = sl.isFuga ? "rgba(251,146,60,0.85)" : "rgba(239,68,68,0.82)";
        ctx.lineWidth = 3;
        ctx.setLineDash([12, 8]);
        ctx.beginPath(); ctx.moveTo(sl.x1, sl.y1); ctx.lineTo(sl.x2, sl.y2); ctx.stroke();
        ctx.setLineDash([]);
      } else {
        ctx.strokeStyle = sl.isFuga ? "#fb923c" : "#fef2f2";
        ctx.shadowColor = sl.isFuga ? "#f97316" : "#ef4444";
        ctx.shadowBlur = 24;
        ctx.lineWidth = sl.width * (sl.activeTimer / 0.24);
        ctx.beginPath(); ctx.moveTo(sl.x1, sl.y1); ctx.lineTo(sl.x2, sl.y2); ctx.stroke();
      }
      ctx.restore();
    }

    // Shibuya Rushing Train (Active)
    if (jjk.train && jjk.train.active) {
      const tr = jjk.train;
      ctx.save();
      ctx.fillStyle = "#e2e8f0";
      ctx.strokeStyle = "#22c55e";
      ctx.lineWidth = 4;
      roundRect(ctx, tr.x, tr.y - tr.h * 0.5, tr.w, tr.h, 8);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#0f172a";
      for (let wx = tr.x + 26; wx < tr.x + tr.w - 30; wx += 54) {
        ctx.fillRect(wx, tr.y - 18, 36, 26);
      }
      ctx.fillStyle = "#fef08a";
      const headX = tr.dir > 0 ? tr.x + tr.w - 10 : tr.x + 2;
      ctx.fillRect(headX, tr.y - 20, 8, 12);
      ctx.fillRect(headX, tr.y + 8, 8, 12);
      ctx.restore();
    }

    // Mahoraga Dharma Wheel (Special Grade!)
    if (jjk.mahoraga && jjk.mahoraga.active) {
      const mh = jjk.mahoraga;
      ctx.save();
      ctx.translate(mh.x, mh.y);
      ctx.shadowColor = "#facc15";
      ctx.shadowBlur = 16 + mh.lastClang * 24;
      ctx.rotate(mh.wheelAngle);
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(0, 0, mh.r, 0, Math.PI * 2); ctx.stroke();
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI * 2) / 8;
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * (mh.r + 8), Math.sin(a) * (mh.r + 8)); ctx.stroke();
        ctx.beginPath(); ctx.arc(Math.cos(a) * (mh.r + 10), Math.sin(a) * (mh.r + 10), 4, 0, Math.PI * 2); ctx.fillStyle = "#fef08a"; ctx.fill();
      }
      ctx.restore();
      const count = Object.keys(mh.adapted || {}).length;
      ctx.save();
      ctx.font = "900 11px system-ui, sans-serif";
      ctx.fillStyle = "#fde047";
      ctx.textAlign = "center";
      ctx.fillText("MAHORAGA WHEEL • " + count + " ADAPTED", mh.x, mh.y + mh.r + 22);
      ctx.restore();
    }
  }

  function drawJjkPen(ctx, pen, isActiveTurn, time, jjk) {
    const f = jjk && jjk.fighters ? jjk.fighters[pen.id] : null;
    if (!f) {
      R.drawPen(ctx, pen, isActiveTurn, time);
      return;
    }

    const tech = f.tech;
    const pDef = f.pen;
    const cAnim = f.curseAnim || 0;
    const len = (pen.length || 136) * (f.warpedTurns > 0 ? 0.68 : 1);
    const wid = (pen.width || 16) * (f.warpedTurns > 0 ? 0.78 : 1);
    const halfL = len * 0.5;
    const halfW = wid * 0.5;

    ctx.save();

    // Simple Domain protective blue ring (stationary!)
    if (f.simpleDomainTurns > 0 && f.simpleDomainPos) {
      ctx.save();
      ctx.strokeStyle = "rgba(125,211,252,0.85)";
      ctx.lineWidth = 3;
      ctx.setLineDash([10, 6]);
      ctx.beginPath(); ctx.arc(f.simpleDomainPos.x, f.simpleDomainPos.y, f.simpleDomainPos.r, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "rgba(56,189,248,0.08)";
      ctx.beginPath(); ctx.arc(f.simpleDomainPos.x, f.simpleDomainPos.y, f.simpleDomainPos.r, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Yuta spectral Rika spirit orbiting behind his pen!
    if (f.techId === "yuta" && !pen.fellOff) {
      const rx = pen.x - Math.cos(pen.angle) * 44 + Math.cos(time * 2.5) * 8;
      const ry = pen.y - Math.sin(pen.angle) * 44 + Math.sin(time * 3.1) * 10;
      ctx.save();
      ctx.fillStyle = "rgba(30,27,75,0.75)";
      ctx.strokeStyle = "#e879f9";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(rx, ry, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#f5d0fe";
      ctx.beginPath(); ctx.arc(rx - 5, ry - 3, 2.5, 0, Math.PI * 2); ctx.arc(rx + 5, ry - 3, 2.5, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }

    // Active turn ring
    if (isActiveTurn) {
      ctx.save();
      ctx.strokeStyle = f.feverTurns > 0 ? "#facc15" : tech.color;
      ctx.lineWidth = 3;
      ctx.setLineDash([9, 6]);
      ctx.globalAlpha = 0.72 + 0.2 * Math.sin(time * 6);
      ctx.beginPath(); ctx.arc(pen.x, pen.y, halfL * 0.85, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    }

    ctx.translate(pen.x, pen.y);
    ctx.rotate(pen.angle);

    // Shadow
    ctx.fillStyle = "rgba(0,0,0,0.42)";
    ctx.beginPath();
    ctx.ellipse(2, 8, halfL * 0.96, halfW * 1.15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cursed Energy Aura wisps around the pen!
    const auraColor = f.feverTurns > 0 ? "#facc15" : (f.zoneStacks > 0 ? "#ef4444" : tech.color);
    if (cAnim > 0.15) {
      ctx.save();
      ctx.shadowColor = auraColor;
      ctx.shadowBlur = 16 + cAnim * 16 + f.fingers * 5 + f.zoneStacks * 6;
      ctx.strokeStyle = auraColor;
      ctx.globalAlpha = (0.38 + 0.28 * Math.sin(time * 9 + pen.id)) * cAnim;
      ctx.lineWidth = 3 + f.zoneStacks;
      roundRect(ctx, -halfL - 5, -halfW - 5, len + 10, wid + 10, 10);
      ctx.stroke();
      ctx.restore();
    }

    // Normal uncursed base pen underneath -> cursed black ink creeps over from tip to tail!
    const normalCol = pen.id === 0 ? "#2563eb" : "#e11d48";
    const bodyW = len * 0.78;
    const tipX = halfL;
    const tailX = -halfL;

    // Base uncursed barrel
    ctx.fillStyle = normalCol;
    roundRect(ctx, tailX, -halfW, bodyW, wid, 5);
    ctx.fill();

    // Cursed jet-black ink creeping across barrel based on cAnim (0 -> 1)!
    if (cAnim > 0) {
      const curseLen = len * cAnim;
      const startX = tipX - curseLen;
      ctx.save();
      roundRect(ctx, tailX, -halfW, len, wid, 5);
      ctx.clip();
      const cg = ctx.createLinearGradient(startX, 0, tipX, 0);
      cg.addColorStop(0, auraColor);
      cg.addColorStop(0.14, "#111118");
      cg.addColorStop(1, "#050508");
      ctx.fillStyle = cg;
      ctx.fillRect(startX, -halfW - 4, curseLen + 6, wid + 8);
      ctx.restore();
    }

    // Weapon-specific silhouette overlays!
    if (pDef.id === "hex_pencil") {
      // Crimson ferrule + sharp graphite tip
      ctx.fillStyle = "#b91c1c";
      ctx.fillRect(tailX, -halfW, 14, wid);
      ctx.fillStyle = "#f5d0a9";
      ctx.beginPath(); ctx.moveTo(tipX - 24, -halfW); ctx.lineTo(tipX, 0); ctx.lineTo(tipX - 24, halfW); ctx.closePath(); ctx.fill();
      ctx.fillStyle = auraColor;
      ctx.beginPath(); ctx.moveTo(tipX - 8, -3); ctx.lineTo(tipX + 2, 0); ctx.lineTo(tipX - 8, 3); ctx.closePath(); ctx.fill();
    } else if (pDef.id === "finger_pen") {
      // Torn white sealing bandages + glowing red eye runes
      ctx.fillStyle = "rgba(241,245,249,0.86)";
      ctx.fillRect(-halfL + 16, -halfW - 1, 9, wid + 2);
      ctx.fillRect(-4, -halfW - 1, 8, wid + 2);
      ctx.fillRect(18, -halfW - 1, 8, wid + 2);
      ctx.fillStyle = "#ef4444";
      ctx.beginPath(); ctx.arc(8, 0, 3.2, 0, Math.PI * 2); ctx.fill();
    } else if (pDef.id === "inverted_spear") {
      // Double-pronged drafting blade tip + silver chain link
      ctx.fillStyle = "#5eead4";
      ctx.beginPath(); ctx.moveTo(tipX - 28, -halfW - 3); ctx.lineTo(tipX + 10, 0); ctx.lineTo(tipX - 28, halfW + 3); ctx.lineTo(tipX - 18, 0); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = "#cbd5e1";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(tailX - 6, 0, 5, 0, Math.PI * 2); ctx.stroke();
    } else if (pDef.id === "playful_cloud") {
      // 3-section crimson-black staff segments w/ gold rings
      ctx.fillStyle = "#991b1b";
      roundRect(ctx, tailX, -halfW - 1, len * 0.28, wid + 2, 4); ctx.fill();
      roundRect(ctx, -len * 0.16, -halfW - 1, len * 0.32, wid + 2, 4); ctx.fill();
      roundRect(ctx, len * 0.22, -halfW - 1, len * 0.28, wid + 2, 4); ctx.fill();
      ctx.fillStyle = "#facc15";
      ctx.fillRect(-len * 0.2, -halfW - 2, 5, wid + 4);
      ctx.fillRect(len * 0.18, -halfW - 2, 5, wid + 4);
    } else if (pDef.id === "split_soul") {
      // Calligraphy brush ink tail
      ctx.fillStyle = "#c084fc";
      ctx.beginPath(); ctx.moveTo(tipX - 16, -halfW); ctx.quadraticCurveTo(tipX + 16, 0, tipX - 16, halfW); ctx.closePath(); ctx.fill();
    } else {
      // Black Rope braided accents
      ctx.strokeStyle = "#a78bfa";
      ctx.lineWidth = 2;
      for (let rx = tailX + 12; rx < tipX - 20; rx += 14) {
        ctx.beginPath(); ctx.moveTo(rx, -halfW); ctx.lineTo(rx + 8, halfW); ctx.stroke();
      }
    }

    // Extra Sukuna Finger crimson curse bands on barrel!
    if (f.fingers > 0) {
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 2;
      for (let i = 0; i < Math.min(4, f.fingers); i++) {
        const bx = -24 + i * 16;
        ctx.beginPath(); ctx.moveTo(bx, -halfW - 1); ctx.lineTo(bx + 4, halfW + 1); ctx.stroke();
      }
    }

    // RCT Armed golden-white halo
    if (f.rctArmed) {
      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, 0, halfL * 0.56, 0, Math.PI * 2); ctx.stroke();
    }

    // Border outline
    ctx.strokeStyle = cAnim > 0.5 ? auraColor : "#f8fafc";
    ctx.lineWidth = 1.6;
    roundRect(ctx, tailX, -halfW, bodyW, wid, 5);
    ctx.stroke();

    ctx.restore();

    // Small tag above pen (CE/Stamina + Fever/Zone)
    if (f.feverTurns > 0 || f.zoneStacks > 0 || f.burnoutTurns > 0) {
      ctx.save();
      ctx.font = "900 10px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = f.feverTurns > 0 ? "#fde047" : f.burnoutTurns > 0 ? "#94a3b8" : "#fda4af";
      const tag = f.feverTurns > 0 ? "777 FEVER!" : f.burnoutTurns > 0 ? "BURNOUT" : "ZONE " + (100 + f.zoneStacks * 5) + "%";
      ctx.fillText(tag, pen.x, pen.y - halfW - 16);
      ctx.restore();
    }
  }

  function drawJjkFrontOverlays(ctx, width, height, jjk, time) {
    if (!jjk) return;

    // 1. Lightning Arcs
    for (let i = 0; i < jjk.lightningArcs.length; i++) {
      const arc = jjk.lightningArcs[i];
      ctx.save();
      ctx.strokeStyle = arc.color;
      ctx.shadowColor = arc.color;
      ctx.shadowBlur = 16;
      ctx.lineWidth = 4 * (arc.life / arc.maxLife);
      ctx.beginPath();
      for (let k = 0; k < arc.pts.length; k++) {
        const pt = arc.pts[k];
        if (k === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 2. Intro Curtain Descent!
    if (jjk.introTimer > 0 && jjk.curtainProgress < 0.99) {
      const dropY = jjk.curtainProgress * height;
      ctx.save();
      ctx.fillStyle = "rgba(3,3,8,0.88)";
      ctx.fillRect(0, 0, width, height - dropY);
      ctx.fillStyle = "#dc2626";
      ctx.font = "900 44px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("帳 • CURTAIN FALLS", width * 0.5, Math.max(80, height * 0.42 - dropY * 0.35));
      ctx.font = "700 16px system-ui, sans-serif";
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText("CURSING PENS...  (CLICK / SPACE TO SKIP)", width * 0.5, height - 42);
      ctx.restore();
    } else if (jjk.introTimer > 0) {
      ctx.save();
      ctx.font = "800 14px system-ui, sans-serif";
      ctx.fillStyle = "rgba(255,255,255,0.8)";
      ctx.textAlign = "center";
      ctx.fillText("CURSING RITUAL...  (CLICK / SPACE TO SKIP)", width * 0.5, height - 38);
      ctx.restore();
    }

    // 3. Skill-based Black Flash Timing Ring!
    if (jjk.blackFlashWindow && !jjk.blackFlashWindow.resolved) {
      const bw = jjk.blackFlashWindow;
      const ratio = Math.max(0, bw.timer / bw.duration);
      ctx.save();
      // Target golden sweet ring
      ctx.strokeStyle = "#facc15";
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(bw.x, bw.y, 44, 0, Math.PI * 2); ctx.stroke();
      // Shrinking red-black ring
      ctx.strokeStyle = "#ef4444";
      ctx.lineWidth = 5;
      ctx.shadowColor = "#ef4444";
      ctx.shadowBlur = 18;
      ctx.beginPath(); ctx.arc(bw.x, bw.y, 26 + ratio * 76, 0, Math.PI * 2); ctx.stroke();
      ctx.font = "900 18px system-ui, sans-serif";
      ctx.fillStyle = "#fff";
      ctx.textAlign = "center";
      ctx.fillText("BLACK FLASH! [SPACE / CLICK]", bw.x, bw.y - 62);
      ctx.restore();
    }

    // 4. Hakari 777 Pachinko Slot Machine Overlay!
    if (jjk.slotMachine) {
      const sm = jjk.slotMachine;
      ctx.save();
      const bx = width * 0.5 - 170;
      const by = 110;
      roundRect(ctx, bx, by, 340, 124, 14);
      ctx.fillStyle = sm.result === "jackpot" ? "rgba(113,63,18,0.96)" : "rgba(15,23,42,0.94)";
      ctx.strokeStyle = sm.result === "jackpot" ? "#facc15" : "#4ade80";
      ctx.lineWidth = 4;
      ctx.fill(); ctx.stroke();
      ctx.font = "900 13px system-ui, sans-serif";
      ctx.fillStyle = "#fde047";
      ctx.textAlign = "center";
      ctx.fillText(sm.result === "jackpot" ? "JACKPOT! 4:11 IMMORTAL FEVER!!" : "IDLE DEATH GAMBLE", width * 0.5, by + 24);
      for (let i = 0; i < 3; i++) {
        const rx = bx + 42 + i * 94;
        roundRect(ctx, rx, by + 38, 68, 68, 8);
        ctx.fillStyle = "#09090b";
        ctx.fill();
        ctx.font = "900 42px system-ui, sans-serif";
        ctx.fillStyle = sm.reels[i] === 7 ? "#facc15" : "#e2e8f0";
        ctx.fillText(String(sm.reels[i]), rx + 34, by + 87);
      }
      ctx.restore();
    }

    // 5. Screen Flash
    if (jjk.screenFlash > 0) {
      ctx.save();
      ctx.fillStyle = jjk.screenFlashColor || "#ef4444";
      ctx.globalAlpha = jjk.screenFlash * 0.35;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    // 6. Manga Impact Frame + Giant Kanji!
    if (jjk.impactFrame) {
      const im = jjk.impactFrame;
      const p = im.timer / im.duration;
      ctx.save();
      ctx.fillStyle = p > 0.6 ? "rgba(255,255,255,0.82)" : "rgba(0,0,0,0.45)";
      ctx.fillRect(0, 0, width, height);
      // Speed lines radiating from impact point
      ctx.strokeStyle = p > 0.6 ? "#09090b" : im.color;
      ctx.lineWidth = 4;
      for (let i = 0; i < 20; i++) {
        const a = (i * Math.PI * 2) / 20 + time * 4;
        ctx.beginPath();
        ctx.moveTo(im.cx + Math.cos(a) * 110, im.cy + Math.sin(a) * 110);
        ctx.lineTo(im.cx + Math.cos(a) * 860, im.cy + Math.sin(a) * 860);
        ctx.stroke();
      }
      ctx.font = "900 132px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = p > 0.6 ? "#09090b" : im.color;
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 6;
      ctx.strokeText(im.kanji, width * 0.5, height * 0.5);
      ctx.fillText(im.kanji, width * 0.5, height * 0.5);
      ctx.restore();
    }

    // 7. Domain Expansion Manga Cut-In Banner!
    if (jjk.domainCutIn) {
      const ci = jjk.domainCutIn;
      const alpha = Math.min(1, ci.timer * 2.2);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(width * 0.5, height * 0.24);
      ctx.rotate(-0.04);
      roundRect(ctx, -330, -48, 660, 96, 8);
      ctx.fillStyle = "#09090b";
      ctx.strokeStyle = ci.color;
      ctx.lineWidth = 4;
      ctx.fill(); ctx.stroke();
      ctx.font = "900 14px system-ui, sans-serif";
      ctx.fillStyle = ci.color;
      ctx.textAlign = "center";
      ctx.fillText(ci.text, 0, -24);
      ctx.font = "900 34px system-ui, sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(ci.kanji + "  —  " + ci.sub, 0, 18);
      ctx.restore();
    }
  }

  R.drawJjkFloor = drawJjkFloor;
  R.drawJjkDesk = drawJjkDesk;
  R.drawJjkBackEntities = drawJjkBackEntities;
  R.drawJjkPen = drawJjkPen;
  R.drawJjkFrontOverlays = drawJjkFrontOverlays;
})(window);
