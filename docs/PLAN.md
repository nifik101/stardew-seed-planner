# Projektplan

## Aktuellt

**Status 2027-01-01:** Samtliga initierade implementationsetapper för MVP är genomförda på main. Fas 1–4 samt C2 (#7), #8 och #9–#11 (PR #13–#15) är mergade. Endast [#12](https://github.com/nifik101/stardew-seed-planner/issues/12) är öppet; det är medvetet uppskjutet till efter Jonas praktiska test. C2 (Såfönstret) är vald funktionsbas, inte ett slutligt layoutbeslut. GitHub är huvudkälla. Se [HANDOFF](HANDOFF.md) för startinstruktion och kodkarta.

**Nästa beslutade steg:** Jonas provar faktisk säsongsplanering i C2: välj säsong/datum, egen kassa, rutor, frökällor, gödsel och verkligt maskinantal. Jämför rått, globalt förädlingsval och Bäst per gröda. Bedöm köp, antal, saldo på slutdagen, senare betalningar och arbetsinsats. Efter återkopplingen genomförs #12 utan kodändringar: oberoende UX-granskning på laptop och bred skärm, därefter layoutbeslut. Ingen ny funktionsfas före testet.

**Oberoende kontroll 2027-01-01:** kodcommit [e4b7087](https://github.com/nifik101/stardew-seed-planner/commit/e4b70874e5c199f9e1bbd3ad64eb1ac86c4c039f), hämtad från GitHub. 40 textfiler matchade Git-blobbarnas SHA; `node --test` gav 265 godkända, 0 fel; JS-syntax kontrollerad. [GitHub Actions](https://github.com/nifik101/stardew-seed-planner/actions/runs/52795876575) grön för samma commit. Ingen ny testkod, ingen ny browser- eller spelregelverifiering. Cursor rapporterade desktopkontroller i #15. MVP är redo för praktiskt användartest, inte ett påstående om felfrihet.

**Kontrollfall:** 15 Potato, 5 000 g, vår dag 1, 100 % förädling, en Preserves Jar och direktbetalning ger −1 320 g under våren och 9 600 g i slutvinst.

## Framtida förslag – inte beslutad implementation

| Förslag | Status / villkor |
|---|---|
| Oberoende UX-granskning | Beslutad, #12, först efter Jonas test; inga kodändringar. |
| Layout och informationsstruktur | Öppet beslut efter granskning. Äldre designförslag i DESIGN är historiska; C2:s funktioner ska bevaras. |
| Gemensam spelarprofil, lokalt sparade namngivna scenarier och jämförelse sida vid sida | Framtida förslag i #12. Se fördjupningen nedan. Inte MVP. |
| Farm Optimizer – blandade grödor med delad mark, kassa och maskiner, antal och planteringsdatum | Framtida förslag i #12 och ursprunglig plan; #11 är klar men praktiskt test och fungerande enskilda scenarier krävs före nytt beslut. |
| Arbetsinsats som jämförelseparameter | Delvis genomfört i #11 (arbetsdagar, tillfällen/enheter och maskinåtgärder). Direkt jämförelse av faktiska åtgärder och vinst per arbetsmoment återstår som förslag. |
| Resursanpassade nyckeltal och rekommendationer | Delvis genomfört i #11 (periodnetto som standardmål och faktisk begränsning i detaljvyn). Automatisk koppling från begränsande resurs till relevant nyckeltal är ett framtida förslag. |
| Seed Maker och frölager över flera säsonger/år | Äldre planförslag, inte beslutat. |
| Fullständigare spelregler (butiksdagar/öppettider, Oasis/Traveling Cart, bevattnat ris/taro, gradvis återplantering, maskinkostnad) | Kända avgränsningar; prioriteras bara om de påverkar verkliga odlingsbeslut. |
| Bättre optimering (varierande andel/antal per skörd, fler förädlingsvägar, Cask-tid/lagringskvaliteter) | Kända avgränsningar i #11; inte en ny arbetsorder. |
| Bevara funktioner från äldre vy vid eventuell C2-vidareutveckling | C2 sparar inte inställningar, använder rutor i stället för separat önskat antal och saknar separat Cash Flow per day-kolumn samt separata försäljningssätt för rått/förädlat. Bedöm om återinförande behövs utifrån användartestet. Äta använder kopia av äldre matdata; gemensam datakälla är ett möjligt senare förbättringsarbete. |
| Flytta C2 till en ordinarie appväg / uppdatera publicerad version | AI-förslag efter användartest om det behövs; ingen deployment beslutad. |

### Fördjupning av framtida förslag och tidigare prioritering

Nedanstående är de sju utvecklingspunkter som återfördes till projektplanen 2027-01-01. De är dokumenterade för att kunna tas upp efter praktiskt användartest; tillägg i planen är **inte** ett godkännande att börja implementera.

#### 1. Farm Optimizer

Målet är att besvara **Vad ska jag plantera, hur mycket och när, utifrån mina faktiska resurser?** Ett scenario med t.ex. 10 000 g, 100 rutor, 10 Kegs och 5 Preserves Jars ska kunna jämföra kombinationer av grödor som delar samma kassa, mark och maskinpark. En grödas tidiga intäkter kan finansiera nästa investering, medan andra grödor håller maskinerna sysselsatta. Ta därför hänsyn till planteringsdatum, återinvestering, verkliga betalningsdagar och gemensam maskinkapacitet. Börja enkelt om förslaget godkänns; ingen avancerad matematisk gårdsoptimering före ett konkret behov.

Tidigare beslut var att avvakta #11. #11 är nu klar, men MVP:s senare beslut om praktiskt säsongstest före nya funktioner gäller fortfarande. Farm Optimizer är ett framtida, separat uppdrag.

#### 2. Arbetsinsats som jämförelseparameter

#11 visar redan arbetsdagar, tillfällen och mängder för sådd, skörd och maskinhantering, men arbetsinsats är inte ett eget optimeringsmål. Förslag: gör det möjligt att jämföra den praktiska arbetsbördan mellan alternativa odlingsplaner, med utgångspunkt i befintliga händelser och antal faktiska åtgärder. Skilj planterade/skördade enheter och laddade/hämtade satser från distinkta arbetstillfällen; automatisk färdigställning är inte spelararbete.

Exempel på avvägning: 40 000 g netto med 600 planteringar, 6 skördetillfällen och 300 maskinhanteringar jämfört med 38 000 g, 100 planteringar, 3 skördetillfällen och inga maskinhanteringar. Det andra kan vara mer praktiskt om spelaren vill prioritera gruvor eller fiske. Inga uppskattade arbetstimmar, rörelsesimuleringar eller avancerade poängsystem krävs. Enhetliga definitioner och direkt jämförelse prioriteras före eventuell egen optimeringsfunktion.

#### 3. Begränsande resurser och nyckeltal

**Beslutat och genomfört:** högst netto inom vald period är standardmålet. ROI och slutlig vinst är alternativa mål; detaljvyn redovisar faktisk begränsning (kapital, rutor, önskat antal, frölager, tid eller kö). ROI kan vara hög för en liten investering utan att ge mest pengar; det ska inte misstolkas som att högst ROI alltid är bäst.

**Framtida förslag:** identifiera vilka resurser som faktiskt begränsar jämförelsen och framhäv relevant resurseffektivitetsmått utan att automatiskt byta standardmålet eller dölja absoluta belopp.

| Begränsande resurs | Föreslaget kompletterande nyckeltal |
|---|---|
| Pengar | ROI (tillsammans med periodnetto och kassans utveckling) |
| Odlingsrutor | Nettovinst per ruta |
| Återstående dagar | Nettovinst per ruta och dag |
| Maskiner | Merintäkt per maskindag |
| Spelarens tid | Nettovinst per arbetsmoment |

Bestäm vid eventuell implementation tydliga perioder och nämnare, och visa odefinierade mått vid noll eller okänd nämnare. Exempel: 500 g investerat och 2 000 g nettovinst ger 400 % ROI; 8 000 g och 12 000 g nettovinst ger 150 %. Vilket alternativ som är relevant beror på spelarens resurser och mål.

#### 4. Gemensam spelarprofil och sparade scenarier

Bygg vidare på den lokala profillagring som finns i den äldre vyn; C2 sparar ännu inte val vid omladdning. Förslaget är en gemensam spelarprofil samt lokalt sparade, namngivna alternativ med sina egna förutsättningar: år/säsong/datum, kassa, mark, maskinpark, gödsel, yrken, plats och övriga kalkylval. Jämför två scenarier sida vid sida med samma tydliga resultatdefinitioner (periodnetto, saldo, senare betalningar, ROI och arbetsinsats).

Exempel: **Min gård – Year 1 Winter**, **Planering – Year 2 Spring**, **Om jag köper 20 Kegs**, **Om jag väljer Artisan**, **Om jag investerar i växthuset**. Ändringar i ett hypotetiskt alternativ ska inte skriva över spelarens grundprofil. Detta ska vara lokalt i första hand, utan konto, databasserver eller molnsynkronisering.

#### 5. Arbetsmodell och ansvar

Föreslagen/etablerad ansvarsfördelning för fortsatt arbete (arbetsmodell, inte ett nytt implementationsuppdrag):

| Ansvar | Vem |
|---|---|
| Produktvision och prioriteringar | Jonas |
| Projektledning och krav | ChatGPT/projektledande agent |
| Implementation | Cursor |
| Automatiska körningar av befintliga tester | GitHub Actions |
| Oberoende logikgranskning | ChatGPT/projektledande agent |
| Oberoende designgranskning | Claude eller annan agent |
| Praktisk användarutvärdering | Jonas |

Målet är att undvika onödiga granskningsomgångar och prioritera fel som påverkar köp, datum, rangordning eller saldo. Den permanenta regeln om bekräftade beräkningsfel finns **redan** i [AGENTS.md](../AGENTS.md): reproducera via användarens kalkylväg, härled förväntat värde från spelregel eller oberoende räkneexempel, lägg till regressionstest och kör befintlig testsvit. Den infördes i samband med #9; ingen ny ändring av regeln behövs.

#### 6. Utanför nuvarande scope

Följande ska inte påbörjas nu och är inte automatiskt godkända framtida uppdrag:

- Användarkonton, databasserver eller molnsynkronisering.
- Fullständig simulering av spelarens rörelsemönster.
- Stöd för alla tänkbara moddar.
- Avancerad matematisk gårdsoptimering.
- Ytterligare designkoncept innan funktioner och praktiska användarbehov har utvärderats.

#### 7. Prioritering och beslutspunkt

| Uppgift från den tidigare prioriteringen | Aktuellt läge |
|---|---|
| 1. Korrigera faktiska beräkningsfel (#9) | Klart |
| 2. Global förädling (#10) | Klart |
| 3. Optimal förädling per gröda (#11) | Klart |
| 4. Arbetsinsats och begränsande resurser | Delvis klart via #11; ytterligare jämförelser/nyckeltal är förslag |
| 5. Sparade scenarier och jämförelser | Förslag |
| 6. Praktiskt test under en spelsäsong | Nästa beslutade steg |
| 7. Oberoende UX-granskning (#12) | Beslutad efter säsongstestet |
| 8. Slutlig frontend och design | Planerad inriktning; invänta layoutbeslut |
| 9. Farm Optimizer | Framtida förslag |

**Gällande arbetsordning efter #11:** Praktiskt användartest före ny funktionsfas, därefter #12 och bedömning av vilka förslag som ger mest nytta. Den äldre numreringen ovan är bevarad för spårbarhet, inte en instruktion att genomföra punkt 4–5 före testet. Jonas beslutar vilka eventuella funktioner som därefter prioriteras och när slutlig frontend ska införas.

Tidigare avvisat P01 (separata filter för säsongsöverlevnad och återväxt) är inte ett uppdrag. Befintligt periodval och säsongsregler bevaras.

Nedan följer historiken och detaljer om genomförda faser. Äldre statusrader beskriver sin respektive tidpunkt, inte dagens status.

## Bäst per gröda · ärende 11

Byggt på `main` 7ef83f7. Sökningen ligger i `web/processing.js`, utan DOM, och varje alternativ räknas med `Ledger.planScenario`.

- Läget ”Bäst per gröda” har tre mål: mest pengar på slutdagen (netto inom perioden, standard), högst slutlig vinst och högst ROI. Tabell, band och köplapp följer målet. Varje rad visar metod, antal per skörd, andel, skillnad mot rått, pengar som kommer senare och sista betalningsdag.
- Per gröda jämförs rått med en förädlingsväg i taget och ett fast antal per skörd. Upp till 20 satser per skörd, eller 40 när planen är liten, prövas alla fasta antal. Begränsar kapitalet skörden söker motorn bara upp till vad pengarna kan räcka till. Större fall märks ”bäst av testade alternativ” och listar de prövade antalen under Förädla.
- Efter granskning av PR #15 förfinar sökningen flera metoder och prövar vad maskinerna hinner till slutdagen. I 1 200 slumpade fall med 21–160 rutor, som inte användes för att ställa in sökningen, missade den det bästa fasta antalet 5 gånger (0,4 %, tidigare 102 eller 8,5 %). Netto 3 av 600, slutlig vinst 2 av 400, ROI 0 av 200. Största missen var 2,1 % (150 g), tidigare 23 %. Snittet över alla fall är under 0,01 %. 119 av fallen söks nu fullständigt.
- ROI visas som odefinierad vid noll eller okänd kostnad. Finns bara gratis frön säger köplappen att det saknas ROI att jämföra. Grödor med okänd kostnad rangordnas inte.
- Handräknat med 4 Potato och en Preserves Jar: rått dag 8 (120 g), 2 av 4 dag 12 (380 g), alla 4 dag 20 (640 g). Dag 11 byter fyra Keg vinnaren från Preserves Jar till Keg (520 g).
- Köplappen visar vilken begränsning som slog till (kapital, rutor, önskat antal, frölager, tid, kö) och arbetsinsatsen som tillfällen och mängd. Maskinens automatiska färdigställande räknas inte.
- Bandet ”Bäst val per slutdag” räknar egna planer för de slutdagar där en kortare plan inte är början av den långa. Fallet med Speed-Gro i växthuset visar nu Cranberry (36 669 g) dag 26 med Dehydrator och Starfruit (36 000 g) utan förädling.
- C2 använder kompakta planer som slår ihop maskinhändelser per dag. Resultaten är oförändrade. Tid per ändring i Chrome, samma prov före och efter: växthus 120 rutor, 20 Keg, Hops vald, 112 dagar från 9,5–9,8 s till 0,22 s och 56 dagar från 2,4–2,5 s till 0,08 s. Gården med 500 rutor från 1,7 s till 0,07 s. Startläget från 0,15–0,20 s till 0,02 s.
- **Status 2026-12-30** · `node --test tests/issue11.test.js`: 25 tester, 0 fel. Hela sviten `node --test`: 265 tester, 0 fel. I Chrome på desktop stämde rader, rangordning, band och köplapp med motorn för alla tre målen. Sites är oförändrad.
- **Kvar** · Slutlig vinst och ROI saknar bortre tidsgräns, så Keg → Cask med få Cask kan vinna med betalningar många år fram. Sökningen prövar ett fast antal per skörd, inte procent eller olika antal för olika skördar, och bara den valda lagringskvaliteten. En procentsats kan i enstaka fall ge mer än något fast antal. Den begränsade sökningen kan missa det bästa antalet, och planer över 4 000 skördade enheter får en glesare sökning som stickprovet inte täcker. ”Kan det vänta?” och jämförelserna i ”Vad bromsar?” behåller radens val. I en växthusplan på 112 dagar tar sökningen 0,3–0,6 s, och 1,0–1,3 s tills bandet är klart. Valen sparas inte vid omladdning.
- **Nästa steg** · Jonas säsongstest. Inget arbete på #12 före det.

## Gemensamt förädlingsval · ärende 10

Byggt på `main` 36e896a, där PR #13 och PR #7 är sammanslagna. Integrationskontrollen före ändringen gav 207 godkända tester, och C2 visade motorns belopp.

- Ovanför jämförelsen i C2 väljs sälj rått, Preserves Jar, Keg, Dehydrator eller Keg → Cask för alla grödor. Rader, rankning, kurva, band, köplapp och detalj räknas om direkt. Varje rad visar produkt och faktisk metod.
- Saknas recept säljs grödan rå och raden märks. Varken `web/ledger.js` eller `web/app.js` byter längre maskin.
- Varje maskintyp har ett eget antal. Noll ger ingen kapacitet och grödan säljs rå med en märkning. Startvärdet är 5 av varje, samma som C2 använde tidigare.
- Keg och Cask har separata köer. Keg blir ledig när drycken hämtas, och drycken väntar om alla Cask är upptagna. 3 Melon med 1 Keg och 3 Cask blir klara dag 47, 53 och 60. Med 3 Keg och 1 Cask blir de klara dag 47, 75 och 103.
- Den gemensamma andelen gäller varje faktisk skörd: 25 % av 20 Potato är 5 och av 100 är 25. Detaljen har procent eller fast antal per gröda. Ett nytt gemensamt val av metod eller andel ersätter alla radval. Ändrat maskinantal och ändrad lagringskvalitet behåller dem.
- Detaljen redovisar förädlat, rått, ofullständiga satser och kö. Maskintiden visas per sats, till exempel 2,5 dagar för Preserves Jar. Datum efter ett årsskifte visar året.
- Besluten ligger i `web/processing.js`, utan DOM, och anropar `Ledger.planScenario`. Bandet per slutdag läses ur en plan per gröda.
- **Status 2026-12-30** · `node --test tests/issue10.test.js`: 23 tester, 0 fel. Hela sviten `node --test`: 235 tester, 0 fel. I Chrome på desktop stämde rader, köplapp, kurva och siffror med motorn. Sites är oförändrad.
- **Kvar** · Valen sparas inte vid omladdning. Mycket stora fält och långa växthusperioder med förädling av alla grödor tar omkring en sekund att räkna om. Den äldre vyn i `web/` har ett gemensamt antal för Keg och Cask och sparar fortfarande andelen som fast antal. Oasis och Traveling Cart väntar.

## Maskintid och kalkylfel · ärende 9

Reproducerat via `Ledger.planScenario` mot `main` a2482f5.

- Varje maskin behåller sin tid i minuter över alla skördar. En Preserves Jar från dag 7 hinner 8 satser till dag 28 (tidigare 10). Kontrollfallet med 15 Potato ger −1 320 g under våren, 3 680 g i saldo dag 28, 10 920 g senare och 9 600 g i slutvinst. Sista betalning dag 157.
- En Keg hinner 9 Coffee samma dag. Den tionde blir klar 02:00 och hämtas nästa morgon. Dehydrator är klar nästa morgon. Vinst per maskindag bygger på faktisk maskintid.
- Cactus Fruit växer bara i växthus och på Ginger Island. Sweet Gem Berry får ingen Tiller-bonus och kan inte förädlas. Egg Festival säljer bara på våren, även för växthusodling. Eget lager fungerar som förut.
- Artisan-bonusen avrundas med heltal: Potato Juice 252 g, Dried Starfruit 7 910 g. Artisan går nu att välja i `web/index.html`. Perioder över 400 dagar avvisas med en förklaring.
- 1 Unmilled Rice i Keg ger 1 Juice på 6 000 minuter för 67 g, 93 g med Artisan (tidigare 2 Vinegar för 200 g).
- `unfinishedProcessed` räknar råvaror även för recept som tar fem, alltså Dehydrator och Coffee.
- **Status 2026-12-30** · `node --test tests/issue9.test.js`: 24 tester, 0 fel. Hela sviten `node --test`: 203 tester, 0 fel. Sites är oförändrad.
- **Kvar** · Cask-kedjan och det tysta maskinbytet är rättade i ärende 10. Oasis och Traveling Cart väntar.

## Tillgänglighet för gödsel och år 2-frön

Rättad efter reproduktion mot `main` 233f482. Ledger tillämpade Speed-Gro även när `fertilizerOffer` sade att gödseln inte gick att köpa. Hyper Speed-Gro saknade guldpris och läckte som 0 g i kassan. Garlic, Red Cabbage, Artichoke och Unmilled Rice köptes hos Pierre redan år 1 trots att butiken säljer dem från år 2.

- Parsnip dag 1 år 1, 500 g, 60 rutor, Deluxe Speed-Gro: tidigare 7 320 g, nu 4 620 g, samma som utan gödsel. Växttid 4 dagar. Ingen gödselkostnad.
- Speed-Gro vår dag 1 år 1 utan lager förkortar inte första sådden. Från dag 15 kan den köpas för 100 g. Eget lager ger fortfarande 3 dagar.
- Hyper Speed-Gro utan lager ger okänd kostnad, inte 0 g. Receptet kostar 30 Qi Gems; det räknas inte om till guld.
- År 1 spärrar Pierre- och Night Market-köp av Garlic, Red Cabbage, Artichoke och Rice Shoot. År 2 fungerar köpen. Blueberry år 1 är oförändrad.
- Efter granskning av PR #8 dras kända frökostnader från kassan även när gödselkostnaden är okänd (Hyper Speed-Gro och Deluxe Fertilizer). Första köpet, pengar kvar, första återbetalningsdag, saldokurva och extra nettovinst vid förädling visas då som okända. Texten vid Speed-Gro anger när en plan från vår dag 1 köper gödseln senare. Hjälptexten i Crops beskriver år 2-spärren.
- Gödsel köps en gång per ruta och ligger kvar resten av säsongen, med samma växtbonus vid omsådd. Budgeten reserverar bara gödselpengar för rutor utan gödsel. Utomhus försvinner gödseln vid säsongsbyte, utom under en gröda som står i jorden och överlever in i nästa säsong. I växthuset och på Ginger Island ligger den kvar. `Economy.calculate` och `Ledger.planScenario` delar regeln, även för Speed-Gro som köps efter dag 15. 10 Parsnip från vår dag 1 år 1 med Speed-Gro: ett köp för 1 000 g dag 17, sju skördar, kostnad 2 400 g och netto +50 g (tidigare 4 400 g och −1 950 g).
- **Status 2026-12-30** · `node --test tests/availability.test.js`: 54 tester, 0 fel. Hela sviten `node --test`: 179 tester, 0 fel. Sites är oförändrad.
- **Kvar** · Oasis-bussen, Deluxe Speed-Gro år 1 och Traveling Cart för år 2-frön hanteras separat. `Economy.calculate` prövar bara första sådden mot kapitalet; senare sådd förutsätter att pengarna räcker.

## Säsongsgräns vid valfri kalkylperiod

Rättad efter reproduktion på 44649f6 och 082ebf5. Rapportens slutdatum är skilt från grödans sista möjliga skördedag. `horizonDays` förlänger rapportfönstret men låter inte utomhusgrödor växa in i en otillåten säsong. Varje sådd använder scenariots fasta startdag som horisontens början.

- Yam utan bonus på hösten dag 18 ger skörd dag 28, kostnad 900 g och intäkt 2 400 g, med och utan 56 dagars horisont. Dag 19 och 20 ger ingen sådd, kostnad, skörd eller intäkt. Orsaken är att grödan inte hinner skördas. Ingen omplantering efter sista möjliga skörd. Speed-Gro kortar Yam till 9 dagar, så dag 19 hinner dag 28 medan dag 20 fortfarande inte hinner.
- Corn sommar dag 20 i flersäsongsläge ger första skörd dag 34, höst dag 6, och fortsätter till dag 54. Höst dag 20 ger ingen vinterskörd, med eller utan 56 dagars horisont.
- Greenhouse och Ginger Island behåller Yam-skörd dag 30, 40, 50, 60 och 70 vid höst dag 20 och 56 dagars horisont. Ingen extra sådd dag 70.
- Redan skördad Yam dag 28 får förädlas och betalas efter säsongen. Leveranslåda ger `paidLater` 2 400 g. Med 56 dagars rapportfönster räknas förädlingsbetalning dag 30 inom perioden.
- **Status 2026-12-29** · `node --test tests/season-boundary.test.js`: 13 tester, 0 fel. Hela sviten `node --test`: 123 tester, 0 fel. Källregel: [Crops](https://stardewvalleywiki.com/Crops), spelversion 1.6, kontroll 2026-12-29. Crops-vyn döljer horisontfältet på Farm, så 56-dagarsfallet på Farm är verifierat i motorerna. I vyn ger Yam dag 20 på Farm ingen skörd och texten ”Hinner inte skördas före periodens slut.” Yam dag 18 ger skörd dag 28, 900 g och 2 400 g. Greenhouse med horisont 56 ger fem skördar och 4 500 g. Sites är oförändrad.

**Mål** · Inför och under en säsong ska spelaren kunna jämföra realistiska alternativ, se när pengarna blir tillgängliga och bedöma arbetsinsatsen. Visa både enkel direktförsäljning och effekten av att förädla en del av skörden.

Ordningen och beräkningsprinciperna nedan är initiala tekniska förslag. Budget, separat odlingstak, återinvestering, tidslinje, delvis förädling och grafisk slutbearbetning är efterfrågade funktioner.

## 1. Rätta befintliga beräkningar

- Reproducera T1–T3 i [testfallen](../tests/SCENARIOS.md). Skilj fröpris per källa från grödans säljpris. Välj billigaste faktiskt tillgängliga erbjudande bland markerade butiker. Visa vald butik, pris och begränsningar. Skilj okänt pris, gratis lager och köpta frön åt.
- Kontrollera första skörd, återväxt, omplantering, säsongsbyte, fasta och slumpmässiga extra enheter samt avrundning. Separera basutfall och förväntat utfall. Märk ej verifierade specialfall.
- Definiera netto som intäkter minus kostnader, ROI som netto delat med totala utgifter, vinst per dag med synlig period. Visa streck vid odefinierad ROI. Skilj första skörd från hela perioden.
- Klart när T1–T3 har körbara tester, felaktiga belopp är korrigerade eller tydligt avgränsade och båda vyerna fungerar.
- **Status 2026-12-29** · Genomförd. `node --test tests/economy.test.js`: 26 tester, 0 fel. T1: Pierre 2 000 / netto 1 500 / ROI 75 %; Joja 2 500 / 1 000 / 40 %; båda väljer Pierre. T2: plantering dag 24 skördas dag 28, dag 25 ger ingen skörd. T3: Blueberry dag 14, 18, 22, 26, 12 bär, en frökostnad. Okänt pris ger streck, inte 0 g. Tabellen visar basutfall; detaljvyn visar förväntat utfall där extra skörd är verifierad. Egg Festival-jordgubbar planteras tidigast dag 13 om inte befintligt lager anges. Palsternackans startgåva är 15 frön. Crops och Food & Energy kontrollerade i webbläsare. Sites är oförändrad.
- **Kvar efter fas 1** · Joja-medlemskap, år 2-lås, Pierre utanför säsong och Traveling Cart-priser är inte modellerade. Risets bevattning, Daily Luck, Fiber 4–7 som förväntat medel och solrosens extra frön är avgränsade. Food & Energy använder fortfarande den duplicerade originaltabellen för odlingskostnad. Befintligt jordgubbslager är ett kalkylflagga, inte ett UI-fält. Meadowlands Farm utan startgåva är inte modellerad.

## 2. Anpassa till spelaren

- Säsong, startdag, startkapital, max aktiva rutor och önskat antal plantor är separata indata. Visa faktiskt antal, bindande begränsning, kostnad och pengar kvar. Jämför varje gröda med samma startläge.
- Farming, relevanta professions, Foraging där det gäller, temporära bonusar, gödselkostnad och Speed-Gro. Visa bara relevanta val. Automatisk kvalitet samt manuellt läge och enbart normal kvalitet. Spara profil lokalt med återställning.
- Farm, Greenhouse och Ginger Island med giltiga säsonger och valfri horisont. Visa alternativ som inte hinner skördas och varför. Kontrollera T4 och gränsfall där snabbare tillväxt ger en extra skörd.
- **Status 2026-12-29** · Genomförd. Granskningsfynd från PR #2 rättade (kalkyl och UI): intäkt per faktisk skörd, ingen skörd eller kostnad utan körbara plantor, kapital reserveras inte vid oskördbara datum, begränsat frölager och Egg Festival-regler (1.6, wiki 2026-12-29), fält för befintliga frön, rekommendationskort utesluter otillräckliga planer, tillgänglighet för säsongsflikar och detaljdialog. `node --test tests/economy.test.js`: 50 tester, 0 fel. Fas 3 är inte påbörjad. Sites är oförändrad.
- **Kvar efter fas 2** · Återinvestering och senare frököp hör till fas 3. **Första köpet** och **pengar kvar** följer faktiskt planterade rutor i första cykeln (frö + gödsel), inte enbart föreslaget antal när lagerbegränsning ger färre plantor. Senare cyklers köp efter gratis lager är inte åtskilt i UI utöver kalkylen. Bevattnade ris- och tarorutor, sen gödsling efter plantering, jätteskördar och C#-flyttalsfallet för vissa 10-dagarsgrödor är avgränsade. Food & Energy använder fortfarande den duplicerade originaltabellen. År 2-försäljning hos Pierre för jordgubbar är fortfarande inte modellerad.

## 3. Kassaflöde och arbetskalender

- Skapa en gemensam händelselista per scenario med tid, gröda, antal, aktivitet, belopp och saldo. Stöd flera planteringsdagar. Separera skörd, försäljning och betalning. Modellera direktförsäljning och leveranslåda.
- Återinvestering av/på. Ange om intäkter får finansiera nya köp. Visa när en plan saknar pengar. Återplantera endast när nästa skörd ryms och respektera lediga rutor, lager och betalningsdag.
- Klick på en gröda öppnar kort med investering, intäkter, nettovinst, ROI, slutsaldo och första återbetalningsdag. Visa saldokurva med in- och utbetalningar samt kalender för sådd, skörd och omplantering. Summera arbetsdagar och antal åtgärder. Kontrollera T5–T6.
- Visa separat vad som betalats inom perioden och vad som kommer senare. Samma händelser ska ge identiska belopp i tabell, kort, graf och kalender.
- **Status 2026-12-29** · Genomförd och omverifierad efter integration med fas 4 och efter rättning av ledgerns lager- och festivalregler. `node --test tests/ledger.test.js`: 11 tester, 0 fel. T5: skörd dag 5, 9, 13, 17, 21, 25; sex köp; utgifter 12 000; intäkter 21 000; netto 9 000; slutsaldo 11 000; ROI 75 %; ingen ny sådd dag 25. T6: leveranslåda ger ingen betalning dag 5; nästa sådd tidigast dag 6; återinvestering av ger inget nytt köp. 0 % förädling behåller T5-beloppen. Parsnip reward med 15 gratisfrön ger 1 skörd och 525 g; 10 önskade ger två partiella cykler och 525 g. Jordgubbe dag 14 utan lager ger inget köp. Ledger använder samma anskaffnings- och lagerregler som `web/economy.js`. Sites är oförändrad.
- **Kvar efter fas 3** · Pierre stänger onsdagar och efter 17:00; det är inte modellerat. Delad omplantering samma dag som kvarvarande kassa räcker till färre plantor än önskat, medan resten väntar på nästa inbetalning, fylls inte på automatiskt nästa morgon. Befintlig `calculate()` i `web/economy.js` är kvar för fas 1–2-testerna; vyn läser `planScenario`.

## 4. Förädling och maskinkö

- Jämför alltid med samma skörd såld rå. Börja med Potato och Preserves Jar. Utöka till Keg, Dehydrator och Cask för giltiga produkter. Fertilizer påverkar odlingen före skörd.
- Synkronisera slider 0–100 % och heltalsfält per skörd. Visa faktiskt antal, resterande råvaror och avrundning. Ta hänsyn till kvalitet, receptstorlek, antal maskiner, arbetstid i spelet och kö. Ange hur ofullständiga satser hanteras.
- Egen kalender för start, färdig produkt, hämtning och betalning. Visa fördröjd likviditet, merintäkt, extra nettovinst och vinst per maskindag. Låt intäkter påverka framtida köp först när de är tillgängliga. Visa jämförelse med och utan återinvestering när nästa skörd påverkas. Kontrollera T7–T8.
- **Status 2026-12-29** · Genomförd och integrerad med fas 3. Förädlingen ligger i `web/artisan.js`, skild från DOM och utan egen saldomotor. Ledger tar emot förädlingshändelser och är den enda kassan. En delad maskinkö gäller hela scenariot. T7: 20 potatisar, 25/40/60 % och antal 5/8/12 ger 5/8/12 förädlade och 15/12/8 råa; 0 % är råscenariot; 100 % ger ingen direkt råintäkt. T8: färdigt efter 2, 4, 6 dygn i grupper 2, 2, 1; dag 4 återstår 1; merintäkt 600 g. Varje skördad enhet redovisas en gång, rå eller förädlad. Förädlingsintäkt finansierar nya köp först när betalningen är mottagen, samma regler som direktförsäljning och leveranslåda. Tabell, kort, graf och kalender läser samma händelser. Potato, vår dag 1, 15 plantor, 100 % förädling, en Preserves Jar: 60 skördade, 8 produkter betalda senast dag 28, 1 680 g inom perioden, 52 ofärdiga (rättat i ärende 9). `node --test tests/artisan.test.js`: 20 tester, 0 fel. `node --test tests/integrate.test.js`: 6 tester, 0 fel. `node --test tests/review-fixes.test.js`: 23 tester, 0 fel. Hela sviten `node --test`: 110 tester, 0 fel. Sites är oförändrad.
- **Kvar efter fas 4** · Maskintider räknas från inläggning 06:00. Omladdning antas ske direkt när spelaren är vaken. Blandad och automatisk kvalitet förädlas som normala fysiska enheter. Cask-kedjan har separata köer för Keg och Cask sedan ärende 10. Maskinkostnad och Juice som inte kan tappas är avgränsade.

## 5. Design och användarupplevelse

Följ [designplanen och uppdraget för Cursor](DESIGN.md). Granska mockups före implementation.

- Utgå från Stardew Profits visuella känsla. Landskapsbakgrund, pixeltypografi i rubriker, träpaneler och grödikoner med klarlagda rättigheter. Prioritera läsbara siffror, kontrast och tydliga markeringar även utan färg.
- Behåll sorterbar tabell. Komplettera med jämförande staplar och vald grödas detaljvy. Visa tydligt högst nettovinst, högst ROI och snabbast återbetalning. Göm avancerade inställningar tills de behövs.
- Verifiera mobil och bred skärm, tangentbord, diagrammens textalternativ samt båda befintliga sidorna.

**Senare förslag** · Blandade grödor, Seed Maker med lager inför nästa år och automatisk optimering av en hel odlingsplan. Vänta tills enskilda scenarier går att lita på.
