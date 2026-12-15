# Twin Panels — Spot the Difference

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/usb-star001/spot-the-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/usb-star001/spot-the-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

**▶ [Play Twin Panels in your browser](https://usb-star001.github.io/spot-the-difference-game/)**

[![Twin Panels mid-hunt: Harbor Dawn with 3 of 7 differences ringed and 4 still hiding](screenshots/1-play.jpg)](https://usb-star001.github.io/spot-the-difference-game/)

A complete spot-the-difference game in one static page: **10 hand-painted scenes, 7 differences in each, 70 differences in all**, across three difficulty tiers (Easy 120s, Medium 105s, Hard 90s per scene). Every scene is drawn procedurally in canvas code — no image files, no network requests — and the changed picture is generated from the original by applying the scene's declared difference list, so the two panels differ only where a difference says they do.

## The game in numbers

- **10 scenes**: Harbor Dawn, Market Morning, Garden Party, The Workshop, Night Street, Farmyard, Beach Day, Mountain Cabin, Library Corner, Fairground
- **7 differences per scene, 70 total**, of seven kinds: colour change, missing object, added object, moved object, size change, pattern change, count change
- **Scoring**: 100 points per find plus a streak bonus up to +150; a wrong click costs 50 points and 5 seconds; a hint costs 75 points and cools down for 12s; leftover seconds pay 5 points each on a win
- **Stars**: 3 stars for a clean fast hunt (no mistakes, no hints, 25% time left), 2 for a solid one, 1 for any win — 30 stars across the game, saved between visits
- **Features**: side-by-side ORIGINAL/CHANGED panels, green rings on both pictures per find, a big FOUND x/7 • y LEFT counter, per-scene timer bar, hint pulse that rings one unfound difference, a 2x magnifier lens, level select with scene previews and stars, win screen with the full score breakdown, time-up screen with retry, pause, synthesized WebAudio sound effects (find chime, mistake buzz, hint ping, win jingle), and full keyboard play (arrow keys move the focus ring, Enter confirms, H hint, Z zoom, P pause, M mute)

## How to play

Open `game/index.html` in a desktop browser (or serve this folder with `node serve.ts` and open http://localhost:8080). Pick a scene, then click a difference on either picture to ring it on both. Find all 7 before the timer runs out. Wrong clicks cost 5 seconds, so hunt carefully — or press Z and study the scene through the magnifier.

## How it is built

Plain ES modules under `game/src/`, one job per file:

- `config.js` — canvas geometry, panel layout, scoring and difficulty tiers
- `scenes.js` — the ten scene painters and their 70 declared differences
- `state.js` — the pure game rules (clicks, hints, timer, scoring, stars), no DOM
- `render.js` — panels, rings, hint pulse, magnifier, header, level select, win/time-up/pause screens
- `input.js` — mouse, touch and keyboard actions
- `audio.js` — WebAudio sound effects, no audio files
- `shots.js` — the deterministic screenshot scenes behind `?shot=play|hint|levels|win`
- `main.js` — boot, the frame loop, progress saving

`main.ts` at the root hands the entry in: it copies `game/` and `screenshots/` to the output and writes the dossier with `vendor/makefun-game.ts`.

## Verification

- `node tests/rules.test.mjs` — **14 headless checks pass**: 10 scenes × 7 differences = 70, every difference centre registers a find on either picture, the remaining counter decrements per find, all-found wins with the time bonus, wrong clicks penalize, timer expiry and penalty expiry both reach time-up, hints target only unfound differences and respect the cooldown, streaks and stars score correctly, progress records wins.
- Browser play-test (headless Chrome, real mouse and keyboard) — **25 checks pass**, including a pixel-diff proof for all 10 scenes: every changed pixel between the two pictures lies inside a declared difference spot, and every one of the 70 differences changes at least 40 pixels. A scripted player picked a scene from the level select, made a mistake, fired a hint, found a difference with the keyboard ring, toggled the magnifier, paused and resumed, clicked all 7 differences to the win screen, advanced to the next scene, hit time-up, and retried.
- The four screenshots in `screenshots/` are real 1280×720 renders of this code (`?shot=` scenes played forward through the real rules), each under 256 KiB.

## License

MIT — see `LICENSE`.
