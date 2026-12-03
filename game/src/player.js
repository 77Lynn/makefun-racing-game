// Player car physics: acceleration, braking, off-road drag and readable drift.

import {
  ACCELERATION,
  BRAKING,
  DECELERATION,
  MAX_SPEED,
  OFF_ROAD_DECELERATION,
  OFF_ROAD_LIMIT,
  clamp,
} from './config.js';

export function createPlayer() {
  return {
    x: 0,
    speed: 0,
    totalDistance: 0,
    drift: 0,
    driftDirection: 0,
    driftTime: 0,
    offRoad: false,
    score: 0,
    nearMisses: 0,
    topSpeed: 0,
  };
}

export function resetPlayer(player) {
  Object.assign(player, createPlayer());
  return player;
}

export function updatePlayer(player, input, dt, segment) {
  const speedPercent = player.speed / MAX_SPEED;
  const steer = (input.left ? -1 : 0) + (input.right ? 1 : 0);
  input.steer = steer;

  if (input.accelerate) player.speed += ACCELERATION * dt * (1 - speedPercent * 0.38);
  else if (input.brake) player.speed += BRAKING * dt;
  else player.speed += DECELERATION * dt;

  player.offRoad = Math.abs(player.x) > 1.16;
  if (player.offRoad) {
    player.speed += OFF_ROAD_DECELERATION * dt;
    if (player.speed > OFF_ROAD_LIMIT && !input.brake) player.speed = Math.max(OFF_ROAD_LIMIT, player.speed + OFF_ROAD_DECELERATION * dt);
  }

  const wantsDrift = input.handbrake && speedPercent > 0.42 && steer !== 0;
  if (wantsDrift) {
    player.drift = clamp(player.drift + dt * 3.4, 0, 1);
    player.driftDirection = steer;
    player.driftTime += dt;
    player.score += dt * (28 + speedPercent * 54);
    player.speed -= MAX_SPEED * 0.105 * dt;
  } else if (speedPercent > 0.72 && Math.abs(segment.curve) >= 3 && steer !== 0 && Math.sign(steer) === Math.sign(segment.curve)) {
    player.drift = clamp(player.drift + dt * 1.35, 0, 0.58);
    player.driftDirection = steer;
    player.driftTime += dt;
    player.score += dt * 22;
  } else {
    player.drift = clamp(player.drift - dt * 2.6, 0, 1);
    if (player.drift === 0) player.driftTime = 0;
  }

  const steeringAuthority = dt * (1.55 + speedPercent * 1.25);
  player.x += steer * steeringAuthority * (0.35 + speedPercent) * (player.drift > 0.2 ? 1.34 : 1);
  player.x -= segment.curve * speedPercent * speedPercent * dt * 0.34;
  if (player.drift > 0.25 && player.driftDirection !== 0) {
    player.x += player.driftDirection * player.drift * dt * speedPercent * 0.38;
  }
  player.x = clamp(player.x, -2.25, 2.25);
  player.speed = clamp(player.speed, 0, MAX_SPEED);
  player.totalDistance += player.speed * dt;
  player.topSpeed = Math.max(player.topSpeed, player.speed);
  return player;
}

export function speedKmh(speed) {
  return Math.round((speed / MAX_SPEED) * 286);
}
