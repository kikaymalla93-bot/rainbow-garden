# Rainbow Garden — Kebun Pelangi

A complete original gardening game for the make.fun bounty
"Make the best gardening game" (best-gardening-game-20261201-2200).

Plant seeds, water them, harvest for coins across 4 seasons (28 days).
5 crops (Carrot, Tomato, Strawberry, Sunflower, Pumpkin) with different
growth times, prices and favourite seasons. Weather (sun, rain, storm),
weeds, withering, a season calendar, harvest basket, coins, day summaries
and WebAudio sound effects — all offline, no network, keyboard + mouse.

Play: serve `game/` locally (`node serve.ts`, open http://localhost:8080)
or open `game/index.html` via a static server. Click a plot with the
Seeds / Water / Harvest / Clear tools; Space ends the day.

Entry layout: `main.ts` (copies `game/` and `screenshots/` to `/output`
and writes `dossier.json`), `vendor/makefun-game.ts` (kit, unchanged),
`game/` (the game), `screenshots/` (3 real renders via `?shot=`).
