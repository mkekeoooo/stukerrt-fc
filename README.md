# Stukerrt FC

Stukerrt FC is a Norwegian Twitch-chat football league for OBS. Viewers join with `!signer`, earn XP and develop their players between hourly fixtures. Chat votes on a halftime substitution. A match takes 3 minutes and 35 seconds.

## Run a rehearsal

Use Node.js 22 or newer and run these commands from the repository root. The build, core tests and local host use Node’s standard library.

```sh
node Stukerrt-FC/build.cjs
node Stukerrt-FC/test.cjs
node Stukerrt-FC/host.cjs
```

Open [the studio](http://127.0.0.1:4173/studio) to run a rehearsal with simulated chat. Add [the match feed](http://127.0.0.1:4173/obs) as an OBS browser source. On Windows, double-click `Start-provesending.cmd` to launch the studio. For a standalone demo, open `Stukerrt-FC-preview.html` in a browser.

## Continue development

Fork this private repository with an account that has access. Clone the fork, open the repository root in Claude Code and read [CLAUDE.md](CLAUDE.md). The editable game is in [Stukerrt-FC/src](Stukerrt-FC/src). The Windows ZIP is a ready-to-run distribution.

The [Norwegian operator guide](Stukerrt-FC/LES-MEG.md) covers controls, chat commands and save recovery.


You should export stats from old players and make the stats carry-over.
