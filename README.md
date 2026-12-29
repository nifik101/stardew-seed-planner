# Stardew Seed Planner

Vilken gröda ger bäst utfall den här säsongen med mina pengar, mina odlingsrutor och den arbetsinsats jag vill lägga?

**Status** · Fas 1, fas 2, fas 3 och fas 4 är genomförda. Crops räknar med spelarens kapital, rutor, yrken, gödsel, odlingsplats och kassaflöde. Detaljvyn jämför förädling med samma skörd såld rå. Ledger i `web/ledger.js` är den enda kassan. Maskinkön delas mellan skördar. Utomhusodling stannar vid säsongsgränsen även när en längre horisont är vald. Food & Energy är oförändrad. GitHub är projektets huvudkälla. Sites uppdateras inte automatiskt.

## Starta lokalt

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory web
```

Öppna [Crops](http://127.0.0.1:8000/) och [Food & Energy](http://127.0.0.1:8000/food.html). Ingen byggprocess. Externa bilder kan kräva nätverk.

## Tester

```sh
node --test
```

## Börja här

- [Överlämning och startprompt](docs/HANDOFF.md)
- [Plan, krav och aktuell fas](docs/PLAN.md)
- [Testfall](tests/SCENARIOS.md)
- [Källor, kända fel och referenskod](docs/SOURCES.md)
- [Arbetsregler för agenter](AGENTS.md)
