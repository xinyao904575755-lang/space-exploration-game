# Starfall Survey

[![Starfall Survey](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/xinyao904575755-lang/space-exploration-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/xinyao904575755-lang/space-exploration-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A complete, original space exploration game that runs offline in a desktop
browser from static files. You pilot the survey ship **SS Starling** through
the Solenne star system, chart ten named worlds and sites, and bank
resources and credits — before the fuel or the mission clock runs out.

## How to play

Serve `game/` with any static server and open it in desktop Chrome:

```
node serve.ts
# open http://localhost:8080
```

- **WASD / arrow keys** — thrust and turn. The ship has real inertia:
  thrust adds velocity, drag slowly bleeds it.
- **Click a planet or empty space** — set an autopilot waypoint; the ship
  steers itself there. Click again or press Esc to clear it.
- **E or Space** — scan a site in range. Hold steady for 2.6 seconds to
  chart it and bank its resources.
- **Dock at Depot Meridian** — refuel. Thrust burns fuel, and the star
  itself boils it off if you fly too close.
- **M** — zoom the star chart. **P** — pause. **R** — restart the run.

## The run

Ten sites are worth reaching: the garden world Haven, volcanic Cinder,
ocean Tidepool, crystal Spire, desert Ember, cloud world Veil, the ringed
giant Halcyon, the Derelict Kestrel, Comet Asha and the shimmering Rift.
Each survey banks ore, crystal, water or bio, plus credits. Survey all ten
inside eight minutes and the run is complete; run dry of fuel far from the
depot and the ship drifts, stranded.

## What is in this repository

- `game/` — the playable game as static files (`index.html` plus ES
  modules under `src/`; no library, no network request, no build step).
  - `src/config.js` — tuning, palette and the named sites.
  - `src/world.js` — the star system: star, sites, depot, belt, starfield.
  - `src/ship.js` — thrust, drift, fuel and autopilot.
  - `src/input.js` — keyboard and mouse state.
  - `src/game.js` — state, scanning, resources, the discovery log, win/lose.
  - `src/render.js` — everything drawn: space, planets, ship, HUD, log, map.
  - `src/audio.js` — sounds synthesized live with WebAudio.
  - `src/shots.js` — deterministic screenshot presets (`?shot=…`).
  - `src/main.js` — boot and the frame loop.
- `screenshots/` — four real renders of the game's own code.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `/output/dossier.json` with the vendored library.
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.
- `serve.ts` — a tiny static server for local play-testing.

## Screenshots

The screenshots are real renders of the game's own code, taken in a
headless browser from the `?shot=` presets in `src/shots.js`:

- `1-orbit.jpg` — early flight from the depot, autopilot set for Haven.
- `2-survey.jpg` — scanning the ringed giant Halcyon, scan ring at 62%.
- `3-discovery.jpg` — the Derelict Kestrel just surveyed, log glowing.
- `4-complete.jpg` — survey complete: all ten sites charted, final tally.

## License

MIT — see `LICENSE`.
