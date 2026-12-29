# Överlämning till Cursor och Codex

Läs AGENTS.md och Aktuellt i docs/PLAN.md på den gren som ska granskas. Kontrollera bas och senaste commit innan du börjar. Nästa uppgift är enbart [fas 5A – mockups av Crops](DESIGN.md). Vänta med ändringar i web/ tills Jonas valt layout. Behåll fungerande indata, sorterbara kolumner, kassaflöde, kalender och Food & Energy.

## Kod och tester

- web/app.js bygger scenariot och anropar Ledger.planScenario i web/ledger.js. Testa användarens resultat där. web/economy.js innehåller odlingsregler och en separat calculate som inte ensam verifierar tabellen.
- web/artisan.js räknar på förädling. Kontrollera köer över flera skördar. Periodens kassaflöde är mottagna pengar minus utbetalningar inom perioden. Prognos för vinst och ROI inkluderar senare försäljningar.
- Läs tests/SCENARIOS.md och docs/SOURCES.md vid behov. Kör `node --test`. Vid ny kalkylväg ska tidigare specialfall köras mot den vägen. Lägg till ett gränsfall för varje ny begränsning.
- Vid UI-ändringar, starta en egen lokal server från aktuell web/ och kontrollera att rätt version laddas. Jämför tabell, kort och detaljvy för minst ett berört specialfall. Kontrollera även Food & Energy. Rapportera vad som verifierats och vad som återstår.

## Suggested skills

Använd tdd för regler, diagnosing-bugs vid avvikelser och playwright-cli för gränssnittet om de finns. Design-taste-frontend kan användas i fas 5.
