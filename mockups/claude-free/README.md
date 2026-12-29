# Fåran: säsongen som en åker

Experiment C1, självständig design. En klickbar prototyp av Stardew Seed Planner.
Den ändrar ingenting i den befintliga appen.

## Starta

Kör från repots rot, eftersom prototypen läser spelmotorerna i `web/`:

```bash
python3 -m http.server 8123 --bind 127.0.0.1
```

Öppna <http://127.0.0.1:8123/mockups/claude-free/>. Filen går inte att öppna direkt via `file://`.

Test: `node --test` i repots rot.

## Idén

Tiden är det som är ont om i Stardew. Därför är varje gröda en fåra på samma tjugoåtta dagar, sorterad efter det mål du valt. Du ser när du sår, när du skördar, hur mycket av åkern som används och hur tidigt pengarna kommer tillbaka.

Svaret står överst som en mening: "Så Parsnip idag." Under den står varför, och vad som är näst bäst.

- **Idag och Mål är flaggor på tidslinjen.** Dra dem, eller använd piltangenterna, så räknas allt om.
- **Håll pekaren över en dag** för att se kassan den kvällen för alla grödor.
- **Fyra mål:** mest guld, mest per satsad krona, snabbast tillbaka, mest per arbetsdag.
- **Öppna en gröda** för kassakurva, maskiner, dagbok, förädling, hela räkningen och fröbutiker.
- **Jämför** upp till tre grödor på samma axel, med skillnaden i ord.
- **Följ planen** visar en dag i taget i en rad längst ned, tänkt för ett litet fönster bredvid spelet.
- **Matsäcken** svarar på vad du ska äta för att nå en viss energi, och vad det kostar.

## Vad som är riktigt och vad som är simulerat

| Del | Status |
| --- | --- |
| Skördar, inköp, återinvestering, betalningsdag, förädling | Räknas av `web/economy.js`, `web/artisan.js` och `web/ledger.js`, oförändrade |
| Matdata | Läses ur `web/food.js` |
| Portioner till vald energi | Prototypens egen räkning: hela portioner gånger pris per portion |
| Mest per satsad krona | Motorns avkastning på utlägget |
| Mest per arbetsdag | Prototypens egen kvot: motorns kassaflöde delat med arbetsdagarna |
| Arbetsdagar | Dagar då planen sår, skördar eller sköter maskiner. Vattning och resor ingår inte |
| Följ planen | Simulerad. Du bläddrar själv, inget läses från spelet |
| Exempel | Påhittade startlägen som visar olika delar av spelet |
| Sparade val | Endast i webbläsaren, under nyckeln `faran-prototype-v1` |

Belopp är uppskattningar enligt motorernas antaganden. Slumpmässig extra skörd visas separat och ingår inte.

## Styrkor

- Tid, kassa och yta syns i samma bild.
- Det går att fråga "vad har jag råd med dag 13?" utan att öppna något.
- Samma struktur fungerar från ultrawide till ett litet fönster bredvid spelet.

## Avvägningar

- Tidslinjen är tätare än en vanlig rankad lista och tar en stund att lära sig läsa.
- "Önskat antal" och "max rutor" är sammanslagna till ett värde, Rutor.
- I ett litet fönster visas färre plantor och dagsiffror än i ett stort.
- Den starka bakgrundsfärgen byts med säsongen. Det ger tydlig orientering men är ett medvetet djärvt val.

## Kända begränsningar

- Motorn planerar en gröda i taget. Prototypen föreslår därför ingen blandad åker.
- Motorn köper inte fler plantor medan en gröda redan står på fältet.
- Speed-Gro förkortar växttiden i motorn även när det inte går att köpa. Prototypen räknar då utan gödsel och säger det.
- Hyper Speed-Gro saknar pris och räknas som gödsel du redan har.
- Motorn stoppar inte frön som först säljs år 2. Prototypen lägger dem under "Går inte nu".
- Grödor med okänt fröpris visas separat och rankas inte.
- Prototypen är gjord för dator. Mobil ingår inte, och Safari är inte testat.

## Filer

| Fil | Ansvar |
| --- | --- |
| `index.html` | Ingång |
| `app/model.js` | Anropar motorerna, rangordnar och bygger dagbok |
| `app/main.js` | Tillstånd och interaktion |
| `app/draw.js`, `app/glyphs.js` | SVG-ritning och egna symboler |
| `app/setup.js` | Förutsättningar |
| `app/food-model.js`, `app/food-view.js` | Matsäcken |
| `tests/model.test.js` | Test av modellen |
| `screenshots/` | Skärmbilder |

Alla symboler är ritade för prototypen. Inga bilder från spelet används. Typsnitten Familjen Grotesk och Sofia Sans har licensen SIL OFL, se `fonts/`.
