# Working on Stukerrt FC

Start in the root of your fork. Run the three commands in README.md to build, test and open a rehearsal. No Twitch account or game save is needed. The Norwegian UI is the one viewers and the streamer use.

## Where to edit

| Change | Source |
| --- | --- |
| Hourly clock, squad selection, XP, votes and save format | `Stukerrt-FC/src/core.js` |
| Chance generation, set pieces, ball and player movements | `src/matchday.js`, `src/openplay.js`, `src/match.js` inside `Stukerrt-FC` |
| Pitch, goals, camera and broadcast graphics | `Stukerrt-FC/src/stadium.js`, `goals.js`, `studio.js`, `studio.css` in the same directory |
| Match reports, player careers and studio views | `Stukerrt-FC/src/report.js`, `analysis.js`, `clubhouse.js` in the same directory |
| Local host and Twitch chat connection | `Stukerrt-FC/host.cjs` and `Stukerrt-FC/twitch.cjs` |

Edit source first. Run `node Stukerrt-FC/build.cjs` and commit the regenerated `Stukerrt-FC/dist/` and standalone preview alongside the source changes. The extra HTML under `tmp/` is a local build output.

## What the current build preserves

- New kickoffs use movement version 8. Saved fixtures resume with the movement version and score recorded at kickoff. Keep seeded events deterministic when changing the simulation.
- The match runs two 90-second halves with a 35-second halftime vote. The accelerated match clock is independent of animation speed. Show one pitch throughout and keep the ball readable in small OBS scenes.
- Player attributes influence play. Level gains vary between players. Preserve player progress across team resets and credit completed matches once.
- Rehearsal and live Twitch league data are separate. The host writes local saves under `Stukerrt-FC/data/`. Keep player exports and Twitch credentials out of Git.

## Checks to run

```sh
node Stukerrt-FC/build.cjs
node Stukerrt-FC/test.cjs
node qa/ball-play.cjs
node qa/host-recovery.cjs
node qa/chat-reconnect.cjs
```

For browser checks, install the development dependencies with `npm install` and use a local Chrome installation. Run `node qa/browser-ball-play.cjs` for the live graphics or `node qa/browser-studio.cjs` for the control room. Native canvas tests use the same development dependencies. The regular build and core checks work without an npm install.

To regenerate the Windows download, run the build first and then `node qa/package.cjs --windows` after installing the development dependencies. The archive scripts' historical handoff mode and the optional `continuity.cjs` and `legacy-ground.cjs` comparisons use older release material. Earlier ZIPs are in Git history at commit `c6de6dd`. The current core and ball checks have their own regression fixtures.

The current broadcast has been rehearsed in Chrome and against the local host. A live authenticated Twitch broadcast and playback in native OBS still need a stream-side check.
