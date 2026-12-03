// Screen-space dust, sparks and celebration particles.

import { clamp, mulberry32 } from './config.js';

export function createParticles() {
  return [];
}

function pushParticle(particles, particle) {
  if (particles.length > 420) particles.splice(0, particles.length - 420);
  particles.push(particle);
}

export function spawnDust(particles, x, y, amount, rng, drift = false) {
  for (let i = 0; i < amount; i++) {
    const life = 0.45 + rng() * 0.75;
    pushParticle(particles, {
      kind: drift ? 'spark' : 'dust',
      x: x + (rng() - 0.5) * 120,
      y: y - rng() * 12,
      vx: (rng() - 0.5) * (drift ? 260 : 110),
      vy: -30 - rng() * (drift ? 120 : 70),
      life,
      maxLife: life,
      size: drift ? 2 + rng() * 3 : 9 + rng() * 22,
      color: drift ? '#ffd166' : 'rgba(255,178,112,ALPHA)',
    });
  }
}

export function spawnConfetti(particles, width, seed) {
  const rng = mulberry32(seed);
  const colors = ['#ff5a26', '#ffd166', '#2ec4b6', '#8b5cf6', '#ffffff'];
  for (let i = 0; i < 130; i++) {
    const life = 1 + rng() * 1.4;
    pushParticle(particles, {
      kind: 'confetti',
      x: rng() * width,
      y: 80 + rng() * 260,
      vx: (rng() - 0.5) * 80,
      vy: 22 + rng() * 55,
      life,
      maxLife: life,
      size: 5 + rng() * 7,
      color: colors[i % colors.length],
      rotation: rng() * Math.PI,
    });
  }
}

export function updateParticles(particles, dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.kind === 'dust') {
      p.vx *= 0.985;
      p.vy -= 12 * dt;
      p.size += 18 * dt;
    } else if (p.kind === 'confetti') {
      p.rotation += dt * 3;
    } else {
      p.vy += 180 * dt;
    }
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    const alpha = clamp(p.life / p.maxLife, 0, 1);
    ctx.save();
    ctx.globalAlpha = p.kind === 'dust' ? alpha * 0.28 : alpha;
    if (p.kind === 'confetti') {
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rotation || 0);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
    } else if (p.kind === 'spark') {
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = `rgba(255,178,112,${alpha * 0.28})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}
