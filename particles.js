/**
 * particles.js
 * Cozy vector particles: impact sparks, slide dust puffs, victory confetti, and callouts.
 */
(function (global) {
  "use strict";

  const PenFight = (global.PenFight = global.PenFight || {});

  function createParticleSystem() {
    const particles = [];
    const callouts = [];

    function spawnImpact(x, y, nx, ny, impactSpeed) {
      const strength = Math.min(1.3, Math.max(0.3, impactSpeed / 550));
      const count = Math.floor(8 + strength * 12);
      const colors = ["#fde68a", "#fbbf24", "#fff7ed", "#f59e0b"];

      for (let i = 0; i < count; i++) {
        const spread = (Math.random() - 0.5) * Math.PI * 1.4;
        const baseAngle = Math.atan2(ny, nx) + (Math.random() < 0.5 ? 0 : Math.PI);
        const ang = baseAngle + spread;
        const spd = (90 + Math.random() * 240) * strength;
        particles.push({
          kind: "spark",
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 3 + Math.random() * 4.5,
          life: 0,
          maxLife: 0.24 + Math.random() * 0.2,
          color: colors[i % colors.length],
          drag: 5.5
        });
      }

      // Soft comic shock ring
      particles.push({
        kind: "ring",
        x,
        y,
        radius: 6,
        maxRadius: 26 + strength * 28,
        life: 0,
        maxLife: 0.26,
        color: "#fef3c7"
      });
    }

    function spawnSlideDust(x, y, icy) {
      particles.push({
        kind: "dust",
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 28,
        vy: (Math.random() - 0.5) * 28 - 8,
        size: 4 + Math.random() * 4,
        life: 0,
        maxLife: 0.35 + Math.random() * 0.15,
        color: icy ? "rgba(224, 242, 254, 0.65)" : "rgba(255, 244, 224, 0.55)",
        drag: 3.0
      });
    }

    function spawnCosmicBurst(x, y, color, ringMax) {
      const count = 18;
      for (let i = 0; i < count; i++) {
        const ang = (i / count) * Math.PI * 2 + Math.random() * 0.25;
        const spd = 95 + Math.random() * 210;
        particles.push({
          kind: "spark",
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          size: 3.5 + Math.random() * 4,
          life: 0,
          maxLife: 0.36 + Math.random() * 0.22,
          color: i % 2 === 0 ? color : "#ffffff",
          drag: 4.0
        });
      }

      particles.push({
        kind: "ring",
        x,
        y,
        radius: 10,
        maxRadius: ringMax || 110,
        life: 0,
        maxLife: 0.42,
        color
      });
    }

    function spawnCometTrail(x, y) {
      const colors = ["#fb923c", "#fde047", "#f472b6"];
      particles.push({
        kind: "spark",
        x: x + (Math.random() - 0.5) * 14,
        y: y + (Math.random() - 0.5) * 14,
        vx: (Math.random() - 0.5) * 55,
        vy: (Math.random() - 0.5) * 55,
        size: 4 + Math.random() * 4,
        life: 0,
        maxLife: 0.28 + Math.random() * 0.14,
        color: colors[Math.floor(Math.random() * colors.length)],
        drag: 3.5
      });
    }

    function spawnFirework(x, y) {
      const palette = ["#fbbf24", "#38bdf8", "#f472b6", "#34d399", "#fb923c", "#ffffff"];
      const baseColor = palette[Math.floor(Math.random() * palette.length)];
      for (let i = 0; i < 36; i++) {
        const ang = (i / 36) * Math.PI * 2 + (Math.random() - 0.5) * 0.15;
        const spd = 140 + Math.random() * 260;
        particles.push({
          kind: "confetti",
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 40,
          w: 6 + Math.random() * 4,
          h: 4 + Math.random() * 3,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 14,
          gravity: 340,
          life: 0,
          maxLife: 0.95 + Math.random() * 0.45,
          color: i % 3 === 0 ? "#ffffff" : baseColor,
          drag: 1.8
        });
      }
      particles.push({
        kind: "ring",
        x,
        y,
        radius: 8,
        maxRadius: 150,
        life: 0,
        maxLife: 0.45,
        color: baseColor
      });
    }

    function spawnConfetti(x, y, accentColor) {
      const palette = [accentColor, "#fbbf24", "#34d399", "#fffbeb", "#f472b6"];
      for (let i = 0; i < 42; i++) {
        const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.4;
        const spd = 160 + Math.random() * 340;
        particles.push({
          kind: "confetti",
          x,
          y,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 60,
          w: 7 + Math.random() * 5,
          h: 4 + Math.random() * 3,
          rot: Math.random() * Math.PI * 2,
          vRot: (Math.random() - 0.5) * 12,
          gravity: 520,
          life: 0,
          maxLife: 0.9 + Math.random() * 0.45,
          color: palette[i % palette.length],
          drag: 1.6
        });
      }
    }

    function spawnCallout(x, y, text, color) {
      callouts.push({
        x,
        y,
        vy: -42,
        text,
        color: color || "#fff9ef",
        life: 0,
        maxLife: 1.05
      });
    }

    function update(dt) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.life += dt;
        if (p.life >= p.maxLife) {
          particles.splice(i, 1);
          continue;
        }
        if (p.kind === "ring") {
          continue;
        }
        const damp = Math.exp(-(p.drag || 0) * dt);
        p.vx *= damp;
        p.vy *= damp;
        if (p.gravity) p.vy += p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.vRot) p.rot += p.vRot * dt;
      }

      for (let i = callouts.length - 1; i >= 0; i--) {
        const c = callouts[i];
        c.life += dt;
        c.y += c.vy * dt;
        c.vy *= Math.exp(-2.8 * dt);
        if (c.life >= c.maxLife) {
          callouts.splice(i, 1);
        }
      }
    }

    function draw(ctx) {
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        const t = p.life / p.maxLife;
        const alpha = 1 - t * t;
        ctx.save();
        ctx.globalAlpha = alpha;

        if (p.kind === "ring") {
          const r = p.radius + (p.maxRadius - p.radius) * (1 - Math.pow(1 - t, 2));
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 3 * (1 - t);
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.stroke();
        } else if (p.kind === "confetti") {
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.w * 0.5, -p.h * 0.5, p.w, p.h);
        } else {
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - t * 0.45), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      for (let i = 0; i < callouts.length; i++) {
        const c = callouts[i];
        const t = c.life / c.maxLife;
        const alpha = t < 0.7 ? 1 : 1 - (t - 0.7) / 0.3;
        const popScale = t < 0.14 ? 0.75 + (t / 0.14) * 0.32 : 1.07 - t * 0.07;

        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(popScale, popScale);
        ctx.globalAlpha = Math.max(0, alpha);
        ctx.font = '900 21px "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.lineWidth = 5;
        ctx.strokeStyle = "rgba(38, 24, 16, 0.85)";
        ctx.strokeText(c.text, 0, 0);
        ctx.fillStyle = c.color;
        ctx.fillText(c.text, 0, 0);
        ctx.restore();
      }
    }

    function clear() {
      particles.length = 0;
      callouts.length = 0;
    }

    return {
      spawnImpact,
      spawnSlideDust,
      spawnCosmicBurst,
      spawnCometTrail,
      spawnFirework,
      spawnConfetti,
      spawnCallout,
      update,
      draw,
      clear
    };
  }

  PenFight.Particles = {
    createParticleSystem
  };
})(window);
