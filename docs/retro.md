---
cursor:
  subagentId: "bc-8932cdff-d4fd-597a-8043-58f50539bee8"
---

# Retrospektiv · Stardew Seed Planner, fas 1–4

Sessionen är Project-konversationen `bc-4c11cbe0-6412-4079-9181-00fa273e8665` den 2026-12-29. Inga repoändringar, ingen merge, fas 5 orörd.

Källor: `nifik101/stardew-seed-planner` på `main` (`8498082`) och öppen [PR #3](https://github.com/nifik101/stardew-seed-planner/pull/3) (`cursor/fas3-fas4-integrate-d8de`, head `44649f68676c789522fdce71d189f8ef20da3c11`). Styrfiler, [PR #1](https://github.com/nifik101/stardew-seed-planner/pull/1), [PR #2](https://github.com/nifik101/stardew-seed-planner/pull/2), arbetar- och koordinatortranskript. GitHub har inga review-kommentarer; granskningen kom som text till arbetarna. Kalkylerna nedan är omkörda mot respektive commit.

## Checkkommando och CI, läst först

Repot har ingen `package.json`, inget lint-skript, ingen `CODING_STANDARDS.md` och ingen `.github/`-katalog. `AGENTS.md` är nio rader.

| Ref | Dokumenterat kommando | Vad som faktiskt körs |
|---|---|---|
| `main` | `README.md`: `node --test tests/economy.test.js` | 50 tester, 0 fel. Samma svit som `node --test`. |
| PR #3 | `README.md`: `node --test` | 110 tester, 0 fel. `tests/SCENARIOS.md` listar också delkommandon per fil. |

GitHub Actions: `total_count: 0` workflows. Check runs på `main` och på `44649f6`: 0. Combined status: inga statuses. Samma tomma CI syntes redan vid första PR #1-rapporten.

En CI-körning av den svit som var grön när felen fanns hade fortfarande varit grön. CI låser den svit som finns. Luckan som släppte igenom felen är vilka fall sviten kör, och mot vilken funktion.

## Kända mönster, prövade

| Mönster | Utfall | Belägg |
|---|---|---|
| Fas 1 Joja-pris | Sant som v2-fel. Falskt som fynd efter gröna tester. | v2: `calculate` använde `c.seed`. Första fas 1-körningen, 22 tester gröna, hade redan `Joja only costs 2500`. T1 täckte felet. |
| Fas 1 Egg Festival dag 13 | Sant. Efter 22 gröna. | `418e3f3`: jordgubbe dag 1, källa egg, 15 plantor → 5 skördar dag 9–25. Testet krävde bara att `offerNote` nämnde dag 13. `PLAN.md` skrev att begränsningen visades i detaljvyn. |
| Fas 1 gratis palsternacksfrön | Sant. Efter 22 gröna. | `418e3f3`: reward, 15 plantor, säsong → 6 skördar, `seedPurchases: 6`, kostnad 0. Testet körde bara `period: 'first'` och 10 plantor. |
| Fas 2 intäkt från önskat antal | Sant. Efter 40 gröna. | `9eb6096`: reward, önskat 20 → 15 planterade, intäkt 700 g. Förväntat 525 g. |
| Fas 2 skörd vid 0 plantor | Sant. Efter 40 gröna. | `9eb6096`: kapital 0 → `plants: 0` men `harvests: 6` och skördedagar ifyllda. |
| Fas 2 kapital för oskördbara | Sant. Efter 40 gröna. | `9eb6096`: Parsnip dag 25, kapital 4 000 → `moneyLeft: 3700`. |
| Fas 2 jordgubbar efter dag 13 | Sant. Efter 40 gröna. | `9eb6096`: dag 14, källa egg → plantering dag 14, skörd dag 22 och 26, kostnad 1 500, intäkt 3 600. Fas 1-testerna täckte dag 1→13 och eget lager, inte dag 14. |
| Fas 3–4 överlappande maskinjobb | Sant. Efter 87 gröna. | `c8e92a8`: Potato, 100 %, en jar → 22 Pickles betalda senast dag 28, 4 620 g inom perioden. Flera `processStart` samma dag från dag 13. Efter rättelse: 10 betalda, 2 100 g, 50 ofärdiga. T8 är en syntetisk kö för en skörd. |
| Fas 3–4 gratis lager, flera skördar | Sant. Efter 87 gröna. Redan sant i fas 3 `e74c2ae`. | Ledger reward 15 önskade → 6 skördar, 3 150 g. `Economy.calculate` samma indata → 1 skörd, 525 g. Fas 1–2-testerna anropar `calculate()`. |
| Fas 3–4 jordgubbar dag 14 | Sant. Efter 87 gröna. Redan sant i fas 3. | Ledger dag 14 → 2 skördar, 3 600 g. `calculate()` → 0 skördar. UI på PR #3 anropar `Ledger.planScenario`. |
| Duplicerade regler `economy.js` / `ledger.js` | Sant som orsak. | Vid `c8e92a8` hade `economy.js` `eggPurchaseMissed` inne i `calculate()`. `ledger.js` hade en egen `deferEgg` som bara gällde `startDay < 13`, och egen gåvologik. Efter `44649f6` anropar ledgern `firstPlantDay`, `canAcquireSeeds`, `eggPurchaseMissed`, `planCyclePlanting`. |
| Repot saknade CI | Sant. Fortfarande sant på `main` och på PR #3-head. | Se ovan. |

Samma mönster tre gånger: namngivna lyckofall blev gröna; specialfall som redan stod i källor, plan eller föregående fas saknades som körbara fall mot den funktion sidan läste.

## Kandidater, allvarligast först

### 1. Acceptansfall körs mot en annan funktion än sidan

**Typ:** check.

**Vad som hände.** Från fas 3 läser `web/app.js` `Ledger.planScenario`. `tests/economy.test.js` fortsatte att anropa `Economy.calculate`. Reward-Parsnip och jordgubbe dag 14 var redan rätt i `calculate()` och fel i ledgern. Första integrationsrapporten: 87 tester, 0 fel. Oberoende granskning efter det hittade 6 skördar / 3 150 g och jordgubbsskörd dag 22 och 26.

**Varför det missades.** `tests/SCENARIOS.md` på fas 3-committen sa att T1–T4 körs med `tests/economy.test.js`. `AGENTS.md` säger «Skriv reproducerbara tester för ändrad logik» utan att namnge sidans kalkylfunktion. README på `main` pekar fortfarande bara på `economy.test.js`, vilket där råkar vara hela sviten. Fas 3-arbetaren skrev själv att UI använder `planScenario` medan testerna använder `calculate()`.

**Minsta förslag.** Ett körbart fall per tidigare specialfall (minst R1 och R5, och motsvarande i senare faser) som anropar samma funktion som `web/app.js` `calculate()`. När en ny motor blir sidans källa: de gamla fallen ska gå mot den nya funktionen i samma commit. `review-fixes.test.js` gör detta efteråt; det saknades när 87 tester deklarerades gröna.

### 2. Klart-kriteriet stannar vid fasens T-nummer

**Typ:** check. Bedömningsregel för granskaren som komplement, eftersom T-listan inte kan räkna upp varje kant.

**Vad som hände.** Fas 1, `PLAN.md`: «Klart när T1–T3 har körbara tester». T1 fångade Joja. Egg Festival och 15-frönsgåvan låg utanför T1–T3. Fas 2, `PLAN.md`: «Kontrollera T4». T4 är 4 000 g / 20 rutor / önskat 200. De fyra fas 2-felen ligger utanför T4. Fas 3–4: T5–T8. T8 kör en kö, inte flera potatisskördar på en maskin. Första webbläsarkontrollen följde samma T-lista.

**Varför det missades.** `docs/SOURCES.md` sa redan «Kontrollera särskilt förutsättningar för Strawberry». Fas 1-arbetaren dokumenterade dag 1-jordgubbar som kvarvarande begränsning. Testerna som skrevs matchade den svagare gränsen. `SCENARIOS.md` fick R1–R5 först efter fas 2-granskningen, och Q1/L1/S1 först efter PR #3-granskningen.

**Minsta förslag.** När en fas lägger till indata eller en ny kalkylväg: gör föregående specialfall körbara mot den nya vägen innan etappen markeras genomförd. Lägg fallen i `tests/SCENARIOS.md` i samma commit. Granskaren kör minst ett fall per ny begränsning som T-fallen inte namnger: lager, kapital 0, sista planteringsdag med kapital, festival efter köpdagen, andra skörden på samma maskin.

### 3. Ingen CI kör det dokumenterade testkommandot

**Typ:** check.

**Vad som hände.** Varje fas rapporterade gröna tester från arbetarens egen körning. Koordinatorn såg `check_runs: 0` och rekommenderade merge. Efter 87 gröna väntade koordinatorn en stund på CI som inte fanns. Inget pre-commit-hook kör tester. Molnets git-hooks scannar hemligheter; de kör inte `node --test`.

**Varför det missades.** Det finns inget check-skript att koppla in. README har kommandot, men inget jobb kör det. En CI som bara kört den dåvarande sviten hade inte fällt de namngivna felen. Den hade däremot gjort testkörningen oberoende av arbetarens rapport, och den fäller nästa regression så fort fallen i punkt 1–2 finns.

**Minsta förslag.** Ett GitHub Actions-jobb på push och pull request som kör README:s testkommando. På nuvarande `main`: `node --test tests/economy.test.js`. När PR #3 mergats: `node --test`. Inget nytt npm-paket behövs.

### 4. `docs/HANDOFF.md` beskriver fortfarande v2 och fas 1

**Typ:** navigationspekare.

**Vad som hände.** `AGENTS.md` säger «Läs docs/HANDOFF.md och aktuell fas i docs/PLAN.md». På `main` och på PR #3-head är `HANDOFF.md` oförändrad sedan importen: «Den första importen innehåller oförändrad v2. Ingen ny kalkylmotor», startprompten «Vid första körningen, genomför endast fas 1», och «Sök efter raw, sourceGroup, crops, calculate». Fas 3 och fas 4 läste den texten. De följde `PLAN.md` och fortsatte, men HANDOFF pekade fel.

**Varför det missades.** `PLAN.md` fick statusrader per fas. HANDOFF uppdaterades inte. Pekaren i `AGENTS.md` är stark, så varje körning läser den inaktuella kartan.

**Minsta förslag.** Byt HANDOFF:s inledning och «Hitta i koden» mot en pekare till `PLAN.md` **Aktuellt** och de aktuella modulerna: på `main` `web/economy.js`; efter PR #3 även `web/ledger.js` och `web/artisan.js`. Behåll startprompten som historik bara om den ligger bakom en mening som säger att den gällde första körningen.

### 5. Webbläsarkontrollen följde T-fallen, och servern kunde visa fel träd

**Typ:** bedömningsregel.

**Vad som hände.** Arbetarna körde webbläsare. Fas 2-rundan markerade T4/UI som PASS och missade 700 g, 0 plantor, dag 25 och jordgubbe dag 14. Integrationsrundan kontrollerade T5, T6, T7 och Food & Energy, inte reward-lager, dag 14 eller flera skördar på en maskin. Fas 2-fixar serverades först från en checkout som fortfarande visade 20 plantor / 700 g. Integrationswebbläsaren kördes medan mergen hade `UU` i flera filer. Fas 3:s första T6-bild visade återinvestering av.

**Varför det missades.** `AGENTS.md` säger «Kontrollera båda sidorna». Uppdragen namngav T-fallen. Inget krav sa att webbläsaren ska visa samma reproduktioner som de saknade specialfallen, mot den commit som PR:en pekar på.

**Minsta förslag.** Granskaren öppnar Crops med samma specialfall som i punkt 2, på den head som ska granskas, och läser talen på sidan. Food & Energy räcker som rökprov för den andra sidan.

### 6. Duplicerad planteringslogik är en granskningsfråga tills en gemensam körning finns

**Typ:** bedömningsregel, med checken i punkt 1 som lås.

**Vad som hände.** Fas 3 avsåg att undvika en andra implementation. Vid integrationen hade `ledger.js` egna regler för gåva och Egg Festival. Granskningen bad om genomgång av duplicerade regler. Det är ett omdöme över två filer, inte ett förbjudet API.

**Varför det missades.** Inget test krävde att `calculate()` och `planScenario` gav samma skördar och intäkt för R1 och R5. Därför kunde de två looparna glida isär medan 87 tester var gröna.

**Minsta förslag.** Granskaren jämför anskaffning, lager, festival och planteringsdag mellan `web/economy.js` och `web/ledger.js` när båda finns. Samma jämförelse blir röd av sig själv när punkt 1 kräver lika utfall för de fallen. `calculate()` kan ligga kvar för fas 1–2-testerna så länge den jämförelsen körs.

### 7. Lokal checkout och `PLAN.md` **Aktuellt** kan ligga efter

**Typ:** navigationspekare.

**Vad som hände.** Fas 3 och fas 4 startade med `main` fem commit bakom `origin/main` (`c56e6db` mot `8498082`) och körde `git pull`. Koordinatorn läste vid ett tillfälle lokal `PLAN.md` som sa att fas 1 återstod, medan `main` redan hade fas 2. Under fas 2 låg `PLAN.md` kvar på 48 tester när 49 gällde. Retro-uppdraget varnade för samma sak; vid den här läsningen var lokal `main` i fas med `origin/main`.

**Varför det missades.** `AGENTS.md` pekar på lokal `docs/PLAN.md`. Molncheckouten kan vara en äldre `main`. `HANDOFF.md` säger «Utgå från main» utan att säga att remote ska läsas när lokal status kan vara gammal.

**Minsta förslag.** En rad i `AGENTS.md` eller HANDOFF: när uppdraget utgår från `main`, läs `docs/PLAN.md` från `origin/main` om lokal `main` är bakom. Statusraden i `PLAN.md` uppdateras i samma commit som testantalet ändras.

### 8. Wikiåtkomst gick via utdrag och sök, sällan via sidhämtning

**Typ:** informationsåtkomst. Lägre allvar, eftersom `docs/SOURCES.md` redan bar de värden som användes.

**Vad som hände.** Fas 1 skrev att JSON inte gick att hämta direkt från wikin. Fas 4 tänkte hämta wikisidor; transkripten visar `web_search` och `SOURCES.md`, inte en dokumenterad sidhämtning. Inget 404 eller spärrfel är belagt som orsak till de namngivna kalkylfelen. Maskintiderna som senare blev fel i kön var redan kända som 4 000 minuter / två dagar; felet var att kön nollställdes per skörd.

**Minsta förslag.** Behåll `SOURCES.md` som källa. När ett nytt värde saknas där: hämta den namngivna wiki-URL:en och skriv version, URL och datum i `SOURCES.md` innan värdet används. Ingen ny tjänst behövs.

## Kategorier utan eget fynd att åtgärda nu

**Global AGENTS.md.** Repots `AGENTS.md` är nio rader, mest pekare och arbetsordning. Den är inte för stor. «Arbeta i en fas åt gången» krockade med det parallella fas 3–4-uppdraget; det var ett uppdragsbeslut, inte en saknad regel.

**No-ops.** Filen är för kort för att bära döda meningar som belagt ändrade beteendet. «Svara Jonas på svenska» och «Ändra inte den publicerade Sites-versionen» syntes i leveranserna.

**Tool economy.** Fas 1 hade en Chrome-körning på cirka tio minuter och en `dump-dom` som tog timeout. Det försenade verifieringen. Det förklarar inte kalkylfelen. Integrationsarbetaren frågade efter webbläsarverktyg många gånger; det är dyrt i anrop, inte i fel kalkyl.

**Food & Energy.** Sidan använder fortfarande v2-tabellen med `c.seed`. Det står som kvarvarande avgränsning sedan fas 1. `AGENTS.md` säger att sidan ska bevaras. Det är ett produktbeslut, inte ett missat agentfel i den här sessionen.

## Tre viktigaste förslagen

1. Check: kör tidigare specialfall mot den funktion `web/app.js` faktiskt anropar.
2. Check: låt klart-kriteriet kräva de fallen, inte bara fasens T-nummer; granskaren tar ett kantfall per ny begränsning.
3. Check: CI som kör README:s `node --test`-kommando.

Därefter, som navigationspekare: skriv om `docs/HANDOFF.md` så den slutar beskriva v2 och fas 1.
