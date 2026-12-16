# makefun-spot-difference

[![make.fun · best-spot-the-difference-game-20261215-0400](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/jis987/makefun-spot-difference/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/jis987/makefun-spot-difference/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261215-0400)

**Lantern Lane — Spot the Difference.** Two pictures of the same café lane at dusk, side by side: string lights, a clock tower, parasol tables, a cat on a crate, a bicycle with a flower basket. The right-hand picture is hiding changes — a lantern gone out, the moon with a bite taken out of it, one pink bulb among the amber ones. Find them all before night falls.

Three evenings on the same lane, each darker and meaner than the last:

- **Evening 1 · First Dusk** — 7 differences, 2:30 on the clock
- **Evening 2 · Lamplight** — 9 differences, 3:00
- **Evening 3 · Deep Night** — 11 differences, 3:30, only 2 hints

## Run it

```sh
node serve.ts
# then open http://127.0.0.1:18083 in desktop Chrome
```

Or serve `game/` with any static HTTP server and open `game/index.html`. No build step, no network requests, no install.

## Play

- **Click either picture** — mark a difference; both panels get the green ring and tick
- **Wrong guesses cost 8 seconds** and break your combo — no wild clicking
- **Quick finds build a combo** — each find within 6 seconds of the last raises the multiplier (100 × combo)
- **Hint button / H** — the lanterns lean toward one unfound difference (−50 points, limited per evening)
- **P** pause · **M** mute · **R** restart · **Enter** begin / next evening

The counter up top always shows how many are found and how many are still hiding; the pips between the panels fill in as you hunt. Finishing an evening banks a time bonus of 5 points per second left, and a clean run earns the Lantern Keeper grade. All art is drawn on canvas; the evening pad, find chimes, wrong-guess buzz and fanfares are synthesized live with WebAudio — no image or audio files at all.

## Layout

- `game/index.html` — the page (canvas + module script)
- `game/style.css` — dusk page chrome
- `game/src/main.js` — game state, input, scoring, HUD, screens
- `game/src/scene.js` — the lane painter and the difference catalogue (17 possible changes, 3 evenings)
- `game/src/audio.js` — synthesized WebAudio pad and effects
- `main.ts` — hand-in program: copies `game/` + `screenshots/` to the output and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
- `screenshots/` — four real renders of the game
