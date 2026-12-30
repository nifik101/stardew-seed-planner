# Källor och begränsningar

## Import

Valley Crop Ledger, Sites v2, källcommit b1116141a4b82db8a210db7d4fded7377a33ea2f. Fyra filer från dist/ har flyttats oförändrade till web/. Värdspecifik konfiguration ingår inte. Externa länkar och bildreferenser ligger kvar. Kontrollera villkor inför egen publicering.

## Kända avvikelser i v2

- sourceMap filtrerar på tillgänglighet. calculate använder alltid c.seed. Även gåvor och egna frön kan därför prissättas fel.
- gold är en äldre jämförelsekolumn med dubbelt pris för många varor. Kalkylen använder goldGame. Rensa bort tvetydigheten. Kvalitetsreglaget delar idag alla enheter mellan normal och guld.
- yieldCount är fast. Sannolik extra avkastning saknas. Vissa fröblandningar saknar kalkyl. Visa täckning och undvik påhittade nollvärden.
- cash är netto över perioden. dates innehåller skördedagar relativt start. Saldo, betalningsdag och maskinkö saknas.
- Kontrollera särskilt förutsättningar för Strawberry, Ancient Fruit, Cactus Fruit och vattennära odling. Matdata är inte fullständigt granskade.

## Fas 1 · verifierat 2026-12-29

Spelversion 1.6. Kalkylen ligger i `web/economy.js`. Inga värden är gissade; overifierade priser lämnas som okända.

| Regel | Källa | Antagande |
|---|---|---|
| Parsnip Seeds Pierre 20 g, Joja 25 g | https://stardewvalleywiki.com/Parsnip_Seeds | Joja utan medlemskap |
| Pierre säsongspriser | https://stardewvalleywiki.com/Pierre%27s_General_Store | Endast säsongspris, inte 50 % utanför säsong |
| Joja-priser och sortiment | https://stardewvalleywiki.com/JojaMart | Utan medlemskap. Sunflower 125 g |
| Oasis | https://stardewvalleywiki.com/Oasis | Rhubarb 100, Starfruit 400, Beet 20, Cactus Seeds 150 |
| Night Market = Pierre-pris | https://stardewvalleywiki.com/Night_Market | Winter 15–17 |
| Strawberry Egg Festival 100 g, Spring 13 | https://stardewvalleywiki.com/Egg_Festival | Köp antas endast vår dag 13; före dag 13 planteras tidigast dag 13. Efter dag 13 utan eget lager antas ingen festivalförsäljning. UI-fält `seedInventory`. Desert Festival är ägg, inte guld |
| Parsnip startgåva 15 frön | https://stardewvalleywiki.com/Parsnip_Seeds | Gäller inte Meadowlands Farm. Senare sådd kräver köpt källa |
| Växtdagar exklusive planteringsdag, säsong 28 dagar | https://stardewvalleywiki.com/Crops | Vattning samma dag som plantering |
| Ancient Fruit 28 dagar, första skörd nästa säsong dag 1 | https://stardewvalleywiki.com/Ancient_Fruit | Kostnad okänd, inte 0 g |
| Blueberry 13+4, 3 bär, 2 % extra | https://stardewvalleywiki.com/Blueberry | Basutfall 3 |
| ExtraHarvestChance, förväntat extra p/(1-p) | https://stardewvalleywiki.com/Modding:Crop_data | Daily Luck som kan dubbla extra ingår inte |
| Potato 0,2 → 0,25 extra | https://stardewvalleywiki.com/Potato | |
| Rice 8 dagar, 6 vid vatten | https://stardewvalleywiki.com/Unmilled_Rice | Kalkylen använder 8 dagar. Förväntat 1,61 vid Farming 0 |
| Coffee Bean rörligt Cart-pris | https://stardewvalleywiki.com/Coffee_Bean | 2 500 g används inte som garanterat pris |
| Rare Seed 1 000 g vår/sommar, annars 600–1 000 g | https://stardewvalleywiki.com/Rare_Seed | Okänt pris i kalkylen |

Stardew Profits användes bara som jämförelse (`minSeedCost`, skördedagar). Deras modell sätter saknat fröpris till 0. Den regeln är inte införd. Ingen tredjepartskod är importerad.

Kvarvarande osäkerhet: Fiber 4–7 utan verifierat medel, solrosens 0–2 extra frön, silver/iridium, jätteskördar och Food & Energy-sidans egna fröpriser.

## Fas 2 · verifierat 2026-12-29

Spelversion 1.6. Kontrolldatum 2026-12-29.

| Regel | Källa | Antagande |
|---|---|---|
| T4: lägst av kapital, rutor och önskat antal | tests/SCENARIOS.md | Första köpet. Senare omplantering finansieras i fas 3 |
| Speed-Gro 10 %, Deluxe 25 %, Hyper 33 %, Agriculturist +10 % | https://stardewvalleywiki.com/Speed-Gro, https://stardewvalleywiki.com/Fertilizer, HoeDirt.applySpeedIncreases | Gödsel lagd på planteringsdagen. Återväxt förkortas inte |
| Tillväxtfaser | https://stardewvalleywiki.com/Crops | DaysInPhase summerar till sidans växttid |
| Kvalitetsformler och gödselnivå | https://stardewvalleywiki.com/Farming | Automatisk kvalitet är förväntat medel, inte garanterad drop |
| Multi-skörd: bara första enheten får kvalitetsbonus | https://stardewvalleywiki.com/Blueberry | Gäller automatiskt läge |
| Tiller 10 %, inte Coffee Bean eller Sweet Gem Berry | https://stardewvalleywiki.com/Coffee_Bean, Module:Calcsellprice | Pris avrundas nedåt |
| Wild Seeds använder Foraging och Botanist | https://stardewvalleywiki.com/Spring_Seeds, https://stardewvalleywiki.com/Foraging | Tabellpriset är fortfarande schablon |
| Basic Fertilizer 100 g och Speed-Gro 100 g från vår 15 år 1 | https://stardewvalleywiki.com/Fertilizer | Eget lager kan väljas |
| Quality Fertilizer 150 g och Deluxe Speed-Gro från år 2 | https://stardewvalleywiki.com/Fertilizer | Oasis 80 g på torsdag för Deluxe Speed-Gro |
| Deluxe Fertilizer och Hyper Speed-Gro saknar butikspris | https://stardewvalleywiki.com/Fertilizer | Okänd kostnad om de inte finns i lager |
| Hyper Speed-Gro: 33 % tillväxt, endast crafting | https://stardewvalleywiki.com/Hyper_Speed-Gro, https://stardewvalleywiki.com/Qi%27s_Walnut_Room | Receptet köps i Qi's Walnut Room för 30 Qi Gems efter att rummet öppnats. Ingredienser: 1 Radioactive Ore, 3 Bone Fragment, 1 Solar Essence. Försäljningspris 70 g är inte ett inköpspris. Inget guldpris i butik. Kalkylen sätter kostnaden som okänd, inte 0 g, om gödseln inte finns i eget lager. Qi Gems och materialvärde räknas inte om till guld. |
| Speed-Gro 100 g från vår 15 år 1; Deluxe Speed-Gro 150 g från år 2 | https://stardewvalleywiki.com/Speed-Gro, https://stardewvalleywiki.com/Deluxe_Speed-Gro, https://stardewvalleywiki.com/Pierre%27s_General_Store | Tillväxtbonus och gödselkostnad gäller bara när gödseln kan användas den planteringsdagen, eller när eget lager är valt. Oasis 80 g på torsdag används från år 2 i nuvarande modell. Ökenbussens upplåsning är inte modellerad. |
| Greenhouse 120 rutor, alla säsonger | https://stardewvalleywiki.com/Greenhouse | Horisont valfri |
| Ginger Island ignorerar säsong, 777 rutor på huvudfältet | https://stardewvalleywiki.com/Ginger_Island | Bevattnade rutor är inte modellerade |

## Fas 3 · verifierat 2026-12-29

Spelversion 1.6. Kontrolldatum 2026-12-29. Kassaflödet räknas i `web/ledger.js` från en händelselista. `web/economy.js` förblir kalkylen för plantor, tillväxt och skörd.

| Regel | Källa | Antagande |
|---|---|---|
| Leveranslådan betalar efter sömn, nästa morgon | https://stardewvalleywiki.com/Shipping | Skörd dag N ger betalning dag N+1. Samma pris som hos handlare |
| Handlare betalar direkt | https://stardewvalleywiki.com/Shipping, https://stardewvalleywiki.com/Pierre%27s_General_Store | Direktförsäljning betalar samma dag som skörden |
| T5 direkt betalning, återinvestering på | tests/SCENARIOS.md | Parsnip 4 dagar, Pierre 20 g, normal kvalitet 35 g. Ingen sådd dag 25 eftersom nästa skörd inte ryms |
| T6 tom kassa efter första köpet | tests/SCENARIOS.md | Dag 5 finns ingen inbetalning. Sådd kräver faktisk kassa, inte kommande intäkt |
| Slutsaldo | PLAN.md fas 3 | Startkapital + inbetalningar − utbetalningar. Sannolik extra skörd säljs inte som bråkdel |
| Arbetsdagar | PLAN.md fas 3 | Sådd, skörd och omplantering. Vattning räknas inte |

Pierre antas kunna sälja frön alla dagar. Onsdagsstängt och öppettider ingår inte. Delvis omplantering samma dag som skörd använder bara den kassa som redan finns.

## Fas 4 · verifierat 2026-12-29

Spelversion 1.6. Kontrolldatum 2026-12-29. Förädlingen ligger i `web/artisan.js`. Inga tredjepartsvärden är importerade.

| Regel | Källa | Antagande |
|---|---|---|
| Preserves Jar: grönsak → Pickles, frukt → Jelly, 4000m, 2 × bas + 50 | https://stardewvalleywiki.com/Preserves_Jar, https://stardewvalleywiki.com/Pickles | Insatsens kvalitet påverkar inte produkten. Inläggning 06:00 ger färdig dag +2 kl. 19:20 |
| Keg: grönsak → Juice 6000m, floor(2,25 × bas); frukt → vin 10000m, 3 × bas | https://stardewvalleywiki.com/Keg, https://stardewvalleywiki.com/Juice, https://stardewvalleywiki.com/Wine, https://stardewvalleywiki.com/Module:Calcsellprice | Wheat → Beer 200 g, Hops → Pale Ale 300 g, Tea Leaves → Green Tea 100 g, Unmilled Rice → Juice 67 g, Coffee Bean 5 → Coffee 150 g |
| Dehydrator: 5 frukter, klar nästa morgon, floor(7,5 × bas) + 25; russin 600 g | https://stardewvalleywiki.com/Dehydrator, https://stardewvalleywiki.com/Dried_Fruit, https://stardewvalleywiki.com/Raisins | Samma typ och kvalitet. Rest under 5 säljs rå |
| Cask endast källare: vin 14/28/56, öl 7/14/28, Pale Ale 9/17/34 dagar | https://stardewvalleywiki.com/Cask | Juice kan inte lagras. Standardmål guld |
| Artisan +40 %, Coffee undantas | https://stardewvalleywiki.com/Artisan_Goods, https://stardewvalleywiki.com/Coffee | Coffee säljs via leveranslåda |
| Direktförsäljning betalar samma dag, leveranslåda nästa morgon | https://stardewvalleywiki.com/Shipping | Hämtning samma dag som produkten är klar, eller nästa morgon om den blir klar från 02:00 |
| Potatis 80 g, Pickles 210 g, Juice 180 g | https://stardewvalleywiki.com/Potato, https://stardewvalleywiki.com/Vegetables | Normal kvalitet utan yrke |
| Gödsel påverkar odling, inte maskin | fas 2-källor | Samma recept och tid oavsett gödsel |
| Omladdning | — | Sker direkt när produkten kan hämtas. Ingen extra arbetstid |

## Fas 3–4 · integration

Ledger i `web/ledger.js` är den enda kassan. `web/artisan.js` exporterar händelser och har ingen egen saldomotor. Rå försäljning och förädlad produkt använder samma betalningsregler: direktförsäljning samma dag, leveranslåda nästa morgon. Förädlingsintäkt får finansiera nya köp först när betalningen är mottagen. Varje skördad enhet säljs rå eller går till maskin, inte båda.

Maskinkapacitet, kontrollerad 2026-12-29 mot samma 1.6-recept: Preserves Jar tar 4000 spelminuter. Inläggning 06:00 ger färdig produkt två dagar senare. En maskin är upptagen tills jobbet är klart och kan inte starta ett överlappande jobb. Kön delas mellan skördar och fortsätter efter dag 28. Ofärdigt lager vid periodens slut redovisas separat från betald intäkt. Med en jar som startar dag 7 hinner 8 potatisprodukter bli klara till dag 28 (rättat 2026-12-30).

Ledger använder `firstPlantDay`, `canAcquireSeeds`, `eggPurchaseMissed` och `planCyclePlanting` i `web/economy.js`. Begränsat gratis lager förbrukas en gång. Efter vår dag 13 utan ägda jordgubbsfrön antas inget festival köp. Okänd anskaffningskostnad blir inte tyst gratis.

## Säsongsgräns · verifierat 2026-12-29

Spelversion 1.6. Kontrolldatum 2026-12-29.

| Regel | Källa | Antagande |
|---|---|---|
| Utomhusgröda dör vid första otillåtna säsong, även om den är mogen | https://stardewvalleywiki.com/Crops | Säsongen har 28 dagar. Skörd på sista tillåtna dag räknas |
| Rapportens slutdatum är fast för scenariot | PLAN.md, säsongsgräns | `horizonDays` räknas från scenariots startdag, inte från varje ny sådd |
| Justerad växttid styr sista möjliga sådag | https://stardewvalleywiki.com/Speed-Gro | Samma `boostedGrowthDays` som fas 2 |
| Greenhouse och Ginger Island ignorerar säsong | https://stardewvalleywiki.com/Greenhouse, https://stardewvalleywiki.com/Ginger_Island | Horisonten begränsar fortfarande sista skördedag |
| Skördade varor kan förädlas och betalas efter säsongen | https://stardewvalleywiki.com/Preserves_Jar, https://stardewvalleywiki.com/Shipping | Betalning efter rapportens slut redovisas som `paidLater` |

## Tillgänglighet för gödsel och år 2-frön · verifierat 2026-12-29

Spelversion 1.6. Kontrolldatum 2026-12-29. Rättelserna ligger i `web/economy.js` och `web/ledger.js`. `web/artisan.js` oförändrad.

| Regel | Källa | Antagande |
|---|---|---|
| Speed-Gro säljs hos Pierre från vår 15 år 1 | https://stardewvalleywiki.com/Speed-Gro | Före det datumet används gödseln bara om eget lager är valt. En säsongsplan från dag 1 kan köpa Speed-Gro från dag 15 |
| Deluxe Speed-Gro säljs hos Pierre från år 2 | https://stardewvalleywiki.com/Deluxe_Speed-Gro | År 1 ger varken tillväxtbonus eller gödselkostnad utan eget lager. C2-exemplet Parsnip dag 1, 500 g, 60 rutor blir då samma kassa som utan gödsel: 4 620 g |
| Hyper Speed-Gro har inget guldköp | https://stardewvalleywiki.com/Hyper_Speed-Gro | Utan eget lager är kostnaden okänd. Okänd kostnad räknas inte som 0 g och ger streck för kassa och saldo |
| Okänd gödselkostnad och känd frökostnad | PLAN.md fas 1, okänd kostnad är inte gratis | Kända frökostnader dras från den interna kassan. Antal plantor och intäkt är då en övre gräns, eftersom gödselns kostnad inte kan dras. Första köp, pengar kvar, återbetalningsdag, saldo och extra nettovinst är okända |
| Garlic, Red Cabbage, Artichoke och Rice Shoot säljs hos Pierre från år 2 | https://stardewvalleywiki.com/Garlic_Seeds, https://stardewvalleywiki.com/Rice_Shoot, https://stardewvalleywiki.com/Red_Cabbage_Seeds, https://stardewvalleywiki.com/Artichoke_Seeds, https://stardewvalleywiki.com/Pierre%27s_General_Store | Standardköp och Pierre/Night Market spärras år 1. Night Market följer samma årsspärr. Traveling Cart, dropp, fiske och Mixed Seeds är fortfarande inte garanterade guldköp |
| Year 2-frön kan finnas utanför butik redan år 1 | samma frösidor | Inte modellerat som lager. Befintligt frölager i UI gäller fortfarande Parsnip-gåva och jordgubbar |

### Gödsel som ligger kvar · verifierat 2026-12-30

Spelversion 1.6. Regeln ligger i `createFertilizedSoil` i `web/economy.js` och används av båda motorerna.

| Regel | Källa | Antagande |
|---|---|---|
| Gödsel ligger kvar i jorden hela säsongen | https://stardewvalleywiki.com/Fertilizer | Omsådd använder redan gödslade rutor först. Ny gödsel köps bara för rutor utan gödsel. Jorden antas förbli upplöjd under säsongen |
| Gödsel försvinner normalt vid säsongsbyte utomhus | https://stardewvalleywiki.com/Fertilizer, https://stardewvalleywiki.com/Seasons | Rutor som är tomma när säsongen byts behöver ny gödsel |
| Gödsel under en flersäsongsgröda som överlever säsongsbytet ligger kvar | https://stardewvalleywiki.com/Fertilizer, https://stardewvalleywiki.com/Fiber_Seeds | Gäller varje gröda som motorn låter överleva bytet och som står i jorden då, alltså skördas dag 1 i nya säsongen eller senare. Fertilizer-sidan nämner Ancient Fruit, Coffee Bean, Corn, Sunflower och Wheat. Fiber Seeds-sidan bekräftar Fiber. Qi Fruit följer samma regel utan egen bekräftelse |
| Gödsel i växthuset och på Ginger Island ligger kvar tills jorden hackas upp | https://stardewvalleywiki.com/Greenhouse, https://stardewvalleywiki.com/Deluxe_Retaining_Soil | Gödseln ligger kvar hela planen. Att vilda frön kan lämna jorden oupplöjd modelleras inte |
| Gödsel med okänd kostnad | PLAN.md fas 1 | Registreras en gång per ruta. Planens kostnad förblir okänd |

Garanterat utfall: bas-skörd och kända butikspriser när varan faktiskt kan köpas. Uppskattat eller okänt: Hyper Speed-Gro utan lager, Traveling Cart, slumpmässig extra skörd.

## Maskintid och kalkylfel · verifierat 2026-12-30

Spelversion 1.6.

| Regel | Källa | Antagande |
|---|---|---|
| Ett dygn är 1 600 maskinminuter: 1 200 mellan 06:00 och 02:00 och 400 på natten | https://stardewvalleywiki.com/Day_Cycle | Dagens första sats läggs i 06:00. Spelaren är vaken till 02:00 och laddar om direkt. Det ger ett bästa fall |
| Spelaren svimmar 02:00 | https://stardewvalleywiki.com/Day_Cycle | En sats som blir klar 02:00–06:00 hämtas 06:00 nästa dag. Keg ger därför 9 Coffee samma dag och 10 per dygn |
| Preserves Jar 4 000 min, Coffee 120 min | https://stardewvalleywiki.com/Preserves_Jar, https://stardewvalleywiki.com/Keg | Maskindagar = processtid / 1 600 |
| Dehydrator är klar nästa morgon | https://stardewvalleywiki.com/Dehydrator | En sats per dygn. Dried Fruit-sidans 1 750 min används inte |
| Cask lagrar i hela dagar | https://stardewvalleywiki.com/Cask | Lagringen börjar när produkten hämtas ur Keg. Keg och Cask har egna köer sedan ärende 10 |
| Cactus Seeds växer bara i växthus, i kruka inomhus eller på Ginger Island | https://stardewvalleywiki.com/Cactus_Seeds, https://stardewvalleywiki.com/Crops | Krukor stöds inte |
| Sweet Gem Berry får ingen Tiller-bonus och kan inte förädlas | https://stardewvalleywiki.com/Sweet_Gem_Berry | Säljs rå oavsett vald maskin |
| Egg Festival hålls vår dag 13 | https://stardewvalleywiki.com/Egg_Festival | Köp antas bara i planer som startar på våren senast dag 13. Planer väntar inte in nästa års festival |
| Artisan +40 %, avrundat nedåt: Potato Juice 252 g, Dried Starfruit 7 910 g | https://stardewvalleywiki.com/Potato, https://stardewvalleywiki.com/Starfruit | Räknas som floor(pris × 14 / 10). Lagrad produkt avrundas först för kvalitet |
| 1 Unmilled Rice i Keg → 1 Juice, 6 000 min, 67 g (93 g med Artisan) | https://stardewvalleywiki.com/Unmilled_Rice, https://stardewvalleywiki.com/Keg, https://stardewvalleywiki.com/Vinegar | Vinegar kräver malen Rice. Mill stöds inte |
| Ofärdig förädling vid periodens slut | Kalkylregel i `web/ledger.js` | Räknas i råvaror, så en ofärdig sats Dried Fruit eller Coffee är 5 |
| Perioder över 400 dagar | Kalkylgräns i `web/ledger.js` | Avvisas. Betalningar efter periodens slut redovisas ändå |

## Gemensamt förädlingsval · 2026-12-30

Spelversion 1.6. Inga nya spelvärden. Recept, priser och tider kommer från tabellerna ovan. Antagandena ligger i `web/processing.js`, `web/ledger.js` och `web/artisan.js`.

| Regel | Källa | Antagande |
|---|---|---|
| Keg och Cask är olika maskiner | https://stardewvalleywiki.com/Keg, https://stardewvalleywiki.com/Cask | Keg blir ledig när drycken hämtas. Är alla Cask upptagna väntar drycken i lager och lagras i turordning. Flytten till Cask räknas som en åtgärd |
| Antal Keg i kedjan | Kalkylregel | `artisanKegs`. Utelämnas det används lika många Keg som Cask, men som egna maskiner |
| Saknat recept eller 0 maskiner | Kalkylregel | Hela skörden säljs rå. Ingen annan maskin väljs. Det gäller även Cask utan Keg och Keg utan Cask när lagring är vald |
| Andel per skörd | Kalkylregel | Avrundas till närmaste heltal för varje faktisk skörd. Fast antal begränsas av skörden |
| Ofullständiga satser | Kalkylregel | Rest under receptstorlek säljs rå samma skördedag och sparas inte till nästa skörd |
| Kö | Kalkylregel | En sats står i kö om den inte kan starta direkt efter skörd. Kön fortsätter efter periodens slut |
| Tid per sats i C2 | https://stardewvalleywiki.com/Day_Cycle | Processtid / 1 600 minuter plus lagringstid |
| Maskinpark | Kalkylregel | Varje gröda är ett eget alternativ med hela parken. Startvärdet 5 per maskintyp är ett exempelvärde. Maskinernas pris ingår inte |

## Bäst per gröda · 2026-12-30

Spelversion 1.6. Inga nya spelvärden. Antagandena ligger i `web/processing.js` och `web/ledger.js`.

| Regel | Källa | Antagande |
|---|---|---|
| Mål | [Ärende 11](https://github.com/nifik101/stardew-seed-planner/issues/11) | Netto inom perioden (standard), slutlig nettovinst eller ROI = slutlig nettovinst / totala utgifter. Slutlig vinst och ROI har ingen bortre tidsgräns |
| Alternativ per gröda | Kalkylregel | Rått eller en förädlingsväg med ett fast antal per skörd i hela satser. Resten säljs rå. Cask prövas med vald lagringskvalitet |
| Fullständig sökning | Kalkylregel | Alla fasta antal prövas upp till 20 satser per skörd om antal × total skörd i satser är högst 6 000, och upp till 40 om produkten är högst 1 500. Med begränsat kapital, köpta frön och utan gödsel är taket vad pengarna räcker till om allt säljs till bästa pris |
| Begränsad sökning | Kalkylregel | Prövar hela skörden, maskinantalet, dubbla maskinantalet, vad maskinerna hinner mellan skördar och till slutdagen, sjättedelar av skörden och, när kapitalet begränsar, de tidiga skördarnas storlek. Varje metod som når minst halva ledarens vinst mot rått förfinas runt sina två bästa toppar. Sist prövas skördestorlekarna i den vinnande planen. Över 4 000 skördade enheter används fjärdedelar och bara vinnaren förfinas. Visas som ”bäst av testade alternativ” |
| Lika utfall | Kalkylregel | Tidigare sista betalning vinner, därefter rått före förädling |
| Odefinierad ROI | Kalkylregel | Vid kostnad 0 g väljer sökningen efter slutlig vinst inom grödan, och grödan hamnar sist. Okänd kostnad ger ingen sökning och ingen rangordning |
| Begränsning | Kalkylregel | Kapital om kassan inte räckte vid någon sådd, annars frölager, rutor eller önskat antal. Tid om ingen mer skörd hinns. Kö om en sats fick vänta |
| Arbetsinsats | Kalkylregel | Ett tillfälle är en dag med den sortens arbete. Sådd, skörd, laddning, flytt till Cask och hämtning räknas till slutdagen. Att maskinen blir klar räknas inte |
| Bandet per slutdag | Kalkylregel i `web/ledger.js` | Egen plan för slutdagar där en kortare plan kan vänta in Speed-Gro dag 15, och för alla slutdagar när en återväxande gröda mognar fortare än den växer om |

## Speldata

Börja med [Crops](https://stardewvalleywiki.com/Crops), [Parsnip Seeds](https://stardewvalleywiki.com/Parsnip_Seeds), [Farming](https://stardewvalleywiki.com/Farming), [Fertilizer](https://stardewvalleywiki.com/Fertilizer), [Shipping](https://stardewvalleywiki.com/Shipping) och [Artisan Goods](https://stardewvalleywiki.com/Artisan_Goods). Följ länkar till respektive gröda och maskin. Ange spelversion, URL och kontrolldatum per regel eller datagrupp. Prioritera verifierat spelbeteende vid konflikt.

## Jämförelseprojekt

[Stardew Profits](https://github.com/Thorinair/Stardew-Profits) · [Demo](https://thorinair.github.io/Stardew-Profits/)

- js/crops.js – separata butikspriser, extra skörd och produktalternativ.
- js/main.js – sök minSeedCost, planted, harvests, profit och convertToSeeds.
- js/predictions.js och js/data.js – jämför sannolikheter och inställningar.
- README – maskinantal per skörd och aging saknar full tidsmodell. Bygg vår egen tidsmodell.

Ingen tredjepartskod från repot har importerats. Ingen återanvändningslicens verifierad. Använd som jämförelse och dokumentera eventuella framtida licenser. Granska inte hela repot för varje uppgift.
