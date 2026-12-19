# Kestrel Run — Sunda Strait Courier

[![make.fun · best-flight-game-20261219-1200](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/zavonlame/best-flight-game-20261219-1200/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/zavonlame/best-flight-game-20261219-1200/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261219-1200)

An original flight game for the make.fun bounty
[Make the best flight game](https://make.fun/bounty/best-flight-game-20261219-1200).

You fly the Kestrel-9 courier plane across a volcanic archipelago at sunset:
thread eight amber rings between the islands, mind your fuel, hull and
fragile cargo, then grease her onto the far strip — gentle, slow, wings level.

## Play

Open `game/index.html` in a desktop browser (or serve `game/` statically).
No network, no build step, no dependencies.

- **W/S** or **↑/↓** — pitch · **A/D** or **←/→** — bank (banking turns you)
- **Shift / Ctrl** (or E/Q) — throttle · **Space** — air brake
- **Mouse** — steer · **P** pause · **R** restart · **M** mute · **Esc** title
- **1 / 2 / 3** — choose a sortie

## The three sorties

1. **Dawn Post Run** — calm air, full tank: learn the strait.
2. **Glass Cargo** — fragile lamps aboard; hard banks and rough landings crack them.
3. **Storm Letter** — crosswind gusts and thin fuel; every throttle decision counts.

The flight model rewards discipline: bank-to-turn handling, a real stall,
energy bleed in climbs, wind drift, fuel burn, damage, and graded landings
with a full score debrief (rings, dead-centre bonuses, landing quality,
fuel and hull remaining, time bonus).

## Layout

- `game/js/world.js` — seeded archipelago, ring course, runways
- `game/js/flight.js` — flight model: throttle, stall, wind, fuel, landings
- `game/js/missions.js` — the three sorties and scoring
- `game/js/render.js` — chase-view renderer: terrain, rings, the Kestrel-9
- `game/js/hud.js` — lit instruments: SPD / ALT gauges, attitude, compass, minimap
- `game/js/audio.js` — synthesised prop hum, chimes and fanfare (no audio files)
- `game/js/main.js` — screens, input, fixed-step loop
- `main.ts` — hand-in program: copies `game/` + `screenshots/`, writes the dossier

MIT licensed. All art, names and sounds are original.
