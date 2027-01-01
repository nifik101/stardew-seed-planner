# Stardew Seed Planner

Vilken gröda ska jag odla med mina pengar, mina odlingsrutor och min tillgängliga maskinpark – och när får jag tillbaka pengarna?

**Status 2027-01-01:** MVP:s initierade implementationsetapper är mergade: fas 1–4, C2 (Såfönstret) och ärenden #9–#11. Nästa steg är Jonas praktiska säsongstest, därefter UX-granskning enligt [#12](https://github.com/nifik101/stardew-seed-planner/issues/12). Ingen ny funktionsfas före testet. C2 är vald funktionsbas; slutlig layout är inte låst.

## Starta aktuell version

Från repots rot (ingen byggprocess):

```sh
python3 -m http.server 8123 --bind 127.0.0.1
```

- **[Såfönstret (C2) – Odla och Äta](http://127.0.0.1:8123/mockups/claude-skills/)** – börja här.
- [Äldre Crops-vy](http://127.0.0.1:8123/web/) och [Food & Energy](http://127.0.0.1:8123/web/food.html) finns kvar. De är inte den valda funktionsbasen för utveckling. Externa bilder kan kräva nätverk.

GitHub är huvudkälla; den tidigare publicerade Sites-versionen uppdateras inte automatiskt.

## För agenter

1. [Överlämning](docs/HANDOFF.md) – aktuell status, kodkarta, avgränsning och arbetsordning.
2. [Projektplan](docs/PLAN.md#aktuellt) – krav, verifiering och framtida förslag.
3. [Arbetsregler](AGENTS.md), [spelregler och källor](docs/SOURCES.md) samt [befintliga kontrollfall](tests/SCENARIOS.md) vid behov.

```sh
node --test
```

Senast oberoende omkört 2027-01-01 mot kodcommit `e4b7087`: 265 godkända, 0 fel. [GitHub Actions](https://github.com/nifik101/stardew-seed-planner/actions/runs/52795876575) var också grön för samma commit. Ny webbläsarkontroll utfördes inte vid den oberoende kontrollen.
