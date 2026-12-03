// Fixed screenshot plans. The main loop applies one plan and never advances it.

export function scenePlan(name) {
  switch (name) {
    case 'title':
      return { mode: 'title', seed: 1 };
    case 'drift':
      return {
        mode: 'race',
        seed: 7,
        lap: 2,
        sharpCurve: true,
        distanceInLap: -2600,
        speedFraction: 0.84,
        playerX: 0.24,
        raceTime: 61.48,
        lapTimes: [31.92],
        currentLapTime: 29.56,
        score: 1875,
        banner: { title: 'DRIFT +125', sub: 'Hold the slide — do not saw at the wheel' },
        rivalOffsets: [-5200, -2600, 2100, 4200, 7000],
        rivalSpeeds: [0.80, 0.84, 0.88, 0.82, 0.86],
        drift: 0.92,
      };
    case 'finish':
      return {
        mode: 'results',
        seed: 11,
        lap: 3,
        distanceFraction: 0.985,
        speedFraction: 0.46,
        playerX: -0.08,
        raceTime: 94.318,
        lapTimes: [31.842, 30.976, 31.500],
        currentLapTime: 31.500,
        score: 3420,
        nearMisses: 4,
        finalPosition: 2,
        rivalOffsets: [-9800, -4200, 2600, 6900, 12100],
        rivalSpeeds: [0.62, 0.66, 0.58, 0.55, 0.52],
      };
    case 'race':
    default:
      return {
        mode: 'race',
        seed: 1,
        lap: 1,
        distanceFraction: 0.315,
        speedFraction: 0.76,
        playerX: -0.16,
        raceTime: 18.24,
        lapTimes: [],
        currentLapTime: 18.24,
        score: 1240,
        banner: { title: 'LAP 1', sub: 'Ember Mesa Circuit — chase the field' },
        rivalOffsets: [-6800, -3600, 2400, 4600, 7600],
        rivalSpeeds: [0.82, 0.86, 0.90, 0.84, 0.88],
        drift: 0,
      };
  }
}

export function readShotRequest(locationSearch) {
  const params = new URLSearchParams(locationSearch || '');
  const shot = params.get('shot');
  if (!shot) return null;
  const seed = Number.parseInt(params.get('seed') || '1', 10);
  return { name: shot, seed: Number.isFinite(seed) ? seed : 1 };
}
