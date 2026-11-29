# Emberfall Duel

A two-player fighting game for one keyboard, fought on a rooftop at dusk. **Kira the
Emberblade** — slim, crimson, fast, a katana with short reach and a burning dash — against
**Boru the Tidehammer** — broad, teal, slow, a stone hammer with long reach, heavy damage
and a ground wave that rolls the length of the stage. Best of three rounds, sixty seconds
a round, spirit meter for specials, guards that block high and low, hitstop on every
landed blow.

[![make.fun bounty](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/surebe/emberfall-duel/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/surebe/emberfall-duel/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

Bounty: [best-two-player-fighting-game-20261129-1200](https://make.fun/c/best-two-player-fighting-game-20261129-1200) on make.fun.

## Play it

```sh
node serve.ts          # then open http://localhost:8080
```

No build step, no dependencies, no network: `game/` is plain static files (HTML, CSS in
the page, ES modules) and plays offline in a desktop browser.

| | Player 1 — Kira | Player 2 — Boru |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Crouch | S | ↓ |
| Light | J | , |
| Heavy | K | . |
| Special (50 spirit) | L | / |
| Block | hold away from your rival, or crouch | same |

One player can fight the CPU instead, or watch an exhibition bout, from the title menu.
P pauses. Every strike has its own startup, reach and recovery: Kira's light is quick
and short, Boru's heavy is slow and reaches half the stage, overhead arcs sail over a
crouching guard's head only if he stands into them — crouch to duck the slash, stand to
meet the low poke, and never let the Tide Slam's wave catch you grounded.

## How it is built

- `game/src/match.js` — the engine: fixed 1/60 s steps, phases (intro, fight, round end,
  match end), hitstop, guard and chip damage, spirit, waves, sparks, K.O.
- `game/src/fighters.js` — the two fighters' bodies and full frame data for every move.
- `game/src/sprites.js` / `render.js` — the shaded procedural art and the HUD; no image
  files exist, every pixel is drawn in code.
- `game/src/audio.js` — procedural Web Audio sound: swings, hits, blocks, the taiko pulse.
- `game/src/ai.js` — the CPU opponent and the title-screen exhibition.
- `game/src/input.js`, `config.js`, `random.js` — keyboard and scripted input, the tuned
  constants, the seeded random source.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the output
  directory and writes `dossier.json` with the vendored make.fun library.
