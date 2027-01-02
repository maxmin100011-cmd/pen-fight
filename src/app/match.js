/**
 * src/app/match.js
 * Event arena setup, classic table spawning, rooftop presents/chimneys, round pen spawning, aim reset, and match lifecycle.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const App = (PenFight.App = PenFight.App || {});
  const { Physics, Audio, Renderer, Heist, Rooftop, PaintTank, Pirates, JJK, Training } = PenFight;

  // ---------------- ROUND & MATCH SETUP ----------------

  function setupEventArena() {
    App.state.ball = null;
    if (App.isFootballMode()) {
      const desk = Physics.DESK;
      App.state.ball = Physics.createBall(desk.cx, desk.cy);
    }
    App.state.blackHole = null;
    App.state.wormholes = null;
    App.state.lavaDesk = null;
    App.state.collapsePhase = 1;
    App.state.whiteHoleTurns = 0;
    App.state.lavaCycleCounter = 0;
    App.state.lavaDelayTurns = 0;

    if (App.isPaintTankMode() && PaintTank) {
      const pt = PaintTank.getSnapshot();
      App.els.eventMeterEl.classList.remove("hidden");
      const actTag = pt && pt.adventureMode ? pt.shortTitle + "  •  " : "";
      const rimTag = App.state.openingProtected
        ? "LID LOCKED (" + Math.max(0, 2 - (pt ? pt.flickCount : 0)) + " LEFT)"
        : "TIDE " + (pt ? pt.tidePct : 54) + "%";
      const mixTag = "MIX " + (pt ? pt.roundMixCharge : 0) + "/3";
      const bossTag = pt && pt.maxBossArmor > 0 ? "  •  ARMOR " + pt.bossArmor + "/" + pt.maxBossArmor : "";
      App.els.eventMeterEl.textContent = actTag + rimTag + "  •  " + mixTag + bossTag;
      return;
    }
    if (App.isTrainingMode() && Training) {
      const tr = Training.getSnapshot();
      App.els.eventMeterEl.classList.remove("hidden");
      if (tr) {
        const tm = tr.telemetry;
        const oppTag = tr.options && tr.options.cpuEnabled ? " • VS " + tr.cpuLevelLabel.toUpperCase() : "";
        const gTag = tr.options && tr.options.showSpinGuides ? " • GUIDES ON (G)" : " • GUIDES OFF (G)";
        App.els.eventMeterEl.textContent =
          tr.icon + " " + tr.label.toUpperCase() + oppTag +
          "  •  HITS: " + tr.hits + "/" + tr.attempts +
          "  •  PWR " + tm.powerPct + "%" +
          "  •  SPIN " + (tm.spin > 0 ? "+" : "") + tm.spin +
          "  •  CURVE " + tm.curvePx + "px" + gTag;
      }
      return;
    }
    if (App.isPiratesMode() && Pirates) {
      const pr = Pirates.getSnapshot();
      App.els.eventMeterEl.classList.remove("hidden");
      App.els.eventMeterEl.textContent =
        (pr ? pr.weatherLabel : "CARIBBEAN BREEZE") +
        "  •  " + (App.state.openingProtected ? "SAFE OPENING" : "HULL EDGE LIVE!") +
        (pr && pr.cannonTelegraph ? "  •  CANNON INCOMING!" : "");
      return;
    }
    if (App.isJjkMode() && JJK) {
      App.els.eventMeterEl.classList.add("hidden");
      return;
    }
    if (App.isBlackHoleMode()) {
      const desk = Physics.DESK;
      App.state.blackHole = {
        x: desk.cx,
        y: desk.cy,
        horizon: 34,
        strength: 430,
        whiteHole: false
      };
      App.spawnWormholePair();
    } else if (App.isLavaMode()) {
      App.state.lavaDesk = Physics.makeDesk(
        Physics.DESK.x,
        Physics.DESK.y,
        Physics.DESK.width,
        Physics.DESK.height,
        Physics.DESK.cornerRadius
      );
    }

    // Batch 1 arena seeding (Ice, Hell, Football)
    const bDesk = Physics.DESK;
    App.state.batch1.iceCrystals = [];
    App.state.batch1.iceCracks = [];
    App.state.batch1.solarWind = null;
    App.state.batch1.soulEmbers = [];
    App.state.batch1.hellfireRing = { active: false, radius: 420 };
    App.state.batch1.footPads = [];
    App.state.batch1.footCorners = [];
    App.state.batch1.footStrike = [0, 0];

    if (App.getActiveEvent() === "frozen") {
      App.state.batch1.iceCrystals = [
        { x: bDesk.cx, y: bDesk.top + bDesk.height * 0.28, r: 24, hitFlash: 0 },
        { x: bDesk.cx, y: bDesk.bottom - bDesk.height * 0.28, r: 24, hitFlash: 0 }
      ];
      App.state.batch1.iceCracks = [
        { x: bDesk.left + bDesk.width * 0.34, y: bDesk.cy + 58, r: 34, stage: 0, cooldown: 0 },
        { x: bDesk.right - bDesk.width * 0.34, y: bDesk.cy - 58, r: 34, stage: 0, cooldown: 0 }
      ];
      App.state.batch1.solarWind = { angle: 0, label: "E", active: false };
    } else if (App.isJjkMode() && JJK) {
      const js = JJK.getSnapshot();
      App.els.gameoverCard.classList.remove("hell-victory");
      winnerBadgeEl.textContent = "JUJUTSU KAISEN";
      winnerTitleEl.textContent = winnerIdx === 0 ? "CURSED VICTORY!" : "EXORCIZED!";
      winnerTitleEl.style.color = winnerIdx === 0 ? "#ef4444" : "#c084fc";
      finalScoreEl.textContent = (App.state.scores[0] || 0) + " – " + (App.state.scores[1] || 0);
      stat1Label.textContent = "Black Flashes";
      stat2Label.textContent = "Curses Slain";
      stat3Label.textContent = "Fingers Eaten";
      statHitEl.textContent = String(js ? js.totalBlackFlashes : 0);
      statTurnsEl.textContent = String(js ? js.totalCursesSlain : 0);
      statReplaysEl.textContent = String(js ? js.fighters[0].fingers : 0);
      Audio.playMatchWin();
    } else if (App.isFootballMode()) {
      App.state.batch1.footPads = [
        { x: bDesk.cx, y: bDesk.top + 54, w: 150, h: 28, dir: 1 },
        { x: bDesk.cx, y: bDesk.bottom - 54, w: 150, h: 28, dir: -1 }
      ];
      App.state.batch1.footCorners = [
        { x: bDesk.left + 22, y: bDesk.top + 22, r: 32 },
        { x: bDesk.right - 22, y: bDesk.top + 22, r: 32 },
        { x: bDesk.left + 22, y: bDesk.bottom - 22, r: 32 },
        { x: bDesk.right - 22, y: bDesk.bottom - 22, r: 32 }
      ];
    }

    // Batch 2 arena seeding (Black Hole, Lava, Titan)
    App.state.batch2.twinHole = null;
    App.state.batch2.slingshotCooldown = {};
    App.state.batch2.basaltPillars = [];
    App.state.batch2.magmaGeyser = null;
    App.state.batch2.titanCore = null;
    App.state.batch2.titanPhaseLabel = App.isTitanMode() ? "FORGE SLAM" : "";
    if (App.isLavaMode()) {
      App.state.batch2.basaltPillars = [
        { x: bDesk.left + bDesk.width * 0.30, y: bDesk.cy, r: 24, hitFlash: 0 },
        { x: bDesk.right - bDesk.width * 0.30, y: bDesk.cy, r: 24, hitFlash: 0 }
      ];
    }
  }

  function spawnClassicTable(desk) {
    const humans = App.settings.classicHumans;
    const total = App.getClassicTotalPens();
    const solo = total <= 1;
    const count = solo ? 2 : total;
    const pens = [];

    if (count === 2) {
      const spots = [
        { x: desk.left + desk.width * 0.2, y: desk.cy, ang: 0 },
        { x: desk.right - desk.width * 0.2, y: desk.cy, ang: Math.PI }
      ];
      for (let i = 0; i < 2; i++) {
        const pen = Physics.createPen(
          i,
          spots[i].x,
          spots[i].y + (Math.random() - 0.5) * 70,
          spots[i].ang + (Math.random() - 0.5) * 0.3,
          Renderer.PRACTICE_PALETTES[i]
        );
        if (solo && i === 1) pen.isTarget = true;
        else if (i >= humans) pen.isCpu = true;
        pens.push(pen);
      }
    } else {
      const rx = desk.width * 0.34;
      const ry = desk.height * 0.3;
      for (let i = 0; i < count; i++) {
        const ang = Math.PI + (i * Math.PI * 2) / count;
        const pen = Physics.createPen(
          i,
          desk.cx + Math.cos(ang) * rx,
          desk.cy + Math.sin(ang) * ry,
          Math.atan2(-Math.sin(ang), -Math.cos(ang)),
          Renderer.PRACTICE_PALETTES[i % Renderer.PRACTICE_PALETTES.length]
        );
        if (i >= humans) pen.isCpu = true;
        pens.push(pen);
      }
    }

    App.state.pens = pens;
  }

  function nextFootballPen(team) {
    const members = App.state.pens.map((p, i) => ({ p, i })).filter((entry) => entry.p.team === team).map((entry) => entry.i);
    if (members.length === 0) return 0;
    const ptr = App.state.footballPtr[team] % members.length;
    App.state.footballPtr[team] += 1;
    return members[ptr];
  }

  function applyPresentEffect(penIdx, present) {
    if (!present || present.opened || !Rooftop) return;
    present.opened = true;
    Rooftop.removePresent(present.id);
    const collector = App.state.pens[penIdx] || App.state.pens[0];
    const isCoal = present.type === "coal_tnt" || present.type === "wind_flip";
    Rooftop.recordGiftOpened(isCoal);

    if (present.type === "coal_tnt") {
      Audio.playCoalBoom();
      App.triggerRadialBlast(present.x, present.y, 290, 520, -1, "#fb923c", "TNT COAL BOOM!");
      App.particles.spawnCosmicBurst(present.x, present.y, "#fde047", 170);
      App.triggerShake(16);
      return;
    }

    Audio.playGiftPop(present.type !== "wind_flip");

    if (present.type === "rocket") {
      collector.meteorBoost = true;
      Physics.updatePenInertia(collector, 1.55);
      collector.vx *= 1.45;
      collector.vy *= 1.45;
      App.particles.spawnCosmicBurst(present.x, present.y, "#ef4444", 125);
      App.particles.spawnCallout(collector.x, collector.y - 32, "REINDEER ROCKET!", "#fde047");
    } else if (present.type === "giant") {
      collector.giantTurns = 2;
      Physics.setPenScale(collector, 1.65, 1.35, 1.7);
      App.particles.spawnCosmicBurst(present.x, present.y, "#f472b6", 130);
      App.particles.spawnCallout(collector.x, collector.y - 32, "CANDY GIANT!", "#fbcfe8");
    } else if (present.type === "shield") {
      collector.shieldActive = true;
      App.particles.spawnCosmicBurst(present.x, present.y, "#2dd4bf", 125);
      App.particles.spawnCallout(collector.x, collector.y - 32, "SNOWGLOBE SHIELD!", "#ccfbf1");
    } else if (present.type === "glue") {
      Rooftop.addGluePatch(present.x, present.y);
      App.particles.spawnCosmicBurst(present.x, present.y, "#f472b6", 110);
      App.particles.spawnCallout(present.x, present.y - 28, "PEPPERMINT GLUE!", "#fce7f3");
    } else if (present.type === "frost") {
      App.particles.spawnCosmicBurst(present.x, present.y, "#38bdf8", 135);
      for (let i = 0; i < App.state.pens.length; i++) {
        if (i !== penIdx && !App.state.pens[i].fellOff) {
          App.state.pens[i].frozenTurns = 1;
          App.particles.spawnCosmicBurst(App.state.pens[i].x, App.state.pens[i].y, "#bae6fd", 90);
        }
      }
      App.particles.spawnCallout(present.x, present.y - 30, "FROST NOVA!", "#e0f2fe");
    } else if (present.type === "wind_flip") {
      const w = Rooftop.rotateWind(true);
      Audio.playWindGust();
      App.particles.spawnCosmicBurst(present.x, present.y, "#a78bfa", 135);
      App.particles.spawnCallout(present.x, present.y - 30, "GALE FLIP! " + w.levelLabel + " " + w.dirLabel, "#ddd6fe");
      App.updateRooftopHud();
    } else if (present.type === "star") {
      collector.shieldActive = true;
      collector.meteorBoost = true;
      Audio.playMidnightBell();
      App.triggerRadialBlast(present.x, present.y, 330, 500, penIdx, "#fde047", "NORTH STAR SURGE!");
    }
  }

  function checkRooftopChimneys() {
    if (!App.isRooftopMode() || !Rooftop) return;
    const snap = Rooftop.getSnapshot();
    if (!snap || !snap.chimneys || snap.chimneys.length !== 2) return;

    for (let i = 0; i < App.state.pens.length; i++) {
      const pen = App.state.pens[i];
      if (pen.fellOff || pen.warpCooldown > 0) continue;
      for (let c = 0; c < 2; c++) {
        const src = snap.chimneys[c];
        if (Math.hypot(pen.x - src.x, pen.y - src.y) < src.radius) {
          if (snap.chimneyMode === "furnace" && !App.state.openingProtected) {
            if (pen.shieldActive) {
              pen.shieldActive = false;
              const ang = Math.atan2(pen.y - src.y, pen.x - src.x) || 0;
              pen.x = src.x + Math.cos(ang) * (src.radius + 26);
              pen.y = src.y + Math.sin(ang) * (src.radius + 26);
              pen.vx = Math.cos(ang) * 440;
              pen.vy = Math.sin(ang) * 440;
              pen.warpCooldown = 0.6;
              Audio.playShieldSave();
              App.particles.spawnCosmicBurst(pen.x, pen.y, "#2dd4bf", 140);
              App.particles.spawnCallout(pen.x, pen.y - 30, "SNOWGLOBE SAVE!", "#ccfbf1");
              App.triggerShake(10);
            } else {
              pen.fellOff = true;
              pen.voidFell = true;
              pen.voidCenter = { x: src.x, y: src.y };
              pen.fallTime = 0;
              Audio.playCoalBoom();
              App.particles.spawnCosmicBurst(src.x, src.y, "#fb923c", 160);
              App.particles.spawnCallout(src.x, src.y - 32, "FURNACE KO!", "#fde047");
              App.triggerShake(13);
              App.triggerSlowMo(src.x, src.y);
            }
          } else {
            const dst = snap.chimneys[1 - c];
            const spd = Math.max(420, Math.hypot(pen.vx, pen.vy) * 1.6);
            const ang = Math.atan2(pen.vy, pen.vx);
            pen.x = dst.x + Math.cos(ang) * (dst.radius + 14);
            pen.y = dst.y + Math.sin(ang) * (dst.radius + 14);
            pen.vx = Math.cos(ang) * spd;
            pen.vy = Math.sin(ang) * spd;
            pen.warpCooldown = 0.65;
            Audio.playChimneyWarp();
            App.particles.spawnCosmicBurst(src.x, src.y, "#94a3b8", 90);
            App.particles.spawnCosmicBurst(dst.x, dst.y, "#67e8f9", 120);
            App.particles.spawnCallout(dst.x, dst.y - 34, "HO-HO-WHOA!", "#fef08a");
            App.triggerShake(9);
            const res = Rooftop.onChimneyWarp();
            if (res.mode === "warning") {
              App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.28, "CHIMNEY HEATING!", "#fdba74");
            } else if (res.mode === "furnace") {
              Audio.playCoalBoom();
              App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.28, "FURNACE SUDDEN DEATH!", "#fca5a5");
            }
            App.updateRooftopHud();
          }
          break;
        }
      }
    }
  }

  function spawnRoundPens() {
    const desk = App.getActiveDesk();

    if (App.isFootballMode()) {
      const format = App.settings.footballFormat;
      const blueSlots = [0];
      const redSlots = [1];
      if (format === "2v1") blueSlots.push(2);
      if (format === "2v2") redSlots.push(3);
      const pens = [];
      const makeTeam = (team, slotIndexes) => {
        for (let j = 0; j < slotIndexes.length; j++) {
          const slot = slotIndexes[j];
          const y = slotIndexes.length > 1 ? desk.cy + (j === 0 ? -110 : 110) : desk.cy;
          const x = team === 0 ? desk.left + 170 : desk.right - 170;
          const angle = team === 0 ? 0 : Math.PI;
          const palette = team === 0
            ? (slot === 0 ? Renderer.PEN_PALETTES.p1 : Renderer.COOP_PALETTES[2])
            : (slot === 1 ? Renderer.PEN_PALETTES.p2 : Renderer.PRACTICE_PALETTES[3]);
          const pen = Physics.createPen(pens.length, x, y, angle, palette);
          pen.team = team;
          pen.isCpu = App.settings.footballSlots[slot] === "cpu";
          pens.push(pen);
        }
      };
      makeTeam(0, blueSlots);
      makeTeam(1, redSlots);
      App.state.pens = pens;
      return;
    }

    if (App.isHellMode()) {
      const pens = [];
      pens.push(Physics.createPen(0, desk.left + 150, desk.cy, 0, Renderer.PEN_PALETTES.p1));
      const cpuSpots = [
        { x: desk.right - 150, y: desk.cy - 165, ang: Math.PI + 0.25 },
        { x: desk.right - 235, y: desk.cy - 85, ang: Math.PI + 0.1 },
        { x: desk.right - 135, y: desk.cy, ang: Math.PI },
        { x: desk.right - 235, y: desk.cy + 85, ang: Math.PI - 0.1 },
        { x: desk.right - 150, y: desk.cy + 165, ang: Math.PI - 0.25 }
      ];
      for (let i = 0; i < 5; i++) {
        pens.push(
          Physics.createPen(
            i + 1,
            cpuSpots[i].x,
            cpuSpots[i].y,
            cpuSpots[i].ang,
            Renderer.HELL_CPU_PALETTES[i]
          )
        );
      }
      App.state.pens = pens;
      return;
    }

    if (App.isTitanMode()) {
      const pens = [];
      const humanCount = App.getTitanBossIndex();
      const ySpread = humanCount === 3 ? 135 : humanCount === 2 ? 105 : 0;
      for (let i = 0; i < humanCount; i++) {
        const yOff = humanCount === 1 ? 0 : -ySpread + (i * 2 * ySpread) / (humanCount - 1);
        const ang = humanCount === 1 ? 0 : -yOff * 0.0018;
        pens.push(
          Physics.createPen(
            i,
            desk.left + 165,
            desk.cy + yOff,
            ang,
            Renderer.COOP_PALETTES[i]
          )
        );
      }

      const boss = Physics.createPen(
        pens.length,
        desk.right - 220,
        desk.cy,
        Math.PI,
        Renderer.TITAN_PALETTE
      );
      boss.isBoss = true;
      Physics.setPenScale(boss, 2.0, 1.6, 2.65);
      pens.push(boss);
      App.state.pens = pens;
      return;
    }

    if (App.isTrainingMode() && Training) {
      const sp = Training.getSpawnConfig(desk);
      const p1 = Physics.createPen(0, sp.player.x, sp.player.y, sp.player.angle, Renderer.PEN_PALETTES.p1);
      p1.isCpu = false;
      const pens = [p1];
      if (sp.cpu) {
        const cpuPen = Physics.createPen(1, sp.cpu.x, sp.cpu.y, sp.cpu.angle, Renderer.PEN_PALETTES.p2);
        cpuPen.isCpu = true;
        pens.push(cpuPen);
      } else {
        for (let i = 0; i < sp.dummies.length; i++) {
          const dm = sp.dummies[i];
          const dummy = Physics.createPen(i + 1, dm.x, dm.y, dm.angle, Renderer.PRACTICE_PALETTES[(i + 1) % Renderer.PRACTICE_PALETTES.length]);
          dummy.isTarget = true;
          pens.push(dummy);
        }
      }
      App.state.pens = pens;
      return;
    }

    if (App.isClassicMode()) {
      App.spawnClassicTable(desk);
      return;
    }

    if (App.isPaintTankMode() && PaintTank) {
      const sY = PaintTank.getSurfaceY(desk);
      const act = PaintTank.getAct();
      const rivalPal = App.isPaintTankAdventure() && act && act.rivalPalette
        ? act.rivalPalette
        : Renderer.PEN_PALETTES.p2;
      const p1 = Physics.createPen(0, desk.left + 195, sY + 2, 0, Renderer.PEN_PALETTES.p1);
      const p2 = Physics.createPen(1, desk.right - 195, sY - 2, Math.PI, rivalPal);
      p1.isCpu = false;
      p2.isCpu = App.getActiveMode() === "cpu";
      if (App.isPaintTankAdventure() && act && act.bossArmor > 0) {
        p2.isBoss = true;
        Physics.setPenScale(p2, 1.32, 1.18, 1.65);
      }
      App.state.pens = [p1, p2];
      return;
    }

    if (App.isRooftopMode() && Rooftop) {
      const r = Rooftop.getSnapshot();
      const rivalKey = r && r.adventureMode ? r.rivalKind : "snowman";
      const p1 = Physics.createPen(0, desk.left + 150, desk.cy + (Math.random() - 0.5) * 60, 0, Renderer.PEN_PALETTES.p1);
      const p2 = Physics.createPen(1, desk.right - 150, desk.cy + (Math.random() - 0.5) * 60, Math.PI, Renderer.ROOFTOP_PALETTES[rivalKey] || Renderer.PEN_PALETTES.p2);
      if (r && r.maxBossArmor > 0) {
        p2.isBoss = true;
        Physics.setPenScale(p2, 1.45, 1.25, 1.85);
      }
      App.state.pens = [p1, p2];
      return;
    }

    // Standard 2-pen setup (Arena, Frozen, Black Hole, Lava)
    const jitterY1 = (Math.random() - 0.5) * 90;
    const jitterY2 = (Math.random() - 0.5) * 90;
    const offsetSide = App.isBlackHoleMode() ? 135 : 165;

    const p1 = Physics.createPen(
      0,
      desk.left + offsetSide,
      desk.cy + jitterY1,
      (Math.random() - 0.5) * 0.45,
      Renderer.PEN_PALETTES.p1
    );
    const p2 = Physics.createPen(
      1,
      desk.right - offsetSide,
      desk.cy + jitterY2,
      Math.PI + (Math.random() - 0.5) * 0.45,
      Renderer.PEN_PALETTES.p2
    );

    App.state.pens = [p1, p2];
  }

  function resetAimInputs() {
    App.state.mouseDrag.active = false;
    App.state.mouseDrag.power = 0;
    App.activePointerId = null;
    App.setCancelAimVisible(false);
    App.state.kbd.active = false;
    App.state.kbd.charging = false;
    App.state.kbd.power = 0;
    App.state.kbd.chargeDir = 1;
    App.state.spinLevel = 0;
    App.state.titanSelectedPower = null;

    if (App.state.pens.length >= 2) {
      const me = App.state.pens[App.state.activeIdx];
      if (App.isFootballMode() && App.state.ball) {
        App.state.kbd.angle = Math.atan2(App.state.ball.y - me.y, App.state.ball.x - me.x);
      }
      let opp = null;
      let bestD = Infinity;
      for (let i = 0; i < App.state.pens.length; i++) {
        if (i === App.state.activeIdx || App.state.pens[i].fellOff) continue;
        const d = Math.hypot(App.state.pens[i].x - me.x, App.state.pens[i].y - me.y);
        if (d < bestD) {
          bestD = d;
          opp = App.state.pens[i];
        }
      }
      if (opp) {
        App.state.kbd.angle = Math.atan2(opp.y - me.y, opp.x - me.x);
      }
      if (App.isFootballMode() && App.state.ball) {
        App.state.kbd.angle = Math.atan2(App.state.ball.y - me.y, App.state.ball.x - me.x);
      }
    }

    App.state.cpuState.timer = 0;
    App.state.cpuState.planned = null;
    App.state.cpuState.aimProgress = 0;
    App.state.turnTimeLeft = App.getActiveTurnSeconds();
    App.state.lastTickMark = null;
  }

  function startRound() {
    App.particles.clear();
    App.setupEventArena();
    App.spawnRoundPens();
    App.state.orbs = [];

    App.state.turnPhase = "aim";
    App.state.roundTurns = 0;
    App.state.ringOutTimes = {};
    App.state.openingProtected = App.isFootballMode() || App.isTrainingMode() ? false : (App.isClassicMode() ? !!App.settings.classicOpening : true);
    App.state.lastFlickSpin = 0;
    App.state.lastFlickOwner = -1;
    App.state.cpuQueue = [];
    App.state.skipNextCpuWave = false;
    App.state.bossQuakeArmed = false;
    App.state.roundOutcome = null;
    App.state.timeScale = 1;
    App.state.slowMoTimer = 0;
    App.state.camera.zoom = 1;
    App.state.camera.targetZoom = 1;
    App.state.camera.focusX = App.WIDTH * 0.5;
    App.state.camera.focusY = App.HEIGHT * 0.5;
    App.state.camera.targetFocusX = App.WIDTH * 0.5;
    App.state.camera.targetFocusY = App.HEIGHT * 0.5;
    App.state.camera.shakeMag = 0;

    if (App.isFootballMode()) {
      App.state.footballPtr = [0, 0];
      App.state.ballTouched = false;
      App.state.ballIdleTurns = 0;
      App.state.activeIdx = App.nextFootballPen(App.state.footballKickoff);
    } else if (App.isHeistMode() && Heist) {
      Heist.resetRound(App.getActiveDesk());
      App.state.activeIdx = 0;
    } else if (App.isRooftopMode() && Rooftop) {
      Rooftop.setupAct(App.getActiveDesk(), App.state.roundNum > 1 || !!App.state.rooftopKeepStats);
      App.state.rooftopKeepStats = false;
      App.state.activeIdx = 0;
      Rooftop.startSleighFlyby(1, null);
      Audio.playSleighBells();
    } else if (App.isPaintTankMode() && PaintTank) {
      PaintTank.reset(App.getActiveDesk(), App.state.roundNum > 1);
      App.state.activeIdx = App.isPaintTankAdventure() ? 0 : App.state.startingIdx;
    } else if (App.isPiratesMode() && Pirates) {
      Pirates.reset(App.getActiveDesk());
      App.state.activeIdx = App.state.startingIdx;
    } else if (App.isJjkMode() && JJK) {
      JJK.reset(App.getActiveDesk(), {
        p1Pen: App.settings.jjkPen,
        p1Tech: App.settings.jjkTech,
        arena: App.settings.jjkArena,
        intensity: App.settings.jjkIntensity
      });
      // Apply cursed pen mass scale to both pens!
      const jSnap = JJK.getSnapshot();
      if (jSnap) {
        for (let i = 0; i < Math.min(2, App.state.pens.length); i++) {
          const pDef = jSnap.fighters[i].pen;
          Physics.setPenScale(App.state.pens[i], 1, 1, pDef.massMult);
        }
      }
      App.state.activeIdx = App.state.startingIdx;
    } else if (App.isTrainingMode() && Training) {
      Training.reset(App.settings.trainingOptions || App.settings.trainingDrill || "spin", App.getActiveDesk());
      App.state.activeIdx = 0;
      const hg = document.getElementById("btn-hud-guides");
      if (hg) {
        hg.classList.remove("hidden");
        const dot = hg.querySelector(".state-dot");
        const snap = Training.getSnapshot();
        if (dot && snap) dot.classList.toggle("on", !!snap.options.showSpinGuides);
      }
    } else {
      App.state.activeIdx = App.isHellMode() || App.isTitanMode() ? 0 : App.state.startingIdx;
    }
    if (Audio && Audio.setPirateBgm) Audio.setPirateBgm(App.isPiratesMode());
    if (Audio && Audio.setJjkBgm) Audio.setJjkBgm(App.isJjkMode(), false);
    if (Audio && Audio.setHeistBgm) Audio.setHeistBgm(App.isHeistMode(), 1);
    App.resetAimInputs();
    App.updateHud();
  }

  function startNewMatch() {
    Audio.unlock();
    if (App.isClassicMode()) {
      App.state.scores = new Array(Math.max(1, App.getClassicTotalPens())).fill(0);
    } else {
      App.state.scores = [0, 0];
    }
    App.state.roundNum = 1;
    App.state.footballKickoff = 0;
    App.state.arenaSpinKo = false;
    App.state.rooftopRetryAct = false;
    App.state.rooftopKeepStats = false;
    if (App.isHeistMode() && Heist) {
      Heist.resetMatch({
        crewId: App.settings.heistCrew,
        locationId: App.settings.heistLocation,
        mode2p: App.settings.heistMode === "p2"
      }, App.getActiveDesk());
    }
    if (App.isRooftopMode() && Rooftop) {
      const startAct = typeof App.state.rooftopStartAct === "number" ? App.state.rooftopStartAct : 0;
      App.state.rooftopStartAct = null;
      Rooftop.resetMatch(App.isRooftopAdventure(), startAct);
      if (startAct > 0) App.state.rooftopKeepStats = true;
    }
    if (App.isPaintTankMode() && PaintTank) {
      PaintTank.resetMatch(App.isPaintTankAdventure(), 0);
    }
    App.state.startingIdx = 0;
    App.state.bossArmor = 3;
    App.state.titanCharges = App.cfg.TITAN_POWER_CHARGES[App.getActiveDifficulty()] || 4;
    App.state.titanSelectedPower = null;
    App.state.powerMode.heavy = false;
    App.state.powerMode.boost = false;
    App.state.stats = {
      strongestHit: 0,
      turns: 0,
      replays: 0,
      orbsGrabbed: 0,
      multiKOs: 0,
      playerHeavy: false
    };
    App.state.screen = "playing";

    App.els.menuOverlay.classList.add("hidden");
    App.els.pauseOverlay.classList.add("hidden");
    App.els.gameoverOverlay.classList.add("hidden");
    App.els.gameoverCard.classList.remove("hell-victory");
    App.els.hudEl.classList.remove("hidden");
    App.els.controlBarEl.classList.remove("hidden");

    App.els.controlBarEl.textContent = App.isTouchDevice
      ? App.isHellMode()
        ? "Pull back to Flick • Tap −/+ Spin • Heavy / Boost buttons below"
        : App.isTitanMode()
        ? "Pull back to Flick • Tap −/+ Spin • Squad Power buttons below"
        : App.isRooftopMode()
        ? "Pull back to Flick • Ride the Blizzard Wind • Chimney Warps → KO"
        : App.isPaintTankMode()
        ? "Side-View Paint Tank • Launch Over OPEN TOP to KO!"
        : "Pull back from your pen to Flick • Tap −/+ for Spin"
      : App.isHellMode()
      ? "Drag or Arrows+Space to Flick • [1] Heavy • [2] Boost • Q/E or Scroll for Spin • R Restart • F11 Fullscreen"
      : App.isTitanMode()
      ? "Drag or Arrows+Space to Flick • Keys [1-5] Squad Powers • Q/E or Scroll for Spin • R Restart • F11 Fullscreen"
      : App.isRooftopMode()
      ? "Drag or Arrows+Space to Flick • Ride the Blizzard Wind! • Slam Gifts to Pop • Chimney Warps → Furnace KO • R Restart"
      : App.isPaintTankMode()
      ? "Side-View Paint Tank • Collide to Blend Paint Ribbons • Walls Bounce — Launch Over OPEN TOP to KO! • R Restart"
      : "Drag back from your pen (or Arrows + hold Space) • Q/E or Scroll for Spin • Right-Click to cancel • R Restart • F11 Fullscreen";

    App.startRound();
    App.showFirstHintIfNeeded();
  }

  function returnToMenu() {
    if (App.isTrainingMode()) App.settings.section = "classic";
    const hg = document.getElementById("btn-hud-guides");
    if (hg) hg.classList.add("hidden");
    if (Audio && Audio.setPirateBgm) Audio.setPirateBgm(false);
    if (Audio && Audio.setJjkBgm) Audio.setJjkBgm(false, false);
    if (Audio && Audio.setHeistBgm) Audio.setHeistBgm(false, 1);
    App.state.screen = "menu";
    App.els.hudEl.classList.add("hidden");
    App.els.aimHudEl.classList.add("hidden");
    App.setCancelAimVisible(false);
    App.activePointerId = null;
    App.state.mouseDrag.active = false;
    App.state.mouseDrag.power = 0;
    App.els.powerModeHudEl.classList.add("hidden");
    App.els.titanPowersHudEl.classList.add("hidden");
    if (App.els.heistHudEl) App.els.heistHudEl.classList.add("hidden");
    if (App.els.heistGadgetsHudEl) App.els.heistGadgetsHudEl.classList.add("hidden");
    if (App.els.rooftopHudEl) App.els.rooftopHudEl.classList.add("hidden");
    if (App.els.jjkHudEl) App.els.jjkHudEl.classList.add("hidden");
    if (App.els.jjkPowersHudEl) App.els.jjkPowersHudEl.classList.add("hidden");
    App.els.controlBarEl.classList.add("hidden");
    App.els.pauseOverlay.classList.add("hidden");
    App.els.gameoverOverlay.classList.add("hidden");
    App.els.gameoverCard.classList.remove("hell-victory");
    App.dismissFirstHint();
    App.els.menuOverlay.classList.remove("hidden");

    App.state.orbs = [];
    App.state.openingProtected = false;
    App.state.timeScale = 1;
    App.state.slowMoTimer = 0;
    App.state.camera.zoom = 1;
    App.state.camera.targetZoom = 1;
    App.state.camera.shakeMag = 0;
    App.particles.clear();
    App.setupEventArena();
    App.spawnRoundPens();
    App.resetAimInputs();
    if (App.isArenaMode()) App.renderArenaHub();
  }

  function togglePause() {
    if (App.state.screen === "playing") {
      App.state.screen = "paused";
      App.state.mouseDrag.active = false;
      App.state.mouseDrag.power = 0;
      App.activePointerId = null;
      App.setCancelAimVisible(false);
      App.state.kbd.charging = false;
      App.els.pauseOverlay.classList.remove("hidden");
    } else if (App.state.screen === "paused") {
      App.state.screen = "playing";
      App.els.pauseOverlay.classList.add("hidden");
    }
  }

  function finishMatch(winnerIdx) {
    App.state.screen = "gameover";
    if (winnerIdx === 0 && (App.getActiveMode() === "cpu" || App.isHellMode() || App.isTitanMode()) && App.markRankBeaten) {
      App.markRankBeaten(App.getActiveDifficulty());
      if (App.syncBeatenRanks) App.syncBeatenRanks();
    }
    App.state.mouseDrag.active = false;
    App.state.mouseDrag.power = 0;
    App.activePointerId = null;
    App.setCancelAimVisible(false);
    App.els.aimHudEl.classList.add("hidden");
    App.els.powerModeHudEl.classList.add("hidden");
    App.els.titanPowersHudEl.classList.add("hidden");
    if (App.els.heistHudEl) App.els.heistHudEl.classList.add("hidden");
    if (App.els.heistGadgetsHudEl) App.els.heistGadgetsHudEl.classList.add("hidden");
    if (App.els.rooftopHudEl) App.els.rooftopHudEl.classList.add("hidden");
    if (App.els.jjkHudEl) App.els.jjkHudEl.classList.add("hidden");
    if (App.els.jjkPowersHudEl) App.els.jjkPowersHudEl.classList.add("hidden");
    App.els.controlBarEl.classList.add("hidden");
    App.dismissFirstHint();
    App.els.arenaResultBannerEl.classList.add("hidden");
    App.els.arenaResultBannerEl.classList.remove("win", "loss");

    const rematchBtnGlobal = document.getElementById("btn-rematch");
    if (rematchBtnGlobal) rematchBtnGlobal.textContent = "Rematch (R)";
    const winnerBadgeEl = document.getElementById("winner-badge");
    const winnerTitleEl = document.getElementById("winner-title");
    const finalScoreEl = document.getElementById("final-score");
    const stat1Label = document.getElementById("stat-1-label");
    const stat2Label = document.getElementById("stat-2-label");
    const stat3Label = document.getElementById("stat-3-label");
    const statHitEl = document.getElementById("stat-hit");
    const statTurnsEl = document.getElementById("stat-turns");
    const statReplaysEl = document.getElementById("stat-replays");

    if (App.isHellMode()) {
      const eliminated = 5 - App.getAliveCpus().length;
      if (winnerIdx === 0) {
        App.els.gameoverCard.classList.add("hell-victory");
        winnerBadgeEl.textContent = "★ CHAMPION OF THE ABYSS ★";
        winnerTitleEl.textContent = "HELL CONQUERED!";
        winnerTitleEl.style.color = "#b45309";
        finalScoreEl.textContent = "5 / 5 CPUs Eliminated!";
      } else {
        App.els.gameoverCard.classList.remove("hell-victory");
        winnerBadgeEl.textContent = "HELL GAUNTLET";
        winnerTitleEl.textContent = "Defeated by the Swarm";
        winnerTitleEl.style.color = "#b91c1c";
        finalScoreEl.textContent = eliminated + " / 5 CPUs Eliminated";
      }

      stat1Label.textContent = "Strongest Hit";
      stat2Label.textContent = "Orbs Grabbed";
      stat3Label.textContent = "Multi-KOs";
      statHitEl.textContent = App.state.stats.strongestHit + "%";
      statTurnsEl.textContent = String(App.state.stats.orbsGrabbed);
      statReplaysEl.textContent = String(App.state.stats.multiKOs);
    } else if (App.isTitanMode()) {
      if (winnerIdx === 0) {
        App.els.gameoverCard.classList.add("hell-victory");
        winnerBadgeEl.textContent = "★ TITAN SLAYER ★";
        winnerTitleEl.textContent = "TITAN DEFEATED!";
        winnerTitleEl.style.color = "#b45309";
        finalScoreEl.textContent = "All 3 Armor Plates Shattered!";
      } else {
        App.els.gameoverCard.classList.remove("hell-victory");
        winnerBadgeEl.textContent = "TITAN BOSS FIGHT";
        winnerTitleEl.textContent = "Crushed by the Titan";
        winnerTitleEl.style.color = "#b91c1c";
        finalScoreEl.textContent = "Titan Armor Remaining: " + App.state.bossArmor + "/3";
      }
      stat1Label.textContent = "Strongest Hit";
      stat2Label.textContent = "Orbs Grabbed";
      stat3Label.textContent = "Total Turns";
      statHitEl.textContent = App.state.stats.strongestHit + "%";
      statTurnsEl.textContent = String(App.state.stats.orbsGrabbed);
      statReplaysEl.textContent = String(App.state.stats.turns);
    } else if (App.isHeistMode() && Heist) {
      const h = Heist.getSnapshot();
      App.els.gameoverCard.classList.remove("hell-victory");
      winnerBadgeEl.textContent = "OPERATION EXAM PAPER • " + h.location.short.toUpperCase();
      if (winnerIdx === 0) {
        winnerTitleEl.textContent =
          h.outcomeReason === "escaped" ? "HEIST ESCAPE! +₹" + h.cashEarned :
          h.outcomeReason === "cpu_strikes" ? "Rival Expelled 3×!" : "Back-Bench Victory!";
        winnerTitleEl.style.color = "#047857";
        finalScoreEl.textContent = "Vault ₹" + h.vault.coins + " • " + h.parries + " Parries • " + h.closeCalls + " Ice Cold";
      } else {
        winnerTitleEl.textContent = h.outcomeReason === "bell_timeout" ? "LOCKED IN! FINAL BELL" : "BUSTED! DETENTION!";
        winnerTitleEl.style.color = "#b91c1c";
        finalScoreEl.textContent = (h.crimes.length ? h.crimes.slice(0, 2).join(" • ") : "Caught " + h.timesCaughtPlayer + "×");
      }
      stat1Label.textContent = "Cash Earned";
      stat2Label.textContent = "Parries";
      stat3Label.textContent = "Peak Heat";
      statHitEl.textContent = "₹" + h.cashEarned;
      statTurnsEl.textContent = String(h.parries);
      statReplaysEl.textContent = "★" + h.stars + " (" + h.maxNoiseReached + ")";
      Audio.playMatchWin();
    } else if (App.isRooftopMode() && Rooftop) {
      const r = Rooftop.getSnapshot();
      const rematchBtn = document.getElementById("btn-rematch");
      if (winnerIdx === 0 && r && r.adventureMode) {
        App.els.gameoverCard.classList.add("hell-victory");
        winnerBadgeEl.textContent = "★ CHRISTMAS SAVED ★";
        winnerTitleEl.textContent = "ROOFTOP CONQUERED!";
        winnerTitleEl.style.color = "#b45309";
        finalScoreEl.textContent = "All 3 Acts Cleared • Midnight Saved!";
        if (rematchBtn) rematchBtn.textContent = "Play Again (R)";
        App.state.rooftopRetryAct = false;
      } else if (r && r.adventureMode) {
        App.els.gameoverCard.classList.remove("hell-victory");
        winnerBadgeEl.textContent = r.actTitle.toUpperCase();
        winnerTitleEl.textContent = "Knocked Off the Roof!";
        winnerTitleEl.style.color = "#b91c1c";
        finalScoreEl.textContent = "Fallen to " + r.rivalName;
        if (rematchBtn) rematchBtn.textContent = "Retry " + r.actShort + " (R)";
        App.state.rooftopRetryAct = true;
      } else {
        App.els.gameoverCard.classList.remove("hell-victory");
        winnerBadgeEl.textContent = "SANTA'S ROOFTOP DUEL";
        const label = winnerIdx === 0 ? "Player 1" : App.getActiveMode() === "cpu" ? "Snowman CPU" : "Player 2";
        winnerTitleEl.textContent = label + " Wins!";
        winnerTitleEl.style.color = winnerIdx === 0 ? "#1d4ed8" : "#b91c1c";
        finalScoreEl.textContent = (App.state.scores[0] || 0) + " – " + (App.state.scores[1] || 0);
        if (rematchBtn) rematchBtn.textContent = "Rematch (R)";
      }
      stat1Label.textContent = "Gifts Opened";
      stat2Label.textContent = "Coal Blasts";
      stat3Label.textContent = "Chimney Warps";
      statHitEl.textContent = String(r ? r.giftsOpened : 0);
      statTurnsEl.textContent = String(r ? r.coalBlasts : 0);
      statReplaysEl.textContent = String(r ? r.chimneyUses : 0);
      if (winnerIdx === 0) Audio.playHolidayVictory();
    } else if (App.isPaintTankMode() && PaintTank) {
      const pt = PaintTank.getSnapshot();
      const adv = App.isPaintTankAdventure();
      if (adv && winnerIdx === 0) {
        App.els.gameoverCard.classList.add("hell-victory");
        winnerBadgeEl.textContent = "★ ESCAPE THE TANK • CLEARED ★";
        winnerTitleEl.textContent = "MASTERPIECE VICTORY!";
        winnerTitleEl.style.color = "#0284c7";
        finalScoreEl.textContent = "All 3 Paint Tank Acts Cleared!";
      } else if (adv) {
        App.els.gameoverCard.classList.remove("hell-victory");
        winnerBadgeEl.textContent = "PAINT TANK ADVENTURE • " + (pt ? pt.shortTitle : "ACT I");
        winnerTitleEl.textContent = "Splashed Out!";
        winnerTitleEl.style.color = "#b91c1c";
        finalScoreEl.textContent = "Defeated by " + (pt ? pt.rivalName : "Rival");
      } else {
        App.els.gameoverCard.classList.remove("hell-victory");
        winnerBadgeEl.textContent = "PAINT TANK DUEL";
        const label = winnerIdx === 0 ? "Player 1" : "Player 2";
        winnerTitleEl.textContent = label + " Wins!";
        winnerTitleEl.style.color = winnerIdx === 0 ? "#0284c7" : "#db2777";
        finalScoreEl.textContent = (App.state.scores[0] || 0) + " – " + (App.state.scores[1] || 0);
      }
      stat1Label.textContent = "Paint Mixes";
      stat2Label.textContent = "Capsules";
      stat3Label.textContent = "Peak Jump";
      statHitEl.textContent = String(pt ? pt.totalMixes : 0);
      statTurnsEl.textContent = String(pt ? pt.totalCapsules : 0);
      statReplaysEl.textContent = (pt ? pt.totalPeakHeight : 0) + "px";
      Audio.playMatchWin();
    } else if (App.isJjkMode() && JJK) {
      const js = JJK.getSnapshot();
      App.els.gameoverCard.classList.remove("hell-victory");
      winnerBadgeEl.textContent = "JUJUTSU KAISEN";
      winnerTitleEl.textContent = winnerIdx === 0 ? "CURSED VICTORY!" : "EXORCIZED!";
      winnerTitleEl.style.color = winnerIdx === 0 ? "#ef4444" : "#c084fc";
      finalScoreEl.textContent = (App.state.scores[0] || 0) + " – " + (App.state.scores[1] || 0);
      stat1Label.textContent = "Black Flashes";
      stat2Label.textContent = "Curses Slain";
      stat3Label.textContent = "Fingers Eaten";
      statHitEl.textContent = String(js ? js.totalBlackFlashes : 0);
      statTurnsEl.textContent = String(js ? js.totalCursesSlain : 0);
      statReplaysEl.textContent = String(js ? js.fighters[0].fingers : 0);
      Audio.playMatchWin();
    } else if (App.isFootballMode()) {
      App.els.gameoverCard.classList.remove("hell-victory");
      winnerBadgeEl.textContent = "PEN FOOTBALL";
      winnerTitleEl.textContent = winnerIdx === 0 ? "Blue Team Wins!" : "Red Team Wins!";
      winnerTitleEl.style.color = winnerIdx === 0 ? "#1d4ed8" : "#b91c1c";
      finalScoreEl.textContent = App.state.scores[0] + " - " + App.state.scores[1];
      stat1Label.textContent = "Strongest Hit";
      stat2Label.textContent = "Orbs Grabbed";
      stat3Label.textContent = "Total Turns";
      statHitEl.textContent = App.state.stats.strongestHit + "%";
      statTurnsEl.textContent = String(App.state.stats.orbsGrabbed);
      statReplaysEl.textContent = String(App.state.stats.turns);
    } else {
      App.els.gameoverCard.classList.remove("hell-victory");
      const facedTier = App.isArenaMode() ? App.getArenaTier() : null;
      const arenaResult = App.isArenaMode() ? App.settleArena(winnerIdx === 0) : null;
      if (arenaResult) {
        winnerBadgeEl.textContent = winnerIdx === 0 ? "ARENA WIN" : "ARENA LOSS";
        winnerTitleEl.textContent = winnerIdx === 0 ? "You Win the Arena!" : facedTier.cpuName + " Wins";
        winnerTitleEl.style.color = winnerIdx === 0 ? "#047857" : "#b91c1c";
        App.showArenaResult(arenaResult, winnerIdx === 0);
      } else {
        winnerBadgeEl.textContent = "MATCH WINNER";
        const label = App.fighterLabel(winnerIdx);
        winnerTitleEl.textContent = label === "You" ? "You Win!" : label + " Wins!";
        const pen = App.state.pens[winnerIdx];
        winnerTitleEl.style.color = pen && pen.palette ? pen.palette.body : "#1d4ed8";
      }
      if (App.state.scores.length > 2) {
        const bits = [];
        for (let i = 0; i < App.state.scores.length; i++) bits.push(App.fighterLabel(i) + " " + App.state.scores[i]);
        finalScoreEl.textContent = bits.join("  ·  ");
      } else {
        finalScoreEl.textContent = (App.state.scores[0] || 0) + " – " + (App.state.scores[1] || 0);
      }
      stat1Label.textContent = "Strongest Hit";
      stat2Label.textContent = "Total Turns";
      stat3Label.textContent = "Replays";
      statHitEl.textContent = App.state.stats.strongestHit + "%";
      statTurnsEl.textContent = String(App.state.stats.turns);
      statReplaysEl.textContent = String(App.state.stats.replays);
      if (!App.isArenaMode() || winnerIdx === 0) Audio.playMatchWin();
    }

    App.els.gameoverOverlay.classList.remove("hidden");
  }

  App.setupEventArena = setupEventArena;
  App.spawnClassicTable = spawnClassicTable;
  App.nextFootballPen = nextFootballPen;
  App.applyPresentEffect = applyPresentEffect;
  App.checkRooftopChimneys = checkRooftopChimneys;
  App.spawnRoundPens = spawnRoundPens;
  App.resetAimInputs = resetAimInputs;
  App.startRound = startRound;
  App.startNewMatch = startNewMatch;
  App.returnToMenu = returnToMenu;
  App.togglePause = togglePause;
  App.finishMatch = finishMatch;
})(window);
