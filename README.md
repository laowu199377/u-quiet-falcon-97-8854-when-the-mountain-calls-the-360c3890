# When the Mountain Calls: The ASCII Roguelike

[![Play the bounty](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![Rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/laowu199377/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![Reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/laowu199377/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop browser ASCII roguelike, built for [make.fun](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890). Referred by **golden-panda-13-3529**.

## The game

One adventurer (`@`) crosses a seeded mountain pass of **nine connected regions**, one keyboard turn at a time. Each seed sets a single quest: **recover the Sun Relic, break the Curse, or drive out the Beast** — all waiting at the Summit (region 9). A marked stone (`!`) in the Pinewood tells the truth about where to go and what to bring. The gear you find opens the way: rope for the chasm, the iron key for the gates to the Summit, a sword for the wolves, a torch for the dark of the Murk. Finish the quest and the pass changes behind you — rubble seals doorways, a goat trail opens, wolves move in — and you still have to walk home. Death ends the run.

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and open http://localhost:8080). No network, no build step.

- **Move:** arrow keys, WASD, or HJKL — one keypress, one turn
- **Attack:** walk into an enemy to hit it
- **Wait:** `.` or Space
- **Enter / click:** start · **R:** restart the same mountain · **N:** a new mountain
- **?seed=N** fixes the mountain; **?shot=start|play|return|end&seed=N** stages a screenshot scene

## What's inside

- `game/index.html` + `game/style.css` — the page and its cold mountain palette
- `game/src/config.js` — tuning, regions, quests, gear, colours
- `game/src/random.js` — the seeded generator (same seed, same mountain)
- `game/src/world.js` — map generation, quests, combat, the changing pass
- `game/src/render.js` — the ASCII map, the side panel, the end screens
- `game/src/input.js` — keyboard turns
- `game/src/shots.js` — the autopilot that stages the screenshot scenes from the real rules
- `game/src/main.js` — boot: title, play, game over, victory
- `main.ts` — the entry program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
- `screenshots/` — four real renders of the game's own code (start, an ordinary encounter, the changed pass, the run's end)

## Credits

An original game by laowu199377. Drawn in ASCII only — no external art, no asset packs, nothing to credit but the mountain itself. Built with plain JavaScript, no libraries.
