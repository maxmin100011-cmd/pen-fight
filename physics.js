/**
 * physics.js
 * 2D Rigid-Body Pen Physics Engine (OBB SAT + Face-Clipped Impulse + Spin + Ring-Out)
 * Equal physical properties for every pen so gameplay stays 100% fair.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});

  function makeDesk(x, y, width, height, cornerRadius) {
    return {
      x,
      y,
      width,
      height,
      cornerRadius: cornerRadius || 24,
      get left() { return this.x; },
      get right() { return this.x + this.width; },
      get top() { return this.y; },
      get bottom() { return this.y + this.height; },
      get cx() { return this.x + this.width * 0.5; },
      get cy() { return this.y + this.height * 0.5; }
    };
  }

  // Standard desk (Classic/Ice/Black Hole/Lava start), Titan Forge, and Hell Mode arena
  const DESK = makeDesk(210, 138, 860, 492, 24);
  const MEDIUM_DESK = makeDesk(160, 130, 960, 506, 24);
  const TITAN_DESK = makeDesk(150, 130, 980, 506, 24);
  const HELL_DESK = makeDesk(110, 122, 1060, 522, 26);

  const FOOTBALL = {
    goalHalf: 100,
    goalDepth: 44,
    ballRadius: 16,
    ballMass: 0.35,
    ballMaxSpeed: 1500,
    ballLinearDrag: 0.9,
    ballDryFriction: 90,
    penBallRestitution: 0.7,
    wallRestitution: 0.75,
    idleTurnLimit: 4,
    orbChance: 0.4
  };

  // Desk surface friction presets ("classic" oak, "frozen" ice, "hell" volcanic obsidian)
  const FRICTION_PROFILES = {
    classic: {
      linearDrag: 1.15,
      dryFriction: 190,
      angularDrag: 1.45,
      angularDryFriction: 1.8
    },
    frozen: {
      linearDrag: 0.72,
      dryFriction: 105,
      angularDrag: 0.95,
      angularDryFriction: 1.15
    },
    hell: {
      linearDrag: 1.05,
      dryFriction: 175,
      angularDrag: 1.35,
      angularDryFriction: 1.6
    }
  };

  // Shared pen physical parameters
  const PEN_CONFIG = {
    length: 140,
    width: 20,
    mass: 1.0,
    maxFlickSpeed: 1120,
    spinStepRad: 3.1,       // rad/s per spin notch (-5..+5)
    linearDrag: 1.15,       // Exponential fluid/air drag
    dryFriction: 190,       // Coulomb kinetic friction (px/s^2)
    angularDrag: 1.45,      // Exponential spin damping
    angularDryFriction: 1.8,// Coulomb rotational damping (rad/s^2)
    curveFactor: 14,        // Subtle path bend from spin while sliding
    restitution: 0.64,      // Plastic-on-plastic bounce
    contactFriction: 0.24,  // Tangential friction on pen-to-pen impact
    stopSpeed: 7,
    stopAngVel: 0.08
  };

  PEN_CONFIG.halfL = PEN_CONFIG.length * 0.5;
  PEN_CONFIG.halfW = PEN_CONFIG.width * 0.5;
  PEN_CONFIG.invMass = 1 / PEN_CONFIG.mass;
  PEN_CONFIG.inertia =
    (PEN_CONFIG.mass * (PEN_CONFIG.length * PEN_CONFIG.length + PEN_CONFIG.width * PEN_CONFIG.width)) / 12;
  PEN_CONFIG.invInertia = 1 / PEN_CONFIG.inertia;

  function createPen(id, x, y, angle, palette) {
    return {
      id,
      x,
      y,
      angle,
      vx: 0,
      vy: 0,
      angVel: 0,
      length: PEN_CONFIG.length,
      width: PEN_CONFIG.width,
      halfL: PEN_CONFIG.halfL,
      halfW: PEN_CONFIG.halfW,
      invMass: PEN_CONFIG.invMass,
      invInertia: PEN_CONFIG.invInertia,
      palette,
      fellOff: false,
      fallTime: 0,
      fallSpin: 0,
      fallScale: 1,
      spawnAnim: 1, // Used for gentle drop-in bounce at round start
      frozenTurns: 0,
      shieldActive: false,
      meteorBoost: false,
      heavyActive: false,
      boostActive: false,
      boostBlasted: false,
      giantTurns: 0,
      magTipTurns: 0,
      magTailTurns: 0,
      anchorTurns: 0,
      orbitLockTurns: 0,
      breakerActive: false,
      isBoss: false,
      voidFell: false,
      voidCenter: null,
      warpCooldown: 0,
      crowned: false
    };
  }

  function updatePenInertia(pen, massMult) {
    const m = PEN_CONFIG.mass * (massMult || 1);
    const inertia = (m * (pen.length * pen.length + pen.width * pen.width)) / 12;
    pen.invMass = 1 / m;
    pen.invInertia = 1 / inertia;
  }

  function setPenScale(pen, lengthScale, widthScale, massMult) {
    pen.length = PEN_CONFIG.length * lengthScale;
    pen.width = PEN_CONFIG.width * widthScale;
    pen.halfL = pen.length * 0.5;
    pen.halfW = pen.width * 0.5;
    updatePenInertia(pen, massMult || 1);
  }

  function getAxes(pen) {
    const c = Math.cos(pen.angle);
    const s = Math.sin(pen.angle);
    return {
      ux: c,
      uy: s,
      vx: -s,
      vy: c
    };
  }

  function getCorners(pen) {
    const { ux, uy, vx, vy } = getAxes(pen);
    const hl = pen.halfL;
    const hw = pen.halfW;
    return [
      { x: pen.x + ux * hl + vx * hw, y: pen.y + uy * hl + vy * hw },
      { x: pen.x - ux * hl + vx * hw, y: pen.y - uy * hl + vy * hw },
      { x: pen.x - ux * hl - vx * hw, y: pen.y - uy * hl - vy * hw },
      { x: pen.x + ux * hl - vx * hw, y: pen.y + uy * hl - vy * hw }
    ];
  }

  function projectCorners(corners, ax, ay) {
    let min = corners[0].x * ax + corners[0].y * ay;
    let max = min;
    for (let i = 1; i < 4; i++) {
      const p = corners[i].x * ax + corners[i].y * ay;
      if (p < min) min = p;
      if (p > max) max = p;
    }
    return { min, max };
  }

  /**
   * Clip segment [p1, p2] against half-space dot(p, nx, ny) <= offset.
   */
  function clipSegmentToPlane(points, nx, ny, offset) {
    if (points.length < 2) return points;
    const out = [];
    const d0 = points[0].x * nx + points[0].y * ny - offset;
    const d1 = points[1].x * nx + points[1].y * ny - offset;

    if (d0 <= 0) out.push(points[0]);
    if (d1 <= 0) out.push(points[1]);

    if (d0 * d1 < 0) {
      const t = d0 / (d0 - d1);
      out.push({
        x: points[0].x + t * (points[1].x - points[0].x),
        y: points[0].y + t * (points[1].y - points[0].y)
      });
    }
    return out;
  }

  /**
   * Returns incident face endpoints [v1, v2] on `inc` most anti-parallel to `refNormal`.
   */
  function getIncidentFace(inc, refNx, refNy) {
    const { ux, uy, vx, vy } = getAxes(inc);
    const faces = [
      { nx: ux, ny: uy, cx: inc.x + ux * inc.halfL, cy: inc.y + uy * inc.halfL, tx: vx, ty: vy, halfSpan: inc.halfW },
      { nx: -ux, ny: -uy, cx: inc.x - ux * inc.halfL, cy: inc.y - uy * inc.halfL, tx: -vx, ty: -vy, halfSpan: inc.halfW },
      { nx: vx, ny: vy, cx: inc.x + vx * inc.halfW, cy: inc.y + vy * inc.halfW, tx: -ux, ty: -uy, halfSpan: inc.halfL },
      { nx: -vx, ny: -vy, cx: inc.x - vx * inc.halfW, cy: inc.y - vy * inc.halfW, tx: ux, ty: uy, halfSpan: inc.halfL }
    ];

    let best = faces[0];
    let minDot = faces[0].nx * refNx + faces[0].ny * refNy;
    for (let i = 1; i < 4; i++) {
      const d = faces[i].nx * refNx + faces[i].ny * refNy;
      if (d < minDot) {
        minDot = d;
        best = faces[i];
      }
    }

    return [
      { x: best.cx - best.tx * best.halfSpan, y: best.cy - best.ty * best.halfSpan },
      { x: best.cx + best.tx * best.halfSpan, y: best.cy + best.ty * best.halfSpan }
    ];
  }

  /**
   * OBB vs OBB collision detection using SAT + Box2D-style face clipping.
   * Returns null or { nx, ny, penetration, contacts: [{x,y}] }.
   */
  function detectOBBCollision(a, b) {
    const cornersA = getCorners(a);
    const cornersB = getCorners(b);
    const axesA = getAxes(a);
    const axesB = getAxes(b);

    const candidateAxes = [
      { x: axesA.ux, y: axesA.uy, owner: "A", isLongAxis: true },
      { x: axesA.vx, y: axesA.vy, owner: "A", isLongAxis: false },
      { x: axesB.ux, y: axesB.uy, owner: "B", isLongAxis: true },
      { x: axesB.vx, y: axesB.vy, owner: "B", isLongAxis: false }
    ];

    let minOverlap = Infinity;
    let bestAxis = null;

    for (let i = 0; i < 4; i++) {
      const axis = candidateAxes[i];
      const pA = projectCorners(cornersA, axis.x, axis.y);
      const pB = projectCorners(cornersB, axis.x, axis.y);
      const overlap = Math.min(pA.max, pB.max) - Math.max(pA.min, pB.min);
      if (overlap <= 0) return null;
      if (overlap < minOverlap) {
        minOverlap = overlap;
        bestAxis = axis;
      }
    }

    // Orient normal from A -> B
    let nx = bestAxis.x;
    let ny = bestAxis.y;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    if (dx * nx + dy * ny < 0) {
      nx = -nx;
      ny = -ny;
    }

    const ref = bestAxis.owner === "A" ? a : b;
    const inc = bestAxis.owner === "A" ? b : a;
    const refNx = bestAxis.owner === "A" ? nx : -nx;
    const refNy = bestAxis.owner === "A" ? ny : -ny;
    const refAxes = bestAxis.owner === "A" ? axesA : axesB;

    const refDepthHalf = bestAxis.isLongAxis ? ref.halfL : ref.halfW;
    const refSideHalf = bestAxis.isLongAxis ? ref.halfW : ref.halfL;
    const refTx = bestAxis.isLongAxis ? refAxes.vx : refAxes.ux;
    const refTy = bestAxis.isLongAxis ? refAxes.vy : refAxes.uy;

    const refFaceCx = ref.x + refNx * refDepthHalf;
    const refFaceCy = ref.y + refNy * refDepthHalf;

    let clipped = getIncidentFace(inc, refNx, refNy);

    // Clip against the two side planes of the reference face
    const posSideOffset = refFaceCx * refTx + refFaceCy * refTy + refSideHalf;
    const negSideOffset = -(refFaceCx * refTx + refFaceCy * refTy) + refSideHalf;
    clipped = clipSegmentToPlane(clipped, refTx, refTy, posSideOffset);
    clipped = clipSegmentToPlane(clipped, -refTx, -refTy, negSideOffset);

    // Keep points behind or on the reference face
    const refFaceOffset = refFaceCx * refNx + refFaceCy * refNy;
    const contacts = [];
    for (let i = 0; i < clipped.length; i++) {
      const p = clipped[i];
      const sep = p.x * refNx + p.y * refNy - refFaceOffset;
      if (sep <= 0.5) {
        contacts.push(p);
      }
    }

    if (contacts.length === 0) {
      contacts.push({ x: (a.x + b.x) * 0.5, y: (a.y + b.y) * 0.5 });
    }

    return { nx, ny, penetration: minOverlap, contacts };
  }

  /**
   * Resolves rigid-body impulse + angular torque + tangential friction.
   * Returns collision event details if an audible impact occurred, else null.
   */
  function resolveCollision(a, b, manifold) {
    const { nx, ny, penetration, contacts } = manifold;
    const count = contacts.length;

    // Positional correction so pens never sink into each other
    const slop = 0.2;
    const percent = 0.55;
    const corrMag = (Math.max(penetration - slop, 0) / (a.invMass + b.invMass)) * percent;
    a.x -= nx * corrMag * a.invMass;
    a.y -= ny * corrMag * a.invMass;
    b.x += nx * corrMag * b.invMass;
    b.y += ny * corrMag * b.invMass;

    let maxImpactSpeed = 0;
    let avgContactX = 0;
    let avgContactY = 0;

    for (let i = 0; i < count; i++) {
      const cp = contacts[i];
      avgContactX += cp.x / count;
      avgContactY += cp.y / count;

      const rAx = cp.x - a.x;
      const rAy = cp.y - a.y;
      const rBx = cp.x - b.x;
      const rBy = cp.y - b.y;

      const vAx = a.vx - a.angVel * rAy;
      const vAy = a.vy + a.angVel * rAx;
      const vBx = b.vx - b.angVel * rBy;
      const vBy = b.vy + b.angVel * rBx;

      const rvx = vBx - vAx;
      const rvy = vBy - vAy;
      const velAlongNormal = rvx * nx + rvy * ny;

      if (velAlongNormal > 0) continue;

      const closingSpeed = -velAlongNormal;
      if (closingSpeed > maxImpactSpeed) maxImpactSpeed = closingSpeed;

      const e = closingSpeed < 30 ? 0 : PEN_CONFIG.restitution;
      const rACrossN = rAx * ny - rAy * nx;
      const rBCrossN = rBx * ny - rBy * nx;
      const denom =
        a.invMass +
        b.invMass +
        rACrossN * rACrossN * a.invInertia +
        rBCrossN * rBCrossN * b.invInertia;

      const j = (-(1 + e) * velAlongNormal) / denom / count;
      const jx = j * nx;
      const jy = j * ny;

      a.vx -= jx * a.invMass;
      a.vy -= jy * a.invMass;
      a.angVel -= rACrossN * j * a.invInertia;

      b.vx += jx * b.invMass;
      b.vy += jy * b.invMass;
      b.angVel += rBCrossN * j * b.invInertia;

      // Tangential friction impulse (transfers spin cleanly on glancing hits)
      const vAx2 = a.vx - a.angVel * rAy;
      const vAy2 = a.vy + a.angVel * rAx;
      const vBx2 = b.vx - b.angVel * rBy;
      const vBy2 = b.vy + b.angVel * rBx;
      const rvx2 = vBx2 - vAx2;
      const rvy2 = vBy2 - vAy2;

      const vn2 = rvx2 * nx + rvy2 * ny;
      let tx = rvx2 - vn2 * nx;
      let ty = rvy2 - vn2 * ny;
      const tLen = Math.hypot(tx, ty);

      if (tLen > 1e-4) {
        tx /= tLen;
        ty /= tLen;
        const rACrossT = rAx * ty - rAy * tx;
        const rBCrossT = rBx * ty - rBy * tx;
        const denomT =
          a.invMass +
          b.invMass +
          rACrossT * rACrossT * a.invInertia +
          rBCrossT * rBCrossT * b.invInertia;

        let jt = -(rvx2 * tx + rvy2 * ty) / denomT / count;
        const maxFriction = j * PEN_CONFIG.contactFriction;
        if (Math.abs(jt) > maxFriction) {
          jt = Math.sign(jt) * maxFriction;
        }

        const jtx = jt * tx;
        const jty = jt * ty;
        a.vx -= jtx * a.invMass;
        a.vy -= jty * a.invMass;
        a.angVel -= rACrossT * jt * a.invInertia;

        b.vx += jtx * b.invMass;
        b.vy += jty * b.invMass;
        b.angVel += rBCrossT * jt * b.invInertia;
      }
    }

    if (maxImpactSpeed > 18) {
      return {
        x: avgContactX,
        y: avgContactY,
        nx,
        ny,
        impactSpeed: maxImpactSpeed,
        penA: a,
        penB: b
      };
    }
    return null;
  }

  function isInsideDesk(x, y, desk) {
    const d = desk || DESK;
    return x >= d.left && x <= d.right && y >= d.top && y <= d.bottom;
  }

  function getTerrainGripMult(x, y, terrainPatches) {
    if (!terrainPatches || terrainPatches.length === 0) return 1;
    let mult = 1;
    for (let i = 0; i < terrainPatches.length; i++) {
      const patch = terrainPatches[i];
      const dx = (x - patch.x) / patch.rx;
      const dy = (y - patch.y) / patch.ry;
      if (dx * dx + dy * dy <= 1) {
        if (patch.kind === "ice") mult *= 0.38;
        else if (patch.kind === "snow") mult *= 2.35;
        else if (patch.kind === "glue") mult *= 3.4;
      }
    }
    return mult;
  }

  function stepPenMotion(pen, dt, allowRingOut, frictionProfile, desk, wind, terrainPatches) {
    const activeDesk = desk || DESK;
    if (pen.warpCooldown > 0) pen.warpCooldown = Math.max(0, pen.warpCooldown - dt);

    if (pen.fellOff) {
      // Falling animation: either swirling into Black Hole void or tumbling off desk edge
      pen.fallTime += dt;
      if (pen.voidFell && pen.voidCenter) {
        pen.x += (pen.voidCenter.x - pen.x) * Math.min(1, dt * 7);
        pen.y += (pen.voidCenter.y - pen.y) * Math.min(1, dt * 7);
        pen.angle += 14 * dt;
        pen.fallScale = Math.max(0.05, 1 - pen.fallTime * 1.45);
      } else {
        pen.vy += 880 * dt; // Gravity drop
        pen.vx *= Math.exp(-1.5 * dt);
        pen.x += pen.vx * dt;
        pen.y += pen.vy * dt;
        pen.angle += (pen.angVel + pen.fallSpin) * dt;
        pen.fallScale = Math.max(0.42, 1 - pen.fallTime * 0.85);
      }
      return null;
    }

    const fric = frictionProfile || FRICTION_PROFILES.classic;
    const terrainMult = getTerrainGripMult(pen.x, pen.y, terrainPatches);
    const gripMult = (pen.anchorTurns > 0 ? 2.2 : 1) * terrainMult;

    // External blizzard wind push on moving pens (feels wild with high spin!)
    if (wind && (wind.ax || wind.ay)) {
      const moveSpd = Math.hypot(pen.vx, pen.vy);
      if (moveSpd > 14) {
        pen.vx += wind.ax * dt;
        pen.vy += wind.ay * dt;
      }
    }

    // Subtle spin-induced curve perpendicular to linear motion
    const speed = Math.hypot(pen.vx, pen.vy);
    if (speed > 25 && Math.abs(pen.angVel) > 0.1) {
      const dirX = pen.vx / speed;
      const dirY = pen.vy / speed;
      const curveAccel = pen.angVel * PEN_CONFIG.curveFactor;
      pen.vx += -dirY * curveAccel * dt;
      pen.vy += dirX * curveAccel * dt;
    }

    pen.x += pen.vx * dt;
    pen.y += pen.vy * dt;
    pen.angle += pen.angVel * dt;

    // Linear drag + Coulomb dry friction for a crisp natural stop
    const expLin = Math.exp(-fric.linearDrag * gripMult * dt);
    pen.vx *= expLin;
    pen.vy *= expLin;

    const newSpeed = Math.hypot(pen.vx, pen.vy);
    if (newSpeed > 0) {
      const drop = fric.dryFriction * gripMult * dt;
      if (newSpeed <= drop || newSpeed < PEN_CONFIG.stopSpeed) {
        pen.vx = 0;
        pen.vy = 0;
      } else {
        const scale = (newSpeed - drop) / newSpeed;
        pen.vx *= scale;
        pen.vy *= scale;
      }
    }

    // Angular drag + dry rotational friction
    pen.angVel *= Math.exp(-fric.angularDrag * dt);
    const absW = Math.abs(pen.angVel);
    if (absW > 0) {
      const angDrop = fric.angularDryFriction * dt;
      if (absW <= angDrop || absW < PEN_CONFIG.stopAngVel) {
        pen.angVel = 0;
      } else {
        pen.angVel -= Math.sign(pen.angVel) * angDrop;
      }
    }

    // Ring-out check (center of mass leaves desk) only when ring-outs are active
    if (allowRingOut && !isInsideDesk(pen.x, pen.y, activeDesk)) {
      if (pen.shieldActive) {
        // Stasis Shield saves the pen once by bouncing it back onto the desk!
        pen.shieldActive = false;
        if (pen.x < activeDesk.left) {
          pen.x = activeDesk.left + 16;
          pen.vx = Math.abs(pen.vx) * 0.78 + 260;
        } else if (pen.x > activeDesk.right) {
          pen.x = activeDesk.right - 16;
          pen.vx = -Math.abs(pen.vx) * 0.78 - 260;
        }
        if (pen.y < activeDesk.top) {
          pen.y = activeDesk.top + 16;
          pen.vy = Math.abs(pen.vy) * 0.78 + 260;
        } else if (pen.y > activeDesk.bottom) {
          pen.y = activeDesk.bottom - 16;
          pen.vy = -Math.abs(pen.vy) * 0.78 - 260;
        }
        return { pen, x: pen.x, y: pen.y };
      }

      pen.fellOff = true;
      pen.fallTime = 0;
      pen.fallSpin = (pen.angVel >= 0 ? 1 : -1) * 4.5;
    }

    return null;
  }

  /**
   * Protective opening-round bumper rail physics:
   * Bounces any OBB corner that reaches the desk border back onto the desk with realistic spin.
   */
  function resolveDeskWalls(pen, desk, skipTopWall) {
    const activeDesk = desk || DESK;
    const pad = 6;
    const walls = [
      { nx: 1, ny: 0, limit: activeDesk.left + pad, axis: "x", sign: 1 },
      { nx: -1, ny: 0, limit: activeDesk.right - pad, axis: "x", sign: -1 },
      { nx: 0, ny: -1, limit: activeDesk.bottom - pad, axis: "y", sign: -1 }
    ];
    if (!skipTopWall) {
      walls.push({ nx: 0, ny: 1, limit: activeDesk.top + pad, axis: "y", sign: 1 });
    }

    const bounces = [];

    for (let w = 0; w < walls.length; w++) {
      const wall = walls[w];
      const corners = getCorners(pen);
      let deepestCorner = null;
      let maxPen = 0;

      for (let c = 0; c < 4; c++) {
        const pt = corners[c];
        const val = wall.axis === "x" ? pt.x : pt.y;
        const penetration = (wall.limit - val) * wall.sign;
        if (penetration > maxPen) {
          maxPen = penetration;
          deepestCorner = pt;
        }
      }

      if (!deepestCorner || maxPen <= 0) continue;

      // Push pen back inside the desk boundary
      pen.x += wall.nx * maxPen;
      pen.y += wall.ny * maxPen;

      const rx = deepestCorner.x - pen.x;
      const ry = deepestCorner.y - pen.y;
      const vx = pen.vx - pen.angVel * ry;
      const vy = pen.vy + pen.angVel * rx;

      const velAlongNormal = vx * wall.nx + vy * wall.ny;
      if (velAlongNormal >= 0) continue;

      const closingSpeed = -velAlongNormal;
      const e = closingSpeed < 30 ? 0 : 0.72;
      const rCrossN = rx * wall.ny - ry * wall.nx;
      const denom = pen.invMass + rCrossN * rCrossN * pen.invInertia;
      const j = (-(1 + e) * velAlongNormal) / denom;

      pen.vx += j * wall.nx * pen.invMass;
      pen.vy += j * wall.ny * pen.invMass;
      pen.angVel += rCrossN * j * pen.invInertia;

      // Light tangential rail friction
      const tx = -wall.ny;
      const ty = wall.nx;
      const vx2 = pen.vx - pen.angVel * ry;
      const vy2 = pen.vy + pen.angVel * rx;
      const vt = vx2 * tx + vy2 * ty;
      const rCrossT = rx * ty - ry * tx;
      const denomT = pen.invMass + rCrossT * rCrossT * pen.invInertia;
      let jt = -vt / denomT;
      const maxFric = j * 0.14;
      if (Math.abs(jt) > maxFric) jt = Math.sign(jt) * maxFric;

      pen.vx += jt * tx * pen.invMass;
      pen.vy += jt * ty * pen.invMass;
      pen.angVel += rCrossT * jt * pen.invInertia;

      if (closingSpeed > 28) {
        bounces.push({
          x: deepestCorner.x + wall.nx * maxPen,
          y: deepestCorner.y + wall.ny * maxPen,
          nx: wall.nx,
          ny: wall.ny,
          impactSpeed: closingSpeed
        });
      }
    }

    return bounces;
  }

  function applyFlick(pen, angle, powerNormalized, spinLevel) {
    let p = Math.max(0.05, Math.min(1, powerNormalized));
    let spin = spinLevel;

    if (pen.frozenTurns > 0) {
      p *= 0.55;
      spin = 0;
    }

    const boostMult = pen.boostActive ? 1.42 : 1;
    const speed = p * PEN_CONFIG.maxFlickSpeed * boostMult;
    pen.vx = Math.cos(angle) * speed;
    pen.vy = Math.sin(angle) * speed;
    pen.angVel = spin * PEN_CONFIG.spinStepRad;
  }

  function resetTurnModifiers(pen) {
    pen.meteorBoost = false;
    pen.heavyActive = false;
    pen.boostActive = false;
    pen.boostBlasted = false;
    pen.breakerActive = false;
    if (pen.isBoss) {
      setPenScale(pen, 2.0, 1.6, 2.65);
    } else if (pen.giantTurns > 0) {
      setPenScale(pen, 1.75, 1.35, 1.6);
    } else {
      setPenScale(pen, 1, 1, 1);
    }
  }

  function checkPenOrbOverlap(pen, orb) {
    if (pen.fellOff) return false;
    const dx = orb.x - pen.x;
    const dy = orb.y - pen.y;
    const c = Math.cos(pen.angle);
    const s = Math.sin(pen.angle);
    const localX = dx * c + dy * s;
    const localY = -dx * s + dy * c;
    const pad = orb.radius * 0.85;
    return (
      Math.abs(localX) <= pen.halfL + pad &&
      Math.abs(localY) <= pen.halfW + pad
    );
  }

  function isPenMoving(pen) {
    if (pen.fellOff) {
      return pen.fallTime < 0.72;
    }
    return Math.hypot(pen.vx, pen.vy) > 0 || Math.abs(pen.angVel) > 0;
  }

  function applyMagneticForces(pens, dt, ball) {
    for (let i = 0; i < pens.length; i++) {
      const src = pens[i];
      if (src.fellOff) continue;
      if (src.magTipTurns <= 0 && src.magTailTurns <= 0) continue;

      const moving = Math.hypot(src.vx, src.vy) > 18 || Math.abs(src.angVel) > 0.25;
      if (!moving) continue;

      const cx = Math.cos(src.angle);
      const sy = Math.sin(src.angle);

      const poles = [];
      if (src.magTipTurns > 0) {
        poles.push({ x: src.x + cx * src.halfL, y: src.y + sy * src.halfL });
      }
      if (src.magTailTurns > 0) {
        poles.push({ x: src.x - cx * src.halfL, y: src.y - sy * src.halfL });
      }

      for (let j = 0; j < pens.length; j++) {
        if (i === j || pens[j].fellOff) continue;
        const target = pens[j];
        for (let p = 0; p < poles.length; p++) {
          const dx = poles[p].x - target.x;
          const dy = poles[p].y - target.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 14 && dist < 215) {
            const accel = 980 * (1 - dist / 235);
            target.vx += (dx / dist) * accel * dt;
            target.vy += (dy / dist) * accel * dt;
          }
        }
      }

      if (ball && ball.goalFor === null) {
        for (let p = 0; p < poles.length; p++) {
          const dx = poles[p].x - ball.x;
          const dy = poles[p].y - ball.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 14 && dist < 215) {
            const accel = 980 * (1 - dist / 235);
            ball.vx += (dx / dist) * accel * dt;
            ball.vy += (dy / dist) * accel * dt;
          }
        }
      }
    }
  }

  function createBall(x, y) {
    return {
      x,
      y,
      vx: 0,
      vy: 0,
      radius: FOOTBALL.ballRadius,
      invMass: 1 / FOOTBALL.ballMass,
      goalFor: null
    };
  }

  function stepBall(ball, dt) {
    if (ball.goalFor !== null) return;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;

    ball.vx *= Math.exp(-FOOTBALL.ballLinearDrag * dt);
    ball.vy *= Math.exp(-FOOTBALL.ballLinearDrag * dt);
    const speed = Math.hypot(ball.vx, ball.vy);
    if (speed > 0) {
      const drop = FOOTBALL.ballDryFriction * dt;
      if (speed <= drop || speed < PEN_CONFIG.stopSpeed) {
        ball.vx = 0;
        ball.vy = 0;
      } else {
        const scale = (speed - drop) / speed;
        ball.vx *= scale;
        ball.vy *= scale;
      }
    }
    const nowSpeed = Math.hypot(ball.vx, ball.vy);
    if (nowSpeed > FOOTBALL.ballMaxSpeed) {
      const scale = FOOTBALL.ballMaxSpeed / nowSpeed;
      ball.vx *= scale;
      ball.vy *= scale;
    }
  }

  function resolveBallWalls(ball, desk) {
    if (ball.goalFor !== null) return;
    const r = ball.radius;
    const mouth = FOOTBALL.goalHalf;

    if (ball.y - r < desk.top) {
      ball.y = desk.top + r;
      ball.vy = Math.abs(ball.vy) * FOOTBALL.wallRestitution;
    } else if (ball.y + r > desk.bottom) {
      ball.y = desk.bottom - r;
      ball.vy = -Math.abs(ball.vy) * FOOTBALL.wallRestitution;
    }

    const inMouth = Math.abs(ball.y - desk.cy) < mouth;
    if (ball.x - r < desk.left && !inMouth) {
      ball.x = desk.left + r;
      ball.vx = Math.abs(ball.vx) * FOOTBALL.wallRestitution;
    } else if (ball.x + r > desk.right && !inMouth) {
      ball.x = desk.right - r;
      ball.vx = -Math.abs(ball.vx) * FOOTBALL.wallRestitution;
    } else if (ball.x - r < desk.left || ball.x + r > desk.right) {
      ball.y = Math.max(desk.cy - mouth + r, Math.min(desk.cy + mouth - r, ball.y));
    }

    const posts = [
      { x: desk.left, y: desk.cy - mouth },
      { x: desk.left, y: desk.cy + mouth },
      { x: desk.right, y: desk.cy - mouth },
      { x: desk.right, y: desk.cy + mouth }
    ];
    for (const post of posts) {
      const dx = ball.x - post.x;
      const dy = ball.y - post.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0 && dist < r) {
        const nx = dx / dist;
        const ny = dy / dist;
        const overlap = r - dist;
        ball.x += nx * overlap;
        ball.y += ny * overlap;
        const vn = ball.vx * nx + ball.vy * ny;
        if (vn < 0) {
          ball.vx -= (1 + FOOTBALL.wallRestitution) * vn * nx;
          ball.vy -= (1 + FOOTBALL.wallRestitution) * vn * ny;
        }
      }
    }

    if (ball.x < desk.left - r) {
      ball.goalFor = 1;
      ball.vx = 0;
      ball.vy = 0;
      ball.x = Math.max(desk.left - FOOTBALL.goalDepth + r, ball.x);
    } else if (ball.x > desk.right + r) {
      ball.goalFor = 0;
      ball.vx = 0;
      ball.vy = 0;
      ball.x = Math.min(desk.right + FOOTBALL.goalDepth - r, ball.x);
    }
  }

  function resolvePenBall(pen, ball) {
    if (pen.fellOff || ball.goalFor !== null) return null;
    const c = Math.cos(pen.angle);
    const s = Math.sin(pen.angle);
    const dx = ball.x - pen.x;
    const dy = ball.y - pen.y;
    const localX = dx * c + dy * s;
    const localY = -dx * s + dy * c;
    const closestX = Math.max(-pen.halfL, Math.min(pen.halfL, localX));
    const closestY = Math.max(-pen.halfW, Math.min(pen.halfW, localY));
    const diffX = localX - closestX;
    const diffY = localY - closestY;
    const distSq = diffX * diffX + diffY * diffY;
    if (distSq >= ball.radius * ball.radius) return null;

    let nxLocal, nyLocal, nx, ny;
    if (distSq > 1e-8) {
      const dist = Math.sqrt(distSq);
      nxLocal = diffX / dist;
      nyLocal = diffY / dist;
      nx = nxLocal * c - nyLocal * s;
      ny = nxLocal * s + nyLocal * c;
    } else {
      const overLeft = pen.halfL - Math.abs(localX);
      const overTop = pen.halfW - Math.abs(localY);
      if (overLeft < overTop) {
        nxLocal = localX >= 0 ? 1 : -1;
        nyLocal = 0;
      } else {
        nxLocal = 0;
        nyLocal = localY >= 0 ? 1 : -1;
      }
      nx = nxLocal * c - nyLocal * s;
      ny = nxLocal * s + nyLocal * c;
    }

    const closestWorldX = pen.x + (closestX * c - closestY * s);
    const closestWorldY = pen.y + (closestX * s + closestY * c);
    if (distSq > 1e-8) {
      const dist = Math.sqrt(distSq);
      const penetration = ball.radius - dist;
      pen.x -= nx * penetration * pen.invMass / (pen.invMass + ball.invMass);
      pen.y -= ny * penetration * pen.invMass / (pen.invMass + ball.invMass);
      ball.x += nx * penetration * ball.invMass / (pen.invMass + ball.invMass);
      ball.y += ny * penetration * ball.invMass / (pen.invMass + ball.invMass);
    } else {
      const push = ball.radius + 1;
      pen.x -= nx * push * pen.invMass / (pen.invMass + ball.invMass);
      pen.y -= ny * push * pen.invMass / (pen.invMass + ball.invMass);
      ball.x += nx * push * ball.invMass / (pen.invMass + ball.invMass);
      ball.y += ny * push * ball.invMass / (pen.invMass + ball.invMass);
    }

    const rx = closestWorldX - pen.x;
    const ry = closestWorldY - pen.y;
    const vPx = pen.vx - pen.angVel * ry;
    const vPy = pen.vy + pen.angVel * rx;
    const rvx = ball.vx - vPx;
    const rvy = ball.vy - vPy;
    const velAlongNormal = rvx * nx + rvy * ny;
    if (velAlongNormal < 0) {
      const rCrossN = rx * ny - ry * nx;
      const denom = pen.invMass + ball.invMass + rCrossN * rCrossN * pen.invInertia;
      const j = -(1 + FOOTBALL.penBallRestitution) * velAlongNormal / denom;
      pen.vx -= j * nx * pen.invMass;
      pen.vy -= j * ny * pen.invMass;
      pen.angVel -= rCrossN * j * pen.invInertia;
      ball.vx += j * nx * ball.invMass;
      ball.vy += j * ny * ball.invMass;
    }

    return {
      x: ball.x,
      y: ball.y,
      nx,
      ny,
      impactSpeed: Math.max(0, -velAlongNormal),
      pen
    };
  }

  function isBallMoving(ball) {
    return !!ball && (Math.hypot(ball.vx, ball.vy) > 0);
  }

  function applyBlackHoleForces(pens, dt, blackHole, allowRingOut, shieldSaves) {
    if (!blackHole) return;
    for (let i = 0; i < pens.length; i++) {
      const pen = pens[i];
      if (pen.fellOff) continue;

      const dx = blackHole.x - pen.x;
      const dy = blackHole.y - pen.y;
      const dist = Math.hypot(dx, dy) || 1;
      const nx = dx / dist;
      const ny = dy / dist;

      // Event horizon check
      if (dist < blackHole.horizon) {
        if (!allowRingOut || blackHole.whiteHole || pen.orbitLockTurns > 0) {
          // Bounce cleanly outward during Safe Opening / White Hole / Orbit Lock
          pen.x = blackHole.x - nx * (blackHole.horizon + 10);
          pen.y = blackHole.y - ny * (blackHole.horizon + 10);
          pen.vx = -nx * (Math.hypot(pen.vx, pen.vy) * 0.8 + 260);
          pen.vy = -ny * (Math.hypot(pen.vx, pen.vy) * 0.8 + 260);
          continue;
        }
        if (pen.shieldActive) {
          pen.shieldActive = false;
          pen.x = blackHole.x - nx * (blackHole.horizon + 20);
          pen.y = blackHole.y - ny * (blackHole.horizon + 20);
          pen.vx = -nx * 440;
          pen.vy = -ny * 440;
          shieldSaves.push({ pen, x: pen.x, y: pen.y });
          continue;
        }
        pen.fellOff = true;
        pen.voidFell = true;
        pen.voidCenter = { x: blackHole.x, y: blackHole.y };
        pen.fallTime = 0;
        continue;
      }

      if (pen.orbitLockTurns > 0 && !blackHole.whiteHole) continue;

      const speed = Math.hypot(pen.vx, pen.vy);
      if (blackHole.whiteHole && dist < 340) {
        const push = blackHole.strength * 1.35 * (1 - dist / 360);
        pen.vx -= nx * push * dt;
        pen.vy -= ny * push * dt;
      } else if ((speed > 14 || dist < blackHole.horizon * 2.5) && dist < 340) {
        const pull = blackHole.strength * (1 - dist / 370);
        pen.vx += nx * pull * dt;
        pen.vy += ny * pull * dt;
      }
    }
  }

  function stepPresentMotion(present, dt, desk, wind, terrainPatches) {
    if (present.parachute > 0 || present.opened) return;
    present.x += present.vx * dt;
    present.y += present.vy * dt;

    if (wind && (wind.ax || wind.ay) && Math.hypot(present.vx, present.vy) > 10) {
      present.vx += wind.ax * 0.72 * dt;
      present.vy += wind.ay * 0.72 * dt;
    }

    const terrainMult = getTerrainGripMult(present.x, present.y, terrainPatches);
    present.vx *= Math.exp(-1.25 * terrainMult * dt);
    present.vy *= Math.exp(-1.25 * terrainMult * dt);
    const speed = Math.hypot(present.vx, present.vy);
    if (speed > 0) {
      const drop = 165 * terrainMult * dt;
      if (speed <= drop || speed < 8) {
        present.vx = 0;
        present.vy = 0;
      } else {
        const s = (speed - drop) / speed;
        present.vx *= s;
        present.vy *= s;
      }
    }
    if (speed > 20) present.angle += (present.vx * 0.004) * dt;

    const r = present.radius;
    if (present.x - r < desk.left) {
      present.x = desk.left + r;
      present.vx = Math.abs(present.vx) * 0.7;
    } else if (present.x + r > desk.right) {
      present.x = desk.right - r;
      present.vx = -Math.abs(present.vx) * 0.7;
    }
    if (present.y - r < desk.top) {
      present.y = desk.top + r;
      present.vy = Math.abs(present.vy) * 0.7;
    } else if (present.y + r > desk.bottom) {
      present.y = desk.bottom - r;
      present.vy = -Math.abs(present.vy) * 0.7;
    }
  }

  function resolvePenPresent(pen, present) {
    if (pen.fellOff || present.parachute > 0 || present.opened) return null;
    const c = Math.cos(pen.angle);
    const s = Math.sin(pen.angle);
    const dx = present.x - pen.x;
    const dy = present.y - pen.y;
    const localX = dx * c + dy * s;
    const localY = -dx * s + dy * c;
    const closestX = Math.max(-pen.halfL, Math.min(pen.halfL, localX));
    const closestY = Math.max(-pen.halfW, Math.min(pen.halfW, localY));
    const diffX = localX - closestX;
    const diffY = localY - closestY;
    const distSq = diffX * diffX + diffY * diffY;
    if (distSq >= present.radius * present.radius) return null;

    let nxLocal, nyLocal;
    if (distSq > 1e-8) {
      const dist = Math.sqrt(distSq);
      nxLocal = diffX / dist;
      nyLocal = diffY / dist;
    } else {
      const overLeft = pen.halfL - Math.abs(localX);
      const overTop = pen.halfW - Math.abs(localY);
      if (overLeft < overTop) {
        nxLocal = localX >= 0 ? 1 : -1;
        nyLocal = 0;
      } else {
        nxLocal = 0;
        nyLocal = localY >= 0 ? 1 : -1;
      }
    }
    const nx = nxLocal * c - nyLocal * s;
    const ny = nxLocal * s + nyLocal * c;
    const invSum = pen.invMass + present.invMass;
    const penDist = distSq > 1e-8 ? present.radius - Math.sqrt(distSq) : present.radius + 1;

    pen.x -= nx * penDist * (pen.invMass / invSum);
    pen.y -= ny * penDist * (pen.invMass / invSum);
    present.x += nx * penDist * (present.invMass / invSum);
    present.y += ny * penDist * (present.invMass / invSum);

    const closestWorldX = pen.x + (closestX * c - closestY * s);
    const closestWorldY = pen.y + (closestX * s + closestY * c);
    const rx = closestWorldX - pen.x;
    const ry = closestWorldY - pen.y;
    const vPx = pen.vx - pen.angVel * ry;
    const vPy = pen.vy + pen.angVel * rx;
    const rvx = present.vx - vPx;
    const rvy = present.vy - vPy;
    const vn = rvx * nx + rvy * ny;
    if (vn < 0) {
      const rCrossN = rx * ny - ry * nx;
      const denom = pen.invMass + present.invMass + rCrossN * rCrossN * pen.invInertia;
      const j = -(1 + 0.65) * vn / denom;
      pen.vx -= j * nx * pen.invMass;
      pen.vy -= j * ny * pen.invMass;
      pen.angVel -= rCrossN * j * pen.invInertia;
      present.vx += j * nx * present.invMass;
      present.vy += j * ny * present.invMass;
    }

    return {
      x: present.x,
      y: present.y,
      nx,
      ny,
      impactSpeed: Math.max(0, -vn),
      pen,
      present
    };
  }

  function isPresentMoving(present) {
    return !!present && !present.opened && present.parachute <= 0 && Math.hypot(present.vx, present.vy) > 0;
  }

  /**
   * Advances physics with fixed sub-stepping so fast pens never tunnel.
   * Supports 2 or N pens, dynamic desk bounds, magnetic forces, Black Hole gravity, and Wormholes.
   */
  function stepWorld(pens, dt, options) {
    const allowRingOut = !options || options.allowRingOut !== false;
    const frictionProfile = (options && options.frictionProfile) || FRICTION_PROFILES.classic;
    const desk = (options && options.desk) || DESK;
    const blackHole = options && options.blackHole;
    const wormholes = (options && options.wormholes) || null;
    const ball = options && options.ball;
    const wind = (options && options.wind) || null;
    const terrainPatches = (options && options.terrainPatches) || null;
    const presents = (options && options.presents) || null;
    const openTopTank = !!(options && options.openTopTank);
    const substeps = options && (options.ball || presents) ? 8 : 4;
    const subDt = dt / substeps;
    const collisions = [];
    const newRingOuts = [];
    const wallBounces = [];
    const shieldSaves = [];
    const warps = [];
    const ballHits = [];
    const presentHits = [];

    const wasFalling = pens.map((p) => p.fellOff);

    for (let s = 0; s < substeps; s++) {
      applyMagneticForces(pens, subDt, ball);
      if (ball) stepBall(ball, subDt);
      if (presents && presents.length > 0) {
        for (let p = 0; p < presents.length; p++) {
          stepPresentMotion(presents[p], subDt, desk, wind, terrainPatches);
        }
      }
      applyBlackHoleForces(pens, subDt, blackHole, allowRingOut, shieldSaves);

      for (let i = 0; i < pens.length; i++) {
        const saved = stepPenMotion(pens[i], subDt, allowRingOut, frictionProfile, desk, wind, terrainPatches);
        if (saved) shieldSaves.push(saved);

        // Wormhole portal teleportation
        if (wormholes && wormholes.length === 2 && !pens[i].fellOff && pens[i].warpCooldown <= 0) {
          for (let w = 0; w < 2; w++) {
            const src = wormholes[w];
            if (Math.hypot(pens[i].x - src.x, pens[i].y - src.y) < src.radius) {
              const dst = wormholes[1 - w];
              pens[i].x = dst.x;
              pens[i].y = dst.y;
              pens[i].warpCooldown = 0.55;
              warps.push({ pen: pens[i], from: src, to: dst });
              break;
            }
          }
        }
      }

      // All-pairs OBB collision for active pens
      for (let i = 0; i < pens.length; i++) {
        if (pens[i].fellOff) continue;
        for (let j = i + 1; j < pens.length; j++) {
          if (pens[j].fellOff) continue;
          const manifold = detectOBBCollision(pens[i], pens[j]);
          if (manifold) {
            const hit = resolveCollision(pens[i], pens[j], manifold);
            if (hit) collisions.push(hit);
          }
        }
      }

      if (ball) {
        for (let i = 0; i < pens.length; i++) {
          const hit = resolvePenBall(pens[i], ball);
          if (hit) ballHits.push(hit);
        }
        resolveBallWalls(ball, desk);
      }

      if (presents && presents.length > 0) {
        for (let p = 0; p < presents.length; p++) {
          const gift = presents[p];
          if (gift.opened || gift.parachute > 0) continue;
          for (let i = 0; i < pens.length; i++) {
            const hit = resolvePenPresent(pens[i], gift);
            if (hit) presentHits.push(hit);
          }
          for (let q = p + 1; q < presents.length; q++) {
            const g2 = presents[q];
            if (g2.opened || g2.parachute > 0) continue;
            const dx = g2.x - gift.x;
            const dy = g2.y - gift.y;
            const dist = Math.hypot(dx, dy);
            const minD = gift.radius + g2.radius;
            if (dist > 0.001 && dist < minD) {
              const nx = dx / dist;
              const ny = dy / dist;
              const push = (minD - dist) * 0.5;
              gift.x -= nx * push;
              gift.y -= ny * push;
              g2.x += nx * push;
              g2.y += ny * push;
              const rvx = g2.vx - gift.vx;
              const rvy = g2.vy - gift.vy;
              const vn = rvx * nx + rvy * ny;
              if (vn < 0) {
                const j = -(1 + 0.65) * vn / (gift.invMass + g2.invMass);
                gift.vx -= j * nx * gift.invMass;
                gift.vy -= j * ny * gift.invMass;
                g2.vx += j * nx * g2.invMass;
                g2.vy += j * ny * g2.invMass;
              }
            }
          }
        }
      }

      if (!allowRingOut || openTopTank) {
        for (let i = 0; i < pens.length; i++) {
          if (!pens[i].fellOff) {
            const wb = resolveDeskWalls(pens[i], desk, openTopTank);
            for (let k = 0; k < wb.length; k++) wallBounces.push(wb[k]);
          }
        }
      }
    }

    for (let i = 0; i < pens.length; i++) {
      if (!wasFalling[i] && pens[i].fellOff) {
        newRingOuts.push(pens[i]);
      }
    }

    return { collisions, newRingOuts, wallBounces, shieldSaves, warps, ballHits, presentHits };
  }

  function clonePen(pen) {
    return { ...pen };
  }

  PenFight.Physics = {
    DESK,
    MEDIUM_DESK,
    TITAN_DESK,
    HELL_DESK,
    FOOTBALL,
    makeDesk,
    FRICTION_PROFILES,
    PEN_CONFIG,
    createPen,
    clonePen,
    setPenScale,
    updatePenInertia,
    applyFlick,
    resetTurnModifiers,
    checkPenOrbOverlap,
    stepWorld,
    isPenMoving,
    createBall,
    stepBall,
    resolveBallWalls,
    resolvePenBall,
    isBallMoving,
    isPresentMoving,
    isInsideDesk,
    getCorners
  };
})(window);
