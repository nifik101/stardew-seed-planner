# Överlämning till Cursor / Codex

Utgå från main i nifik101/stardew-seed-planner. Den första importen innehåller oförändrad v2. Ingen ny kalkylmotor eller grafisk omarbetning har gjorts. Läs [planen](PLAN.md) för aktuell status.

## Startprompt

> Börja med att läsa AGENTS.md och aktuell fas i docs/PLAN.md. Vid första körningen, genomför endast fas 1. Starta båda sidorna och verifiera nuläget. Reproducera först prisfelet för Parsnip i tests/SCENARIOS.md. Bryt ut beräkningen från web/app.js i testbar JavaScript, korrigera prisval och skördelogik enligt planen, och behåll befintligt gränssnitt. Kontrollera relevanta speldata mot docs/SOURCES.md. Kör tester och kontrollera att Food & Energy fortfarande fungerar. Uppdatera planens status med vad som faktiskt verifierats, redovisa ändrade filer och återstående fel och föreslå nästa lilla steg. Gör ingen redesign eller publicering.

## Hitta i koden

- web/index.html och web/app.js innehåller odlingsvyn. Sök efter raw, sourceGroup, crops, calculate, sortRows och render. Läs inte hela datalistan för små ändringar.
- web/food.html och web/food.js utgör en separat sida. Undvik att ladda hela matdatabasen i agentens kontext.
- [Källor](SOURCES.md) pekar ut relevanta delar av Stardew Profits. Läs endast den del som behövs för aktuell regel.

## Suggested skills

Om installerade, använd tdd för kalkylregler, diagnosing-bugs vid avvikelser och playwright-cli för webbläsarkontroll. Spara design-taste-frontend till sista fasen. Vanliga tester och webbläsarkontroller fungerar också.
