# Fas 5 · Stardew Seed Planner

> **Historiskt designunderlag.** Efter detta valdes C2 (Såfönstret, PR #7) som funktionsbas och #9–#11 slutfördes. Uppdraget om nya B-mockups nedan gäller inte längre. Slutlig layout är öppen; nästa steg är Jonas praktiska test och därefter [#12](https://github.com/nifik101/stardew-seed-planner/issues/12). Se [aktuellt i PLAN.md](PLAN.md#aktuellt).

## Beslutad riktning

**B – Stardew Analytics med inslag från A och C.** Riktningen är vald. Layouten ska prövas i mockups. Huvudfrågan är vilken gröda spelaren har råd och tid att odla, när pengarna kommer och om förädling lönar sig.

- **B styr arbetsytan.** Tydlig visuell hierarki, kompakt sorterbar tabell, högerställda siffror med fast teckenbredd, enhetliga g- och procentformat. Prioritera jämförelse när sidan ligger bredvid spelet.
- **A ger spelkänsla.** Pixeltypografi i rubriker, diskreta träkanter, varma pergamentytor och små tydliga grödikoner. Använd lättläst text i kontroller, tabeller och diagram.
- **C ger plats och årstid.** Ett lågmält pixellandskap i sidhuvud eller marginaler som följer vald säsong. Låt siffror och diagram ligga på lugna, ogenomskinliga ytor.
- [Stardew Profits](https://thorinair.github.io/Stardew-Profits/) är visuell referens. Använd egna eller licensierade illustrationer och typsnitt. Ange källa och licens för nya resurser. Skilj vinst och förlust även med tecken och text.

## 5A · Uppdrag till Cursor nu

Skapa tre jämförbara, klickbara mockups av **Crops** inom samma designriktning. Arbeta i en separat branch från aktuell main. Lägg prototyper och en gemensam startsida i `mockups/`. Lämna `web/`, beräkningsmotorerna och Sites oförändrade. Öppna en PR med förhandsbilder, lokal startinstruktion och en kort rekommendation. Stanna för layoutval före implementation.

| Förslag | Layout att pröva | Vad vi vill utvärdera |
|---|---|---|
| B1 | Kompakt inställningsrad över fullbred tabell. Detaljer expanderar under vald rad. | Hur många grödor går att jämföra samtidigt? |
| B2 | Fällbar vänsterpanel för inställningar, tabell i mitten och detaljpanel till höger. | Kan man ändra budget och följa vald gröda utan att tappa överblicken? |
| B3 | Tabell och synkroniserad tidslinje under den, med kalender och diagram som växlande vyer. | Hur lätt syns väntetid, arbetsdagar och likviditet? |

Behåll samma färger, typografi, innehåll, startdata och sortering i alla tre. Återanvänd komponenter. Anpassa till smal vy genom att fälla undan kontroller och öppna detaljer separat. Undvik att krympa tabelltexten.

### Innehåll och klickflöde

1. Visa säsong, startdag, kapital, maximala rutor och önskat antal plantor direkt. Visa faktiskt antal, begränsning och pengar kvar. Samla frökälla, lager, Farming, professions, kvalitet, gödsel, odlingsplats, betalningssätt och återinvestering i en utfällbar panel.
2. Visa fyra rekommendationer med gröda och värde. Högst prognostiserad nettovinst, högst prognostiserad ROI, bäst kassaflöde inom perioden och snabbast återbetalning. Visa tydligt när inget alternativ kvalificerar sig.
3. Behåll tabellsortering och visa varför ett alternativ inte hinner mogna. Visa även tillgänglig yta och kostnad när kapitalet begränsar köpet. Använd jämförande staplar där de underlättar avläsning.
4. Klicka på Potato. Visa investering, inbetalningar, periodens kassaflöde, saldo vid periodslut, väntande betalningar, slutvinst och ROI. Märk dag 28 i saldokurvan. Skilj senare betalningar visuellt från säsongens resultat.
5. Jämför råförsäljning med förädling. Synkronisera slider och heltal per skörd. Visa maskinantal, kö, merintäkt och sista betalningsdag. Växla mellan odlingskalender och produktionskalender med sådd, skörd, omplantering, maskinstart, färdig produkt och betalning. Summera arbetsdagar.
6. Minsta klickbara flöde i alla tre är att sortera, välja Potato, växla mellan 0 och 100 % förädling och läsa av förändringen i graf och kalender. Märk övriga statiska kontroller tydligt. Bygg ingen ny simulator.

### Gemensam kontroll

Använd samma underlag från `Ledger.planScenario` som applikationen använder. Förberäknade exempel från motorn går bra. Läs `tests/period.test.js`. Använd vår dag 1–28, 5 000 g, 15 rutor, 15 önskade plantor, Pierre, normal kvalitet, direktbetalning, återinvestering och en Preserves Jar. Vid 100 % Potato ska nuvarande modell visa **−1 320 g under våren**, **3 680 g i saldo dag 28**, **10 920 g senare** och **9 600 g i slutvinst**. Kontrollera även att 50 % av 20 skördade enheter motsvarar 10.

Kontrollera rätt branch i webbläsaren. Visa varje layout på laptop och med vald gröda. Kontrollera även mobil, halv skärmbredd och bred skärm. Kontrollera läsbarhet, tangentbord och att tabell, kort och graf visar samma belopp. Beskriv vad som faktiskt har testats.

## Följande etapper

- **5B – informationsstruktur.** Efter layoutval, bestäm hur Dashboard, Crops, Artisan Goods, Calendar, Food & Energy och Player Profile nås. Pröva vilka som fungerar bättre som paneler eller flikar än separata sidor.
- **5C – implementation.** Inför vald layout i befintlig app. Behåll beräkningslogik och sparad profil. Koppla funktionerna till riktiga data. Kör `node --test` och kontrollera båda befintliga sidorna.
- **5D – användartest.** Prova ett verkligt säsongsval bredvid spelet. Kontrollera om spelaren snabbt förstår vad som går att köpa, när investeringen betalar sig och vad som kräver mest arbete. Prioritera hinder som påverkar beslutet.
