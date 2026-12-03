// Sunset Run: game state, race rules, pseudo-3D rendering and input.

import {
  CAMERA_DEPTH,
  DRAW_DISTANCE,
  MAX_SPEED,
  PLAYER_Z,
  ROAD_WIDTH,
  SEGMENT_LENGTH,
  TOTAL_LAPS,
  VIEW_HEIGHT,
  VIEW_WIDTH,
  clamp,
  hash01,
  mulberry32,
  percentRemaining,
} from './config.js';
import { drawRoadSegment, findSegment, project } from './road.js';
import { buildCircuit, findSharpCurveDistance, segmentAt } from './track.js';
import { drawCar, drawGantry, drawPlayerCar, drawScenery } from './sprites.js';
import { createRivals, racePosition, resetRivals, rivalAtSegment, updateRivals } from './rivals.js';
import { createPlayer, resetPlayer, updatePlayer } from './player.js';
import { createParticles, drawParticles, spawnConfetti, spawnDust, updateParticles } from './particles.js';
import { SoundEngine } from './audio.js';
import { drawBanner, drawCountdown, drawPaused, drawRaceHud, drawResults, drawTitle } from './hud.js';
import { readShotRequest, scenePlan } from './scenes.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const circuit = buildCircuit();
const sound = new SoundEngine();
const keys = new Set();

const state = {
  mode: 'title',
  paused: false,
  muted: false,
  shotMode: false,
  circuit,
  player: createPlayer(),
  rivals: createRivals(),
  particles: createParticles(),
  raceTime: 0,
  lap: 1,
  lapStart: 0,
  currentLapTime: 0,
  lapTimes: [],
  bestLap: null,
  position: 6,
  countdown: 0,
  lastCountdown: 4,
  banner: null,
  finalPosition: null,
  input: { steer: 0, brake: false, accelerate: false },
  particleTick: 0,
};

function readInput() {
  const left = keys.has('ArrowLeft') || keys.has('KeyA');
  const right = keys.has('ArrowRight') || keys.has('KeyD');
  return {
    left,
    right,
    steer: (left ? -1 : 0) + (right ? 1 : 0),
    accelerate: keys.has('ArrowUp') || keys.has('KeyW'),
    brake: keys.has('ArrowDown') || keys.has('KeyS'),
    handbrake: keys.has('Space'),
  };
}

function setBanner(title, sub = '', duration = 1.9) {
  state.banner = { title, sub, expiresAt: state.raceTime + duration };
}

function resetRace() {
  resetPlayer(state.player);
  resetRivals(state.rivals);
  state.particles.length = 0;
  state.raceTime = 0;
  state.lap = 1;
  state.lapStart = 0;
  state.currentLapTime = 0;
  state.lapTimes = [];
  state.bestLap = null;
  state.position = 6;
  state.countdown = 3.35;
  state.lastCountdown = 4;
  state.banner = null;
  state.finalPosition = null;
  state.paused = false;
  state.mode = 'countdown';
}

function startRaceFromGesture() {
  sound.unlock();
  resetRace();
}

function recordCompletedLap() {
  const lapTime = state.raceTime - state.lapStart;
  state.lapTimes.push(lapTime);
  state.bestLap = state.bestLap === null ? lapTime : Math.min(state.bestLap, lapTime);
  state.lapStart = state.raceTime;
}

function finishRace() {
  if (state.lapTimes.length < TOTAL_LAPS) recordCompletedLap();
  state.finalPosition = 1 + state.rivals.filter((rival) => rival.finished && rival.finishTime <= state.raceTime).length;
  state.player.score += (7 - state.finalPosition) * 125;
  state.mode = 'finished';
  spawnConfetti(state.particles, VIEW_WIDTH, 20261203);
  sound.jingle('finish');
}

function handleRaceInteractions() {
  state.position = racePosition(state.player, state.rivals);
  for (const rival of state.rivals) {
    const playerGap = state.player.totalDistance - rival.totalDistance;
    const lateralGap = Math.abs(state.player.x - rival.offset);
    if (rival.lastPlayerGap < 0 && playerGap >= 0) {
      if (lateralGap >= 0.43 && lateralGap <= 0.82 && state.player.speed > MAX_SPEED * 0.5) {
        state.player.score += 50;
        state.player.nearMisses += 1;
        setBanner('NEAR MISS +50', `${rival.name} — inches to spare`);
        sound.jingle('bonus');
      }
    }
    rival.lastPlayerGap = playerGap;

    if (Math.abs(playerGap) < 195 && lateralGap < 0.40 && rival.collisionCooldown <= 0) {
      state.player.speed = Math.min(state.player.speed, rival.speed * 0.80);
      rival.speed *= 0.94;
      state.player.x += state.player.x >= rival.offset ? 0.24 : -0.24;
      rival.collisionCooldown = 0.85;
      setBanner('CONTACT!', 'The field closes up — recover the racing line', 1.35);
      sound.beep(118, 0.16, 'sawtooth', 0.18);
    }
  }
}

function update(dt) {
  if (state.paused) {
    sound.update(0, false, false, false);
    return;
  }

  if (state.mode === 'countdown') {
    state.countdown -= dt;
    const count = Math.ceil(state.countdown);
    if (count !== state.lastCountdown && count > 0) sound.jingle('count');
    state.lastCountdown = count;
    if (state.countdown <= 0) {
      state.mode = 'race';
      setBanner('GO!', 'Ember Mesa Circuit — 3 laps', 1.25);
      sound.jingle('go');
    }
    sound.update(0, false, false, false);
    return;
  }

  if (state.mode !== 'race') {
    updateParticles(state.particles, dt);
    sound.update(state.player.speed / MAX_SPEED, false, false, false);
    return;
  }

  state.raceTime += dt;
  state.currentLapTime = state.raceTime - state.lapStart;
  const input = readInput();
  state.input = input;
  const playerSegment = segmentAt(circuit, state.player.totalDistance + PLAYER_Z);
  const previousLapIndex = Math.floor(state.player.totalDistance / circuit.length);
  updatePlayer(state.player, input, dt, playerSegment);
  updateRivals(state.rivals, dt, circuit, state.player, state.raceTime, circuit.length * TOTAL_LAPS);
  handleRaceInteractions();

  const finishDistance = circuit.length * TOTAL_LAPS;
  if (state.player.totalDistance >= finishDistance) {
    finishRace();
  } else {
    const lapIndex = Math.floor(state.player.totalDistance / circuit.length);
    if (lapIndex > previousLapIndex) {
      recordCompletedLap();
      state.lap = lapIndex + 1;
      if (state.lap === TOTAL_LAPS) {
        setBanner('FINAL LAP', 'The gantry decides it all', 2.2);
      } else {
        setBanner(`LAP ${state.lap}`, `Last lap ${formatLapDelta()}`, 1.8);
      }
      sound.jingle('lap');
    }
  }

  state.particleTick += dt;
  if ((state.player.drift > 0.28 || state.player.offRoad) && state.player.speed > MAX_SPEED * 0.22 && state.particleTick > 0.035) {
    spawnDust(state.particles, VIEW_WIDTH / 2, VIEW_HEIGHT - 36, state.player.drift > 0.28 ? 4 : 3, Math.random, state.player.drift > 0.28);
    state.particleTick = 0;
  }
  updateParticles(state.particles, dt);
  sound.update(state.player.speed / MAX_SPEED, state.player.drift > 0.25, state.player.offRoad, true);
}

function formatLapDelta() {
  const last = state.lapTimes[state.lapTimes.length - 1];
  return last ? `${last.toFixed(2)} seconds` : '';
}

const SKY_STOPS = [
  ['#2d1b4e', '#9d3158', '#ff7e47'],
  ['#2a1748', '#8e2b55', '#f96d43'],
  ['#1d1238', '#6d254e', '#d8543d'],
];

function drawSky() {
  const palette = SKY_STOPS[clamp(state.lap, 1, 3) - 1];
  const gradient = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  gradient.addColorStop(0, palette[0]);
  gradient.addColorStop(0.43, palette[1]);
  gradient.addColorStop(0.68, palette[2]);
  gradient.addColorStop(0.69, '#9c5138');
  gradient.addColorStop(1, '#6d3040');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  const sunX = 902 - (state.player.totalDistance * 0.0015) % 90;
  const sunY = 322;
  const sunGlow = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 150);
  sunGlow.addColorStop(0, 'rgba(255,225,145,0.95)');
  sunGlow.addColorStop(0.28, 'rgba(255,166,88,0.55)');
  sunGlow.addColorStop(1, 'rgba(255,126,71,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = '#ffe49a';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 48, 0, Math.PI * 2);
  ctx.fill();

  drawMountainLayer(338, 54, 0.006, '#4b2340', 3);
  drawMountainLayer(382, 76, 0.014, '#351a32', 11);
}

function drawMountainLayer(baseY, height, parallax, color, salt) {
  const shift = -((state.player.totalDistance * parallax) % 160);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-180, baseY + 54);
  for (let x = -180; x <= VIEW_WIDTH + 180; x += 160) {
    const peak = baseY - hash01(Math.round((x - shift) / 160), salt) * height;
    ctx.lineTo(x + shift + 74, peak);
    ctx.lineTo(x + shift + 160, baseY + 54);
  }
  ctx.lineTo(VIEW_WIDTH + 180, VIEW_HEIGHT);
  ctx.lineTo(-180, VIEW_HEIGHT);
  ctx.closePath();
  ctx.fill();
}

function interpolatedPlayerY() {
  const segment = segmentAt(circuit, state.player.totalDistance + PLAYER_Z);
  const percent = percentRemaining(state.player.totalDistance + PLAYER_Z, SEGMENT_LENGTH);
  return segment.p1.world.y + (segment.p2.world.y - segment.p1.world.y) * percent;
}

function renderRoad() {
  const position = state.player.totalDistance % circuit.length;
  const baseSegment = findSegment(circuit.segments, position);
  const basePercent = percentRemaining(position, SEGMENT_LENGTH);
  const cameraY = interpolatedPlayerY() + 1080;
  let curveX = 0;
  let curveDx = -(basePercent * baseSegment.curve);
  let maxY = VIEW_HEIGHT;
  const visible = [];

  for (let n = 0; n < DRAW_DISTANCE; n++) {
    const segment = circuit.segments[(baseSegment.index + n) % circuit.segments.length];
    segment.looped = segment.index < baseSegment.index;
    segment.clip = maxY;
    const cameraZ = position - (segment.looped ? circuit.length : 0);
    project(segment.p1, state.player.x * ROAD_WIDTH - curveX, cameraY, cameraZ, circuit.length);
    project(segment.p2, state.player.x * ROAD_WIDTH - curveX - curveDx, cameraY, cameraZ, circuit.length);
    curveX += curveDx;
    curveDx += segment.curve;

    if (segment.p1.camera.z <= CAMERA_DEPTH || segment.p2.screen.y >= segment.p1.screen.y || segment.p2.screen.y >= maxY) continue;
    drawRoadSegment(ctx, segment, VIEW_WIDTH, VIEW_HEIGHT, state.lap === 3);
    visible.push(segment);
    maxY = segment.p1.screen.y;
  }

  for (let i = visible.length - 1; i >= 0; i--) {
    const segment = visible[i];
    drawSegmentObjects(segment);
  }
  return visible;
}

function drawSegmentObjects(segment) {
  const p1 = segment.p1.screen;
  for (const sprite of segment.sprites) {
    const x = p1.x + sprite.offset * p1.w;
    const factors = { palm: 1.45, cactus: 0.82, rock: 0.48, mesa: 1.55, billboard: 1.05 };
    drawScenery(ctx, sprite.type, x, p1.y, Math.max(2, p1.w * (factors[sprite.type] || 1)));
  }

  if (segment.index === 0) {
    drawGantry(ctx, p1.x - p1.w * 1.18, p1.x + p1.w * 1.18, p1.y, p1.w / ROAD_WIDTH);
  }

  for (const rival of rivalAtSegment(state.rivals, circuit, segment.index)) {
    const carWidth = p1.w * 0.52;
    if (carWidth < 5) continue;
    drawCar(ctx, p1.x + rival.offset * p1.w, p1.y, carWidth, rival.color, {
      stripe: rival.stripe,
      number: rival.number,
      brake: rival.speed < MAX_SPEED * 0.55,
    });
  }
}

function drawSpeedStreaks() {
  const speedPercent = state.player.speed / MAX_SPEED;
  if (speedPercent < 0.62 || state.mode !== 'race') return;
  ctx.save();
  ctx.strokeStyle = `rgba(255,235,190,${0.10 + speedPercent * 0.12})`;
  ctx.lineWidth = 2;
  const bucket = Math.floor(state.player.totalDistance / 620);
  for (let i = 0; i < 16; i++) {
    const left = i % 2 === 0;
    const y = 130 + hash01(i, bucket) * 520;
    const x = left ? 22 + hash01(i, bucket + 4) * 120 : VIEW_WIDTH - 142 + hash01(i, bucket + 8) * 120;
    const length = 38 + speedPercent * 80;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (left ? -length : length), y + 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayer() {
  const input = state.input || { steer: 0, brake: false };
  const driftLean = state.player.drift * (state.player.driftDirection || 0) * 30;
  const x = VIEW_WIDTH / 2 + input.steer * 20 + driftLean;
  drawPlayerCar(ctx, x, VIEW_HEIGHT - 16, 342, input, state.player);
}

function render() {
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  drawSky();
  renderRoad();
  drawSpeedStreaks();
  drawParticles(ctx, state.particles);
  if (state.mode !== 'title') drawPlayer();
  if (state.mode === 'title') {
    drawTitle(ctx, state);
    return;
  }
  drawRaceHud(ctx, state);
  drawBanner(ctx, state);
  drawCountdown(ctx, state);
  if (state.mode === 'finished' || state.mode === 'results') drawResults(ctx, state);
  if (state.paused) drawPaused(ctx);
}

function applyScene(request) {
  const plan = scenePlan(request.name);
  state.shotMode = true;
  state.mode = plan.mode;
  state.paused = false;
  resetPlayer(state.player);
  state.rivals = createRivals();
  state.particles.length = 0;

  if (plan.mode === 'title') {
    state.position = 6;
    return;
  }

  const lapBase = (plan.lap - 1) * circuit.length;
  let inLap;
  if (plan.sharpCurve) inLap = findSharpCurveDistance(circuit) + plan.distanceInLap;
  else inLap = plan.distanceFraction * circuit.length;
  state.player.totalDistance = lapBase + inLap;
  state.player.x = plan.playerX;
  state.player.speed = plan.speedFraction * MAX_SPEED;
  state.player.score = plan.score;
  state.player.nearMisses = plan.nearMisses || 0;
  state.player.drift = plan.drift || 0;
  state.player.driftDirection = plan.drift ? 1 : 0;
  state.lap = plan.lap;
  state.raceTime = plan.raceTime;
  state.lapTimes = [...plan.lapTimes];
  state.currentLapTime = plan.currentLapTime;
  state.lapStart = state.raceTime - state.currentLapTime;
  state.bestLap = plan.lapTimes.length ? Math.min(...plan.lapTimes) : null;
  state.finalPosition = plan.finalPosition || null;
  state.input = { steer: plan.drift ? 1 : 0, brake: false, accelerate: true };

  state.rivals.forEach((rival, index) => {
    rival.totalDistance = state.player.totalDistance + plan.rivalOffsets[index];
    rival.speed = plan.rivalSpeeds[index] * MAX_SPEED;
    const segment = segmentAt(circuit, rival.totalDistance);
    rival.offset = clamp(rival.lane * 0.68 - segment.curve * 0.10, -0.78, 0.78);
    rival.finished = state.mode === 'results' && rival.totalDistance >= circuit.length * TOTAL_LAPS;
    rival.finishTime = rival.finished ? state.raceTime - (index + 1) * 1.7 : null;
  });
  state.position = 1 + state.rivals.filter((rival) => rival.totalDistance > state.player.totalDistance).length;
  if (plan.finalPosition) state.position = plan.finalPosition;
  if (plan.banner) state.banner = { ...plan.banner, expiresAt: state.raceTime + 999 };

  const rng = mulberry32(request.seed * 1000 + plan.seed);
  if (plan.drift) {
    for (let i = 0; i < 12; i++) spawnDust(state.particles, VIEW_WIDTH / 2 + 60, VIEW_HEIGHT - 34, 3, rng, true);
  }
  if (state.mode === 'results') spawnConfetti(state.particles, VIEW_WIDTH, request.seed * 77 + plan.seed);
}

window.addEventListener('keydown', (event) => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(event.code)) event.preventDefault();
  sound.unlock();
  keys.add(event.code);
  if (state.shotMode) return;
  if (event.code === 'KeyM') {
    state.muted = !state.muted;
    sound.setMuted(state.muted);
  }
  if (event.code === 'KeyP' && (state.mode === 'race' || state.mode === 'countdown')) state.paused = !state.paused;
  if (event.code === 'KeyR' && (state.mode === 'race' || state.mode === 'finished')) startRaceFromGesture();
  if ((event.code === 'Enter' || event.code === 'Space') && state.mode === 'title') startRaceFromGesture();
  if (event.code === 'Enter' && state.mode === 'finished') startRaceFromGesture();
});
window.addEventListener('keyup', (event) => keys.delete(event.code));
window.addEventListener('blur', () => keys.clear());
canvas.addEventListener('pointerdown', () => {
  sound.unlock();
  if (state.shotMode) return;
  if (state.mode === 'title' || state.mode === 'finished') startRaceFromGesture();
});

const shotRequest = readShotRequest(window.location.search);
if (shotRequest) applyScene(shotRequest);

let lastTimestamp = null;
function frame(timestamp) {
  if (!state.shotMode) {
    const dt = lastTimestamp === null ? 0.016 : Math.min(0.05, Math.max(0.001, (timestamp - lastTimestamp) / 1000));
    update(dt);
  }
  lastTimestamp = timestamp;
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
