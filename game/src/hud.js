// Heads-up display, title screen, banners, countdown and results board.

import { FIELD_SIZE, TOTAL_LAPS, VIEW_WIDTH } from './config.js';
import { CIRCUIT_NAME, GAME_NAME, drawMinimap } from './track.js';
import { speedKmh } from './player.js';

export function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds === null) return '--:--.---';
  const minutes = Math.floor(seconds / 60);
  const rest = seconds - minutes * 60;
  return `${minutes}:${rest.toFixed(3).padStart(6, '0')}`;
}

function panel(ctx, x, y, w, h, fill = 'rgba(24,12,30,0.68)') {
  ctx.save();
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 14);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,209,128,0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}

function labelValue(ctx, x, y, label, value, align = 'left', valueColor = '#ffffff') {
  ctx.save();
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = '#ffb86b';
  ctx.font = '800 12px Arial, sans-serif';
  ctx.fillText(label, x, y);
  ctx.fillStyle = valueColor;
  ctx.font = '900 27px Arial Black, Arial, sans-serif';
  ctx.fillText(value, x, y + 30);
  ctx.restore();
}

export function drawRaceHud(ctx, state) {
  const { player, rivals } = state;
  panel(ctx, 18, 16, 1244, 58);
  labelValue(ctx, 38, 34, 'LAP', `${Math.min(state.lap, TOTAL_LAPS)} / ${TOTAL_LAPS}`);
  labelValue(ctx, 205, 34, 'RACE TIME', formatTime(state.raceTime));
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe8bd';
  ctx.font = '900 22px Arial Black, Arial, sans-serif';
  ctx.fillText(CIRCUIT_NAME.toUpperCase(), VIEW_WIDTH / 2, 52);
  ctx.restore();
  labelValue(ctx, 905, 34, 'POSITION', `${state.position} / ${FIELD_SIZE}`, 'left', state.position === 1 ? '#7CFC98' : '#ffffff');
  labelValue(ctx, 1090, 34, 'SCORE', `${Math.floor(player.score)}`);

  panel(ctx, 1032, 88, 230, 168);
  ctx.save();
  ctx.fillStyle = '#ffe8bd';
  ctx.font = '800 11px Arial, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('CIRCUIT MAP', 1048, 108);
  ctx.restore();
  drawMinimap(ctx, state.circuit, 1042, 112, 210, 132, player.totalDistance, rivals, false);

  panel(ctx, 18, 626, 252, 142);
  labelValue(ctx, 36, 650, 'CURRENT LAP', formatTime(state.currentLapTime));
  labelValue(ctx, 36, 716, 'BEST LAP', state.bestLap === null ? 'PENDING' : formatTime(state.bestLap), 'left', '#7CFC98');
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.font = '700 13px Arial, sans-serif';
  ctx.fillText(state.lapTimes.length ? `Completed: ${state.lapTimes.map(formatTime).join('  •  ')}` : 'Cross the gantry to set a lap', 36, 756);
  ctx.restore();

  panel(ctx, 1010, 626, 252, 142);
  ctx.save();
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffb86b';
  ctx.font = '800 13px Arial, sans-serif';
  ctx.fillText(state.player.offRoad ? 'OFF ROAD' : 'SPEED', 1240, 654);
  ctx.fillStyle = state.player.offRoad ? '#ff6b57' : '#ffffff';
  ctx.font = '900 64px Arial Black, Arial, sans-serif';
  ctx.fillText(`${speedKmh(player.speed)}`, 1240, 716);
  ctx.font = '800 18px Arial, sans-serif';
  ctx.fillStyle = '#ffe8bd';
  ctx.fillText('km/h', 1240, 744);
  ctx.restore();

  if (state.muted) {
    ctx.save();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '800 13px Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('SOUND OFF — M', 1244, 612);
    ctx.restore();
  }
}

export function drawBanner(ctx, state) {
  if (!state.banner || state.raceTime > state.banner.expiresAt) return;
  const alpha = Math.min(1, (state.banner.expiresAt - state.raceTime) * 2.2);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 16;
  ctx.fillStyle = '#fff3cf';
  ctx.font = '900 46px Arial Black, Arial, sans-serif';
  ctx.fillText(state.banner.title, VIEW_WIDTH / 2, 154);
  if (state.banner.sub) {
    ctx.fillStyle = '#ffd166';
    ctx.font = '800 19px Arial, sans-serif';
    ctx.fillText(state.banner.sub, VIEW_WIDTH / 2, 184);
  }
  ctx.restore();
}

export function drawCountdown(ctx, state) {
  if (state.mode !== 'countdown') return;
  const value = Math.ceil(state.countdown);
  const text = value > 0 ? `${value}` : 'GO!';
  ctx.save();
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.65)';
  ctx.shadowBlur = 24;
  ctx.fillStyle = value > 0 ? '#fff7e6' : '#7CFC98';
  ctx.font = '900 118px Arial Black, Arial, sans-serif';
  ctx.fillText(text, VIEW_WIDTH / 2, 356);
  ctx.font = '900 24px Arial, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText(value > 0 ? 'LIGHTS OUT SOON' : 'RACE!', VIEW_WIDTH / 2, 398);
  ctx.restore();
}

export function drawTitle(ctx, state) {
  const gradient = ctx.createLinearGradient(0, 0, 0, 800);
  gradient.addColorStop(0, 'rgba(43,16,52,0.90)');
  gradient.addColorStop(0.58, 'rgba(69,25,48,0.78)');
  gradient.addColorStop(1, 'rgba(20,10,26,0.94)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1280, 800);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 76px Arial Black, Arial, sans-serif';
  ctx.shadowColor = '#ff4d2e';
  ctx.shadowBlur = 22;
  ctx.fillText(GAME_NAME, 640, 112);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff3cf';
  ctx.font = '900 25px Arial, sans-serif';
  ctx.fillText(`${CIRCUIT_NAME}  •  3 LAPS  •  6 RACERS`, 640, 150);
  ctx.restore();

  panel(ctx, 286, 178, 708, 392, 'rgba(18,10,28,0.76)');
  drawMinimap(ctx, state.circuit, 326, 204, 628, 330, 0, state.rivals, true);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb86b';
  ctx.font = '800 14px Arial, sans-serif';
  ctx.fillText('ONE CLOSED DESERT LOOP — MEMORISE THE TWO HAIRPINS', 640, 558);
  ctx.restore();

  panel(ctx, 190, 596, 900, 132, 'rgba(18,10,28,0.82)');
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 20px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ENTER / CLICK  —  START RACE', 640, 632);
  ctx.font = '600 17px Arial, sans-serif';
  ctx.fillStyle = '#ffe8bd';
  ctx.fillText('↑ / W accelerate    ↓ / S brake    ← → / A D steer    SPACE handbrake drift', 640, 668);
  ctx.fillText('Brake for the sharp bends, thread past rivals for NEAR MISS bonuses, and beat the field to the gantry.', 640, 698);
  ctx.restore();
}

export function drawResults(ctx, state) {
  ctx.fillStyle = 'rgba(18,8,26,0.62)';
  ctx.fillRect(0, 0, 1280, 800);
  panel(ctx, 326, 118, 628, 548, 'rgba(25,12,34,0.94)');
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd166';
  ctx.font = '900 24px Arial, sans-serif';
  ctx.fillText('FINISH — ' + CIRCUIT_NAME.toUpperCase(), 640, 166);
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 92px Arial Black, Arial, sans-serif';
  ctx.fillText(`P${state.finalPosition}`, 640, 262);
  ctx.fillStyle = '#ffb86b';
  ctx.font = '900 22px Arial, sans-serif';
  ctx.fillText(state.finalPosition === 1 ? 'VICTORY AT SUNSET' : state.finalPosition <= 3 ? 'PODIUM FINISH' : 'RACE COMPLETE', 640, 300);
  ctx.fillStyle = '#fff3cf';
  ctx.font = '800 21px Arial, sans-serif';
  ctx.fillText(`TOTAL  ${formatTime(state.raceTime)}`, 640, 354);
  ctx.font = '700 19px Arial, sans-serif';
  state.lapTimes.forEach((time, index) => {
    ctx.fillText(`LAP ${index + 1}    ${formatTime(time)}`, 640, 402 + index * 38);
  });
  ctx.fillStyle = '#7CFC98';
  ctx.font = '900 22px Arial, sans-serif';
  ctx.fillText(`SCORE  ${Math.floor(state.player.score)}    •    NEAR MISSES  ${state.player.nearMisses}`, 640, 548);
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 18px Arial, sans-serif';
  ctx.fillText('Press R or click to race again', 640, 622);
  ctx.restore();
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(10,5,18,0.58)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3cf';
  ctx.font = '900 58px Arial Black, Arial, sans-serif';
  ctx.fillText('PAUSED', 640, 390);
  ctx.font = '800 19px Arial, sans-serif';
  ctx.fillStyle = '#ffd166';
  ctx.fillText('Press P to resume', 640, 430);
  ctx.restore();
}
