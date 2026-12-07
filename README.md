# Monsoon Cup — Rooftop Five-a-Side

[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![make.fun rank](https://make.fun/badge/best-soccer-game-20261207-1600/Karyawan002/soccer-game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![make.fun reward](https://make.fun/badge/best-soccer-game-20261207-1600/Karyawan002/soccer-game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

A complete original soccer game for the make.fun bounty
[Make the best soccer game](https://make.fun/bounty/best-soccer-game-20261207-1600).

A floodlit rooftop pitch, two five-a-side clubs — Tidepool Teal (you) against
Coral Rovers — and a two-minute final. Shape a move with passes and through
balls instead of chasing the ball, press in pairs to win it back, mind your
stamina, and beat a keeper who tracks the ball, advances, dives and parries
rising shots. The crowd swells, confetti falls on a goal, the post clangs,
and the match ends at full time with a stats line and a rematch key.

## Play

Serve `game/` with any static HTTP server (for example
`python3 -m http.server -d game`) and open it in desktop Chrome.
No install, no network, no build.

- **WASD / arrows** move, **SHIFT** sprint (drains the stamina meter)
- **J** pass to the teammate your mouse aim favours, **L** through ball
- **Hold K** to charge a shot, release to let it rise; **right-click** shoots
- **SPACE** press and tackle; control switches to your nearest boot
- **Mouse** aims passes and shots; **click** passes toward the reticle
- **P** pause, **M** mute, **R** rematch, **ENTER** kick off

Corners, throw-ins and goal kicks restart play; goals reset to kick-off.
Every player, the pitch, crowd and floodlights are drawn in canvas code —
no image or sound files, WebAudio only.

## Layout

- `game/index.html` — page shell
- `game/src/config.js` — pitch geometry, kits, formation, commentary lines
- `game/src/state.js` — squads, ball, clock, score, kick-off resets
- `game/src/input.js` — keyboard and mouse aim
- `game/src/actions.js` — pass, through ball, rising shot, tackle, goals, restarts
- `game/src/ai.js` — team shape, pressing pairs, carrier decisions, keeper
- `game/src/render.js` — pitch, kits, crowd, scoreboard, clock, overlays
- `game/src/audio.js` — synthesised whistle, kicks and crowd
- `game/src/shots.js` — honest screenshot staging (`?shot=attack` etc.)
- `game/src/main.js` — main loop, human control, match flow

## Entry program

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/`
to `/output` and writes `dossier.json` with the vendored make.fun library.
Locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

## License

MIT — see [LICENSE](LICENSE).
