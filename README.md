# Second Look — Spot the Difference

[![make.fun](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/robinfrietz/second-look-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/robinfrietz/second-look-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400)

Two pictures that look identical — until you take a second look. **Second
Look** is a spot-the-difference game with 12 levels across six worlds: a neon
night city, a sunny garden, a beach, deep space, a night market and a cosy
study. Every scene is drawn procedurally on canvas from a seeded object cast,
so the twin panels are guaranteed identical apart from the differences
planted in them. No image assets, no network, no build step.

![Night City, differences ringed on both panels](screenshots/1-city.png)

## How it plays

- **Compare the twins** side by side and click a difference on **either**
  panel. Differences come in six flavours: an object that vanished, changed
  colour, moved, grew or shrank, flipped around, or appeared from nowhere.
- **3 → 8 differences** per level as the scenes get busier; found ones get a
  pulsing green ring and a tick on both panels, with a particle burst.
- **Combo scoring**: finds in quick succession multiply your points up to ×8.
- **Hints** (3 per level, −50 points) ring one hiding difference in gold.
- **Relax mode** for a calm hunt, **Challenge mode** for a countdown, three
  lives, and −5 seconds per miss.
- **Stars, unlocks and best score** persist in localStorage; level select
  shows your stars per world.
- WebAudio synth sounds (no audio files), touch support, and keyboard
  shortcuts: `H` hint, `R` restart, `L` levels, `Enter` next.

## Run it

Serve `game/` with any static server and open `index.html`, or just open the
file in desktop Chrome. To hand the entry in:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` + `game/style.css` — page chrome, HUD, banner, level grid
- `game/js/scenes.js` — six procedural worlds, object painters, 12 levels
- `game/js/differences.js` — planting the six mutation kinds, hit testing
- `game/js/game.js` — state, input, rings, particles, timer, scoring
- `game/js/audio.js` — WebAudio synth sound effects
- `game/js/rng.js` — seeded random so both panels always match
- `main.ts` + `vendor/makefun-game.ts` — the make.fun hand-in

MIT licensed.
