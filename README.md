# Stardew Seed Planner

Vilken gröda ger bäst utfall den här säsongen med mina pengar, mina odlingsrutor och den arbetsinsats jag vill lägga?

**Status** · Import av [Valley Crop Ledger](https://valley-crop-ledger.naaaaah.chatgpt.site) v2. Crops och Food & Energy fungerar som utgångspunkt. Planeraren är ännu inte implementerad. GitHub är projektets huvudkälla. Sites uppdateras inte automatiskt.

## Starta lokalt

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory web
```

Öppna [Crops](http://127.0.0.1:8000/) och [Food & Energy](http://127.0.0.1:8000/food.html). Ingen byggprocess. Externa bilder kan kräva nätverk.

## Tester

```sh
node --test tests/economy.test.js
```

## Börja här

- [Överlämning och startprompt](docs/HANDOFF.md)
- [Plan, krav och aktuell fas](docs/PLAN.md)
- [Testfall](tests/SCENARIOS.md)
- [Källor, kända fel och referenskod](docs/SOURCES.md)
- [Arbetsregler för agenter](AGENTS.md)
