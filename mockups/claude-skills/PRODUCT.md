# Product

<!-- impeccable:product-schema 1 -->

Obevakad körning: fakta kommer från koden, testerna och uppdraget. Punkter märkta *(antagande)* är inte bekräftade av Jonas.

## Platform

web

## Stack

delegated: statisk HTML, CSS och JavaScript utan byggsteg, eftersom repot är byggfritt och motorerna är vanliga scriptfiler.

## Users

En person mitt i sin sparfil i Stardew Valley *(antagande: ensam spelare, inte ett lag)*. Det är morgon i spelet, hen har en viss summa guld och ett visst antal rutor, och ska välja frön innan dagen går. Planeraren ligger i ett fönster bredvid spelet, på en MacBook Pro 14 eller en ultrawide. Mobil är uttryckligen bortvald av Jonas.

## Product Purpose

Svara på vilken gröda som ger bäst utfall med spelarens pengar, rutor och arbetsinsats. Framgång är att spelaren vet vad som ska köpas, hur många och när pengarna är tillbaka.

## Positioning

En kassabok på händelsenivå. Köp betalas bara med pengar som redan har kommit in, så planen visar när guldet är bundet i jorden och inte bara vad det blir till slut.

## Operating Context

Säsonger om 28 dagar. Beslut fattas ofta: dag 1, efter varje skörd, inför Egg Festival dag 13. Spelets egna namn på grödor och butiker är engelska, gränssnittet är svenskt.

## Capabilities and Constraints

- 48 grödor med växttid, återväxt, priser, frökällor och gödsel (`web/economy.js`).
- En gröda per scenario. Kassa, återinvestering, leveranslåda, yrken, växthus och Ginger Island (`web/ledger.js`).
- Förädling i Preserves Jar, Keg, Dehydrator och Cask med delad maskinkö (`web/artisan.js`).
- Bäst per gröda väljer metod och antal efter netto på slutdagen, slutlig vinst eller ROI (`web/processing.js`).
- Mat och energi: kostnad per energipoäng för att äta, köpa eller odla (`web/food.js`).
- Okänd kostnad är inte gratis. Uppskattat utfall skiljs från garanterat.
- Motorerna får inte ändras. Prototypen läser dem.

## Evidence on Hand

Speldata version 1.6 med källor i `docs/SOURCES.md`. 235 automatiska tester. Inga användarintervjuer.

## Product Principles

1. Svara på köpet först, förklara sedan.
2. Varje siffra går att följa till en dag och en händelse.
3. Visa vad som går förlorat med tiden, inte bara vad som är bäst.
4. Säg när priset eller utfallet är okänt.

## Accessibility & Inclusion

Allt ska gå att styra med tangentbord. Betydelse får inte bäras av enbart färg. Rörelse följer `prefers-reduced-motion`.
