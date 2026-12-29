# Källor och begränsningar

## Import

Valley Crop Ledger, Sites v2, källcommit b1116141a4b82db8a210db7d4fded7377a33ea2f. Fyra filer från dist/ har flyttats oförändrade till web/. Värdspecifik konfiguration ingår inte. Externa länkar och bildreferenser ligger kvar. Kontrollera villkor inför egen publicering.

## Kända avvikelser i v2

- sourceMap filtrerar på tillgänglighet. calculate använder alltid c.seed. Även gåvor och egna frön kan därför prissättas fel.
- gold är en äldre jämförelsekolumn med dubbelt pris för många varor. Kalkylen använder goldGame. Rensa bort tvetydigheten. Kvalitetsreglaget delar idag alla enheter mellan normal och guld.
- yieldCount är fast. Sannolik extra avkastning saknas. Vissa fröblandningar saknar kalkyl. Visa täckning och undvik påhittade nollvärden.
- cash är netto över perioden. dates innehåller skördedagar relativt start. Saldo, betalningsdag och maskinkö saknas.
- Kontrollera särskilt förutsättningar för Strawberry, Ancient Fruit, Cactus Fruit och vattennära odling. Matdata är inte fullständigt granskade.

## Speldata

Börja med [Crops](https://stardewvalleywiki.com/Crops), [Parsnip Seeds](https://stardewvalleywiki.com/Parsnip_Seeds), [Farming](https://stardewvalleywiki.com/Farming), [Fertilizer](https://stardewvalleywiki.com/Fertilizer), [Shipping](https://stardewvalleywiki.com/Shipping) och [Artisan Goods](https://stardewvalleywiki.com/Artisan_Goods). Följ länkar till respektive gröda och maskin. Ange spelversion, URL och kontrolldatum per regel eller datagrupp. Prioritera verifierat spelbeteende vid konflikt.

## Jämförelseprojekt

[Stardew Profits](https://github.com/Thorinair/Stardew-Profits) · [Demo](https://thorinair.github.io/Stardew-Profits/)

- js/crops.js – separata butikspriser, extra skörd och produktalternativ.
- js/main.js – sök minSeedCost, planted, harvests, profit och convertToSeeds.
- js/predictions.js och js/data.js – jämför sannolikheter och inställningar.
- README – maskinantal per skörd och aging saknar full tidsmodell. Bygg vår egen tidsmodell.

Ingen tredjepartskod från repot har importerats. Ingen återanvändningslicens verifierad. Använd som jämförelse och dokumentera eventuella framtida licenser. Granska inte hela repot för varje uppgift.
