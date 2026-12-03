// Procedural rear-view cars, roadside scenery and the start/finish gantry.

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export function drawCar(ctx, x, y, width, color, options = {}) {
  const h = width * 0.54;
  const tilt = options.tilt || 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.translate(-x, -y);

  ctx.fillStyle = 'rgba(20,8,18,0.34)';
  ctx.beginPath();
  ctx.ellipse(x, y - h * 0.03, width * 0.54, h * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#15121c';
  roundedRect(ctx, x - width * 0.52, y - h * 0.36, width * 0.18, h * 0.36, width * 0.035);
  ctx.fill();
  roundedRect(ctx, x + width * 0.34, y - h * 0.36, width * 0.18, h * 0.36, width * 0.035);
  ctx.fill();

  const body = ctx.createLinearGradient(x, y - h, x, y);
  body.addColorStop(0, color);
  body.addColorStop(0.62, color);
  body.addColorStop(1, '#241626');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(x - width * 0.48, y - h * 0.08);
  ctx.lineTo(x - width * 0.42, y - h * 0.52);
  ctx.lineTo(x - width * 0.25, y - h * 0.60);
  ctx.lineTo(x - width * 0.19, y - h * 0.88);
  ctx.lineTo(x + width * 0.19, y - h * 0.88);
  ctx.lineTo(x + width * 0.25, y - h * 0.60);
  ctx.lineTo(x + width * 0.42, y - h * 0.52);
  ctx.lineTo(x + width * 0.48, y - h * 0.08);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#1b1024';
  roundedRect(ctx, x - width * 0.50, y - h * 0.70, width, h * 0.11, h * 0.04);
  ctx.fill();
  ctx.fillStyle = color;
  roundedRect(ctx, x - width * 0.46, y - h * 0.79, width * 0.92, h * 0.07, h * 0.03);
  ctx.fill();

  const glass = ctx.createLinearGradient(x, y - h * 0.88, x, y - h * 0.58);
  glass.addColorStop(0, '#ffe0a3');
  glass.addColorStop(0.45, '#51345f');
  glass.addColorStop(1, '#171225');
  ctx.fillStyle = glass;
  ctx.beginPath();
  ctx.moveTo(x - width * 0.20, y - h * 0.60);
  ctx.lineTo(x - width * 0.15, y - h * 0.86);
  ctx.lineTo(x + width * 0.15, y - h * 0.86);
  ctx.lineTo(x + width * 0.20, y - h * 0.60);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = options.stripe || '#fff3cf';
  ctx.fillRect(x - width * 0.055, y - h * 0.58, width * 0.11, h * 0.47);
  ctx.fillStyle = options.brake ? '#ff1f1f' : '#ff5a3c';
  roundedRect(ctx, x - width * 0.39, y - h * 0.31, width * 0.19, h * 0.11, h * 0.035);
  ctx.fill();
  roundedRect(ctx, x + width * 0.20, y - h * 0.31, width * 0.19, h * 0.11, h * 0.035);
  ctx.fill();
  ctx.fillStyle = '#120d18';
  roundedRect(ctx, x - width * 0.16, y - h * 0.25, width * 0.32, h * 0.13, h * 0.03);
  ctx.fill();
  ctx.fillStyle = '#f7e8c3';
  ctx.font = `800 ${Math.max(7, width * 0.075)}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(options.number || '', x, y - h * 0.185);
  ctx.restore();
}

export function drawPlayerCar(ctx, x, y, width, input, player) {
  drawCar(ctx, x, y, width, '#ff5a26', {
    tilt: (input.steer || 0) * 0.025 + player.drift * (player.driftDirection || 0) * 0.06,
    brake: input.brake,
    stripe: '#ffe66d',
    number: '7',
  });
  if (player.drift > 0.25) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,230,160,0.75)';
    ctx.lineWidth = Math.max(2, width * 0.012);
    ctx.beginPath();
    ctx.moveTo(x - width * 0.46, y - 3);
    ctx.quadraticCurveTo(x - width * 0.72, y + 8, x - width * 1.05, y - 8);
    ctx.moveTo(x + width * 0.46, y - 3);
    ctx.quadraticCurveTo(x + width * 0.72, y + 8, x + width * 1.05, y - 8);
    ctx.stroke();
    ctx.restore();
  }
}

export function drawScenery(ctx, type, x, y, height) {
  if (height < 4) return;
  ctx.save();
  ctx.translate(x, y);
  if (type === 'palm') {
    ctx.strokeStyle = '#2d1b22';
    ctx.lineWidth = Math.max(2, height * 0.055);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(height * 0.08, -height * 0.52, height * 0.24, -height * 0.86);
    ctx.stroke();
    ctx.strokeStyle = '#27351f';
    ctx.lineWidth = Math.max(2, height * 0.035);
    for (let i = 0; i < 7; i++) {
      const angle = -2.75 + i * 0.42;
      ctx.beginPath();
      ctx.moveTo(height * 0.24, -height * 0.86);
      ctx.quadraticCurveTo(
        height * 0.24 + Math.cos(angle) * height * 0.28,
        -height * 0.86 + Math.sin(angle) * height * 0.18 - height * 0.08,
        height * 0.24 + Math.cos(angle) * height * 0.48,
        -height * 0.86 + Math.sin(angle) * height * 0.30,
      );
      ctx.stroke();
    }
  } else if (type === 'cactus') {
    ctx.fillStyle = '#24351f';
    const w = height * 0.16;
    roundedRect(ctx, -w / 2, -height, w, height, w * 0.45);
    ctx.fill();
    roundedRect(ctx, -height * 0.27, -height * 0.72, height * 0.11, height * 0.36, height * 0.05);
    ctx.fill();
    roundedRect(ctx, height * 0.16, -height * 0.86, height * 0.11, height * 0.48, height * 0.05);
    ctx.fill();
    ctx.fillRect(-height * 0.27, -height * 0.42, height * 0.18, height * 0.08);
    ctx.fillRect(height * 0.08, -height * 0.44, height * 0.18, height * 0.08);
  } else if (type === 'rock' || type === 'mesa') {
    ctx.fillStyle = type === 'mesa' ? '#4a2436' : '#3a2030';
    ctx.beginPath();
    ctx.moveTo(-height * 0.55, 0);
    ctx.lineTo(-height * 0.34, -height * (type === 'mesa' ? 0.62 : 0.42));
    ctx.lineTo(height * 0.30, -height * (type === 'mesa' ? 0.62 : 0.42));
    ctx.lineTo(height * 0.56, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,151,84,0.30)';
    ctx.fillRect(-height * 0.34, -height * 0.52, height * 0.64, height * 0.08);
  } else if (type === 'billboard') {
    ctx.fillStyle = '#211423';
    ctx.fillRect(-height * 0.06, -height * 0.58, height * 0.05, height * 0.58);
    ctx.fillRect(height * 0.22, -height * 0.58, height * 0.05, height * 0.58);
    ctx.fillStyle = '#2d1830';
    ctx.fillRect(-height * 0.62, -height * 1.08, height * 1.05, height * 0.52);
    ctx.strokeStyle = '#ffb347';
    ctx.lineWidth = Math.max(1, height * 0.025);
    ctx.strokeRect(-height * 0.62, -height * 1.08, height * 1.05, height * 0.52);
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(-height * 0.34, -height * 0.83, height * 0.13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe8bd';
    ctx.font = `800 ${height * 0.13}px Arial, sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('EMBER', -height * 0.14, -height * 0.90);
    ctx.font = `700 ${height * 0.10}px Arial, sans-serif`;
    ctx.fillText('MESA', -height * 0.14, -height * 0.72);
  }
  ctx.restore();
}

export function drawGantry(ctx, leftX, rightX, groundY, scale) {
  const topY = groundY - 1020 * scale;
  const poleW = Math.max(3, 54 * scale);
  ctx.save();
  ctx.fillStyle = '#241423';
  ctx.fillRect(leftX - poleW / 2, topY, poleW, groundY - topY);
  ctx.fillRect(rightX - poleW / 2, topY, poleW, groundY - topY);
  ctx.fillStyle = '#fff3d6';
  ctx.fillRect(leftX - poleW, topY, rightX - leftX + poleW * 2, 150 * scale);
  const cells = 12;
  const cellW = (rightX - leftX + poleW * 2) / cells;
  const cellH = 48 * scale;
  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < cells; col++) {
      if ((row + col) % 2 === 0) {
        ctx.fillStyle = '#211423';
        ctx.fillRect(leftX - poleW + col * cellW, topY + 102 * scale + row * cellH, cellW, cellH);
      }
    }
  }
  ctx.fillStyle = '#2b1728';
  ctx.font = `900 ${Math.max(10, 92 * scale)}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('START • FINISH', (leftX + rightX) / 2, topY + 52 * scale);
  ctx.restore();
}
