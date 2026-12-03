// Segment storage and the perspective projection used by the road renderer.

import {
  CAMERA_DEPTH,
  RUMBLE_LENGTH,
  SEGMENT_LENGTH,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  easeIn,
  easeInOut,
} from './config.js';

export function createSegment(index, curve, y) {
  const shade = Math.floor(index / RUMBLE_LENGTH) % 2;
  return {
    index,
    curve,
    y,
    shade,
    startLine: index <= 2,
    sprites: [],
    p1: { world: { y: 0, z: index * SEGMENT_LENGTH }, camera: {}, screen: {} },
    p2: { world: { y: 0, z: (index + 1) * SEGMENT_LENGTH }, camera: {}, screen: {} },
    clip: 0,
    looped: false,
  };
}

export function buildSegments(plan) {
  const segments = [];

  function lastY() {
    return segments.length === 0 ? 0 : segments[segments.length - 1].y;
  }

  function addSegment(curve, y) {
    segments.push(createSegment(segments.length, curve, y));
  }

  function addRoad(enter, hold, leave, curve, elevation) {
    const startY = lastY();
    const endY = startY + elevation * SEGMENT_LENGTH;
    const total = enter + hold + leave;
    for (let n = 0; n < enter; n++) addSegment(easeIn(0, curve, n / enter), easeInOut(startY, endY, n / total));
    for (let n = 0; n < hold; n++) addSegment(curve, easeInOut(startY, endY, (enter + n) / total));
    for (let n = 0; n < leave; n++) addSegment(easeInOut(curve, 0, n / leave), easeInOut(startY, endY, (enter + hold + n) / total));
  }

  for (const section of plan) addRoad(...section);
  for (let i = 0; i < segments.length; i++) {
    const segment = segments[i];
    const next = segments[(i + 1) % segments.length];
    segment.p1.world.y = segment.y;
    segment.p2.world.y = next.y;
  }
  return segments;
}

export function findSegment(segments, z) {
  return segments[Math.floor(z / SEGMENT_LENGTH) % segments.length];
}

export function project(point, cameraX, cameraY, cameraZ, trackLength) {
  point.camera.x = (point.world.x || 0) - cameraX;
  point.camera.y = point.world.y - cameraY;
  point.camera.z = point.world.z - cameraZ;
  point.screen.scale = CAMERA_DEPTH / Math.max(1, point.camera.z);
  point.screen.x = Math.round(VIEW_WIDTH / 2 + (point.screen.scale * point.camera.x * VIEW_WIDTH) / 2);
  point.screen.y = Math.round(VIEW_HEIGHT / 2 - (point.screen.scale * point.camera.y * VIEW_HEIGHT) / 2);
  point.screen.w = Math.round(point.screen.scale * 2150 * VIEW_WIDTH / 2);
  return point;
}

export function drawPolygon(ctx, x1, y1, x2, y2, x3, y3, x4, y4, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.lineTo(x4, y4);
  ctx.closePath();
  ctx.fill();
}

export function drawRoadSegment(ctx, segment, width, height, dusk) {
  const p1 = segment.p1.screen;
  const p2 = segment.p2.screen;
  const desert = segment.shade ? (dusk ? '#6d3040' : '#8a4638') : (dusk ? '#7a3742' : '#9c5138');
  const rumble = segment.startLine ? '#f8f3df' : segment.shade ? '#f2d8ae' : '#b8323f';
  const road = segment.startLine ? (segment.index % 2 ? '#f7f2df' : '#2d2933') : segment.shade ? '#514a5e' : '#5c5468';
  const lane = segment.shade ? '#ffd98a' : '#fff0b3';

  ctx.fillStyle = desert;
  ctx.fillRect(0, p2.y, width, p1.y - p2.y);
  drawPolygon(ctx, p1.x - p1.w * 1.22, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w * 1.22, p2.y, rumble);
  drawPolygon(ctx, p1.x + p1.w * 1.22, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w * 1.22, p2.y, rumble);
  drawPolygon(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, road);
  if (segment.shade) {
    const lane1w = p1.w / 28;
    const lane2w = p2.w / 28;
    const lanex1 = p1.x - p1.w / 3;
    const lanex2 = p1.x + p1.w / 3;
    const lanex3 = p2.x - p2.w / 3;
    const lanex4 = p2.x + p2.w / 3;
    drawPolygon(ctx, lanex1 - lane1w, p1.y, lanex1 + lane1w, p1.y, lanex3 + lane2w, p2.y, lanex3 - lane2w, p2.y, lane);
    drawPolygon(ctx, lanex2 - lane1w, p1.y, lanex2 + lane1w, p1.y, lanex4 + lane2w, p2.y, lanex4 - lane2w, p2.y, lane);
  }
  if (height) ctx.fillStyle = 'rgba(255,120,71,0.05)';
}
