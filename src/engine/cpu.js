/**
 * src/engine/cpu.js
 * Unified 8-Rank CPU Opponent AI: F, D, C, B, A, S, SS, SSS.
 * Simulates candidate shots using the real physics engine with escalating intelligence,
 * spin mastery, orb hunting, rim safety, double-KO avoidance, and SSS 2-pass refinement.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});

  const RANK_ORDER = ["F", "D", "C", "B", "A", "S", "SS", "SSS"];

  const RANKS = {
    F:   { id: "F",   tier: 1, title: "Clumsy",  desc: "Direct aim only • wide misses",           color: "#64748b", bg: "#e2e8f0", heistMistake: 0.30, jjkSkillChance: 0.10, titanCharges: 6 },
    D:   { id: "D",   tier: 2, title: "Novice",  desc: "Basic aim • rarely avoids edges",         color: "#b45309", bg: "#fef3c7", heistMistake: 0.24, jjkSkillChance: 0.22, titanCharges: 6 },
    C:   { id: "C",   tier: 3, title: "Cadet",   desc: "Edge-bias push • light ±1 spin",          color: "#059669", bg: "#d1fae5", heistMistake: 0.18, jjkSkillChance: 0.35, titanCharges: 6 },
    B:   { id: "B",   tier: 4, title: "Rival",   desc: "Orb hunting • smarter rim safety",        color: "#0284c7", bg: "#e0f2fe", heistMistake: 0.14, jjkSkillChance: 0.48, titanCharges: 4 },
    A:   { id: "A",   tier: 5, title: "Ace",     desc: "Curve mastery ±3 • smart bank plays",     color: "#7c3aed", bg: "#ede9fe", heistMistake: 0.09, jjkSkillChance: 0.62, titanCharges: 4 },
    S:   { id: "S",   tier: 6, title: "Master",  desc: "Full ±5 spin • avoids double KOs",        color: "#d97706", bg: "#fef08a", heistMistake: 0.05, jjkSkillChance: 0.78, titanCharges: 4 },
    SS:  { id: "SS",  tier: 7, title: "Phantom", desc: "Aggressive KO hunts • razor precision",   color: "#dc2626", bg: "#fee2e2", heistMistake: 0.025, jjkSkillChance: 0.90, titanCharges: 2 },
    SSS: { id: "SSS", tier: 8, title: "Godlike", desc: "2-pass micro-refine • near-perfect play", color: "#facc15", bg: "#09090b", heistMistake: 0.008, jjkSkillChance: 1.00, titanCharges: 2 }
  };

  // Legacy name -> canonical rank alias map so nothing can break
  const LEGACY_ALIASES = {
    beginner: "F",
    easy: "D",
    challenger: "C",
    intermediate: "C",
    medium: "B",
    tactician: "A",
    hard: "S",
    pro: "SS",
    nightmare: "SSS"
  };

  function normalizeRank(diff) {
    if (!diff) return "B";
    const upper = String(diff).toUpperCase();
    if (RANKS[upper]) return upper;
    const lower = String(diff).toLowerCase();
    return LEGACY_ALIASES[lower] || "B";
  }

  function getRankMeta(diff) {
    return RANKS[normalizeRank(diff)] || RANKS.B;
  }

  const RANK_PROFILES = {
    F:   { offsets: [-0.08, 0, 0.08],                         powers: [0.52, 0.74],             spins: [0],                simSteps: 40, angleJitter: 0.28,  powerJitter: 0.24,  useEdgeBias: false, useOrbs: false, refine: false, dkoPenalty: -180, edgeSafeWeight: 0.35 },
    D:   { offsets: [-0.08, 0, 0.08],                         powers: [0.56, 0.78],             spins: [0],                simSteps: 48, angleJitter: 0.20,  powerJitter: 0.18,  useEdgeBias: false, useOrbs: false, refine: false, dkoPenalty: -220, edgeSafeWeight: 0.55 },
    C:   { offsets: [-0.11, 0, 0.11],                         powers: [0.60, 0.86],             spins: [-1, 0, 1],         simSteps: 56, angleJitter: 0.13,  powerJitter: 0.12,  useEdgeBias: true,  useOrbs: false, refine: false, dkoPenalty: -260, edgeSafeWeight: 0.75 },
    B:   { offsets: [-0.12, 0, 0.12],                         powers: [0.62, 0.80, 0.94],       spins: [-2, 0, 2],         simSteps: 64, angleJitter: 0.085, powerJitter: 0.08,  useEdgeBias: true,  useOrbs: true,  refine: false, dkoPenalty: -320, edgeSafeWeight: 0.90 },
    A:   { offsets: [-0.15, -0.07, 0, 0.07, 0.15],            powers: [0.66, 0.82, 0.96],       spins: [-3, 0, 3],         simSteps: 72, angleJitter: 0.052, powerJitter: 0.05,  useEdgeBias: true,  useOrbs: true,  refine: false, dkoPenalty: -420, edgeSafeWeight: 1.05 },
    S:   { offsets: [-0.15, -0.07, 0, 0.07, 0.15],            powers: [0.70, 0.86, 0.98],       spins: [-5, -2, 0, 2, 5],  simSteps: 84, angleJitter: 0.028, powerJitter: 0.03,  useEdgeBias: true,  useOrbs: true,  refine: false, dkoPenalty: -520, edgeSafeWeight: 1.20 },
    SS:  { offsets: [-0.18, -0.10, -0.04, 0, 0.04, 0.10, 0.18], powers: [0.68, 0.80, 0.92, 1.0], spins: [-5, -3, 0, 3, 5],  simSteps: 96, angleJitter: 0.014, powerJitter: 0.018, useEdgeBias: true,  useOrbs: true,  refine: false, dkoPenalty: -650, edgeSafeWeight: 1.35 },
    SSS: { offsets: [-0.18, -0.10, -0.04, 0, 0.04, 0.10, 0.18], powers: [0.68, 0.80, 0.92, 1.0], spins: [-5, -3, 0, 3, 5],  simSteps: 108, angleJitter: 0.004, powerJitter: 0.008, useEdgeBias: true,  useOrbs: true,  refine: true,  dkoPenalty: -800, edgeSafeWeight: 1.50 }
  };

  function getProfile(diff) {
    return RANK_PROFILES[normalizeRank(diff)] || RANK_PROFILES.B;
  }

  function distanceToNearestEdge(x, y, desk) {
    return Math.min(
      x - desk.left,
      desk.right - x,
      y - desk.top,
      desk.bottom - y
    );
  }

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
    const prof = getProfile(difficulty);
    let best = { angle: baseAngles[0], power: 0.75, spin: 0, score: -Infinity };

    for (const baseAngle of baseAngles) {
      for (const offset of prof.offsets) {
        for (const power of prof.powers) {
          const clonedPens = pens.map((p) => Physics.clonePen(p));
          const clonedBall = { ...ball };
          const angle = baseAngle + offset;
          Physics.applyFlick(clonedPens[activeIdx], angle, power, 0);
          let ownGoal = false;
          let scoreGoal = false;
          for (let step = 0; step < Math.min(88, prof.simSteps + 12); step++) {
            Physics.stepWorld(clonedPens, 1 / 40, {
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
          if (score > best.score) best = { angle, power, spin: 0, score };
        }
      }
    }
    const finalAngle = best.angle + (Math.random() * 2 - 1) * prof.angleJitter;
    const finalPower = Math.max(0.3, Math.min(1, best.power + (Math.random() * 2 - 1) * prof.powerJitter));
    return { angle: finalAngle, power: finalPower, spin: 0 };
  }

  function simulateShot(cpuPen, playerPen, angle, power, spinLevel, options, maxSteps) {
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
    const limit = maxSteps || 64;

    for (let step = 0; step < limit; step++) {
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

  function scoreOutcome(simCpu, simPlayer, hitOpponent, maxImpact, pickedOrb, desk, prof) {
    const activeDesk = desk || PenFight.Physics.DESK;
    const p = prof || RANK_PROFILES.B;

    if (simPlayer.fellOff && !simCpu.fellOff) {
      return 1200 + distanceToNearestEdge(simCpu.x, simCpu.y, activeDesk) * 0.55;
    }
    if (simCpu.fellOff && simPlayer.fellOff) {
      return p.dkoPenalty;
    }
    if (simCpu.fellOff) {
      return -1250;
    }

    const playerEdgeDist = distanceToNearestEdge(simPlayer.x, simPlayer.y, activeDesk);
    const cpuEdgeDist = distanceToNearestEdge(simCpu.x, simCpu.y, activeDesk);

    let score = (260 - playerEdgeDist) * 1.45;
    score += Math.min(cpuEdgeDist, 145) * p.edgeSafeWeight;
    if (hitOpponent) score += 95 + maxImpact * 0.13;
    if (!hitOpponent) score -= 180;
    if (pickedOrb) score += 170;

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

    const targetX = playerPen.x - pushDirX * 18;
    const targetY = playerPen.y - pushDirY * 18;
    const edgeBiasAngle = Math.atan2(targetY - cpuPen.y, targetX - cpuPen.x);

    const prof = getProfile(difficulty);
    const baseAngles = prof.useEdgeBias ? [directAngle, edgeBiasAngle] : [directAngle];

    // B+ ranks hunt nearby power orbs
    if (prof.useOrbs && orbs.length > 0) {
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

    const koExit = getRankMeta(difficulty).tier >= 7 ? 1240 : 1180;
    let foundKnockout = false;
    for (let b = 0; b < baseAngles.length && !foundKnockout; b++) {
      for (let o = 0; o < prof.offsets.length && !foundKnockout; o++) {
        const angle = baseAngles[b] + prof.offsets[o];
        for (let p = 0; p < prof.powers.length && !foundKnockout; p++) {
          for (let s = 0; s < prof.spins.length && !foundKnockout; s++) {
            const sim = simulateShot(cpuPen, playerPen, angle, prof.powers[p], prof.spins[s], simOpts, prof.simSteps);
            const score = scoreOutcome(sim.simCpu, sim.simPlayer, sim.hitOpponent, sim.maxImpact, sim.pickedOrb, desk, prof);
            if (score > bestShot.score) {
              bestShot = { angle, power: prof.powers[p], spin: prof.spins[s], score };
            }
            if (score >= koExit) foundKnockout = true;
          }
        }
      }
    }

    // SSS 2-pass micro-refinement around the best candidate shot!
    if (prof.refine && !foundKnockout) {
      const fineAngles = [-0.035, -0.017, 0.017, 0.035];
      const finePowers = [-0.06, 0.06];
      const baseA = bestShot.angle;
      const baseP = bestShot.power;
      const baseS = bestShot.spin;
      for (let a = 0; a < fineAngles.length; a++) {
        for (let p = 0; p < finePowers.length; p++) {
          const candP = Math.max(0.35, Math.min(1, baseP + finePowers[p]));
          const sim = simulateShot(cpuPen, playerPen, baseA + fineAngles[a], candP, baseS, simOpts, prof.simSteps);
          const score = scoreOutcome(sim.simCpu, sim.simPlayer, sim.hitOpponent, sim.maxImpact, sim.pickedOrb, desk, prof);
          if (score > bestShot.score) {
            bestShot = { angle: baseA + fineAngles[a], power: candP, spin: baseS, score };
          }
        }
      }
    }

    const finalAngle = bestShot.angle + (Math.random() * 2 - 1) * prof.angleJitter;
    const finalPower = Math.max(0.3, Math.min(1, bestShot.power + (Math.random() * 2 - 1) * prof.powerJitter));

    return {
      angle: finalAngle,
      power: finalPower,
      spin: cpuPen.frozenTurns > 0 ? 0 : bestShot.spin
    };
  }

  function choosePaintTankShot(cpuPen, playerPen, difficulty, options) {
    const Physics = PenFight.Physics;
    const desk = (options && options.desk) || Physics.DESK;
    const prof = getProfile(difficulty);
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
          for (let step = 0; step < Math.min(64, prof.simSteps); step++) {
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
    RANK_ORDER,
    RANKS,
    RANK_PROFILES,
    normalizeRank,
    getRankMeta,
    chooseShot,
    chooseFootballShot,
    choosePaintTankShot
  };
})(window);
