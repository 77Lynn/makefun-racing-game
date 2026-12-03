// The Ember Mesa Circuit: plan, closed-loop geometry, scenery and minimap.

import { SEGMENT_LENGTH, clamp, hash01 } from './config.js';
import { buildSegments, findSegment } from './road.js';

export const GAME_NAME = 'SUNSET RUN';
export const CIRCUIT_NAME = 'Ember Mesa Circuit';

// enter, hold, leave, curve, elevation — elevations sum to zero so the loop closes.
export const TRACK_PLAN = [
  [30, 35, 35, 0, 0],
  [25, 35, 25, 2, 18],
  [30, 40, 30, 0, 26],
  [25, 35, 25, -3, -16],
  [25, 45, 25, 1, 34],
  [18, 26, 18, 4, 8],
  [30, 40, 30, 0, -28],
  [22, 34, 22, -2, 16],
  [28, 38, 28, 3, -38],
  [16, 24, 16, -4, 0],
  [35, 45, 35, 0, -20],
];

const SCENERY = ['palm', 'rock', 'cactus', 'billboard', 'mesa', 'palm', 'rock', 'cactus'];

function decorateSegments(segments) {
  for (const segment of segments) {
    const roll = hash01(segment.index, 17);
    if (segment.index > 4 && segment.index % 6 === 0) {
      segment.sprites.push({ type: SCENERY[Math.floor(roll * SCENERY.length)], offset: roll > 0.5 ? 2.35 : -2.35 });
    }
    if (segment.index % 23 === 0) {
      segment.sprites.push({ type: roll > 0.5 ? 'palm' : 'cactus', offset: roll > 0.5 ? -3.4 : 3.4 });
    }
    if (segment.index % 89 === 0) {
      segment.sprites.push({ type: 'billboard', offset: segment.index % 178 === 0 ? -2.8 : 2.8 });
    }
  }
}

function buildMapPoints(segments) {
  // Pseudo-3D curve values are lateral loads, not literal headings: scale them by
  // total absolute curvature, then distribute the closure error evenly so the
  // traced loop ends facing exactly one full turn from its start.
  const sampled = [];
  for (let i = 0; i < segments.length; i += 3) sampled.push(segments[i]);
  const raw = sampled.map((segment) => segment.curve * SEGMENT_LENGTH * 3);
  const absTotal = raw.reduce((sum, value) => sum + Math.abs(value), 0) || 1;
  const scale = (Math.PI * 2) / absTotal;
  const increments = raw.map((value) => value * scale);
  const net = increments.reduce((sum, value) => sum + value, 0);
  const correction = (Math.PI * 2 - net) / increments.length;
  let x = 0;
  let y = 0;
  let heading = -Math.PI / 2;
  const points = [{ x, y }];
  for (const increment of increments) {
    heading += increment + correction;
    x += Math.cos(heading) * SEGMENT_LENGTH * 3;
    y += Math.sin(heading) * SEGMENT_LENGTH * 3;
    points.push({ x, y });
  }
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  return {
    points,
    bounds: { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) },
  };
}

export function buildCircuit() {
  const segments = buildSegments(TRACK_PLAN);
  decorateSegments(segments);
  const map = buildMapPoints(segments);
  return {
    segments,
    length: segments.length * SEGMENT_LENGTH,
    mapPoints: map.points,
    mapBounds: map.bounds,
  };
}

export function segmentAt(circuit, distance) {
  return findSegment(circuit.segments, distance);
}

export function findSharpCurveDistance(circuit, after = 0) {
  for (let i = 0; i < circuit.segments.length; i++) {
    const segment = circuit.segments[(Math.floor(after / SEGMENT_LENGTH) + i) % circuit.segments.length];
    if (Math.abs(segment.curve) >= 4) return segment.index * SEGMENT_LENGTH;
  }
  return circuit.length * 0.55;
}

function mapPoint(circuit, distance, x, y, width, height) {
  const bounds = circuit.mapBounds;
  const index = Math.floor(distance / SEGMENT_LENGTH / 3) % circuit.mapPoints.length;
  const point = circuit.mapPoints[index];
  const pad = 14;
  const scale = Math.min((width - pad * 2) / (bounds.maxX - bounds.minX), (height - pad * 2) / (bounds.maxY - bounds.minY));
  const drawnW = (bounds.maxX - bounds.minX) * scale;
  const drawnH = (bounds.maxY - bounds.minY) * scale;
  return {
    x: x + (width - drawnW) / 2 + (point.x - bounds.minX) * scale,
    y: y + (height - drawnH) / 2 + (point.y - bounds.minY) * scale,
    scale,
    originX: x + (width - drawnW) / 2,
    originY: y + (height - drawnH) / 2,
  };
}

export function drawMinimap(ctx, circuit, x, y, width, height, playerDistance, rivals, large = false) {
  const bounds = circuit.mapBounds;
  const pad = 14;
  const scale = Math.min((width - pad * 2) / (bounds.maxX - bounds.minX), (height - pad * 2) / (bounds.maxY - bounds.minY));
  const originX = x + (width - (bounds.maxX - bounds.minX) * scale) / 2;
  const originY = y + (height - (bounds.maxY - bounds.minY) * scale) / 2;
  const toXY = (point) => [originX + (point.x - bounds.minX) * scale, originY + (point.y - bounds.minY) * scale];

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(...toXY(circuit.mapPoints[0]));
  for (const point of circuit.mapPoints.slice(1)) ctx.lineTo(...toXY(point));
  ctx.closePath();
  ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(20,12,24,0.72)';
  ctx.lineWidth = large ? 13 : 9;
  ctx.stroke();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = large ? 7 : 5;
  ctx.stroke();
  ctx.strokeStyle = '#fff7e6';
  ctx.lineWidth = large ? 2 : 1.5;
  ctx.stroke();

  const start = mapPoint(circuit, 0, x, y, width, height);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(start.x - (large ? 8 : 5), start.y - 2, large ? 16 : 10, 4);
  ctx.font = `700 ${large ? 13 : 9}px Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText('START / FINISH', start.x, start.y - 8);

  for (const rival of rivals || []) {
    const p = mapPoint(circuit, rival.totalDistance, x, y, width, height);
    ctx.beginPath();
    ctx.fillStyle = rival.color;
    ctx.arc(p.x, p.y, large ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.65)';
    ctx.lineWidth = 1;
    ctx.stroke();
  }
  const player = mapPoint(circuit, playerDistance, x, y, width, height);
  ctx.beginPath();
  ctx.fillStyle = '#ff4d2e';
  ctx.arc(player.x, player.y, large ? 9 : 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.restore();
  return clamp(player.x, x, x + width);
}
