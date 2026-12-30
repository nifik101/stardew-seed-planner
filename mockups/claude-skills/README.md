# Såfönstret

C2, Såfönstret, är vald funktionsbas för stardew-seed-planner. Beräkningarna ligger i `web/`.

## Starta

Från repots rot:

```bash
python3 -m http.server 8123 --bind 127.0.0.1
```

Öppna sedan <http://127.0.0.1:8123/mockups/claude-skills/>. Det går också att öppna `index.html` direkt som fil.

## Testa

`node --test` från repots rot kör även prototypens tester i `mockups/claude-skills/tests/`.

## Idén

Ett frököp är två datum: när pengarna lämnar kassan och när du behöver dem igen. Därför är skärmen en gemensam tidsaxel med två flikar att dra i, **Så** och **Pengar**. Fönstret mellan dem är den tid pengarna får arbeta. Allt räknas om medan du drar.

Formspråket kommer från såkalendern på baksidan av en fröpåse: en mättad säsongsfärg, ett vitt fönster och staplar för växttid. Färgerna har fasta roller. Grönt växer, rött är betalt och brunt är guld som ligger i jorden.

Frågorna besvaras i den här ordningen:

1. **Vad ska jag köpa?** Köplappen säger till exempel "Köp 37 Blueberry", vad det kostar och när insatsen är tillbaka.
2. **Vad händer med pengarna?** Kurvan visar kassan över marken och bundet guld under den.
3. **Hade ett annat datum ändrat svaret?** Bandet "Bäst val per slutdag" visar vinnaren för varje slutdag. Med 3 000 g och 60 rutor på sommaren byts den åtta gånger.
4. **Vad är alternativet?** Upp till två grödor kan läggas som linjer i samma kurva.
5. **Vad begränsar mig, och kan det vänta?** Köplappen visar vad mer guld, fler rutor eller fler maskiner ger, och vad varje dags väntan kostar.

## Så påverkade varje skill resultatet

| Skill | Vad den ändrade |
|---|---|
| Interface Design | Krävde ett eget uttryck ur ämnet i stället för en standardpanel. Det gav två datum som grundstruktur, fröpåsens såkalender som formspråk och köpet som första svar. Period, ROI och kassaflöde per dag slutade vara ingångar. |
| Prototype | Tre engångsvarianter jämfördes: rankad lista, gemensam tidsaxel och spridningsdiagram. Tidsaxeln vann och lånade listans raka köpsvar. Ingen variant visade att vinnaren byts med datumet, så bandet lades till. En logikkontroll visade också att två datum ger samma siffror som dagens säsongsläge. Varianterna är kasserade. |
| Impeccable | Styrde färgvärld, typografi och listan över mönster att undvika. En fristående designgranskning gav 20 av 40 poäng och 28 fynd. Den ledde till synlig dra-instruktion, synliga jämförknappar, tydligare rubriker, felmeddelanden i klartext, fler kolumner i litet fönster och en upplysning om maskinpris. Den automatiska skanningen gav noll träffar och optikmätningen en, som rättades. |
| Emil Design Engineering | Reglagen följer pekaren 1:1 och landar på 180 ms. Rader byter plats på 220 ms, eller 110 ms under dragning. Tangentbordsändringar animeras inte alls. Siffror och kurvor animeras aldrig. Hovring gäller bara riktig pekare, och reducerad rörelse tar bort förflyttningarna. |
| Playwright CLI | Hittade fel som inte syntes i koden: en stilkrock som sköt arbetskolumnen ur linje, rader som bröts fel i smalt fönster, dagar som skrevs över varandra vid 112 dagar och ett drag som missade när sidan just laddat. Granskningen av bilderna avslöjade också att ROI och arbetsdagar räknades förbi slutdagen medan vinsten inte gjorde det. |

### Avvikelser

- Impeccables lottdragning av designriktning kräver att användaren själv svarar på en fråga om användningsdata. Jag svarade inte åt Jonas. Riktningen togs fram för hand med samma metod.
- Impeccables interaktiva beslutssida hoppades över, eftersom uppdraget säger att designval inte ska godkännas löpande.
- Granskningens designdel gjordes av en separat agent. Den automatiska delen körde jag själv, inte en andra agent.
- Fynd jag inte följde: klick på bandet flyttar fortfarande slutdagen, eftersom bandet handlar om datum. Ultrawide visar fortfarande hela köplappen, eftersom rubriken ligger överst och bredden finns. Villkor är fortfarande en panel, men den är stängd från början. Ingen ångra-historik och inga kortkommandon är byggda.

## Styrkor och svagheter

**Styrkor.** Köpsvaret syns direkt. Tidens betydelse går att känna genom att dra. Alla vyer läser samma händelser, så siffrorna säger inte emot varandra. Okända fröpriser visas i en egen grupp och rankas aldrig.

**Svagheter.** Formen utgår från en gröda per plan, precis som motorn. En blandad åker kräver ny motorlogik. Diagrammet är tätt vid 112 dagar, och smala bitar i bandet saknar då symbol. I litet fönster ligger detaljerna i ett ark i nederkanten. Den starka säsongsfärgen är ett tydligt ställningstagande som inte passar alla.

## Vad som är äkta och vad som är simulerat

**Äkta.** Alla belopp på Odla kommer från `web/ledger.js`, `web/economy.js` och `web/artisan.js`. Det gemensamma förädlingsvalet, maskinparken och sökningen "Bäst per gröda" hanteras i `web/processing.js`. "Vad bromsar?" visar vilken begränsning som slog till. Jämförelserna där och "Kan det vänta?" är samma motor körd igen med ett ändrat värde och samma förädlingsval. Äta använder samma formler som `web/food.js` på en utdragen kopia av dess data. Kopian görs med `node mockups/claude-skills/tools/extract-food.js`.

**Förenklat eller simulerat.**

- Inget sparas. Omladdning återställer allt.
- "I jorden" är en visning som prototypen bygger: kostnaden för de omgångar som ännu inte gett sin första skörd.
- Rå och förädlad försäljning delar inställning för butik eller leveranslåda. Dagens planerare har två val.
- Valet att återinvestera förädlade intäkter separat är inte utbrutet.
- Eget frölager finns bara för jordgubbar och Parsnip-gåvan.
- Maskinernas inköpspris ingår inte, eftersom motorn saknar det.
- Mobil är medvetet bortvald och inte testad.

## Var dagens funktioner hamnar

| I dag | I Såfönstret |
|---|---|
| Säsong | Knapparna uppe till höger |
| Dag, period och horisont | De två flikarna, plus sikt under Villkor |
| Startkapital och maxrutor | Meningen överst |
| Önskat antal | Ersatt av rutor |
| Sök, sortering och tabell | Raderna under diagrammet |
| Frökälla, år och lager | Villkor, Handla |
| Plats, gödsel och kvalitet | Villkor, Jorden |
| Nivåer och yrken | Villkor, Min bonde |
| Säljsätt och återinvestering | Villkor, Sälja |
| Kassagraf | Kurvan |
| Arbetskalender | Köplappen, Arbetsinsats och Dag för dag |
| Förädling | Raden ovanför diagrammet för alla grödor, med "Bäst per gröda" och val av mål, och köplappen, Förädla, för en enskild gröda |
| Detaljrutans siffror, källor och wikilänkar | Köplappen, Siffror |
| Food & Energy | Vyn Äta |

## Iakttagelser om motorerna

Motorn prövar gödsel och årsspärrar vid varje sådd sedan [PR #8](https://github.com/nifik101/stardew-seed-planner/pull/8). Prototypen skickar därför gödselvalet oförändrat.

Priserna på Night Market gäller i motorn året om. Prototypen går runt det i `js/model.js`.

## Rättigheter

Typsnittet Familjen Grotesk har licensen SIL OFL 1.1, se `fonts/OFL.txt`. Växtsymbolerna är egna. Inga spelbilder används.
