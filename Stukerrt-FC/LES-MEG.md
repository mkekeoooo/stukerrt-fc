# Stukerrt FC TV

## Spill Matchday

I nye kamper kan du se forskjell på en kort pasning langs bakken, en hard pasning gjennom et ledd og en løftet ball over presset. På direkte frispark går skytteren tilbake for å ta sats mens tre forsvarere stiller i mur. Når keeper gir retur, et skudd blir blokkert eller ballen treffer stolpen, kan begge lag nå den løse ballen. Under **Kampanalyse → Sjanser** ser du hvem som kom først på returen.

Ved mål viser feltet under banen målscorer, målminutt og eventuell målgiver. Meldingen blir stående gjennom avsparket. Seertavler og spillerkort kan bytte side når ballen nærmer seg. Kamper som allerede er i gang, fullføres med spillbevegelsene som ble lagret ved avspark.

I **Taktikktavle** kan du veksle mellom laget på banen og forventet startellever til neste avspark. Med vanlig uttak starter de elleve første i påmeldingskøen. Med rotasjon får ventetid og spilte minutter betydning. Posisjonene fordeles etter ferdigheter og hvilken formasjon du velger. Åpne motstanderens tavle for å se spillestil, avslutter og styrken på hver forsvarsside. Under **Angrepsplan** velger du hvor Stukerrt skal bygge opp angrepene. I pausen kan chatten stemme med **!angrep venstre**, **!angrep midten**, **!angrep høyre** eller **!angrep fritt**.

Klikk på en klubb i ligatabellen for å se hjemmebane, de neste tre kampene, de siste resultatene og innbyrdes oppgjør. Etter hver runde kan du gå tilbake til akkurat den rundens lister for mål, målgivende og redninger.

På **Treningsfelt → Tre mot to** leder du tre av dine egne spillere mot to stoppere og en keeper. Du får fem angrep. Klikk på gresset for å løpe, på en medspiller for å passe eller i målet for å avslutte. På tastatur kan du bruke WASD eller piltastene, 1 og 2 for pasninger og F for skudd. Øvelsen stanser når du forlater treningsfeltet og husker resultatet ved ny innlasting i samme fane.

Åpne **Stukerrt-FC-preview.html** for å spille uten installasjon. **Sending** viser kampen. De andre sidene er til streameren. OBS viser bare programbildet.

| I klubbmenyen | Hva du kan gjøre |
|---|---|
| **Taktikktavle** | Prøv fire formasjoner, velg en spiller og se oppgaven hans. Lagre planen til neste kamp, eller velg system for andre omgang i pausen. Her velger du også straffeskytter for neste avspark. |
| **Ligasenter** | Følg alle seks kamper minutt for minutt. Velg en kamp for scoringer, skudd og xG. Velg en runde eller sesong for resultater, tabell og rundens lag. |
| **Spillerkarrierer** | Søk på navn, rolle eller draktnummer. Du finner spillerbørs, motstandere, spilletid, meritter og personlige sesongoppdrag. |
| **Treningsfelt** | Spill straffeduell med egne spillere. Velg hjørne, eventuelt høyde, og trykk **Skyt** når markøren nærmer seg det lyse feltet. På motstanderens tur velger du hvor keeperen skal kaste seg. Fem straffer per lag kan avgjøres tidlig. Ved uavgjort fortsetter én straffe hver. |

Det er elleve runder i en sesong. Alle tolv klubber møter hverandre. Hjemmebane og bortebane byttes når lagene møtes neste sesong. Ved lik poengsum avgjør målforskjell, deretter scorede mål og til slutt fast klubbrekkefølge. Nye detaljrapporter begynner ved første kamp som har registrert disse dataene.

I **Kampanalyse → Spillemønster** ser du tid i siste tredel per fem kampminutter, raske gjenvinninger, dribledueller og pasninger mellom navngitte spillere. Ved sluttsignalet kåres rundens lag fra de seks kampene. Spillerkarrierene fortsetter inn i neste sesong.

I **Kampanalyse → Sjanser** velger du en avslutning og klikker på pasningene, løpene eller skuddet. Begge lag angriper mot høyre på kartet. Den valgte handlingen viser hvem som hadde ballen. Ved innlegg kan du se hvem som gikk på stolpen og hvem som tilbød seg for en pasning tilbake. **Keeperduellen** teller også innlegg keeperen plukket, gjennomspill han ryddet opp i og hvordan han satte i gang spillet. Disse detaljene registreres fra neste nye kamp.

| Nye chatvalg | Eksempel |
|---|---|
| Se din plass i neste uttak | `!kø` viser om du ligger an til å starte, eller hvor du står på benken. |
| Hent siste sjanse eller mål | `!sistesjanse` eller `!sistemål` viser det som har skjedd så langt, også når Stukerrt spiller borte. |
| Se din siste reservekamp | `!reserve` viser resultat og egne bidrag. |
| Velg utseende | `!stil fletter kobber 4`. Under **Spillerkarrierer** kan du prøve kombinasjonene på kortet ditt. |
| Stem på formasjon i pausen | `!formasjon 442`. Hver seer har én stemme og kan endre den. Ved delt førsteplass holder laget formasjonen. Et eksplisitt valg på taktikktavlen gjelder foran avstemningen. |
| Velg ferdighet til trening | `!trening Skudd`. Første ledige poeng ved neste nivå går til den valgte ferdigheten. `!trening auto` gjenopptar vanlig fordeling. |
| Se sesongoppdrag | `!oppdrag`. Tre lagdager gir 8 XP, tre kamper med spilletid gir 12 XP, og rolleoppdraget gir 15 XP. Hver bonus kan tjenes én gang per sesong. |
| Sjekk en karriere | `!karriere` eller `!karriere navn`. |
| Vis de høyest vurderte fra rundens lag | `!rundenslag`. |

**Senderegi → Mellom kampene** velger mellom nedtelling og en kompakt sending med rundens resultater, spillerbørs og tabell. Straffetreningen er en lokal øvelse. Ligaresultater og spiller-XP avgjøres i seriekampene.

Seerne spiller i Twitch-chatten. Streameren har én lokal kontrollpult og én OBS-kilde. Prøvesendingen bruker lokal demodata og kan kjøres uten Twitch-konto.

Vil du se kampen med én gang, åpner du **Stukerrt-FC-preview.html** i nettleseren. Etter sluttsignalet kan du starte neste kamp med **Spill ny demokamp**.

## Prøv på Windows

1. Pakk ut hele ZIP-filen. Du trenger Node.js 22 eller nyere.
2. Dobbeltklikk på **Start-provesending.cmd**. La kommandovinduet stå åpent mens studioet kjører. Kontrollpulten åpnes i nettleseren.
3. I OBS legger du til **Nettleser** som kilde. Bruk adressen nedenfor og sett kilden til **480 × 360**. Vil du ha et større kampvindu, velg **640 × 480**. Endre både bredde og høyde i kildeegenskapene. Har du strukket kilden i OBS, bruk **Transformer → Tilbakestill transformasjon** og dra i et hjørne for å endre størrelse. I kontrollpulten viser **Vis plassering i 1080p** kampen nederst til høyre i en 1920 × 1080-ramme. Trykk **Tilbake til kampvinduet** for å gå tilbake.

| Visning | Adresse |
|---|---|
| Streamerens kontrollpult | http://127.0.0.1:4173/studio |
| OBS med layout fra kontrollpulten | http://127.0.0.1:4173/obs |
| Alltid kampbildet, også etter sluttsignalet | http://127.0.0.1:4173/obs?overlay=Kamp |
| Ferdig plassert i en gjennomsiktig 1920 × 1080-scene | http://127.0.0.1:4173/obs?scene=1080&width=640 |
| Alltid kompakt og gjennomsiktig | http://127.0.0.1:4173/obs?overlay=Kompakt |
| Alltid ligatabell | http://127.0.0.1:4173/obs?overlay=Tabell |

Når **Vis plassering i 1080p** er valgt, gir **Kopier OBS-adresse** en ferdig plassert kilde. Sett OBS-kilden til 1920 × 1080. Kampen ligger 36 piksler fra høyre og nedre kant. Velg 360, 480 eller 640 piksler i kontrollpulten før du kopierer. Med vanlig OBS-adresse kan du plassere kampvinduet selv.

**Kampanalyse** viser skuddposisjoner, hvem som spilte den siste pasningen og hvem som reddet. **Spillerbørs** viser begge elleverne og eventuelle innbyttere. **Tabell** og **Toppscorere** oppdateres når runden er ferdig.

Skriv **!signer Kant** for å prøve chatten. **Prøv nivåøkning** viser hvilke ferdigheter som økte. I **Senderegi** styrer du bildet som går til OBS. **Auto** viser en kompakt nedtelling mellom kampene og går over til kampbildet ved avspark. Ctrl+C i kommandovinduet avslutter studioet.

## Spill med Twitch

Bruk den registrerte appen **Stukerrt Chatbot** og en brukertoken for **stukerrtbot** med lesetilgangen `user:read:chat`. Appens registrerte returadresse er `https://stukerrt.com/auth/twitch/callback`. Dette feltet i Twitch-konsollen registrerer adressen som den separate innloggingsflyten bruker. Kampstudioet henter meldinger via EventSub og viser responsen i OBS.

Angi `TWITCH_CLIENT_ID`, `TWITCH_BOT_USER_ACCESS_TOKEN` og `TWITCH_BROADCASTER_LOGIN` som lokale miljøvariabler på streamer-PC-en. Avslutt prøvesendingen og kjør denne kommandoen i den utpakkede mappen.

```powershell
node host.cjs --twitch --open
```

Kontrollpulten viser **Twitch tilkoblet** når abonnementet på kanalmeldinger er klart. Live-ligaen begynner på null poeng. Første avspark går ved neste hele time, deretter én gang i timen mens verten kjører. Når Twitch krever ny godkjenning, henter du et nytt bot-token og starter verten med det. Studioet binder seg til denne PC-en. En egendefinert lokal port kan angis med `SFC_PORT`.

| Twitch-kommando | Hva som skjer |
|---|---|
| `!signer` eller `!signer Keeper` | Oppretter eller gjenbruker kortet ditt. Nye spillere som ikke velger rolle, tildeles en ledig posisjon. De første elleve signeringene får startplass ved avspark. Resten får benkplass i påmeldingsrekkefølge. |
| `!bytt 9` eller `!bytt navn` | Stem på hvem som skal ut ved pause. Siste gyldige stemme fra hver seer teller. |
| `!rolle Spiss` | Endrer posisjon for neste kamp. |
| `!kort` eller `!kort Maja` | Ber regien vise spillerkortet i sendingen. |
| `!følg` eller `!følg Maja` | Marker en spiller på banen i tolv sekunder. |
| `!form` eller `!form Maja` | Vis spillerens karrieretall fra ferdige kamper. |
| `!toppscorer` | Vis de tre fremste målscorerne i ligaen. |
| `!nivå` | Viser nivå og XP til neste nivå på spillerkortet i OBS. |
| `!stilling` og `!tabell` | Ber om kampstatus eller viser ligatabellen i OBS. |
| `!offensiv`, `!balansert`, `!defensiv` | Én stemme per seer i pausen. |

## Pausebytte og troppsreset

Ved pause vises elleveren, benkens første spiller og stemmene direkte i OBS. Etter 35 sekunder kommer den første innbytteren inn for spilleren med flest stemmer. Den som går ut, havner bakerst på benken. Ved stemmelikhet trekker spillet blant de likestilte. Uten stemmer velges en utespiller med mest spilletid. Med tom benk fortsetter elleveren. Hver av de to involverte får 45 minutter. En tilkoblet OBS-kilde kan startes på nytt uten å utløse et ekstra bytte.

I generalprøven kan **Prøv pausebytte** fylle benken med en merket demoreserve. I ekte kamper kommer innbytterne fra Twitch-påmeldingene. I **Senderegi → Nullstill troppen** kan streameren åpne alle plasser for ny signering. Kampen som er i gang beholder sine spillere, mens neste kamp bruker de nye påmeldingene. Alle spillerkort, draktnumre, nivåer, XP, ferdigheter og ligapoeng beholdes.

Vanlig chat gir 5 XP per aktiv femminuttersperiode, med opptil seks opptjeninger i timen. Den samme teksten om igjen gir ingen ny opptjening. Kampklare spillere får 15 XP ved full tid. Hvert nivå fordeler tre poeng mellom tilgjengelige ferdigheter med vekt på rolle og individuelle anlegg. Når alle aktuelle ferdigheter har nådd 99, stopper ferdighetsøkningen. Bronse er under 65 OVR, sølv 65–74, gull 75–84 og elite 85 eller mer.

Kamp, kort og liga lagres i `data/league.json`. Generalprøven bruker `data/rehearsal.json`. Ta vare på data-mappen mellom oppdateringer. Ingen installasjon av npm-pakker er nødvendig.

## Motstanderne

Under **Taktikktavle** velger du hvordan neste lag tas ut. Med rotasjon prioriteres spillere som har ventet flest hele runder og fått færrest minutter. Standardvalget følger påmeldingsrekkefølgen. Spillere som var påmeldt ved avspark og fikk null minutter, kan spille en egen tjue minutters femmerkamp. Åpne reservelaget i **Ligasenter**, eller skriv `!reserve` i chatten for å se din siste reservekamp.

I **Spillerkarrierer** kan du prøve frisyrer og farger, kopiere stilkommandoen og laste ned spillerkortet. Skriv for eksempel `!stil fletter kobber 4`. Under en kamp beholder spillerne utseendet de hadde ved laguttaket.

Under **Senderegi → Spillere i ligaen** kan du velge en av de elleve klubbene og åpne hver spillers seks ferdigheter. En ny liga starter med 121 navngitte motspillere på 56–65 i totalrating. Hver motspiller får én trening etter sju til ti fullførte runder. De fleste kan hente fem til tretten ferdighetspoeng over tid. Én spiller i hver klubb kan hente opptil 24. Grensen for alle er fire ekstra i totalrating. Stukerrt fyller ledige plasser med akademispillere på 57–60 OVR.

## Slik spilles kampen

En hel kamp tar **3 minutter og 35 sekunder**. Begge omganger varer i 90 sekunder. Mellom dem får chatten 35 sekunder til å stemme. Ett sekund på banen tilsvarer 30 sekunder på kampklokken. Løp, pasninger og avslutninger spilles i vanlig tempo gjennom begge omganger. Det går én time fra avspark til neste avspark.

Keeperens utspark påvirker hvor langt og hvor presist laget setter i gang. Ved store forskjeller mellom lagene gir hvert ekstra ferdighetspoeng litt mindre utslag på antall sjanser og skudduttelling. Begge lag bruker samme beregning. Tidligere kamper beholder utfallet og bevegelsene som ble lagret ved avspark.

Ved corner kan du følge klareringen over dødlinjen. Frispark tas der spilleren ble felt. Ved innkast løfter spilleren ballen over hodet og kaster inn til en medspiller.

En høy back kan true langs sidelinjen mens vingen trekker inn. Ballføreren vurderer ledige medspillere, avstand og press før pasningen. Fart og fysikk bestemmer hvor raskt spilleren kommer frem og hvor mye løpskraft som er igjen sent i kampen. Forsvar og dribling påvirker duellene. Lag som ligger bak øker presset mot slutten. På en sen corner kan også keeperen bli med opp.

Hver avslutning har en beregnet målsjanse. Den avhenger blant annet av skuddposisjon, avslutter, pasningslegger, forsvarer og keeper. En sterk keeper med godt grep slipper færre returer. Et stolpetreff eller en retur fra keeper kan gi en ny avslutning. I analysen er forventede mål (xG) summen av disse sjansene. Alle seks kamper i runden bruker samme motor. På poenglikhet avgjør målforskjell og deretter scorede mål i en ny liga.

Ved sluttsignalet registreres mål, målgivende, redninger, minutter og kampens spiller. Karrierehistorikken overlever troppsreset. I eldre lagringer begynner detaljstatistikken ved første kamp som spilles med den nye motoren.

Med **Auto** viser OBS nedtellingen før avspark og beholder banen og sluttresultatet i 12 sekunder etter kampen. Deretter viser den en liten tavle med neste motstander. Velger du **Kamp**, blir banen stående. Etter sluttsignalet kan du velge **Spill ny demokamp** i forhåndsvisningen.

## Benk og ligalagring

I **Senderegi** kan du bla i benken og søke etter navn eller draktnummer når det er flere enn tolv innbyttere.

**Last ned ligalagring** lagrer troppen, spillerkortene, ligatabellen og den pågående kampen i én JSON-fil. Denne private filen inneholder spillernes visningsnavn og konto-ID-er. Del kildekodepakken med en utvikler når de bare trenger selve spillet.

I den frittstående HTML-filen åpner du en JSON-fil med **Senderegi → Åpne ligalagring**. Sjekk runden og antall påmeldte før du velger **Bruk denne lagringen**.

For å gjenopprette på Windows-verten lukker du kommandovinduet, tar en kopi av den eksisterende filen og legger den nedlastede JSON-filen i mappen `data`. Bruk navnet `rehearsal.json` for prøvesending eller `league.json` for Twitch-ligaen. Start deretter verten igjen. Ved en skadet lagring forsøker verten selv å hente en gyldig midlertidig eller tidligere kopi.
