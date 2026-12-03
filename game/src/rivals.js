// Five rival racers with distinct cars, pace, lanes and close-field balancing.

import { MAX_SPEED, clamp } from './config.js';
import { segmentAt } from './track.js';

export const RIVAL_DRIVERS = [
  { name: 'VIOLET VALE', color: '#8b5cf6', stripe: '#f0abfc', number: '11', pace: 0.925, lane: -0.46 },
  { name: 'COBALT REYES', color: '#2563eb', stripe: '#bfdbfe', number: '23', pace: 0.905, lane: 0.42 },
  { name: 'MINT OKAFOR', color: '#10b981', stripe: '#d1fae5', number: '5', pace: 0.885, lane: -0.18 },
  { name: 'ROSE KOVAC', color: '#ec4899', stripe: '#fbcfe8', number: '19', pace: 0.865, lane: 0.20 },
  { name: 'GOLD MERCER', color: '#eab308', stripe: '#fef3c7', number: '31', pace: 0.845, lane: -0.62 },
];

export function createRivals() {
  return RIVAL_DRIVERS.map((driver, index) => {
    const start = 2400 + index * 620;
    return {
      ...driver,
      index,
      totalDistance: start,
      speed: MAX_SPEED * 0.42,
      offset: driver.lane,
      phase: index * 1.73,
      lastPlayerGap: -start,
      collisionCooldown: 0,
      finished: false,
      finishTime: null,
    };
  });
}

export function resetRivals(rivals) {
  const fresh = createRivals();
  for (let i = 0; i < rivals.length; i++) Object.assign(rivals[i], fresh[i]);
  return rivals;
}

export function updateRivals(rivals, dt, circuit, player, raceTime, finishDistance) {
  for (const rival of rivals) {
    const segment = segmentAt(circuit, rival.totalDistance + 900);
    const curveLoad = Math.min(0.34, Math.abs(segment.curve) * 0.072);
    let target = MAX_SPEED * rival.pace * (1 - curveLoad);
    const gap = player.totalDistance - rival.totalDistance;
    if (gap > 5200) target *= 1.045;
    if (gap < -8200) target *= 0.965;

    const acceleration = target > rival.speed ? MAX_SPEED * 0.20 : MAX_SPEED * 0.52;
    rival.speed += Math.sign(target - rival.speed) * Math.min(Math.abs(target - rival.speed), acceleration * dt);

    let targetOffset = clamp(-segment.curve * 0.14 + rival.lane * 0.58 + Math.sin(rival.totalDistance / 9200 + rival.phase) * 0.07, -0.76, 0.76);
    const longitudinalGap = Math.abs(rival.totalDistance - player.totalDistance);
    if (longitudinalGap < 900 && Math.abs(rival.offset - player.x) < 0.52) {
      targetOffset = clamp(rival.offset + (rival.offset >= player.x ? 0.48 : -0.48), -0.82, 0.82);
    }
    rival.offset += clamp(targetOffset - rival.offset, -dt * 0.75, dt * 0.75);
    rival.totalDistance += rival.speed * dt;
    rival.collisionCooldown = Math.max(0, rival.collisionCooldown - dt);

    if (!rival.finished && rival.totalDistance >= finishDistance) {
      rival.finished = true;
      rival.finishTime = raceTime;
    }
  }
}

export function racePosition(player, rivals) {
  return 1 + rivals.filter((rival) => rival.totalDistance > player.totalDistance).length;
}

export function rivalAtSegment(rivals, circuit, segmentIndex) {
  return rivals.filter((rival) => segmentAt(circuit, rival.totalDistance).index === segmentIndex);
}
