// Shared tuning and small deterministic helpers for Sunset Run.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;
export const SEGMENT_LENGTH = 200;
export const RUMBLE_LENGTH = 3;
export const DRAW_DISTANCE = 170;
export const ROAD_WIDTH = 2150;
export const CAMERA_HEIGHT = 1080;
export const CAMERA_DEPTH = 0.84;
export const PLAYER_Z = CAMERA_HEIGHT * CAMERA_DEPTH;
export const MAX_SPEED = SEGMENT_LENGTH * 58;
export const ACCELERATION = MAX_SPEED / 4.6;
export const BRAKING = -MAX_SPEED * 0.92;
export const DECELERATION = -MAX_SPEED / 7;
export const OFF_ROAD_DECELERATION = -MAX_SPEED * 0.72;
export const OFF_ROAD_LIMIT = MAX_SPEED / 4.2;
export const TOTAL_LAPS = 3;
export const FIELD_SIZE = 6;

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function easeIn(a, b, percent) {
  return a + (b - a) * percent * percent;
}

export function easeInOut(a, b, percent) {
  return a + (b - a) * (-Math.cos(percent * Math.PI) / 2 + 0.5);
}

export function percentRemaining(position, total) {
  return (position % total) / total;
}

export function increase(start, increment, max) {
  let result = start + increment;
  while (result >= max) result -= max;
  while (result < 0) result += max;
  return result;
}

export function mulberry32(seed) {
  let state = seed >>> 0;
  return function next() {
    state += 0x6d2b79f5;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
  };
}

export function hash01(index, salt = 0) {
  let value = (index + 1) * 374761393 + salt * 668265263;
  value = (value ^ (value >>> 13)) * 1274126177;
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}
