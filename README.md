# Stukerrt FC

Stukerrt FC is a Norwegian Twitch-chat football league for OBS. Viewers join with `!signer`, earn XP and develop their players between hourly fixtures. Chat votes on a halftime substitution. A match takes 3 minutes and 35 seconds.

## Vil du endre spillet med ChatGPT? Gjør dette

1. **[Trykk her for å laste ned prosjektet](https://github.com/mkekeoooo/stukerrt-fc/archive/refs/heads/main.zip)**. Du får filen `stukerrt-fc-main.zip`. Ikke pakk den ut.
2. Start en ny chat i ChatGPT og dra zip-filen inn i chatten.
3. Kopier teksten under med knappen øverst til høyre i boksen, og lim den inn i samme chat.
4. Skriv hva du vil endre på siste linje, og send.

```text
Jeg har lastet opp stukerrt-fc-main.zip. Det er hele kildekoden til Stukerrt FC, en norsk fotballiga for Twitch-chat som vises i OBS.

Bruk filen jeg lastet opp, ikke GitHub-lenken. Pakk den ut og les README.md og CLAUDE.md først. Ikke bruk zip-filene som ligger inni prosjektet, de er gamle kopier.

Gjør endringene i Stukerrt-FC/src. Kjør så "node Stukerrt-FC/build.cjs" og "node Stukerrt-FC/test.cjs". Hvis du ikke kan kjøre dem, si det tydelig.

Statistikken og nivåene til spillerne som allerede er med, skal bli med videre. Ikke nullstill noe, og ikke endre lagringsformatet slik at gamle lagringer slutter å virke.

Når du er ferdig, gi meg hele prosjektet som en ny zip-fil, og forklar kort hva du endret og hvordan jeg starter det.

Dette vil jeg ha endret:
```

**Ta vare på spillerne dine først:** Før du bytter til en ny versjon, åpne **Senderegi** i spillet, trykk **Last ned ligalagring** og ta vare på filen. Der ligger spillerne og statistikken. Ikke del den med andre, for den inneholder navn og konto-ID-er til seerne.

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
