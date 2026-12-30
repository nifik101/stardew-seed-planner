# Överlämning till Cursor och Codex

Läs AGENTS.md och Aktuellt i docs/PLAN.md på den gren som ska granskas. Kontrollera bas och senaste commit innan du börjar. Arbetsordningen i [ärende 9](https://github.com/nifik101/stardew-seed-planner/issues/9) ersätter äldre instruktioner om fler designkoncept. C2 (Såfönstret, PR #7) är vald funktionsbas. Efter rättelserna i #9 följer [#10](https://github.com/nifik101/stardew-seed-planner/issues/10) och [#11](https://github.com/nifik101/stardew-seed-planner/issues/11), sedan Jonas praktiska test. En agent åt gången ändrar motorn. Behåll fungerande indata, sorterbara kolumner, kassaflöde, kalender och Food & Energy.

## Kod och tester

- web/app.js bygger scenariot och anropar Ledger.planScenario i web/ledger.js. Testa användarens resultat där. web/economy.js innehåller odlingsregler och en separat calculate som inte ensam verifierar tabellen.
- web/processing.js håller det gemensamma förädlingsvalet, maskinparken och sökningen Bäst per gröda för C2 och anropar Ledger.planScenario. C2 använder `compact: true`, som slår ihop maskinhändelser per dag och ska ge samma resultat som fullständiga planer. C2 i mockups/claude-skills/ läser indata och visar resultat.
- web/artisan.js räknar på förädling. Kontrollera köer över flera skördar. Periodens kassaflöde är mottagna pengar minus utbetalningar inom perioden. Prognos för vinst och ROI inkluderar senare försäljningar.
- Läs tests/SCENARIOS.md och docs/SOURCES.md vid behov. Kör `node --test`. Vid ny kalkylväg ska tidigare specialfall köras mot den vägen. Lägg till ett gränsfall för varje ny begränsning.
- Vid UI-ändringar, starta en egen lokal server från aktuell web/ och kontrollera att rätt version laddas. Jämför tabell, kort och detaljvy för minst ett berört specialfall. Kontrollera även Food & Energy. Rapportera vad som verifierats och vad som återstår.

## Suggested skills

Använd tdd för regler, diagnosing-bugs vid avvikelser och playwright-cli för gränssnittet om de finns.
