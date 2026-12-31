/**
 * cpu.js
 * CPU Opponent AI with Easy / Medium / Hard difficulty levels.
 * Simulates candidate shots using the real physics engine to pick knockouts & safe plays.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});

  function distanceToNearestEdge(x, y, desk) {
    return Math.min(
      x - desk.left,
      desk.right - x,
      y - desk.top,
      desk.bottom - y
    );
  }

  const DIFFICULTY_PROFILES = {
    easy: { offsets: [-0.08, 0, 0.08], powers: [0.55, 0.78], spins: [0], angleJitter: 0.22, powerJitter: 0.20, useEdgeBias: false },
    beginner: { offsets: [-0.06, 0, 0.06], powers: [0.50, 0.72], spins: [0], angleJitter: 0.25, powerJitter: 0.22, useEdgeBias: false },
    intermediate: { offsets: [-0.12, 0, 0.12], powers: [0.62, 0.88], spins: [-1, 0, 1], angleJitter: 0.09, powerJitter: 0.09, useEdgeBias: true },
    challenger: { offsets: [-0.1, 0, 0.1], powers: [0.60, 0.84], spins: [0], angleJitter: 0.13, powerJitter: 0.12, useEdgeBias: true },
    medium: { offsets: [-0.12, 0, 0.12], powers: [0.62, 0.90], spins: [0], angleJitter: 0.075, powerJitter: 0.08, useEdgeBias: true },
    tactician: { offsets: [-0.12, 0, 0.12], powers: [0.68, 0.93], spins: [-2, 0, 2], angleJitter: 0.052, powerJitter: 0.06, useEdgeBias: true },
    hard: { offsets: [-0.12, 0, 0.12], powers: [0.74, 0.96], spins: [-3, 0, 3], angleJitter: 0.035, powerJitter: 0.05, useEdgeBias: true },
    nightmare: { offsets: [-0.16, -0.07, 0, 0.07, 0.16], powers: [0.76, 0.91, 1.0], spins: [-5, -3, 0, 3, 5], angleJitter: 0.008, powerJitter: 0.015, useEdgeBias: true },
    pro: { offsets: [-0.14, -0.05, 0, 0.05, 0.14], powers: [0.72, 0.90, 0.99], spins: [-4, 0, 4], angleJitter: 0.018, powerJitter: 0.025, useEdgeBias: true }
  };

  function chooseFootballShot(pens, activeIdx, ball, difficulty, options) {
    const Physics = PenFight.Physics;
    const desk = (options && options.desk) || Physics.DESK;
    const cpuPen = pens[activeIdx];
    const targetX = cpuPen.team === 0 ? desk.right : desk.left;
    const goalDx = targetX - ball.x;
    const goalDy = desk.cy - ball.y;
    const goalLen = Math.hypot(goalDx, goalDy) || 1;
    const ux = goalDx / goalLen;
    const uy = goalDy / goalLen;
    const aimX = ball.x - ux * (ball.radius + Physics.PEN_CONFIG.halfW);
    const aimY = ball.y - uy * (ball.radius + Physics.PEN_CONFIG.halfW);
    const baseAngles = [
      Math.atan2(aimY - cpuPen.y, aimX - cpuPen.x),
      Math.atan2(ball.y - cpuPen.y, ball.x - cpuPen.x)
    ];
    const prof = DIFFICULTY_PROFILES[difficulty] || DIFFICULTY_PROFILES.medium;
    let best = { angle: baseAngles[0], power: 0.75, score: -Infinity };

    for (const baseAngle of baseAngles) {
      for (const offset of prof.offsets) {
        for (const power of prof.powers) {
          const clonedPens = pens.map((p) => Physics.clonePen(p));
          const clonedBall = { ...ball };
          const angle = baseAngle + offset;
          Physics.applyFlick(clonedPens[activeIdx], angle, power, 0);
          let ownGoal = false;
          let scoreGoal = false;
          let ballProgress = 0;
          for (let step = 0; step < 80; step++) {
            const result = Physics.stepWorld(clonedPens, 1 / 40, {
              allowRingOut: false,
              frictionProfile: Physics.FRICTION_PROFILES.classic,
              desk,
              ball: clonedBall
            });
            if (clonedBall.goalFor !== null) {
              if (clonedBall.goalFor === cpuPen.team) ownGoal = true;
              else scoreGoal = true;
              break;
            }
            let allStopped = true;
            for (const pen of clonedPens) if (Physics.isPenMoving(pen)) allStopped = false;
            if (!Physics.isBallMoving(clonedBall) && allStopped) break;
          }
          const targetProgress = cpuPen.team === 0
            ? clonedBall.x - ball.x
            : ball.x - clonedBall.x;
          const ownGoalDist = cpuPen.team === 0
            ? Math.hypot(clonedBall.x - desk.left, clonedBall.y - desk.cy)
            : Math.hypot(clonedBall.x - desk.right, clonedBall.y - desk.cy);
          const missedBall = Math.hypot(clonedBall.x - ball.x, clonedBall.y - ball.y) < 3 ? 220 : 0;
          let score = targetProgress * 1.2 - ownGoalDist * 0.15 - missedBall;
          if (scoreGoal) score += 2000;
          if (ownGoal) score -= 2000;
          if (score > best.score) best = { angle, power, score };
        }
      }
    }
    const finalAngle = best.angle + (Math.random() * 2 - 1) * prof.angleJitter;
    const finalPower = Math.max(0.3, Math.min(1, best.power + (Math.random() * 2 - 1) * prof.powerJitter));
    return { angle: finalAngle, power: finalPower, spin: 0 };
  }

  function simulateShot(cpuPen, playerPen, angle, power, spinLevel, options) {
    const Physics = PenFight.Physics;
    const simCpu = Physics.clonePen(cpuPen);
    const simPlayer = Physics.clonePen(playerPen);
    const pair = [simPlayer, simCpu];
    const allowRingOut = !options || options.allowRingOut !== false;
    const frictionProfile = options && options.frictionProfile;
    const desk = (options && options.desk) || Physics.DESK;
    const blackHole = options && options.blackHole;
    const wormholes = options && options.wormholes;
    const orbs = (options && options.orbs) || [];

    Physics.applyFlick(simCpu, angle, power, spinLevel);

    let hitOpponent = false;
    let maxImpact = 0;
    let pickedOrb = false;
    const dt = 1 / 40;

    for (let step = 0; step < 64; step++) {
      const res = Physics.stepWorld(pair, dt, {
        allowRingOut,
        frictionProfile,
        desk,
        blackHole,
        wormholes
      });
      if (res.collisions.length > 0) {
        hitOpponent = true;
        for (const c of res.collisions) {
          if (c.impactSpeed > maxImpact) maxImpact = c.impactSpeed;
        }
      }
      if (!pickedOrb && orbs.length > 0) {
        for (let k = 0; k < orbs.length; k++) {
          if (Physics.checkPenOrbOverlap(simCpu, orbs[k])) {
            pickedOrb = true;
            break;
          }
        }
      }
      if (!Physics.isPenMoving(simCpu) && !Physics.isPenMoving(simPlayer)) {
        break;
      }
    }

    return { simCpu, simPlayer, hitOpponent, maxImpact, pickedOrb };
  }

  function scoreOutcome(simCpu, simPlayer, hitOpponent, maxImpact, pickedOrb, desk) {
    const activeDesk = desk || PenFight.Physics.DESK;

    if (simPlayer.fellOff && !simCpu.fellOff) {
      // Huge bonus for clean knockout; prefer staying safe from edges
      return 1200 + distanceToNearestEdge(simCpu.x, simCpu.y, activeDesk) * 0.5;
    }
    if (simCpu.fellOff && simPlayer.fellOff) {
      return -250; // Double ring-out (replay)
    }
    if (simCpu.fellOff) {
      return -1200; // Self-knockout
    }

    // Neither fell off: push player toward nearest edge, keep CPU safe
    const playerEdgeDist = distanceToNearestEdge(simPlayer.x, simPlayer.y, activeDesk);
    const cpuEdgeDist = distanceToNearestEdge(simCpu.x, simCpu.y, activeDesk);

    let score = (260 - playerEdgeDist) * 1.4;
    score += Math.min(cpuEdgeDist, 140) * 0.8;
    if (hitOpponent) score += 90 + maxImpact * 0.12;
    if (!hitOpponent) score -= 180;
    if (pickedOrb) score += 160;

    return score;
  }

  function chooseShot(cpuPen, playerPen, difficulty, options) {
    const opts = typeof options === "boolean" ? { allowRingOut: options } : options || {};
    const canRingOut = opts.allowRingOut !== false;
    const orbs = opts.orbs || [];
    const desk = opts.desk || PenFight.Physics.DESK;
    const dx = playerPen.x - cpuPen.x;
    const dy = playerPen.y - cpuPen.y;
    const directAngle = Math.atan2(dy, dx);

    // Also compute angle toward nearest edge of player pen
    const dLeft = playerPen.x - desk.left;
    const dRight = desk.right - playerPen.x;
    const dTop = playerPen.y - desk.top;
    const dBottom = desk.bottom - playerPen.y;
    const minEdge = Math.min(dLeft, dRight, dTop, dBottom);

    let pushDirX = 0;
    let pushDirY = 0;
    if (minEdge === dLeft) pushDirX = -1;
    else if (minEdge === dRight) pushDirX = 1;
    else if (minEdge === dTop) pushDirY = -1;
    else pushDirY = 1;

    // Slight aim-behind offset to steer opponent toward nearest edge
    const targetX = playerPen.x - pushDirX * 18;
    const targetY = playerPen.y - pushDirY * 18;
    const edgeBiasAngle = Math.atan2(targetY - cpuPen.y, targetX - cpuPen.x);

    const prof = DIFFICULTY_PROFILES[difficulty] || DIFFICULTY_PROFILES.medium;
    const angleOffsets = prof.offsets;
    const powers = prof.powers;
    const spins = prof.spins;
    const angleJitter = prof.angleJitter;
    const powerJitter = prof.powerJitter;

    const baseAngles = prof.useEdgeBias ? [directAngle, edgeBiasAngle] : [directAngle];

    // Medium/Hard consider only the nearest orb, to keep the search small
    if (difficulty !== "easy" && orbs.length > 0) {
      let nearest = orbs[0];
      let nearestDist = Infinity;
      for (let k = 0; k < orbs.length; k++) {
        const d = Math.hypot(orbs[k].x - cpuPen.x, orbs[k].y - cpuPen.y);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = orbs[k];
        }
      }
      baseAngles.push(Math.atan2(nearest.y - cpuPen.y, nearest.x - cpuPen.x));
    }

    let bestShot = {
      angle: directAngle,
      power: 0.75,
      spin: 0,
      score: -Infinity
    };

    const simOpts = {
      allowRingOut: canRingOut,
      frictionProfile: opts.frictionProfile,
      desk,
      blackHole: opts.blackHole,
      wormholes: opts.wormholes,
      orbs
    };

    let foundKnockout = false;
    for (let b = 0; b < baseAngles.length && !foundKnockout; b++) {
      for (let o = 0; o < angleOffsets.length && !foundKnockout; o++) {
        const angle = baseAngles[b] + angleOffsets[o];
        for (let p = 0; p < powers.length && !foundKnockout; p++) {
          for (let s = 0; s < spins.length && !foundKnockout; s++) {
            const sim = simulateShot(cpuPen, playerPen, angle, powers[p], spins[s], simOpts);
            const score = scoreOutcome(
              sim.simCpu,
              sim.simPlayer,
              sim.hitOpponent,
              sim.maxImpact,
              sim.pickedOrb,
              desk
            );
            if (score > bestShot.score) {
              bestShot = { angle, power: powers[p], spin: spins[s], score };
            }
            if (score >= 1150) foundKnockout = true;
          }
        }
      }
    }

    // Apply human-like execution variance based on difficulty
    const finalAngle = bestShot.angle + (Math.random() * 2 - 1) * angleJitter;
    const finalPower = Math.max(
      0.3,
      Math.min(1, bestShot.power + (Math.random() * 2 - 1) * powerJitter)
    );

    return {
      angle: finalAngle,
      power: finalPower,
      spin: cpuPen.frozenTurns > 0 ? 0 : bestShot.spin
    };
  }

  function choosePaintTankShot(cpuPen, playerPen, difficulty, options) {
    const Physics = PenFight.Physics;
    const desk = (options && options.desk) || Physics.DESK;
    const prof = DIFFICULTY_PROFILES[difficulty] || DIFFICULTY_PROFILES.medium;
    // Aim slightly underneath the opponent to scoop them UP out the open top!
    const aimX = playerPen.x;
    const aimY = playerPen.y + 18;
    const directAngle = Math.atan2(playerPen.y - cpuPen.y, playerPen.x - cpuPen.x);
    const scoopAngle = Math.atan2(aimY - cpuPen.y, aimX - cpuPen.x);
    const baseAngles = [directAngle, scoopAngle];

    let best = { angle: scoopAngle, power: 0.85, spin: 0, score: -Infinity };
    for (const base of baseAngles) {
      for (const offset of [-0.14, 0, 0.14]) {
        for (const power of [0.72, 0.92]) {
          const simCpu = Physics.clonePen(cpuPen);
          const simPlayer = Physics.clonePen(playerPen);
          const angle = base + offset;
          Physics.applyFlick(simCpu, angle, power, 0);
          let hit = false;
          let minPlayerY = simPlayer.y;
          let minCpuY = simCpu.y;
          for (let step = 0; step < 52; step++) {
            const res = Physics.stepWorld([simPlayer, simCpu], 1 / 40, {
              allowRingOut: false,
              openTopTank: true,
              desk
            });
            simPlayer.vy += 610 * (1 / 40);
            simCpu.vy += 610 * (1 / 40);
            const sY = (options && typeof options.surfaceY === "number")
              ? options.surfaceY
              : desk.top + desk.height * 0.46;
            const pSub = Math.max(0, Math.min(1, (simPlayer.y - (sY - 34)) / 68));
            const cSub = Math.max(0, Math.min(1, (simCpu.y - (sY - 34)) / 68));
            simPlayer.vy -= 1235 * pSub * (1 / 40);
            simCpu.vy -= 1235 * cSub * (1 / 40);
            if (res.collisions.length > 0) hit = true;
            if (simPlayer.y < minPlayerY) minPlayerY = simPlayer.y;
            if (simCpu.y < minCpuY) minCpuY = simCpu.y;
          }
          let score = (desk.cy - minPlayerY) * 2.1;
          if (hit) score += 260;
          if (minCpuY < desk.top - 40) score -= 900;
          if (minPlayerY < desk.top - 48) score += 1200;
          if (score > best.score) best = { angle, power, spin: 0, score };
        }
      }
    }
    return {
      angle: best.angle + (Math.random() * 2 - 1) * prof.angleJitter,
      power: Math.max(0.45, Math.min(1, best.power + (Math.random() * 2 - 1) * prof.powerJitter)),
      spin: 0
    };
  }

  PenFight.CPU = {
    chooseShot,
    chooseFootballShot,
    choosePaintTankShot
  };
})(window);
