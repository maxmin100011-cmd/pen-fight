/**
 * src/app/effects.js
 * Orbs, wormhole pairs, radial blasts, Titan boss damage, and orb pickup effects.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});
  const App = (PenFight.App = PenFight.App || {});
  const { Physics, Audio } = PenFight;

  // ---------------- ORBS, WORMHOLES & COSMIC EFFECTS ----------------

  function spawnWormholePair() {
    const desk = App.getActiveDesk();
    App.state.wormholes = [
      {
        x: desk.left + 185,
        y: desk.top + 115 + Math.random() * 60,
        radius: 24
      },
      {
        x: desk.right - 185,
        y: desk.bottom - 115 - Math.random() * 60,
        radius: 24
      }
    ];
  }

  function spawnOrb(forcedType) {
    if (!App.areOrbsEnabled()) return;
    const maxOrbs = App.isHellMode() ? 3 : 2;
    if (App.state.orbs.length >= maxOrbs) return;

    const desk = App.getActiveDesk();
    const padX = Math.min(110, desk.width * 0.2);
    const padY = Math.min(85, desk.height * 0.22);
    const pool = App.cfg.EVENT_ORB_POOLS[App.getActiveEvent()] || App.cfg.EVENT_ORB_POOLS.frozen;

    for (let attempt = 0; attempt < 28; attempt++) {
      const x = desk.left + padX + Math.random() * Math.max(40, desk.width - padX * 2);
      const y = desk.top + padY + Math.random() * Math.max(40, desk.height - padY * 2);

      if (App.state.blackHole && Math.hypot(x - App.state.blackHole.x, y - App.state.blackHole.y) < 110) {
        continue;
      }
      if (App.isFootballMode() && App.state.ball && Math.hypot(x - App.state.ball.x, y - App.state.ball.y) < 120) {
        continue;
      }

      let clear = true;
      for (const p of App.state.pens) {
        if (!p.fellOff && Math.hypot(p.x - x, p.y - y) < 110) {
          clear = false;
          break;
        }
      }
      for (const o of App.state.orbs) {
        if (Math.hypot(o.x - x, o.y - y) < 95) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;

      const type = forcedType || pool[Math.floor(Math.random() * pool.length)];
      const footballLabels = { meteor:"POWER SHOT", giant:"KEEPER", cryo:"FREEZE", magTip:"MAGNET" };
      App.state.orbs.push({
        type,
        x,
        y,
        radius: 19,
        phase: Math.random() * Math.PI * 2,
        label: App.isFootballMode() ? footballLabels[type] : undefined
      });
      App.particles.spawnCosmicBurst(x, y, "#bae6fd", 55);
      return;
    }
  }

  function triggerRadialBlast(cx, cy, radius, maxImpulse, excludeIdx, color, label) {
    App.particles.spawnCosmicBurst(cx, cy, color, radius * 0.85);
    if (label) App.particles.spawnCallout(cx, cy - 30, label, color);
    App.triggerShake(11);

    for (let i = 0; i < App.state.pens.length; i++) {
      if (i === excludeIdx || App.state.pens[i].fellOff) continue;
      const target = App.state.pens[i];
      const dx = target.x - cx;
      const dy = target.y - cy;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < radius) {
        const push = maxImpulse * (1 - dist / (radius + 40));
        target.vx += (dx / dist) * push;
        target.vy += (dy / dist) * push;
        target.angVel += (Math.random() < 0.5 ? -1 : 1) * 4.5;
      }
    }
  }

  function damageTitanBoss(impactX, impactY) {
    const bossIdx = App.getTitanBossIndex();
    const bossPen = App.state.pens[bossIdx];
    if (!bossPen) return;

    App.state.bossArmor = Math.max(0, App.state.bossArmor - 1);
    Audio.playArmorShatter();
    App.particles.spawnCosmicBurst(impactX, impactY, "#fbbf24", 190);
    App.triggerShake(15);

    if (App.state.bossArmor <= 0) {
      bossPen.fellOff = true;
      bossPen.fallTime = 0;
      App.state.batch2.titanCore = null;
      App.triggerSlowMo(bossPen.x, bossPen.y);
      App.particles.spawnCallout(bossPen.x, bossPen.y - 36, "TITAN SHATTERED!", "#fde047");
    } else {
      // Expose Weak-Point Core on Titan's flank for 2 turns!
      App.state.batch2.titanCore = { angle: 0, turnsLeft: 2, x: bossPen.x + 56, y: bossPen.y, r: 16 };
      App.state.batch2.titanPhaseLabel = App.state.bossArmor === 2 ? "MAGMA CROSS" : "ENRAGED CHARGE";
      App.particles.spawnCallout(
        bossPen.x,
        bossPen.y - 36,
        "ARMOR BROKEN! CORE EXPOSED!",
        "#fde047"
      );
    }
    App.updateHud();
  }

  function applyOrbEffect(collectorIdx, orb) {
    const collectorPen = App.state.pens[collectorIdx];
    App.state.stats.orbsGrabbed += 1;
    Audio.playOrbPickup(orb.type);

    if (orb.type === "cryo") {
      App.particles.spawnCosmicBurst(orb.x, orb.y, "#38bdf8", 130);
      for (let i = 0; i < App.state.pens.length; i++) {
        if (i === collectorIdx || App.state.pens[i].fellOff) continue;
        const opp = App.state.pens[i];
        if (App.isFootballMode() && opp.team === collectorPen.team) continue;
        if (!App.isHellMode() || Math.hypot(opp.x - orb.x, opp.y - orb.y) < 340) {
          opp.frozenTurns = 1;
          App.particles.spawnCosmicBurst(opp.x, opp.y, "#bae6fd", 85);
        }
      }
      App.particles.spawnCallout(orb.x, orb.y - 28, "CRYO FREEZE!", "#bae6fd");
    } else if (orb.type === "meteor" || orb.type === "surge") {
      collectorPen.meteorBoost = true;
      Physics.updatePenInertia(collectorPen, 1.65);
      collectorPen.vx *= 1.32;
      collectorPen.vy *= 1.32;
      const lbl = orb.type === "surge" ? "MAGMA SURGE!" : "METEOR BOOST!";
      App.particles.spawnCosmicBurst(orb.x, orb.y, "#fb923c", 120);
      App.particles.spawnCallout(collectorPen.x, collectorPen.y - 32, lbl, "#fed7aa");
    } else if (orb.type === "nova") {
      App.triggerRadialBlast(orb.x, orb.y, 320, 460, collectorIdx, "#c084fc", "GRAVITY NOVA!");
    } else if (orb.type === "shield") {
      collectorPen.shieldActive = true;
      App.particles.spawnCosmicBurst(orb.x, orb.y, "#34d399", 115);
      App.particles.spawnCallout(collectorPen.x, collectorPen.y - 32, "STASIS SHIELD!", "#a7f3d0");
    } else if (orb.type === "skip") {
      if (collectorIdx === 0 && App.isHellMode()) {
        App.state.skipNextCpuWave = true;
        Audio.playSkipWave();
        App.particles.spawnCosmicBurst(orb.x, orb.y, "#facc15", 160);
        App.particles.spawnCallout(orb.x, orb.y - 30, "TIME SKIP! EXTRA TURN!", "#fef08a");
      } else {
        collectorPen.vx *= 1.25;
        collectorPen.vy *= 1.25;
        App.particles.spawnCosmicBurst(orb.x, orb.y, "#facc15", 100);
      }
    } else if (orb.type === "magTip") {
      collectorPen.magTipTurns = 2;
      App.particles.spawnCosmicBurst(orb.x, orb.y, "#06b6d4", 120);
      App.particles.spawnCallout(collectorPen.x, collectorPen.y - 32, "MAGNETIC TIP!", "#67e8f9");
    } else if (orb.type === "magTail") {
      collectorPen.magTailTurns = 2;
      App.particles.spawnCosmicBurst(orb.x, orb.y, "#e879f9", 120);
      App.particles.spawnCallout(collectorPen.x, collectorPen.y - 32, "MAGNETIC TAIL!", "#f5d0fe");
    } else if (orb.type === "giant") {
      collectorPen.giantTurns = 2;
      Physics.setPenScale(collectorPen, 1.6, 1.35, collectorPen.heavyActive ? 2.6 : 1.5);
      App.particles.spawnCosmicBurst(orb.x, orb.y, "#f43f5e", 130);
      App.particles.spawnCallout(collectorPen.x, collectorPen.y - 32, "TITAN GIANT!", "#fda4af");
    } else if (orb.type === "whitehole" && App.state.blackHole) {
      App.state.whiteHoleTurns = 2;
      App.state.blackHole.whiteHole = true;
      Audio.playBlast();
      App.triggerRadialBlast(
        App.state.blackHole.x,
        App.state.blackHole.y,
        360,
        520,
        collectorIdx,
        "#bae6fd",
        "WHITE HOLE FLIP!"
      );
    } else if (orb.type === "orbitlock") {
      collectorPen.orbitLockTurns = 2;
      App.particles.spawnCosmicBurst(orb.x, orb.y, "#22d3ee", 120);
      App.particles.spawnCallout(collectorPen.x, collectorPen.y - 32, "ORBIT LOCK!", "#a5f3fc");
    } else if (orb.type === "cooldown") {
      App.state.lavaDelayTurns += 2;
      App.particles.spawnCosmicBurst(orb.x, orb.y, "#38bdf8", 145);
      App.particles.spawnCallout(orb.x, orb.y - 30, "LAVA COOLED!", "#bae6fd");
    } else if (orb.type === "anchor") {
      collectorPen.anchorTurns = 2;
      App.particles.spawnCosmicBurst(orb.x, orb.y, "#f97316", 115);
      App.particles.spawnCallout(collectorPen.x, collectorPen.y - 32, "ANCHOR GRIP!", "#fdba74");
    } else if (orb.type === "breaker") {
      collectorPen.breakerActive = true;
      App.particles.spawnCosmicBurst(orb.x, orb.y, "#fbbf24", 130);
      App.particles.spawnCallout(collectorPen.x, collectorPen.y - 32, "ARMOR BREAKER!", "#fde047");
    }
  }

  App.spawnWormholePair = spawnWormholePair;
  App.spawnOrb = spawnOrb;
  App.triggerRadialBlast = triggerRadialBlast;
  App.damageTitanBoss = damageTitanBoss;
  App.applyOrbEffect = applyOrbEffect;
})(window);
