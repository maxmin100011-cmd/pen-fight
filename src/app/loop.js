/**
 * src/app/loop.js
 * Camera, slow-mo, main animation loop, physics stepping, and all per-mode round resolution handlers.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const App = (PenFight.App = PenFight.App || {});
  const { Physics, CPU, Audio, Renderer, Heist, Rooftop, PaintTank, Pirates, JJK, Training } = PenFight;

  // ---------------- CAMERA, SLOW-MO & GAME LOOP ----------------

  function triggerShake(magnitude) {
    App.state.camera.shakeMag = Math.max(App.state.camera.shakeMag, magnitude);
  }

  function triggerSlowMo(focusX, focusY) {
    App.state.timeScale = 0.26;
    App.state.slowMoTimer = 0.65;
    App.state.camera.targetZoom = 1.055;
    App.state.camera.targetFocusX = App.WIDTH * 0.5 + (focusX - App.WIDTH * 0.5) * 0.28;
    App.state.camera.targetFocusY = App.HEIGHT * 0.5 + (focusY - App.HEIGHT * 0.5) * 0.28;
  }

  function updateCamera(realDt) {
    const cam = App.state.camera;
    const zRate = 1 - Math.exp(-7 * realDt);
    cam.zoom += (cam.targetZoom - cam.zoom) * zRate;
    cam.focusX += (cam.targetFocusX - cam.focusX) * zRate;
    cam.focusY += (cam.targetFocusY - cam.focusY) * zRate;

    if (cam.shakeMag > 0.15) {
      cam.shakeX = (Math.random() * 2 - 1) * cam.shakeMag;
      cam.shakeY = (Math.random() * 2 - 1) * cam.shakeMag;
      cam.shakeRot = (Math.random() * 2 - 1) * cam.shakeMag * 0.0009;
      cam.shakeMag *= Math.exp(-14 * realDt);
    } else {
      cam.shakeMag = 0;
      cam.shakeX = 0;
      cam.shakeY = 0;
      cam.shakeRot = 0;
    }
  }

  function updateHumanAim(realDt) {
    const keys = App.state.kbd.keys;
    const fine = keys["ShiftLeft"] || keys["ShiftRight"];
    const speed = fine ? 0.9 : 2.3;

    let rot = 0;
    if (keys["ArrowLeft"] || keys["KeyA"]) rot -= 1;
    if (keys["ArrowRight"] || keys["KeyD"]) rot += 1;
    if (keys["ArrowUp"]) rot -= 0.45;
    if (keys["ArrowDown"]) rot += 0.45;

    if (rot !== 0) {
      App.state.kbd.angle += rot * speed * realDt;
      App.state.kbd.active = true;
    }

    if (App.state.kbd.charging) {
      App.state.kbd.power += App.state.kbd.chargeDir * 1.15 * realDt;
      if (App.state.kbd.power >= 1) {
        App.state.kbd.power = 1;
        App.state.kbd.chargeDir = -1;
      } else if (App.state.kbd.power <= 0.08) {
        App.state.kbd.power = 0.08;
        App.state.kbd.chargeDir = 1;
      }
      App.updateHud();
    }
  }

  function updateCpuTurn(realDt) {
    if (App.isHeistMode() && Heist && !Heist.shouldCpuReleaseNow()) {
      // Hold CPU shot until teacher returns to WRITING
      return;
    }
    const cpu = App.state.cpuState;
    const hell = App.isHellMode();
    const thinkDelay = hell ? 0.18 : 0.48;
    const aimDuration = hell ? 0.25 : 0.52;

    cpu.timer += realDt;

    if (!cpu.planned && cpu.timer >= thinkDelay) {
      const cpuPen = App.state.pens[App.state.activeIdx];
      let targetPen = App.state.pens[0];
      if (App.isTitanMode()) {
        const humans = App.getAliveHumans();
        let bestDist = Infinity;
        for (const hIdx of humans) {
          const d = Math.hypot(App.state.pens[hIdx].x - cpuPen.x, App.state.pens[hIdx].y - cpuPen.y);
          if (d < bestDist) {
            bestDist = d;
            targetPen = App.state.pens[hIdx];
          }
        }
      } else if (App.isHellMode()) {
        targetPen = App.state.pens[0];
      } else {
        targetPen = App.nearestOpponent(App.state.activeIdx);
      }

      cpu.planned = App.isFootballMode()
        ? CPU.chooseFootballShot(App.state.pens, App.state.activeIdx, App.state.ball, App.getActiveDifficulty(), {
            allowRingOut: false,
            desk: App.getActiveDesk()
          })
        : App.isPaintTankMode()
        ? CPU.choosePaintTankShot(
            cpuPen,
            targetPen,
            App.isPaintTankAdventure() && PaintTank ? PaintTank.getAct().cpuDiff : App.getActiveDifficulty(),
            {
              desk: App.getActiveDesk(),
              surfaceY: PaintTank ? PaintTank.getSurfaceY(App.getActiveDesk()) : undefined
            }
          )
        : CPU.chooseShot(cpuPen, targetPen, App.getActiveDifficulty(), {
        allowRingOut: App.isFootballMode() ? false : !App.state.openingProtected,
        frictionProfile: App.getActiveFrictionProfile(),
        desk: App.getActiveDesk(),
        blackHole: App.state.blackHole,
        wormholes: App.state.wormholes,
        orbs: App.state.orbs,
        fastMode: hell
      });
      App.state.spinLevel = cpu.planned.spin;
    }

    if (cpu.planned) {
      cpu.aimProgress = Math.min(1, (cpu.timer - thinkDelay) / aimDuration);
      if (cpu.aimProgress >= 1) {
        if (App.isHeistMode() && Heist && !Heist.isWriting()) {
          const hm = PenFight.CPU && PenFight.CPU.getRankMeta ? PenFight.CPU.getRankMeta(App.getActiveDifficulty()).heistMistake : 0.14;
          if (!Heist.maybeArmCpuMistake(hm)) {
            cpu.aimProgress = 0.92;
            return;
          }
        }
        App.executeFlick(cpu.planned.angle, cpu.planned.power, cpu.planned.spin);
      }
    }
  }

  function shrinkLavaDeskStep() {
    if (!App.state.lavaDesk) return;
    const d = App.state.lavaDesk;
    const stepX = 28;
    const stepY = 24;
    if (d.width - stepX * 2 < 360 || d.height - stepY * 2 < 210) return;

    d.x += stepX;
    d.y += stepY;
    d.width -= stepX * 2;
    d.height -= stepY * 2;

    Audio.playLavaCrumble();
    App.triggerShake(11);
    App.particles.spawnCosmicBurst(d.left, d.top, "#fb923c", 90);
    App.particles.spawnCosmicBurst(d.right, d.top, "#fb923c", 90);
    App.particles.spawnCosmicBurst(d.left, d.bottom, "#fb923c", 90);
    App.particles.spawnCosmicBurst(d.right, d.bottom, "#fb923c", 90);
    App.particles.spawnCallout(d.cx, d.top + 36, "ARENA SHRUNK!", "#fed7aa");

    // Remove any orbs stranded in lava
    App.state.orbs = App.state.orbs.filter((o) => Physics.isInsideDesk(o.x, o.y, d));

    // Check if any stationary pen is now standing in molten lava
    for (let i = 0; i < App.state.pens.length; i++) {
      const p = App.state.pens[i];
      if (!p.fellOff && !Physics.isInsideDesk(p.x, p.y, d)) {
        p.fellOff = true;
        p.fallTime = 0;
        Audio.playFall(); App.haptic([28, 35, 18]);
        App.particles.spawnCallout(p.x, p.y - 26, "LAVA MELT!", "#fca5a5");
      }
    }
  }

  function handleEventTurnTicks() {
    if (App.getActiveEvent() === "frozen" && App.state.batch1.solarWind) {
      const dirs = [
        { angle: 0, label: "E" },
        { angle: Math.PI, label: "W" },
        { angle: -Math.PI * 0.5, label: "N" },
        { angle: Math.PI * 0.5, label: "S" }
      ];
      if (!App.state.openingProtected && App.state.roundTurns % 3 === 0) {
        const pick = dirs[Math.floor(Math.random() * dirs.length)];
        App.state.batch1.solarWind = { angle: pick.angle, label: pick.label, active: true };
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.25, "SOLAR WIND " + pick.label + "!", "#bae6fd");
      } else {
        App.state.batch1.solarWind.active = false;
      }
    }

    if (App.isPiratesMode() && Pirates) {
      const pr = Pirates.getSnapshot();
      const ev = Pirates.onTurnResolved(App.state.roundTurns, App.getActiveDesk());
      if (ev.weatherChanged) {
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.25, ev.weatherLabel + "!", "#fde047");
        if (ev.krakenSpawned) {
          Audio.playCannonBoom();
          App.triggerShake(12);
          App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.34, "THE KRAKEN AWAKENS!", "#c084fc");
        }
      }
      if (ev.cannonFired) {
        Audio.playCannonBoom();
        App.triggerShake(9);
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.30, "BROADSIDE FIRE!", "#fca5a5");
      } else if (ev.waveFlipped && pr) {
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.22, "WAVE TILT SHIFT!", "#bae6fd");
      }
    }

    if (App.isJjkMode() && JJK) {
      const jEv = JJK.onTurnResolved(App.state.roundTurns, App.getActiveDesk(), App.state.pens);
      if (jEv.gradeChanged) {
        Audio.playJjkEvent("wheel_clang");
        App.triggerShake(10);
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.22, jEv.gradeLabel, "#fca5a5");
      }
      if (jEv.mahoragaSpawned) {
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.30, "MAHORAGA'S WHEEL AWAKENS!", "#fde047");
      }
      if (jEv.trainWarned) {
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.36, "⚠ SHIBUYA TRAIN INCOMING!", "#fde047");
      }
      if (jEv.disasterTriggered) {
        const dz = jEv.disasterTriggered;
        App.triggerRadialBlast(dz.x, dz.y, dz.r * 1.4, 480, -1, dz.kind === "jogo" ? "#fb923c" : dz.kind === "hanami" ? "#4ade80" : "#38bdf8", dz.kind.toUpperCase() + " DISASTER!");
        Audio.playBlast();
      }
      if (jEv.domainEnded) {
        if (Audio.setJjkBgm) Audio.setJjkBgm(true, false);
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.26, "DOMAIN COLLAPSED • BURNOUT", "#cbd5e1");
      }
      // CPU AI: auto-triggers Domain Expansion (triggering real Domain Clash!) or Active Skill!
      if (App.getActiveMode() === "cpu" && App.state.activeIdx === 1) {
        const jRankMeta = PenFight.CPU && PenFight.CPU.getRankMeta ? PenFight.CPU.getRankMeta(App.getActiveDifficulty()) : { jjkSkillChance: 0.48 };
        if (JJK.canExpandDomain(1)) {
          const dres = JJK.activateDomain(1, App.getActiveDesk(), App.state.pens);
          if (dres) {
            App.triggerShake(14);
            App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.26, dres.text, dres.tech.color);
          }
        } else if (JJK.canUseSkill(1) && Math.random() < jRankMeta.jjkSkillChance) {
          const opp = App.state.pens[0];
          const cpuPen = App.state.pens[1];
          if (opp && cpuPen) {
            const ang = Math.atan2(opp.y - cpuPen.y, opp.x - cpuPen.x);
            const sres = JJK.activateSkill(1, App.getActiveDesk(), App.state.pens, ang);
            if (sres) App.particles.spawnCallout(cpuPen.x, cpuPen.y - 34, sres.callout, sres.tech.color);
          }
        }
      }
      const jSounds = JJK.drainSounds();
      for (let i = 0; i < jSounds.length; i++) Audio.playJjkEvent(jSounds[i].type, jSounds[i].data);
      App.updateJjkHud();
    }

    if (App.isBlackHoleMode() && App.state.blackHole) {
      if (App.state.whiteHoleTurns > 0) {
        App.state.whiteHoleTurns -= 1;
        if (App.state.whiteHoleTurns === 0) App.state.blackHole.whiteHole = false;
      }
      if (!App.state.openingProtected && App.state.roundTurns % 3 === 0 && App.state.collapsePhase < 3) {
        App.state.collapsePhase += 1;
        App.state.blackHole.horizon += 8;
        App.state.blackHole.strength += 155;
        if (App.state.collapsePhase >= 2 && !App.state.batch2.twinHole) {
          App.state.batch2.twinHole = { angle: 0, dist: 155, r: 20, x: App.state.blackHole.x + 155, y: App.state.blackHole.y };
        }
        Audio.playBlast();
        App.particles.spawnCosmicBurst(App.state.blackHole.x, App.state.blackHole.y, "#c084fc", 210);
        App.particles.spawnCallout(
          App.state.blackHole.x,
          App.state.blackHole.y - 52,
          "COLLAPSE PHASE " + App.state.collapsePhase + "!",
          "#e9d5ff"
        );
      }
    }

    if (App.isLavaMode() && !App.state.openingProtected && App.state.lavaDesk) {
      // Magma Geyser telegraph -> eruption cycle
      if (App.state.batch2.magmaGeyser) {
        App.state.batch2.magmaGeyser.warnTurns -= 1;
        if (App.state.batch2.magmaGeyser.warnTurns <= 0) {
          const g = App.state.batch2.magmaGeyser;
          App.state.batch2.magmaGeyser = null;
          Audio.playBlast();
          App.triggerRadialBlast(g.x, g.y, 210, 410, -1, "#fb923c", "MAGMA GEYSER!");
        }
      } else {
        const ld = App.state.lavaDesk;
        const pad = 75;
        const gx = ld.left + pad + Math.random() * Math.max(40, ld.width - pad * 2);
        const gy = ld.top + pad + Math.random() * Math.max(40, ld.height - pad * 2);
        App.state.batch2.magmaGeyser = { x: gx, y: gy, r: 44, warnTurns: 1 };
        App.particles.spawnCallout(gx, gy - 26, "GEYSER FORMING!", "#fdba74");
      }

      // Drop any Basalt Pillars overtaken by the shrinking lava edge
      const ld = App.state.lavaDesk;
      App.state.batch2.basaltPillars = App.state.batch2.basaltPillars.filter(
        (pl) => pl.x > ld.left + 26 && pl.x < ld.right - 26 && pl.y > ld.top + 26 && pl.y < ld.bottom - 26
      );

      App.state.lavaCycleCounter += 1;
      if (App.state.lavaCycleCounter >= 2) {
        App.state.lavaCycleCounter = 0;
        if (App.state.lavaDelayTurns > 0) {
          App.state.lavaDelayTurns = Math.max(0, App.state.lavaDelayTurns - 2);
        } else {
          App.shrinkLavaDeskStep();
        }
      }
    }
  }

  function noteArenaSpinKo(winnerIdx) {
    if (
      App.isArenaMode() &&
      winnerIdx === 0 &&
      App.state.lastFlickOwner === 0 &&
      Math.abs(App.state.lastFlickSpin) >= 4
    ) {
      App.state.arenaSpinKo = true;
    }
  }

  function replayTable(message) {
    App.state.stats.replays += 1;
    App.state.roundOutcome = { winnerIdx: null, replay: true };
    App.state.turnPhase = "round_end";
    App.state.roundEndTimer = App.isEndlessClassic() ? 0.7 : 1.2;
    Audio.playReplay();
    App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.45, message, "#fde68a");
    App.updateHud();
  }

  function awardTableRound(winnerIdx) {
    App.state.scores[winnerIdx] = (App.state.scores[winnerIdx] || 0) + 1;
    App.noteArenaSpinKo(winnerIdx);
    App.state.roundOutcome = { winnerIdx, replay: false };
    App.state.turnPhase = "round_end";
    App.state.roundEndTimer = App.isEndlessClassic() ? 0.75 : 1.3;
    const winPen = App.state.pens[winnerIdx];
    if (winPen) App.particles.spawnConfetti(winPen.x, winPen.y, winPen.palette.body);
    Audio.playRoundWin();
    App.updateHud();
  }

  function liftOpeningIfReady() {
    if (!App.state.openingProtected) return;
    const fighters = App.state.pens.filter((p) => !p.isTarget).length;
    if (App.state.roundTurns >= Math.max(2, fighters)) {
      App.state.openingProtected = false;
      Audio.playUiClick();
      App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.36, "RING-OUTS LIVE!", "#fde68a");
    }
  }

  function resolveClassicBrawl() {
    const solo = App.state.pens.some((p) => p.isTarget);
    const alive = App.aliveFighters();
    const target = solo ? App.state.pens.find((p) => p.isTarget) : null;

    if (solo) {
      const playerDown = App.state.pens[0].fellOff;
      const targetDown = target && target.fellOff;
      if (playerDown && targetDown) {
        App.replayTable("DOUBLE KO • REPLAY!");
        return;
      }
      if (targetDown && !playerDown) {
        App.awardTableRound(0);
        return;
      }
      if (playerDown) {
        App.replayTable("MISS • RESET!");
        return;
      }
    } else if (alive.length === 0) {
      App.replayTable("EVERYONE FELL • REPLAY!");
      return;
    } else if (alive.length === 1) {
      App.awardTableRound(alive[0]);
      return;
    }

    App.state.activeIdx = App.nextFighterIdx(App.state.activeIdx);
    App.state.turnPhase = "aim";
    App.resetAimInputs();
    App.liftOpeningIfReady();
    App.updateHud();
  }

  function noteRingOutTime(pen) {
    if (!pen) return;
    if (App.state.ringOutTimes[pen.id] === undefined) {
      App.state.ringOutTimes[pen.id] = App.state.time;
    }
  }

  /**
   * Half-Point Double-KO Rule for multi-round 2-pen score modes:
   * When both pens ring out, the player whose opponent fell FIRST earns +0.5.
   * Exact same-frame ties replay with 0 points.
   */
  function resolveDoubleRingOut(tieMessage) {
    const t0 = App.state.ringOutTimes[0];
    const t1 = App.state.ringOutTimes[1];
    if (t0 !== undefined && t1 !== undefined && Math.abs(t0 - t1) > 0.001) {
      const firstIdx = t0 < t1 ? 0 : 1;
      const survivorIdx = 1 - firstIdx;
      App.state.scores[survivorIdx] = Math.round(((App.state.scores[survivorIdx] || 0) + 0.5) * 10) / 10;
      App.state.roundOutcome = { winnerIdx: survivorIdx, replay: false, halfPoint: true };
      App.state.turnPhase = "round_end";
      App.state.roundEndTimer = 1.4;
      const who = survivorIdx === 0 ? "YOU" : (App.getActiveMode() === "cpu" ? "CPU" : "P2");
      const winPen = App.state.pens[survivorIdx];
      if (winPen) App.particles.spawnConfetti(winPen.x, winPen.y, winPen.palette.body);
      Audio.playRoundWin();
      App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.42, "DOUBLE KO! +0.5 " + who, "#fde047");
      App.updateHud();
      return true;
    }
    App.replayTable(tieMessage || "DOUBLE KO • REPLAY!");
    return false;
  }

  function handleRoundResolution() {
    const actor = App.state.pens[App.state.activeIdx];
    if (actor) {
      if (actor.giantTurns > 0) actor.giantTurns -= 1;
      if (actor.magTipTurns > 0) actor.magTipTurns -= 1;
      if (actor.magTailTurns > 0) actor.magTailTurns -= 1;
      if (actor.anchorTurns > 0) actor.anchorTurns -= 1;
      if (actor.orbitLockTurns > 0) actor.orbitLockTurns -= 1;
    }

    for (let i = 0; i < App.state.pens.length; i++) {
      Physics.resetTurnModifiers(App.state.pens[i]);
    }

    // ---- SANTA'S ROOFTOP MAYHEM RESOLUTION ----
    if (App.isRooftopMode() && Rooftop) {
      const r = Rooftop.getSnapshot();
      const p1Fell = App.state.pens[0].fellOff;
      const p2Fell = App.state.pens[1].fellOff;

      // Act III Krampus Boss armor break on ring-out!
      if (p2Fell && r && r.maxBossArmor > 0 && r.bossArmor > 1) {
        const left = Rooftop.damageBossArmor();
        const desk = App.getActiveDesk();
        const boss = App.state.pens[1];
        boss.fellOff = false;
        boss.voidFell = false;
        boss.fallTime = 0;
        boss.fallScale = 1;
        boss.x = desk.cx + 180;
        boss.y = desk.cy;
        boss.vx = 0;
        boss.vy = 0;
        boss.angVel = 0;
        boss.spawnAnim = 1;
        Audio.playArmorShatter();
        App.triggerRadialBlast(boss.x, boss.y, 200, 290, 1, "#fde047", "ARMOR CRACKED! (" + left + " LEFT)");
        App.state.activeIdx = 0;
        App.state.turnPhase = "aim";
        App.resetAimInputs();
        App.updateHud();
        return;
      }

      if (p1Fell && p2Fell) {
        if (App.isRooftopAdventure()) {
          App.replayTable("DOUBLE KO • REPLAY!");
        } else {
          App.resolveDoubleRingOut("DOUBLE KO • REPLAY!");
        }
        return;
      }

      if (p1Fell || p2Fell) {
        const winnerIdx = p2Fell ? 0 : 1;
        if (r && r.adventureMode && winnerIdx === 0 && Rooftop.hasNextAct()) {
          App.state.roundOutcome = { winnerIdx: 0, replay: false, advanceAct: true };
          App.state.turnPhase = "round_end";
          App.state.roundEndTimer = 1.6;
          App.particles.spawnConfetti(App.state.pens[0].x, App.state.pens[0].y, "#fde047");
          App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.34, r.actShort + " CLEARED!", "#fef08a");
          Audio.playSleighBells();
          App.updateHud();
          return;
        }
        if (r && r.adventureMode && winnerIdx === 0 && Rooftop.isFinalAct()) {
          App.state.pens[0].crowned = true;
          App.state.turnPhase = "grand_celebration";
          App.state.celebrationTimer = 3.0;
          App.state.fireworkTimer = 0;
          Audio.playHolidayVictory();
          App.triggerSlowMo(App.state.pens[0].x, App.state.pens[0].y);
          App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.34, "CHRISTMAS SAVED!", "#fde047");
          App.updateHud();
          return;
        }
        App.state.scores[winnerIdx] = (App.state.scores[winnerIdx] || 0) + 1;
        App.state.roundOutcome = { winnerIdx, replay: false };
        App.state.turnPhase = "round_end";
        App.state.roundEndTimer = 1.35;
        const winPen = App.state.pens[winnerIdx];
        if (winPen) App.particles.spawnConfetti(winPen.x, winPen.y, winPen.palette.body);
        Audio.playRoundWin();
        App.updateHud();
        return;
      }

      const ev = Rooftop.onTurnResolved(App.state.openingProtected);
      if (ev.wind && (ev.wind.levelId === "howl" || ev.wind.levelId === "squall")) {
        Audio.playWindGust();
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.25, ev.wind.levelLabel + " WIND " + ev.wind.dirLabel + "!", "#bae6fd");
      }
      if (ev.midnightChime) {
        Audio.playMidnightBell();
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.32, "12:00 AM • MIDNIGHT CHIME!", "#fde047");
        App.triggerShake(10);
      } else if (ev.sleighStarted) {
        Audio.playSleighBells();
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.22, "SANTA'S SLEIGH INCOMING!", "#fef08a");
      }
      App.state.activeIdx = 1 - App.state.activeIdx;
      App.state.turnPhase = "aim";
      App.resetAimInputs();
      if (App.state.openingProtected && App.state.roundTurns >= 2) {
        App.state.openingProtected = false;
        Audio.playUiClick();
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.36, "RING-OUTS LIVE!", "#fde68a");
      }
      App.updateHud();
      return;
    }

    // ---- LAST BENCH HEIST RESOLUTION (Step 1) ----
    if (App.isHeistMode() && Heist) {
      const h = Heist.getSnapshot();
      const p1Fell = App.state.pens[0].fellOff;
      const p2Fell = App.state.pens[1].fellOff;

      // 3 strikes beats knockout for the culprit
      if (h.strikes[0] >= Heist.CONFIG.maxStrikes) {
        Heist.setOutcomeReason("player_strikes");
        App.state.scores[1] = 1;
        App.state.roundOutcome = { winnerIdx: 1, replay: false };
        App.state.turnPhase = "round_end";
        App.state.roundEndTimer = 1.35;
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.34, "3 STRIKES! PEN CONFISCATED", "#fca5a5");
        Audio.playTimeUp();
        App.updateHud();
        return;
      }

      if (h.strikes[1] >= Heist.CONFIG.maxStrikes) {
        Heist.setOutcomeReason("cpu_strikes");
        App.state.scores[0] = 1;
        App.state.roundOutcome = { winnerIdx: 0, replay: false };
        App.state.turnPhase = "round_end";
        App.state.roundEndTimer = 1.35;
        App.particles.spawnConfetti(App.state.pens[0].x, App.state.pens[0].y, App.state.pens[0].palette.body);
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.34, "RIVAL CAUGHT 3×!", "#bbf7d0");
        Audio.playRoundWin();
        App.updateHud();
        return;
      }

      if (p1Fell && p2Fell) {
        App.state.stats.replays += 1;
        App.state.roundOutcome = { winnerIdx: null, replay: true };
        App.state.turnPhase = "round_end";
        App.state.roundEndTimer = 1.25;
        Audio.playReplay();
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.45, "DOUBLE KO • REPLAY!", "#fde68a");
        App.updateHud();
        return;
      }

      if (p1Fell || p2Fell) {
        const winnerIdx = p2Fell ? 0 : 1;
        Heist.setOutcomeReason("ko");
        App.state.scores[winnerIdx] = 1;
        App.state.roundOutcome = { winnerIdx, replay: false };
        App.state.turnPhase = "round_end";
        App.state.roundEndTimer = 1.35;
        const winPen = App.state.pens[winnerIdx];
        App.particles.spawnConfetti(winPen.x, winPen.y, winPen.palette.body);
        Audio.playRoundWin();
        App.updateHud();
        return;
      }

      const next = Heist.nextTurnIndex(App.state.activeIdx);
      if (next.skippedIdx !== null) {
        const who = next.skippedIdx === 0 ? "YOU" : "RIVAL";
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.34, who + " SKIPPED (CAUGHT)", "#fde68a");
      }
      App.state.activeIdx = next.nextIdx;
      App.state.turnPhase = "aim";
      App.resetAimInputs();

      if (App.state.openingProtected && App.state.roundTurns >= 2) {
        App.state.openingProtected = false;
        Audio.playUiClick();
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.36, "RING-OUTS LIVE!", "#fde68a");
      }

      App.updateHud();
      return;
    }

    // ---- PAINT TANK ADVENTURE / RISING TIDE RESOLUTION ----
    if (App.isPaintTankMode() && PaintTank) {
      const pt = PaintTank.getSnapshot();
      const p1Fell = App.state.pens[0].fellOff;
      const p2Fell = App.state.pens[1].fellOff;

      // Act III Boss Armor break on splash-out!
      if (p2Fell && pt && pt.maxBossArmor > 0 && pt.bossArmor > 1) {
        const left = PaintTank.damageBossArmor();
        const desk = App.getActiveDesk();
        const boss = App.state.pens[1];
        boss.fellOff = false;
        boss.voidFell = false;
        boss.fallTime = 0;
        boss.fallScale = 1;
        boss.x = desk.right - 220;
        boss.y = PaintTank.getSurfaceY(desk) - 6;
        boss.vx = 0;
        boss.vy = 0;
        boss.angVel = 0;
        boss.spawnAnim = 1;
        PaintTank.spawnSplash(boss.x, "#fbbf24", 1.35, true);
        Audio.playArmorShatter();
        App.triggerShake(11);
        App.particles.spawnCallout(boss.x, boss.y - 36, "ARMOR CRACKED! (" + left + " LEFT)", "#fde047");
        App.state.activeIdx = 0;
        App.state.turnPhase = "aim";
        App.resetAimInputs();
        App.updateHud();
        return;
      }

      if (p1Fell && p2Fell) {
        if (App.isPaintTankAdventure()) {
          App.replayTable("DOUBLE SPLASH • REPLAY!");
        } else {
          App.resolveDoubleRingOut("DOUBLE SPLASH • REPLAY!");
        }
        return;
      }

      if (p1Fell || p2Fell) {
        const winnerIdx = p2Fell ? 0 : 1;
        if (App.isPaintTankAdventure() && winnerIdx === 0 && !PaintTank.isLastAct()) {
          App.state.roundOutcome = { winnerIdx: 0, replay: false, advancePaintAct: true };
          App.state.turnPhase = "round_end";
          App.state.roundEndTimer = 1.45;
          App.particles.spawnConfetti(App.state.pens[0].x, App.state.pens[0].y, App.state.pens[0].palette.body);
          App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.34, pt.shortTitle + " CLEARED!", "#fde047");
          Audio.playRoundWin();
          App.updateHud();
          return;
        }
        if (App.isPaintTankAdventure() && winnerIdx === 0 && PaintTank.isLastAct()) {
          App.state.pens[0].crowned = true;
          App.state.turnPhase = "grand_celebration";
          App.state.celebrationTimer = 2.6;
          App.state.fireworkTimer = 0;
          Audio.playGrandVictory();
          App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.34, "TANK ESCAPED!", "#fde047");
          App.updateHud();
          return;
        }
        App.state.scores[winnerIdx] = (App.state.scores[winnerIdx] || 0) + 1;
        App.state.roundOutcome = { winnerIdx, replay: false };
        App.state.turnPhase = "round_end";
        App.state.roundEndTimer = 1.35;
        const winPen = App.state.pens[winnerIdx];
        if (winPen) App.particles.spawnConfetti(winPen.x, winPen.y, winPen.palette.body);
        Audio.playRoundWin();
        App.updateHud();
        return;
      }

      const ev = PaintTank.onTurnResolved(App.state.roundTurns, App.getActiveDesk());
      if (ev.lidUnlocked) {
        App.state.openingProtected = false;
        Audio.playUiClick();
        App.triggerShake(8);
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.32, "OPEN TOP KO — TIDE RISING!", "#f472b6");
      } else if (ev.spillover) {
        // Guaranteed dramatic finish: blast the higher brush out on Flick 7+!
        const p0 = App.state.pens[0];
        const p1 = App.state.pens[1];
        const loser = p0.y < p1.y ? p0 : p1;
        const loserIdx = loser === p0 ? 0 : 1;
        const winnerIdx = 1 - loserIdx;
        PaintTank.triggerChromaGeyser(App.state.pens, App.getActiveDesk(), loser.x, "#f43f5e");
        loser.fellOff = true;
        loser.fallTime = 0;
        loser.fallSpin = 8.0;
        loser.vy = -560;
        Audio.playPaintSplash(1.6);
        App.triggerShake(13);
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.28, "SPILLOVER SURGE!", "#fde047");
        if (App.isPaintTankAdventure() && winnerIdx === 0 && !PaintTank.isLastAct()) {
          App.state.roundOutcome = { winnerIdx: 0, replay: false, advancePaintAct: true };
        } else {
          App.state.scores[winnerIdx] = (App.state.scores[winnerIdx] || 0) + 1;
          App.state.roundOutcome = { winnerIdx, replay: false };
        }
        App.state.turnPhase = "round_end";
        App.state.roundEndTimer = 1.45;
        App.updateHud();
        return;
      } else if (ev.tideRose) {
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.26, "TIDE " + ev.tidePct + "%", "#67e8f9");
      }

      App.state.activeIdx = 1 - App.state.activeIdx;
      App.state.turnPhase = "aim";
      App.resetAimInputs();
      App.updateHud();
      return;
    }

    // ---- PEN FOOTBALL RESOLUTION ----
    if (App.isFootballMode()) {
      if (App.state.ball && App.state.ball.goalFor !== null) {
        const goalTeam = App.state.ball.goalFor;
        App.state.scores[goalTeam] = (App.state.scores[goalTeam] || 0) + 1;
        App.state.roundOutcome = { winnerIdx: goalTeam, replay: false };
        App.state.turnPhase = "round_end";
        App.state.roundEndTimer = 1.35;
        const winPen = App.state.pens.find((p) => p.team === goalTeam) || App.state.pens[0];
        App.particles.spawnConfetti(winPen.x, winPen.y, winPen.palette.body);
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.32, "GOAL!", "#fef08a");
        Audio.playRoundWin();
        App.updateHud();
        return;
      }

      if (App.state.ballTouched) {
        App.state.ballIdleTurns = 0;
      } else {
        App.state.ballIdleTurns += 1;
        if (App.state.ballIdleTurns >= Physics.FOOTBALL.idleTurnLimit) {
          const desk = Physics.DESK;
          App.state.ball.x = desk.cx;
          App.state.ball.y = desk.cy;
          App.state.ball.vx = 0;
          App.state.ball.vy = 0;
          App.state.ball.goalFor = null;
          App.state.ballIdleTurns = 0;
          App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.36, "BALL RESET", "#bbf7d0");
        }
      }

      App.state.ballTouched = false;
      const actor = App.state.pens[App.state.activeIdx];
      App.state.activeIdx = App.nextFootballPen(actor ? 1 - actor.team : 0);
      App.state.turnPhase = "aim";
      App.resetAimInputs();
      if (App.areOrbsEnabled() && App.state.orbs.length < 2 && Math.random() < Physics.FOOTBALL.orbChance) {
        App.spawnOrb();
      }
      App.updateHud();
      return;
    }

    // ---- TITAN BOSS RESOLUTION ----
    if (App.isTitanMode()) {
      const bossIdx = App.getTitanBossIndex();
      const boss = App.state.pens[bossIdx];
      const aliveHumans = App.getAliveHumans();

      if (boss.fellOff && App.state.bossArmor > 0) {
        // Knocking Titan off shatters 1 armor plate!
        App.damageTitanBoss(boss.x, boss.y);
      }

      if (App.state.bossArmor <= 0) {
        // TITAN DEFEATED -> GRAND CELEBRATION!
        for (const hIdx of aliveHumans) App.state.pens[hIdx].crowned = true;
        App.state.turnPhase = "grand_celebration";
        App.state.celebrationTimer = 2.9;
        App.state.fireworkTimer = 0;
        Audio.playGrandVictory();
        const focusPen = App.state.pens[aliveHumans[0] || 0];
        App.triggerSlowMo(focusPen.x, focusPen.y);
        App.state.camera.targetZoom = 1.07;
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.34, "TITAN DEFEATED!", "#fde047");
        App.updateHud();
        return;
      }

      if (boss.fellOff && App.state.bossArmor > 0) {
        // Respawn Titan back into center forge with dramatic slam
        const desk = App.getActiveDesk();
        boss.fellOff = false;
        boss.fallTime = 0;
        boss.fallScale = 1;
        boss.x = desk.cx;
        boss.y = desk.cy;
        boss.vx = 0;
        boss.vy = 0;
        boss.angVel = 0;
        boss.spawnAnim = 1;
        App.triggerRadialBlast(desk.cx, desk.cy, 220, 320, bossIdx, "#fbbf24", "TITAN REFORGED!");
      }

      if (aliveHumans.length === 0) {
        App.state.roundOutcome = { winnerIdx: 1, replay: false };
        App.state.turnPhase = "round_end";
        App.state.roundEndTimer = 1.25;
        App.updateHud();
        return;
      }

      // Titan Quake Slam if armed at end of Titan's own turn
      if (App.state.activeIdx === bossIdx && App.state.bossQuakeArmed) {
        App.state.bossQuakeArmed = false;
        Audio.playBlast();
        App.triggerRadialBlast(boss.x, boss.y, 230, 310, bossIdx, "#a5b4fc", "TITAN QUAKE!");
        App.state.turnPhase = "simulating";
        App.updateHud();
        return;
      }

      // Advance Titan turn cycle
      let nextIdx = (App.state.activeIdx + 1) % App.state.pens.length;
      while (nextIdx !== bossIdx && App.state.pens[nextIdx].fellOff) {
        nextIdx = (nextIdx + 1) % App.state.pens.length;
      }
      if (App.state.openingProtected && App.state.activeIdx === bossIdx) {
        App.state.openingProtected = false;
        Audio.playUiClick();
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.36, "RING-OUTS LIVE!", "#fde68a");
        App.spawnOrb("breaker");
      } else if (!App.state.openingProtected && App.state.activeIdx === bossIdx && App.state.orbs.length < 2) {
        App.spawnOrb();
      }
      if (nextIdx === bossIdx && !App.state.openingProtected) {
        App.state.bossQuakeArmed = Math.random() < 0.55;
      }
      App.state.activeIdx = nextIdx;
      App.state.turnPhase = "aim";
      App.resetAimInputs();
      App.updateHud();
      return;
    }

    // ---- HELL MODE 1v5 RESOLUTION ----
    if (App.isHellMode()) {
      const playerFell = App.state.pens[0].fellOff;
      const aliveCpus = App.getAliveCpus();

      if (aliveCpus.length === 0 && !playerFell) {
        App.state.pens[0].crowned = true;
        App.state.turnPhase = "grand_celebration";
        App.state.celebrationTimer = 2.9;
        App.state.fireworkTimer = 0;
        Audio.playGrandVictory();
        App.triggerSlowMo(App.state.pens[0].x, App.state.pens[0].y);
        App.state.camera.targetZoom = 1.07;
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.35, "HELL CONQUERED!", "#fde047");
        App.updateHud();
        return;
      }

      if (playerFell && aliveCpus.length === 0) {
        App.state.stats.replays += 1;
        App.state.roundOutcome = { winnerIdx: null, replay: true };
        App.state.turnPhase = "round_end";
        App.state.roundEndTimer = 1.25;
        Audio.playReplay();
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.45, "ALL FELL OFF • REPLAY!", "#fde68a");
        App.updateHud();
        return;
      }

      if (playerFell) {
        App.state.roundOutcome = { winnerIdx: 1, replay: false };
        App.state.turnPhase = "round_end";
        App.state.roundEndTimer = 1.2;
        App.updateHud();
        return;
      }

      if (App.state.activeIdx === 0) {
        if (App.state.skipNextCpuWave) {
          App.state.skipNextCpuWave = false;
          App.state.turnPhase = "aim";
          App.resetAimInputs();
          App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.36, "EXTRA TURN!", "#fef08a");
          if (App.areOrbsEnabled() && App.state.orbs.length < 3) App.spawnOrb();
          App.updateHud();
          return;
        }
        App.state.cpuQueue = aliveCpus.slice();
      }

      App.state.cpuQueue = App.state.cpuQueue.filter((idx) => !App.state.pens[idx].fellOff);
      if (App.state.cpuQueue.length > 0) {
        App.state.activeIdx = App.state.cpuQueue.shift();
        App.state.turnPhase = "aim";
        App.resetAimInputs();
        App.updateHud();
        return;
      }

      if (App.state.openingProtected) {
        App.state.openingProtected = false;
        Audio.playUiClick();
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.35, "RING-OUTS LIVE!", "#fde68a");
        App.spawnOrb("skip");
        App.spawnOrb("magTip");
      } else if (App.areOrbsEnabled() && (App.state.orbs.length < 2 || Math.random() < 0.7)) {
        App.spawnOrb();
      }

      if (aliveCpus.length <= 2 && !App.state.batch1.hellfireRing.active) {
        App.state.batch1.hellfireRing.active = true;
        App.state.batch1.hellfireRing.radius = 290;
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.24, "HELLFIRE RING CLOSING!", "#fca5a5");
        Audio.playBlast();
      } else if (App.state.batch1.hellfireRing.active) {
        App.state.batch1.hellfireRing.radius = Math.max(150, App.state.batch1.hellfireRing.radius - 32);
      }

      App.state.activeIdx = 0;
      App.state.turnPhase = "aim";
      App.resetAimInputs();
      App.updateHud();
      return;
    }

    // ---- TRAINING GROUND RESOLUTION ----
    if (App.isTrainingMode() && Training) {
      const ev = Training.evaluateShot(App.state.pens);
      if (ev && ev.text) {
        App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.25, ev.text, ev.color);
        if (ev.success) Audio.playRoundWin();
      }
      if (ev && ev.shouldReset) {
        const sp = Training.getSpawnConfig(App.getActiveDesk());
        const p0 = App.state.pens[0];
        if (p0) {
          p0.fellOff = false; p0.voidFell = false; p0.fallTime = 0; p0.fallScale = 1;
          p0.x = sp.player.x; p0.y = sp.player.y; p0.angle = sp.player.angle;
          p0.vx = 0; p0.vy = 0; p0.angVel = 0;
        }
        if (sp.cpu && App.state.pens[1]) {
          const c = App.state.pens[1];
          c.fellOff = false; c.voidFell = false; c.fallTime = 0; c.fallScale = 1;
          c.x = sp.cpu.x; c.y = sp.cpu.y; c.angle = sp.cpu.angle;
          c.vx = 0; c.vy = 0; c.angVel = 0;
        } else {
          for (let i = 0; i < sp.dummies.length; i++) {
            const d = App.state.pens[i + 1];
            if (!d) continue;
            d.fellOff = false; d.voidFell = false; d.fallTime = 0; d.fallScale = 1;
            d.x = sp.dummies[i].x; d.y = sp.dummies[i].y; d.angle = sp.dummies[i].angle;
            d.vx = 0; d.vy = 0; d.angVel = 0;
          }
        }
        App.state.activeIdx = 0;
      } else if (ev && ev.swapTurn && App.state.pens.length >= 2) {
        App.state.activeIdx = 1 - App.state.activeIdx;
      } else {
        App.state.activeIdx = 0;
      }
      App.state.turnPhase = "aim";
      App.resetAimInputs();
      App.updateHud();
      return;
    }

    // ---- CLASSIC PRACTICE: solo target or 3–5 pen last-pen-standing ----
    if (App.isClassicBrawl()) {
      App.resolveClassicBrawl();
      return;
    }

    // ---- STANDARD 2-PEN RESOLUTION (Classic 1v1, Arena, Ice, Black Hole, Shrinking Lava) ----
    App.handleEventTurnTicks();

    const p1Fell = App.state.pens[0].fellOff;
    const p2Fell = App.state.pens[1].fellOff;

    if (p1Fell && p2Fell) {
      App.resolveDoubleRingOut("DOUBLE KO • REPLAY!");
      return;
    }

    if (p1Fell || p2Fell) {
      const winnerIdx = p2Fell ? 0 : 1;
      App.state.scores[winnerIdx] = (App.state.scores[winnerIdx] || 0) + 1;
      App.noteArenaSpinKo(winnerIdx);
      App.state.roundOutcome = { winnerIdx, replay: false };
      App.state.turnPhase = "round_end";
      App.state.roundEndTimer = App.isEndlessClassic() ? 0.75 : 1.35;

      const winPen = App.state.pens[winnerIdx];
      App.particles.spawnConfetti(winPen.x, winPen.y, winPen.palette.body);
      Audio.playRoundWin();
      App.updateHud();
      return;
    }

    App.state.activeIdx = 1 - App.state.activeIdx;
    App.state.turnPhase = "aim";
    App.resetAimInputs();

    if (App.state.openingProtected && App.state.roundTurns >= 2) {
      App.state.openingProtected = false;
      Audio.playUiClick();
      App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.36, "RING-OUTS LIVE!", "#fde68a");
      if (App.areOrbsEnabled()) App.spawnOrb();
    } else if (!App.state.openingProtected && App.areOrbsEnabled() && (App.state.orbs.length === 0 || Math.random() < 0.65)) {
      App.spawnOrb();
    }

    App.updateHud();
  }

  function buildRenderAimState() {
    if (App.state.screen !== "playing" || App.state.turnPhase !== "aim") return null;

    const activePen = App.state.pens[App.state.activeIdx];
    const freezeMult = activePen && activePen.frozenTurns > 0 ? 0.55 : 1;
    const effectiveSpin = activePen && activePen.frozenTurns > 0 ? 0 : App.state.spinLevel;

    if (!App.isHumanTurn()) {
      const cpu = App.state.cpuState;
      if (!cpu.planned) return null;
      return {
        active: true,
        angle: cpu.planned.angle,
        power: cpu.planned.power * cpu.aimProgress * freezeMult,
        spin: activePen && activePen.frozenTurns > 0 ? 0 : cpu.planned.spin,
        dragPoint: null
      };
    }

    if (App.state.mouseDrag.active) {
      return {
        active: true,
        angle: App.state.mouseDrag.angle,
        power: App.state.mouseDrag.power * freezeMult,
        spin: effectiveSpin,
        dragPoint: { x: App.state.mouseDrag.x, y: App.state.mouseDrag.y }
      };
    }

    if (App.state.kbd.active || App.state.spinLevel !== 0) {
      return {
        active: true,
        angle: App.state.kbd.angle,
        power: (App.state.kbd.charging ? App.state.kbd.power : 0.45) * freezeMult,
        spin: effectiveSpin,
        dragPoint: null
      };
    }

    return null;
  }

  function gameLoop(timestamp) {
    if (!App.lastTimestamp) App.lastTimestamp = timestamp;
    const realDt = Math.min(0.05, (timestamp - App.lastTimestamp) / 1000);
    App.lastTimestamp = timestamp;

    if (App.state.screen !== "paused") {
      App.state.time += realDt;
    }

    for (let i = 0; i < App.state.pens.length; i++) {
      if (App.state.pens[i].spawnAnim > 0) {
        App.state.pens[i].spawnAnim = Math.max(0, App.state.pens[i].spawnAnim - realDt * 4.5);
      }
    }

    if (App.state.screen === "playing") {
      if (App.state.hintTimer > 0) {
        App.state.hintTimer -= realDt;
        if (App.state.hintTimer <= 0) App.dismissFirstHint();
      }

      if (App.state.slowMoTimer > 0) {
        App.state.slowMoTimer -= realDt;
        if (App.state.slowMoTimer <= 0 && App.state.turnPhase !== "grand_celebration") {
          App.state.camera.targetZoom = 1;
          App.state.camera.targetFocusX = App.WIDTH * 0.5;
          App.state.camera.targetFocusY = App.HEIGHT * 0.5;
        }
      }
      const targetScale = App.state.slowMoTimer > 0 ? 0.26 : 1;
      App.state.timeScale += (targetScale - App.state.timeScale) * Math.min(1, realDt * 10);

      if (App.state.clackCooldown > 0) App.state.clackCooldown -= realDt;

      // Heist teacher clock + world physics + dynamic Spy BGM
      if (App.isHeistMode() && Heist && (App.state.turnPhase === "aim" || App.state.turnPhase === "simulating")) {
        const hDt = realDt * App.state.timeScale;
        Heist.tickTeacher(hDt);
        const hStep = Heist.stepWorld(App.state.pens, hDt, App.getActiveDesk());
        for (const co of hStep.callouts) App.particles.spawnCallout(co.x, co.y, co.text, co.color);
        if (hStep.bellEscaped) {
          App.finishMatch(0);
          return global.requestAnimationFrame(App.gameLoop);
        }
        const hSnapNow = Heist.getSnapshot();
        if (hSnapNow && hSnapNow.outcomeReason === "bell_timeout") {
          App.finishMatch(1);
          return global.requestAnimationFrame(App.gameLoop);
        }
        const hSnd = Heist.drainSounds();
        for (let i = 0; i < hSnd.length; i++) if (Audio.playHeistEvent) Audio.playHeistEvent(hSnd[i].type);
        if (Audio.setHeistBgm && hSnapNow) Audio.setHeistBgm(true, hSnapNow.stars);
        if (App.state.turnPhase === "aim") {
          Heist.drainNoise(hDt);
        }
        App.updateHeistHud();
      }

      if (App.isRooftopMode() && Rooftop) {
        const roofDesk = App.getActiveDesk();
        Rooftop.tickVisuals(realDt * App.state.timeScale, roofDesk, App.state.pens, (spawned) => {
          Audio.playSleighBells();
          for (const g of spawned) {
            App.particles.spawnCosmicBurst(g.x, g.y, g.ribbon, 65);
          }
        });
      }

      if (App.state.turnPhase === "aim") {
        if (App.isPaintTankMode() && PaintTank) {
          PaintTank.stepTank(App.state.pens, realDt * App.state.timeScale, App.getActiveDesk(), false, App.state.time);
        }
        if (App.isPiratesMode() && Pirates) {
          Pirates.stepVisuals(realDt * App.state.timeScale, App.getActiveDesk());
        }
        if (App.isJjkMode() && JJK) {
          JJK.stepVisuals(realDt * App.state.timeScale, App.getActiveDesk());
          const jsA = JJK.drainSounds();
          for (let i = 0; i < jsA.length; i++) Audio.playJjkEvent(jsA[i].type, jsA[i].data);
          App.updateJjkHud();
        }
        if (App.isHumanTurn()) {
          App.updateHumanAim(realDt);
          if (App.isTurnTimed()) {
            App.state.turnTimeLeft -= realDt;
            if (App.state.turnTimeLeft <= 0) {
              App.expireTurn();
            } else {
              let mark = null;
              if (App.state.turnTimeLeft <= 3) {
                mark = Math.ceil(App.state.turnTimeLeft * 2) / 2; // 3.0, 2.5, 2.0, 1.5, 1.0, 0.5
              } else if (App.state.turnTimeLeft <= 5) {
                mark = Math.ceil(App.state.turnTimeLeft); // 5, 4
              }
              if (mark !== null && mark !== App.state.lastTickMark) {
                App.state.lastTickMark = mark;
                Audio.playTick(App.state.turnTimeLeft <= 3);
              }
            }
          }
        } else {
          App.updateCpuTurn(realDt);
        }
      } else if (App.state.turnPhase === "simulating") {
        const simDt = realDt * App.state.timeScale;
        const roofSnap = App.isRooftopMode() && Rooftop ? Rooftop.getSnapshot() : null;
        const paintMode = App.isPaintTankMode();
        const { collisions, newRingOuts, wallBounces, shieldSaves, warps, ballHits, presentHits } = Physics.stepWorld(
          App.state.pens,
          simDt,
          {
            allowRingOut: App.isFootballMode() || paintMode || App.isPiratesMode() ? false : !App.state.openingProtected,
            openTopTank: paintMode,
            frictionProfile: paintMode ? { linearDrag: 0.05, dryFriction: 0, angularDrag: 0.05, angularDryFriction: 0 } : App.getActiveFrictionProfile(),
            desk: App.getActiveDesk(),
            blackHole: App.state.blackHole,
            wormholes: App.state.wormholes,
            ball: App.state.ball,
            wind: roofSnap ? roofSnap.wind : null,
            terrainPatches: roofSnap ? roofSnap.patches : null,
            presents: roofSnap ? roofSnap.presents : null
          }
        );

        // Paint Tank buoyancy, surface waves, paint-string ribbons & open-top KO
        if (App.isTrainingMode() && Training) {
          const trRes = Training.step(App.state.pens, simDt);
          for (const ph of trRes.postHits) {
            Audio.playWallBounce(ph.speed);
            App.particles.spawnImpact(ph.x, ph.y, ph.nx, ph.ny, ph.speed * 0.7);
            App.triggerShake(4);
          }
          for (const bh of trRes.bumperHits) {
            Audio.playClack(bh.speed);
            App.particles.spawnImpact(bh.x, bh.y, bh.nx, bh.ny, bh.speed * 0.75);
            App.triggerShake(5);
          }
          App.updateEventMeter();
        }
        if (App.isPiratesMode() && Pirates) {
          const pRes = Pirates.step(App.state.pens, simDt, App.getActiveDesk(), !App.state.openingProtected, App.state.time);
          for (const kp of pRes.ringOuts) {
            App.noteRingOutTime(kp);
            Audio.playFall(); App.haptic([28, 35, 18]);
            App.triggerShake(10);
            App.triggerSlowMo(kp.x, kp.y);
            App.particles.spawnCallout(kp.x, kp.y - 26, "OVERBOARD!", "#bae6fd");
          }
          for (const gp of pRes.goldPickups) {
            Audio.playGoldCoin();
            App.particles.spawnCallout(gp.x, gp.y - 26, gp.kind === "dash" ? "SWASHBUCKLER DASH!" : "ROPE SAVE ARMED!", "#fde047");
          }
          if (pRes.anchorLatch) {
            Audio.playAnchorClank();
            App.particles.spawnCallout(pRes.anchorLatch.x, pRes.anchorLatch.y - 28, "ANCHOR LATCHED!", "#e2e8f0");
          }
          if (pRes.ropeSave) {
            Audio.playShieldSave();
            App.particles.spawnCallout(pRes.ropeSave.x, pRes.ropeSave.y - 28, "ROPE SAVE!", "#67e8f9");
          }
          if (pRes.cannonHit && App.state.clackCooldown <= 0) {
            Audio.playCannonBoom();
            App.triggerShake(9);
            App.state.clackCooldown = 0.2;
          }
          if (pRes.krakenHit && App.state.clackCooldown <= 0) {
            App.triggerShake(6);
            App.state.clackCooldown = 0.25;
          }
        }
        if (App.isJjkMode() && JJK) {
          const jStep = JJK.step(App.state.pens, simDt, App.getActiveDesk(), !App.state.openingProtected);
          for (const co of jStep.callouts) {
            App.particles.spawnCallout(co.x, co.y, co.text, co.color);
          }
          if (jStep.purpleFused) {
            App.triggerShake(18);
            App.triggerSlowMo(App.WIDTH * 0.5, App.HEIGHT * 0.5);
          }
          if (jStep.trainHits > 0) App.triggerShake(14);
          if (jStep.divergentHits.length > 0) App.triggerShake(10);
          const jsS = JJK.drainSounds();
          for (let i = 0; i < jsS.length; i++) Audio.playJjkEvent(jsS[i].type, jsS[i].data);
          App.updateJjkHud();
        }
        if (paintMode && PaintTank) {
          const tRes = PaintTank.stepTank(App.state.pens, simDt, App.getActiveDesk(), !App.state.openingProtected, App.state.time);
          for (const sp of tRes.splashes) {
            if (App.state.clackCooldown <= 0) {
              Audio.playPaintSplash(sp.strength);
              App.state.clackCooldown = 0.07;
            }
          }
          for (const koPen of tRes.topKOs) {
            App.noteRingOutTime(koPen);
            Audio.playPaintSplash(1.4);
            Audio.playFall(); App.haptic([28, 35, 18]);
            App.triggerShake(12);
            App.triggerSlowMo(koPen.x, App.getActiveDesk().top);
            App.particles.spawnCallout(koPen.x, App.getActiveDesk().top - 28, "SPLASH OUT!", "#f472b6");
          }
          if (tRes.capsulePickups) {
            for (const cp of tRes.capsulePickups) {
              Audio.playOrbPickup("shield");
              const label = cp.kind === "gold" ? "GOLD BURST!" : cp.kind === "aqua" ? "AQUA LIFT!" : "CHROMA WAVE!";
              const col = cp.kind === "gold" ? "#fde047" : cp.kind === "aqua" ? "#67e8f9" : "#e879f9";
              App.particles.spawnCallout(cp.x, cp.y - 26, label, col);
            }
          }
          App.updateEventMeter();
        }

        // Rooftop Chimney Portals / Furnace Drop & Present Bombs
        if (App.isRooftopMode() && Rooftop) {
          App.checkRooftopChimneys();
          if (presentHits && presentHits.length > 0) {
            for (const ph of presentHits) {
              const hardHit = ph.impactSpeed >= 220 || ph.pen.meteorBoost || ph.pen.boostActive || ph.pen.giantTurns > 0;
              if (hardHit) {
                App.applyPresentEffect(ph.pen.id, ph.present);
              } else if (App.state.clackCooldown <= 0) {
                Audio.playClack(ph.impactSpeed);
                App.state.clackCooldown = 0.06;
              }
            }
          }
        }

        // Cosmic Wormhole Warps
        for (const w of warps) {
          Audio.playWormholeWarp();
          App.particles.spawnCosmicBurst(w.from.x, w.from.y, "#67e8f9", 95);
          App.particles.spawnCosmicBurst(w.to.x, w.to.y, "#67e8f9", 115);
          App.particles.spawnCallout(w.to.x, w.to.y - 30, "WORMHOLE WARP!", "#a5f3fc");
          App.triggerShake(7);
        }

        // Cosmic Orb pickups
        if (App.areOrbsEnabled() && App.state.orbs.length > 0) {
          for (let oi = App.state.orbs.length - 1; oi >= 0; oi--) {
            const orb = App.state.orbs[oi];
            for (let pi = 0; pi < App.state.pens.length; pi++) {
              const pen = App.state.pens[pi];
              if (Physics.checkPenOrbOverlap(pen, orb)) {
                App.state.orbs.splice(oi, 1);
                App.applyOrbEffect(pi, orb);
                break;
              }
            }
          }
        }

        // Stasis Shield saves
        for (const save of shieldSaves) {
          Audio.playShieldSave();
          App.particles.spawnCosmicBurst(save.x, save.y, "#34d399", 145);
          App.particles.spawnCallout(save.x, save.y - 30, "SHIELD SAVE!", "#a7f3d0");
          App.triggerShake(9);
        }

        // Opening rail bounces / Paint Tank glass wall bounces
        for (const wb of wallBounces) {
          if (App.state.clackCooldown <= 0) {
            App.particles.spawnImpact(wb.x, wb.y, wb.nx, wb.ny, wb.impactSpeed * 0.7);
            App.triggerShake(Math.min(7, wb.impactSpeed * 0.01));
            if (App.isPaintTankMode()) Audio.playTankBounce(wb.impactSpeed);
            else Audio.playWallBounce(wb.impactSpeed);
            App.state.clackCooldown = 0.06;
          }
        }

        if (ballHits) {
          for (const hit of ballHits) {
            App.state.ballTouched = true;
            const team = hit.pen ? hit.pen.team : 0;
            if (App.isFootballMode() && App.state.ball && typeof team === "number") {
              if (App.state.batch1.footStrike[team] >= 3) {
                App.state.batch1.footStrike[team] = 0;
                const bSpd = Math.hypot(App.state.ball.vx, App.state.ball.vy);
                const goalX = team === 0 ? Physics.DESK.right : Physics.DESK.left;
                const aimA = Math.atan2(Physics.DESK.cy - App.state.ball.y, goalX - App.state.ball.x);
                const curA = bSpd > 20 ? Math.atan2(App.state.ball.vy, App.state.ball.vx) : aimA;
                const blendA = curA + Math.sin(aimA - curA) * 0.45;
                const boostSpd = Math.max(660, bSpd * 1.48);
                App.state.ball.vx = Math.cos(blendA) * boostSpd;
                App.state.ball.vy = Math.sin(blendA) * boostSpd;
                App.particles.spawnCosmicBurst(App.state.ball.x, App.state.ball.y, "#f59e0b", 135);
                App.particles.spawnCallout(App.state.ball.x, App.state.ball.y - 30, "SUPER STRIKE!", "#fde047");
                Audio.playBlast();
                App.triggerShake(10);
              } else {
                App.state.batch1.footStrike[team] = Math.min(3, (App.state.batch1.footStrike[team] || 0) + 1);
                if (App.state.batch1.footStrike[team] === 3) {
                  App.particles.spawnCallout(hit.pen.x, hit.pen.y - 28, "STRIKE READY!", "#fde047");
                }
              }
            }
            App.particles.spawnImpact(hit.x, hit.y, hit.nx, hit.ny, hit.impactSpeed);
            if (App.state.clackCooldown <= 0) {
              Audio.playClack(hit.impactSpeed);
              App.state.clackCooldown = 0.05;
            }
          }
        }

        // Pen-to-pen collisions + Boost Blast + Titan Breaker hits
        for (const c of collisions) {
          const hitPct = Math.min(100, Math.round((c.impactSpeed / 900) * 100));
          if (hitPct > App.state.stats.strongestHit) App.state.stats.strongestHit = hitPct;
          if (
            App.isArenaMode() &&
            hitPct >= 90 &&
            ((c.penA && c.penA.id === 0) || (c.penB && c.penB.id === 0))
          ) {
            App.state.stats.playerHeavy = true;
          }

          App.particles.spawnImpact(c.x, c.y, c.nx, c.ny, c.impactSpeed);
          App.triggerShake(Math.min(14, c.impactSpeed * 0.016));
          if (App.isTrainingMode() && Training && ((c.penA && c.penA.isTarget) || (c.penB && c.penB.isTarget))) {
            Training.recordDummyHit(hitPct);
          }

          if (App.state.clackCooldown <= 0) {
            Audio.playClack(c.impactSpeed);
            App.state.clackCooldown = 0.05;
          }

          if (App.isPaintTankMode() && PaintTank && c.impactSpeed > 70) {
            const mixRes = PaintTank.spawnMixBloom(c.x, c.y, c.penA, c.penB);
            if (mixRes && mixRes.color) {
              Audio.playPaintMix();
              App.particles.spawnCallout(c.x, c.y - 26, "PAINT MIX!", mixRes.color);
              if (mixRes.geyserReady) {
                PaintTank.triggerChromaGeyser(App.state.pens, App.getActiveDesk(), c.x, mixRes.color);
                App.triggerShake(9);
                App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.36, "CHROMA GEYSER!", "#fde047");
              }
            }
          }

          const booster =
            c.penA.boostActive && !c.penA.boostBlasted
              ? c.penA
              : c.penB.boostActive && !c.penB.boostBlasted
              ? c.penB
              : null;
          if (booster) {
            booster.boostBlasted = true;
            Audio.playBlast();
            App.triggerRadialBlast(c.x, c.y, 240, 390, booster.id, "#fb7185", "BOOST BLAST!");
          }

          if (App.isTitanMode()) {
            const breakerHit =
              (c.penA.breakerActive && c.penB.isBoss) ||
              (c.penB.breakerActive && c.penA.isBoss);
            if (breakerHit) {
              c.penA.breakerActive = false;
              c.penB.breakerActive = false;
              App.damageTitanBoss(c.x, c.y);
            }
          }

          if (App.isJjkMode() && JJK) {
            const jCol = JJK.handlePenCollision(c.penA, c.penB, c.x, c.y, c.nx, c.ny, c.impactSpeed, App.state.jjkLastLaunchPower || 0.5, App.state.lastFlickOwner);
            for (const co of jCol.callouts) App.particles.spawnCallout(co.x, co.y, co.text, co.color);
            if (jCol.blackFlash) {
              App.triggerShake(16);
              App.triggerSlowMo(c.x, c.y);
            }
            const jsC = JJK.drainSounds();
            for (let i = 0; i < jsC.length; i++) Audio.playJjkEvent(jsC[i].type, jsC[i].data);
            App.updateJjkHud();
          }
          if (c.impactSpeed > 620 && !booster) {
            App.particles.spawnCallout(c.x, c.y - 24, "SMASH!", "#fde68a");
          }

          if (App.isHeistMode() && Heist) {
            Heist.onCollision(c.impactSpeed);
            const nMax = Heist.checkNoiseMax();
            if (nMax) {
              Audio.playTimeUp();
              App.triggerShake(12);
              App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.28, "TOO LOUD! STRIKE " + nMax.strikes + "/3", "#fca5a5");
            }
          }
        }

        // Slide trails
        App.state.dustTimer -= simDt;
        if (App.state.dustTimer <= 0) {
          for (const pen of App.state.pens) {
            if (!pen.fellOff && Math.hypot(pen.vx, pen.vy) > 300) {
              if (pen.meteorBoost || pen.boostActive) {
                App.particles.spawnCometTrail(pen.x, pen.y);
              } else {
                App.particles.spawnSlideDust(pen.x, pen.y, App.getActiveTheme() === "frozen");
              }
            }
          }
          App.state.dustTimer = 0.045;
        }

        // Batch 1 live physics interactions (Ice, Hell, Football)
        if (App.getActiveEvent() === "frozen") {
          const b1 = App.state.batch1;
          for (let ci = 0; ci < b1.iceCrystals.length; ci++) {
            const cr = b1.iceCrystals[ci];
            if (cr.hitFlash > 0) cr.hitFlash = Math.max(0, cr.hitFlash - simDt * 3);
            for (let pi = 0; pi < App.state.pens.length; pi++) {
              const p = App.state.pens[pi];
              if (p.fellOff) continue;
              const dx = p.x - cr.x;
              const dy = p.y - cr.y;
              const d = Math.hypot(dx, dy);
              const minD = cr.r + 22;
              if (d < minD && d > 0.01) {
                const nx = dx / d;
                const ny = dy / d;
                p.x = cr.x + nx * minD;
                p.y = cr.y + ny * minD;
                const vn = p.vx * nx + p.vy * ny;
                if (vn < 0) {
                  p.vx -= 2.15 * vn * nx;
                  p.vy -= 2.15 * vn * ny;
                  cr.hitFlash = 1;
                  Audio.playClack(460);
                  App.particles.spawnImpact(cr.x + nx * cr.r, cr.y + ny * cr.r, nx, ny, 420);
                  App.triggerShake(5);
                }
              }
            }
          }
          for (let ki = 0; ki < b1.iceCracks.length; ki++) {
            const ck = b1.iceCracks[ki];
            if (ck.cooldown > 0) ck.cooldown = Math.max(0, ck.cooldown - simDt);
            for (let pi = 0; pi < App.state.pens.length; pi++) {
              const p = App.state.pens[pi];
              if (p.fellOff) continue;
              const d = Math.hypot(p.x - ck.x, p.y - ck.y);
              if (d < ck.r) {
                const spd = Math.hypot(p.vx, p.vy);
                if (ck.stage >= 2 && !App.state.openingProtected && d < ck.r * 0.72) {
                  p.fellOff = true;
                  p.voidFell = true;
                  p.voidCenter = { x: ck.x, y: ck.y };
                  p.fallTime = 0;
                  App.noteRingOutTime(p);
                  Audio.playFall(); App.haptic([28, 35, 18]);
                  App.triggerShake(10);
                  App.particles.spawnCallout(ck.x, ck.y - 26, "ICE SHATTER KO!", "#bae6fd");
                } else if (spd > 170 && ck.cooldown <= 0 && ck.stage < 2) {
                  ck.stage += 1;
                  ck.cooldown = 0.65;
                  App.particles.spawnCosmicBurst(ck.x, ck.y, "#bae6fd", 95);
                  App.particles.spawnCallout(ck.x, ck.y - 26, ck.stage === 2 ? "ICE ABYSS OPEN!" : "ICE CRACKED!", "#e0f2fe");
                  Audio.playClack(500);
                }
              }
            }
          }
          if (b1.solarWind && b1.solarWind.active) {
            const wx = Math.cos(b1.solarWind.angle) * 78;
            const wy = Math.sin(b1.solarWind.angle) * 78;
            for (let pi = 0; pi < App.state.pens.length; pi++) {
              const p = App.state.pens[pi];
              if (!p.fellOff && Math.hypot(p.vx, p.vy) > 12) {
                p.vx += wx * simDt;
                p.vy += wy * simDt;
              }
            }
          }
        } else if (App.isHellMode()) {
          const b1 = App.state.batch1;
          for (let ei = b1.soulEmbers.length - 1; ei >= 0; ei--) {
            const em = b1.soulEmbers[ei];
            const p0 = App.state.pens[0];
            if (p0 && !p0.fellOff && Math.hypot(p0.x - em.x, p0.y - em.y) < em.r + 28) {
              b1.soulEmbers.splice(ei, 1);
              p0.meteorBoost = true;
              Physics.updatePenInertia(p0, 1.5);
              App.state.powerMode.heavy = true;
              App.state.powerMode.boost = true;
              Audio.playOrbPickup("meteor");
              App.particles.spawnCosmicBurst(em.x, em.y, "#fb923c", 120);
              App.particles.spawnCallout(p0.x, p0.y - 30, "SOUL HARVEST! RAGE!", "#fde047");
            }
          }
          if (b1.hellfireRing.active) {
            const desk = Physics.DESK;
            for (let pi = 0; pi < App.state.pens.length; pi++) {
              const p = App.state.pens[pi];
              if (p.fellOff || Math.hypot(p.vx, p.vy) <= 12) continue;
              const dx = p.x - desk.cx;
              const dy = p.y - desk.cy;
              const d = Math.hypot(dx, dy);
              if (d > b1.hellfireRing.radius && d > 0.01) {
                p.vx += (dx / d) * 115 * simDt;
                p.vy += (dy / d) * 115 * simDt;
              }
            }
          }
        } else if (App.isFootballMode() && App.state.ball) {
          const b1 = App.state.batch1;
          const ball = App.state.ball;
          for (let si = 0; si < b1.footPads.length; si++) {
            const pad = b1.footPads[si];
            if (Math.abs(ball.x - pad.x) < pad.w * 0.5 && Math.abs(ball.y - pad.y) < pad.h * 0.5) {
              ball.vx += pad.dir * 380 * simDt;
            }
          }
          for (let ci = 0; ci < b1.footCorners.length; ci++) {
            const fc = b1.footCorners[ci];
            const dx = ball.x - fc.x;
            const dy = ball.y - fc.y;
            const d = Math.hypot(dx, dy);
            const minD = fc.r + (ball.radius || 14);
            if (d < minD && d > 0.01) {
              const nx = dx / d;
              const ny = dy / d;
              ball.x = fc.x + nx * minD;
              ball.y = fc.y + ny * minD;
              const vn = ball.vx * nx + ball.vy * ny;
              if (vn < 0) {
                ball.vx -= 1.85 * vn * nx;
                ball.vy -= 1.85 * vn * ny;
              }
            }
          }
        }

        // Batch 2 live physics interactions (Black Hole, Lava, Titan)
    if (App.isBlackHoleMode() && App.state.blackHole) {
          const bh = App.state.blackHole;
          const b2 = App.state.batch2;
          // Slingshot Boost when grazing near event horizon
          for (let pi = 0; pi < App.state.pens.length; pi++) {
            const p = App.state.pens[pi];
            if (p.fellOff) continue;
            if (b2.slingshotCooldown[p.id] > 0) b2.slingshotCooldown[p.id] -= simDt;
            const d = Math.hypot(p.x - bh.x, p.y - bh.y);
            const spd = Math.hypot(p.vx, p.vy);
            if (d > bh.horizon + 12 && d < bh.horizon + 62 && spd > 210 && !(b2.slingshotCooldown[p.id] > 0)) {
              p.vx *= 1.38;
              p.vy *= 1.38;
              b2.slingshotCooldown[p.id] = 1.6;
              Audio.playWormholeWarp();
              App.particles.spawnCosmicBurst(p.x, p.y, "#67e8f9", 105);
              App.particles.spawnCallout(p.x, p.y - 28, "HYPER-SLINGSHOT!", "#fde047");
            }
          }
          // Orbiting Twin Micro-Singularity (Collapse Phase 2+)
          if (b2.twinHole) {
            const th = b2.twinHole;
            th.angle += simDt * 1.15;
            th.x = bh.x + Math.cos(th.angle) * th.dist;
            th.y = bh.y + Math.sin(th.angle) * th.dist;
            for (let pi = 0; pi < App.state.pens.length; pi++) {
              const p = App.state.pens[pi];
              if (p.fellOff || Math.hypot(p.vx, p.vy) <= 12) continue;
              const dx = th.x - p.x;
              const dy = th.y - p.y;
              const d = Math.hypot(dx, dy);
              if (d > 22 && d < 180) {
                const pull = (bh.whiteHole ? -1 : 1) * 195 / Math.max(45, d);
                p.vx += (dx / d) * pull * 40 * simDt;
                p.vy += (dy / d) * pull * 40 * simDt;
              }
            }
          }
        } else if (App.isLavaMode()) {
          const b2 = App.state.batch2;
          for (let bi = 0; bi < b2.basaltPillars.length; bi++) {
            const pl = b2.basaltPillars[bi];
            if (pl.hitFlash > 0) pl.hitFlash = Math.max(0, pl.hitFlash - simDt * 3);
            for (let pi = 0; pi < App.state.pens.length; pi++) {
              const p = App.state.pens[pi];
              if (p.fellOff) continue;
              const dx = p.x - pl.x;
              const dy = p.y - pl.y;
              const d = Math.hypot(dx, dy);
              const minD = pl.r + 22;
              if (d < minD && d > 0.01) {
                const nx = dx / d;
                const ny = dy / d;
                p.x = pl.x + nx * minD;
                p.y = pl.y + ny * minD;
                const vn = p.vx * nx + p.vy * ny;
                if (vn < 0) {
                  p.vx -= 2.0 * vn * nx;
                  p.vy -= 2.0 * vn * ny;
                  pl.hitFlash = 1;
                  Audio.playClack(420);
                  App.particles.spawnImpact(pl.x + nx * pl.r, pl.y + ny * pl.r, nx, ny, 380);
                  App.triggerShake(5);
                }
              }
            }
          }
        } else if (App.isTitanMode() && App.state.batch2.titanCore) {
          const bossIdx = App.getTitanBossIndex();
          const boss = App.state.pens[bossIdx];
          const core = App.state.batch2.titanCore;
          if (boss && !boss.fellOff) {
            core.angle += simDt * 2.2;
            core.x = boss.x + Math.cos(core.angle) * 66;
            core.y = boss.y + Math.sin(core.angle) * 44;
            for (let pi = 0; pi < bossIdx; pi++) {
              const hp = App.state.pens[pi];
              if (!hp || hp.fellOff) continue;
              if (Math.hypot(hp.x - core.x, hp.y - core.y) < core.r + 24) {
                App.state.batch2.titanCore = null;
                App.state.titanCharges = Math.min(8, (App.state.titanCharges || 0) + 1);
                Audio.playOrbPickup("shield");
                App.triggerRadialBlast(boss.x, boss.y, 210, 320, pi, "#fde047", "CORE HIT! +1 POWER!");
                App.updateHud();
                break;
              }
            }
          }
        }

        // Ring-out / Void KO juice & slow-mo finisher
        if (newRingOuts.length >= 2 && App.isHellMode()) {
          App.state.stats.multiKOs += 1;
          App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.28, "MULTI KO!", "#fde047");
        }
        for (const fellPen of newRingOuts) {
          App.noteRingOutTime(fellPen);
          if (App.isHellMode() && fellPen.id > 0) {
            App.state.batch1.soulEmbers.push({
              x: Math.max(Physics.DESK.left + 80, Math.min(Physics.DESK.right - 80, fellPen.x)),
              y: Math.max(Physics.DESK.top + 80, Math.min(Physics.DESK.bottom - 80, fellPen.y)),
              r: 18
            });
          }
          if (fellPen.voidFell) {
            Audio.playVoidSuck();
            App.particles.spawnCosmicBurst(fellPen.x, fellPen.y, "#c084fc", 150);
          } else {
            Audio.playFall(); App.haptic([28, 35, 18]);
          }
          App.triggerShake(10);
          App.triggerSlowMo(fellPen.x, fellPen.y);
          App.particles.spawnCallout(
            Math.max(120, Math.min(App.WIDTH - 120, fellPen.x)),
            Math.max(100, Math.min(App.HEIGHT - 100, fellPen.y)),
            fellPen.voidFell ? "VOID KO!" : App.isLavaMode() ? "LAVA KO!" : "RING OUT!",
            fellPen.id === 0 ? "#93c5fd" : "#fca5a5"
          );
        }

        // Settle check
        let anyMoving = false;
        if (App.isPaintTankMode() && PaintTank) {
          for (let i = 0; i < App.state.pens.length; i++) {
            if (PaintTank.isPenActiveInTank(App.state.pens[i], App.getActiveDesk())) {
              anyMoving = true;
              break;
            }
          }
        } else if (App.isPiratesMode() && Pirates) {
          for (let i = 0; i < App.state.pens.length; i++) {
            if (Pirates.isPenActiveOnShip(App.state.pens[i])) {
              anyMoving = true;
              break;
            }
          }
          const prSnap = Pirates.getSnapshot();
          if (prSnap && prSnap.cannonballs && prSnap.cannonballs.length > 0) {
            anyMoving = true;
          }
        } else {
          for (let i = 0; i < App.state.pens.length; i++) {
            if (Physics.isPenMoving(App.state.pens[i])) {
              anyMoving = true;
              break;
            }
          }
        }
        if (App.isFootballMode() && Physics.isBallMoving(App.state.ball)) anyMoving = true;
        if (App.isJjkMode() && JJK) {
          const jsW = JJK.getSnapshot();
          if (jsW && (jsW.blackFlashWindow || jsW.train || jsW.slashLanes.length > 0 || jsW.divineDogs.length > 0)) {
            anyMoving = true;
          }
        }
        if (App.isRooftopMode() && Rooftop) {
          const rs = Rooftop.getSnapshot();
          if (rs && rs.presents) {
            for (let i = 0; i < rs.presents.length; i++) {
              if (Physics.isPresentMoving(rs.presents[i])) {
                anyMoving = true;
                break;
              }
            }
          }
        }
        if (App.isHeistMode() && Heist && anyMoving) {
          const caught = Heist.checkCaught(true, App.state.pens, App.getActiveDesk());
          if (caught) {
            const who = caught.culpritIdx === 0 ? "CAUGHT!" : "RIVAL CAUGHT!";
            Audio.playTimeUp();
            App.triggerShake(12);
            App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.30, who + " STRIKE " + caught.strikes + "/3", "#fca5a5");
          }
          const nMax = Heist.checkNoiseMax();
          if (nMax) {
            Audio.playTimeUp();
            App.triggerShake(12);
            App.particles.spawnCallout(App.WIDTH * 0.5, App.HEIGHT * 0.24, "TOO LOUD! STRIKE " + nMax.strikes + "/3", "#fca5a5");
          }
        }
        if (!anyMoving) {
          if (App.isPiratesMode()) {
            for (let i = 0; i < App.state.pens.length; i++) {
              if (!App.state.pens[i].fellOff) {
                App.state.pens[i].vx = 0;
                App.state.pens[i].vy = 0;
                App.state.pens[i].angVel = 0;
              }
            }
          }
          App.handleRoundResolution();
        }
      } else if (App.state.turnPhase === "grand_celebration") {
        App.state.celebrationTimer -= realDt;
        App.state.fireworkTimer -= realDt;
        if (App.state.fireworkTimer <= 0) {
          const fx = 220 + Math.random() * (App.WIDTH - 440);
          const fy = 140 + Math.random() * (App.HEIGHT - 320);
          App.particles.spawnFirework(fx, fy);
          Audio.playOrbPickup("shield");
          App.state.fireworkTimer = 0.42;
        }
        if (App.state.celebrationTimer <= 0) {
          App.finishMatch(0);
        }
      } else if (App.state.turnPhase === "round_end") {
        App.state.roundEndTimer -= realDt;
        if (App.state.roundEndTimer <= 0) {
          if (App.isRooftopMode() && Rooftop && App.state.roundOutcome && App.state.roundOutcome.advanceAct) {
            Rooftop.advanceAct();
            App.state.rooftopKeepStats = true;
            App.state.roundNum += 1;
            App.startRound();
          } else if (App.isPaintTankMode() && PaintTank && App.state.roundOutcome && App.state.roundOutcome.advancePaintAct) {
            PaintTank.advanceAct();
            App.state.roundNum += 1;
            App.startRound();
          } else if (App.isHellMode() || App.isTitanMode() || App.isHeistMode() || App.isRooftopAdventure() || App.isPaintTankAdventure()) {
            if (App.state.roundOutcome && App.state.roundOutcome.replay) {
              App.startRound();
            } else {
              const winIdx = App.state.roundOutcome && App.state.roundOutcome.winnerIdx === 0 ? 0 : 1;
              App.finishMatch(App.isHeistMode() || App.isRooftopAdventure() || App.isPaintTankAdventure() ? winIdx : 1);
            }
          } else {
            const need = App.getActiveRoundsToWin();
            let winner = -1;
            if (need > 0) {
              for (let i = 0; i < App.state.scores.length; i++) {
                if ((App.state.scores[i] || 0) >= need) {
                  winner = i;
                  break;
                }
              }
            }
            if (winner >= 0) {
              App.finishMatch(winner);
            } else if (App.state.roundOutcome && App.state.roundOutcome.replay) {
              App.startRound();
            } else {
              App.state.roundNum += 1;
              if (App.isFootballMode() && App.state.roundOutcome) {
                App.state.footballKickoff = 1 - App.state.roundOutcome.winnerIdx;
              } else {
                const span = Math.max(1, App.state.pens.length);
                let nextStart = (App.state.startingIdx + 1) % span;
                if (App.state.pens[nextStart] && App.state.pens[nextStart].isTarget) nextStart = 0;
                App.state.startingIdx = nextStart;
              }
              App.startRound();
            }
          }
        }
      }

      App.particles.update(realDt * (App.state.turnPhase === "simulating" ? App.state.timeScale : 1));
    }

    App.updateCamera(realDt);

    if (App.state.screen === "menu" && App.isPaintTankMode() && PaintTank) {
      PaintTank.stepTank(App.state.pens, realDt, App.getActiveDesk(), false, App.state.time);
    }
    if (App.state.screen === "menu" && App.isJjkMode() && JJK) {
      JJK.stepVisuals(realDt, App.getActiveDesk());
    }

    const lavaWarn =
      App.isLavaMode() && !App.state.openingProtected && App.state.lavaDelayTurns <= 0 ? 28 : 0;

    Renderer.renderFrame(App.els.ctx, {
      width: App.WIDTH,
      height: App.HEIGHT,
      desk: App.getActiveDesk(),
      pens: App.state.pens,
      orbs: App.state.orbs,
      blackHole: App.state.blackHole,
      wormholes: App.state.wormholes,
      lavaWarningPad: lavaWarn,
      theme: App.getActiveTheme(),
      ball: App.state.ball,
      activeIdx: App.state.activeIdx,
      showTurnRing: App.state.screen === "playing" && App.state.turnPhase === "aim",
      aimState: App.buildRenderAimState(),
      particles: App.particles,
      camera: App.state.camera,
      time: App.state.time,
      openingShield: App.state.screen === "playing" && App.state.openingProtected,
      turnTimer: App.isTurnTimed() ? { timeLeft: App.state.turnTimeLeft, total: App.getActiveTurnSeconds() } : null,
      heist: App.isHeistMode() && Heist ? Heist.getSnapshot() : null,
      rooftop: App.isRooftopMode() && Rooftop ? Rooftop.getSnapshot() : null,
      paintTank: App.isPaintTankMode() && PaintTank ? PaintTank.getSnapshot() : null,
      pirates: App.isPiratesMode() && Pirates ? Pirates.getSnapshot() : null,
      jjk: App.isJjkMode() && JJK ? JJK.getSnapshot() : null,
      training: App.isTrainingMode() && Training ? Training.getSnapshot() : null,
      batch1: App.state.batch1,
      batch2: App.state.batch2
    });

    global.requestAnimationFrame(App.gameLoop);
  }

  App.triggerShake = triggerShake;
  App.triggerSlowMo = triggerSlowMo;
  App.updateCamera = updateCamera;
  App.updateHumanAim = updateHumanAim;
  App.updateCpuTurn = updateCpuTurn;
  App.shrinkLavaDeskStep = shrinkLavaDeskStep;
  App.handleEventTurnTicks = handleEventTurnTicks;
  App.noteArenaSpinKo = noteArenaSpinKo;
  App.replayTable = replayTable;
  App.awardTableRound = awardTableRound;
  App.liftOpeningIfReady = liftOpeningIfReady;
  App.resolveClassicBrawl = resolveClassicBrawl;
  App.noteRingOutTime = noteRingOutTime;
  App.resolveDoubleRingOut = resolveDoubleRingOut;
  App.handleRoundResolution = handleRoundResolution;
  App.buildRenderAimState = buildRenderAimState;
  App.gameLoop = gameLoop;
})(window);
