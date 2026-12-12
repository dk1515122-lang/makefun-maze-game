# The Cartographer's Lantern

![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)
![rank](https://make.fun/badge/best-maze-game-20261212-1200/dk1515122-lang/makefun-maze-game/rank.svg)
![reward](https://make.fun/badge/best-maze-game-20261212-1200/dk1515122-lang/makefun-maze-game/reward.svg)

Entry for the make.fun bounty
[best-maze-game-20261212-1200](https://make.fun/bounty/best-maze-game-20261212-1200).

A parchment-and-ink maze game. You are a lantern-bearing cartographer
charting three ever-larger mazes in the fog. Your lantern inks the corridors
you walk onto the map panel, which fills in as you explore. Gather glowing
ink shards to unlock the golden EXIT gate — its beacon burns through the fog
so you always know which way home lies — while a purple shade patrols the
chart: get caught and it costs you 10 seconds and sends you back to the
chart's edge. Every run is timed and counted (time, steps, shards, score),
with par times and a final grade.

## How to play

- **WASD / Arrow keys** — walk (hold to keep moving, buffered turns)
- **Mouse click** on a charted cell — pathfind and walk there
- **C** — drop / rub out a chalk X mark (limited chalk)
- **Space** — lantern flare: reveal a wide radius for a moment, costs +3s
- **R** — redraw the current chart, **P** — pause, **M** — mute

Three charts grow from 17×13 to 25×17 cells, with more shards, faster
shades and tighter par times. Sound is synthesized in code (WebAudio);
there are no external assets and no network requests.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

Or open `game/index.html` through any static file server.

## Layout

- `game/index.html` + `game/src/` — the game (config, random, maze, world,
  input, render, panel, audio, shots, main; one clear job per file)
- `screenshots/` — four real renders of the game (cover first)
- `main.ts` — hand-in program: copies `game/` and `screenshots/` to
  `MAKEFUN_OUTPUT_DIR` (or `/output`) and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit library, unchanged
- `shots.json` — how the screenshots were staged (`?shot=…&seed=…`)

## License

MIT — see [LICENSE](LICENSE).
