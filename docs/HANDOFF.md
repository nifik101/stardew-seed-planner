# Överlämning till Cursor och Codex

**Nuläge 2027-01-01:** Initierad MVP-implementation är färdig på main (fas 1–4, C2 och #9–#11). Det praktiska användartestet återstår. Börja inte en ny funktionsfas eller omdesign på eget initiativ.

## Börja här

1. Kontrollera aktuell `main`, öppna [issues](https://github.com/nifik101/stardew-seed-planner/issues) och [PR:er](https://github.com/nifik101/stardew-seed-planner/pulls) innan du arbetar. GitHub är huvudkälla.
2. Läs [AGENTS.md](../AGENTS.md) och [Aktuellt](PLAN.md#aktuellt). Historiska statusrader och äldre designuppdrag är inte nya arbetsorder.
3. Starta från repots rot: `python3 -m http.server 8123 --bind 127.0.0.1`; öppna http://127.0.0.1:8123/mockups/claude-skills/ (Odla/Äta). `web/index.html` är den äldre Crops-vyn.
4. Nästa beslutspunkt: Jonas använder C2 inför en riktig spelsäsong. Efter hans återkoppling kan [#12](https://github.com/nifik101/stardew-seed-planner/issues/12) genomföras som en oberoende UX-granskning utan kodändringar. Invänta layoutbeslut.

## Klart på main

| Arbete | Status |
|---|---|
| Fas 1–4: grödregler, spelarläge, kassaflöde, maskinkö | Mergat (#1–#3) |
| C2 Såfönstret, vald funktionsbas | Mergat (#7); layout fortfarande öppen |
| Tillgänglighet, gödsel och år 2-frön | Mergat (#8) |
| #9 Maskintid och kända kalkylfel | Stängt, PR #13 mergad |
| #10 Globalt förädlingsval och separat maskinpark | Stängt, PR #14 mergad |
| #11 Bäst per gröda (periodnetto, slutvinst, ROI) | Stängt, PR #15 mergad |
| Praktiskt säsongstest | Återstår |
| #12 UX-granskning | Öppet, avvaktar säsongstest |

Oberoende kontroll 2027-01-01 av kodcommit [e4b7087](https://github.com/nifik101/stardew-seed-planner/commit/e4b70874e5c199f9e1bbd3ad64eb1ac86c4c039f): befintlig testsvit 265/265 godkända lokalt och GitHub Actions grön. JS-syntax kontrollerad. Ingen ny testkod skrevs; inget nytt webbläsar- eller speldatatest utfördes. Avgränsningar finns i PLAN och SOURCES.

## Kodkarta

- `web/economy.js`: spelregler, gröddata, anskaffning, gödsel och odlingsplats.
- `web/ledger.js`: `Ledger.planScenario` är den enda kassan; skördar, köp, betalningar, kalender och periodgräns.
- `web/artisan.js`: maskinrecept, satser, tider och köer.
- `web/processing.js`: DOM-fritt gemensamt förädlingsval, maskinpark och Bäst per gröda; anropar ledgern.
- `mockups/claude-skills/index.html`, `js/model.js` och `js/app.js`: C2 läser indata och presenterar motorresultaten. `js/eat.js` läser utdragen matdata. C2 använder kompakta planer för prestanda.
- `web/app.js`, `web/index.html`, `web/food.html`: äldre vyer som ska bevaras. Sites är separat och oförändrad.
- `tests/` och `mockups/claude-skills/tests/`: befintliga tester. Kör `node --test` från roten. Ändringar i användarens kalkylväg ska bedömas mot `Ledger.planScenario`, inte enbart `Economy.calculate`.

## Viktiga gränser

- Varje rad är ett alternativ med **hela** budgeten, marken och maskinparken – inte en kombinerad gård. Bäst per gröda prövar rått och en förädlingsväg i taget med fast antal per skörd; större sökningar är approximativa och märkta.
- Netto inom vald period är standardmålet. Slutvinst och ROI kan räkna betalningar långt efter perioden. Okänd kostnad får inte behandlas som gratis.
- C2 har exempelmässigt fem av varje maskin från start, sparar inte val, saknar separat önskat antal utöver rutor och använder ett gemensamt försäljningssätt; dessa är dokumenterade skillnader mot äldre vyn, inte nya beslut om framtida arbete.
- Inga nya ramverk eller breda omskrivningar utan konkret behov. En agent åt gången ändrar motorn. Ingen automatisk uppdatering till Sites.
- Framtida förslag och kända avgränsningar finns samlade i [PLAN.md](PLAN.md#framtida-förslag--inte-beslutad-implementation). Skilj dem från beslutade uppdrag.

## Om du får ett nytt implementationsuppdrag

Utgå från senaste main, håll ändringen liten och följ arbetsreglerna. Vid kalkyländring verifiera samma väg som C2 använder och vid UI-ändring kontrollera C2 samt matvyn. Dokumentera utfallet och uppdatera bara aktuell status; behåll historiken. Cursor implementerar, projektägaren granskar och Jonas beslutar om produktens nästa steg.
