# make.fun entry — "Make the best racing game"

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/77Lynn/makefun-racing-game/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/77Lynn/makefun-racing-game/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000?utm_source=github&utm_medium=readme&utm_campaign=best-racing-game-20261202-2000)

**Sunset Run** — an original pseudo-3D circuit racer at sunset,
written from scratch in vanilla JavaScript. No engine, no build
step: open `game/index.html` in a desktop browser and race.

## The game

Three laps of the Ember Mesa Circuit, a closed 970-segment loop of
straights, sweepers, hairpins and crests that ends where it begins,
under a checkered start/finish gantry. You race five rival cars —
distinct silhouettes and colours, racing-line AI with curve braking
and gentle rubber-banding that keeps the field close to the flag.

- Chase-view pseudo-3D road with hills, drift smoke and sparks
- A live circuit minimap with dots for you and every rival
- LAP / POS / race time / current & best lap times / big km/h dial
- Braking zones that reward lifting early; shoulders that punish greed
- Drift model with handbrake, near-miss overtake bonuses (+50)
- Countdown grid start, results board with all three lap times
- The sky burns orange on lap 1 and deepens to dusk by lap 3
- Procedural WebAudio engine, skid and jingles — zero audio assets

## Controls

- **↑ / W** accelerate · **↓ / S** brake · **← → / A D** steer
- **Space** handbrake (sharper drifts) · **P** pause · **M** mute
- **Enter / click** start · **R** restart from the results board

## Layout

- `game/index.html` — the page
- `game/src/` — one file per job: `road.js` (segments + projection),
  `track.js` (the circuit + minimap), `sprites.js` (procedural cars
  and scenery), `rivals.js` (AI drivers), `player.js` (physics and
  drift), `particles.js`, `audio.js`, `hud.js`, `scenes.js`
  (deterministic screenshot scenes), `main.js` (race rules + loop)
- `screenshots/` — four real renders of the game
- `main.ts` — the hand-in program: copies `game/` and `screenshots/`
  to the output directory and writes `dossier.json` with the kit's
  vendored library (`vendor/makefun-game.ts`, unchanged)

MIT licensed — see `LICENSE`.

---

Entered on [make.fun](https://make.fun/bounty/best-racing-game-20261202-2000).
