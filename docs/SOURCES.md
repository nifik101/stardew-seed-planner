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
| Tiller 10 %, inte Coffee Bean | https://stardewvalleywiki.com/Coffee_Bean, Module:Calcsellprice | Pris avrundas nedåt |
| Wild Seeds använder Foraging och Botanist | https://stardewvalleywiki.com/Spring_Seeds, https://stardewvalleywiki.com/Foraging | Tabellpriset är fortfarande schablon |
| Basic Fertilizer 100 g och Speed-Gro 100 g från vår 15 år 1 | https://stardewvalleywiki.com/Fertilizer | Eget lager kan väljas |
| Quality Fertilizer 150 g och Deluxe Speed-Gro från år 2 | https://stardewvalleywiki.com/Fertilizer | Oasis 80 g på torsdag för Deluxe Speed-Gro |
| Deluxe Fertilizer och Hyper Speed-Gro saknar butikspris | https://stardewvalleywiki.com/Fertilizer | Okänd kostnad om de inte finns i lager |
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

## Speldata

Börja med [Crops](https://stardewvalleywiki.com/Crops), [Parsnip Seeds](https://stardewvalleywiki.com/Parsnip_Seeds), [Farming](https://stardewvalleywiki.com/Farming), [Fertilizer](https://stardewvalleywiki.com/Fertilizer), [Shipping](https://stardewvalleywiki.com/Shipping) och [Artisan Goods](https://stardewvalleywiki.com/Artisan_Goods). Följ länkar till respektive gröda och maskin. Ange spelversion, URL och kontrolldatum per regel eller datagrupp. Prioritera verifierat spelbeteende vid konflikt.

## Jämförelseprojekt

[Stardew Profits](https://github.com/Thorinair/Stardew-Profits) · [Demo](https://thorinair.github.io/Stardew-Profits/)

- js/crops.js – separata butikspriser, extra skörd och produktalternativ.
- js/main.js – sök minSeedCost, planted, harvests, profit och convertToSeeds.
- js/predictions.js och js/data.js – jämför sannolikheter och inställningar.
- README – maskinantal per skörd och aging saknar full tidsmodell. Bygg vår egen tidsmodell.

Ingen tredjepartskod från repot har importerats. Ingen återanvändningslicens verifierad. Använd som jämförelse och dokumentera eventuella framtida licenser. Granska inte hela repot för varje uppgift.
