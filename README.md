[![make.fun](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/FandeadAlter/ember-clash-entry/rank.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/FandeadAlter/ember-clash-entry/reward.svg)](https://make.fun/c/best-two-player-fighting-game-20261129-1200)

# Ember Clash — a two-player fighting game

Built for the [make.fun bounty "Make the best two-player fighting game"](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200) (best-two-player-fighting-game-20261129-1200, $100).

Two original fighters meet in a dusk arena lit by torches: **Pyra, the Ember Fist** against **Rime, the Frost Shard**. First to two rounds takes the match. Every move is a real trade-off — a quick short jab, a slower long kick, and a meter-burning Burst projectile — with blocking, hit-stop, knockback, screen shake, hit sparks and a K.O. banner when a round ends.

## How to play

Serve `game/` with any static server, or run `node serve.ts` and open http://localhost:8080. No build step, no network requests: every file the game loads lives under `game/`.

| | Player 1 — Pyra | Player 2 — Rime |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Jab — fast, short reach | F | J |
| Kick — slow, long reach | G | K |
| Burst — projectile, 50 meter | H | L |

Mouse: click **FIGHT — 2 PLAYERS** or **FIGHT — VS CPU** on the title screen; **R** rematches, **T** returns to the title screen, **P** pauses, **M** mutes. Sounds are synthesized live with WebAudio — no audio files.

## The game

- **Complete match flow:** title screen → ROUND 1 / FIGHT! → 60-second rounds → K.O. banner → round winner → first to 2 rounds wins the match → rematch.
- **Moves with ranges:** jab (82 px), kick (122 px), Burst projectile (640 px/s). Startup, active and recovery frames differ per move, so a whiffed kick can be punished and a blocked Burst is only chip damage.
- **Feel:** hit-stop freezes the action on contact, heavy hits shake the screen, sparks and damage numbers mark every landing blow, and a K.O. slows time for a beat.
- **Depth:** meter builds on landing hits and on taking them; a full bar buys a Burst. Blocking cuts a hit to 1 chip damage but costs position. A CPU opponent (same autopilot that stages the screenshots) plays the second seat when no human is around.
- **Look:** original fighters drawn in code — Pyra tall with a flame crest, Rime stockier with ice shards — on a dusk stage with a low sun, mountain silhouettes and drifting embers. No copied characters, art or music.

## Layout

- `game/index.html` — the page; `game/src/main.js` — screens and the game loop
- `game/src/config.js` — arena, fighters and the move table
- `game/src/fighter.js` — one fighter's state machine
- `game/src/moves.js` — move phases, hitboxes, what can start when
- `game/src/combat.js` — the match: hits, projectiles, rounds, K.O.
- `game/src/ai.js` — the autopilot (CPU opponent and screenshot staging)
- `game/src/render.js` — stage, fighters, HUD, sparks, banners, title screen
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=title|fight|special|ko`)
- `game/src/rng.js` — seeded RNG so a scene always stages the same way
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with `vendor/makefun-game.ts`
- `screenshots/` — 4 real renders of this game's own code, staged by `shots.js` and taken in headless Chromium

## License

MIT — see `LICENSE`.
