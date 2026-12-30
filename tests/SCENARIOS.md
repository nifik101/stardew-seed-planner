# Acceptansfall

T1–T4 körs med `node --test tests/economy.test.js`. T5–T6 körs med `node --test tests/ledger.test.js`. T7–T8 körs med `node --test tests/artisan.test.js`. Integration av förädling mot ledger körs med `node --test tests/integrate.test.js`. Granskningsrättelser för maskinkö, gratis lager och jordgubbar körs med `node --test tests/review-fixes.test.js`. Säsongsgräns med och utan 56 dagars horisont körs med `node --test tests/season-boundary.test.js`. Gödsel- och årsspärrar körs med `node --test tests/availability.test.js`. Maskintid och kalkylfel i ärende 9 körs med `node --test tests/issue9.test.js`. Gemensamt förädlingsval i ärende 10 körs med `node --test tests/issue10.test.js`. Hela sviten: `node --test`. Använd normal kvalitet, inga bonusar och inga extra produkter om inget annat anges.

| ID | Indata | Förväntat |
|---|---|---|
| T1 | 100 Parsnip, en skörd, 35 g/st, Pierre 20 g eller Joja 25 g | Pierre kostar 2 000, netto 1 500, ROI 75 %. Enbart Joja kostar 2 500, netto 1 000, ROI 40 %. Båda valda ger Pierre. |
| T2 | Parsnip växer 4 dagar, plantering dag 24 respektive 25 | Skörd dag 28 respektive ingen skörd. Ingen automatisk plantering som inte hinner mogna. |
| T3 | Blueberry dag 1, 13 dagar, återväxt 4 dagar, 3 bär per skörd | Dag 14, 18, 22, 26. Tolv bär per planta. En frökostnad. Okänd kostnad får inte behandlas som gratis. |
| T4 | 4 000 g, frö 20 g, max 20 rutor, önskat 200 | Köp 20, kvar 3 600 g. Med 190 g blir det 9, kvar 10 g. Med önskat 5 och samma budget blir det 5. Gäller när plantering hinner skördas; oskördbara datum reserverar inte kapital. |
| R1 | Parsnip reward, 20 önskade, 20 rutor, 4 000 g, säsong | 15 planterade, 525 g intäkt (15 × 35 g), begränsat startlager. |
| R2 | Parsnip reward, 10 önskade, 15 gratis frön | Två partiella cykler, 525 g totalt. Gödsel kostar per faktiskt planterad ruta. |
| R3 | Parsnip, Pierre, 0 g kapital | 0 plantor, 0 skördar, tydlig kapitalorsak, ute från rekommendationer. |
| R4 | Parsnip dag 25, 4 000 g | 0 plantor, kvar 4 000 g, ingen skörd. |
| R5 | Jordgubbe: Egg Festival, före/efter dag 13, eget lager | Framtida köp dag 13; efter dag 13 utan lager ingen köpantagelse; ägda frön debiteras inte. |
| T5 | 2 000 g, 100 Parsnip, Pierre, direkt betalning, återinvestering på, vår dag 1 | Skörd dag 5, 9, 13, 17, 21, 25. Sex köp totalt. Utgifter 12 000, intäkter 21 000, netto 9 000, slutsaldo 11 000, ROI 75 %. Ingen ny sådd dag 25. |
| T6 | Som T5 men leveranslåda och tom kassa efter första köp | Dag 5 finns ännu inga pengar att köpa för. Vid betalning dag 6 kan nästa sådd ske tidigast då. Med återinvestering av och inget reserverat kapital sker inget nytt köp. |
| T7 | 20 skördade potatisar, 25 %, 40 %, 60 % eller antal 5, 8, 12 | Förädla 5, 8, 12 och sälj 15, 12, 8 råa. 0 % ger exakt råscenariot. 100 % ger ingen direkt råintäkt. |
| T8 | Syntetiskt recept 1:1, 5 enheter, 2 maskiner, 2 dygn per sats, omedelbar omladdning och betalning | Färdiga efter 2, 4, 6 dygn i grupper 2, 2, 1. Vid dag 4 återstår en. Vid råpris 80 och produktpris 200 blir merintäkten efter 6 dygn 600 g. |

| Q1 | Potato, vår dag 1, säsong, 15 plantor, 5 000 g, Pierre, 100 % förädling, 1 Preserves Jar, direktförsäljning | 60 skördade. En maskin som startar dag 7 hinner 8 produkter till dag 28, 1 680 g inom perioden, 52 ofärdiga. Netto −1 320 g, 10 920 g senare, slutvinst 9 600 g. Inga överlappande jobb. |
| Q2 | Samma som Q1 med 2 respektive 5 maskiner | 16 respektive 40 produkter klara till dag 28. Ingen maskin har överlappande jobb. |
| L1 | Parsnip reward, 15 önskade, 5 000 g | 15 gratisfrön förbrukas en gång, 1 skörd, 15 produkter, 525 g. |
| L2 | Parsnip reward, 10 respektive 20 önskade | 10 önskade: två cykler, 15 produkter, 525 g. 20 önskade: 15 plantor, 1 skörd, 525 g. |
| S1 | Jordgubbe vår dag 14, Egg Festival, 15 önskade, inget lager | Inget köp, ingen plantering, ingen skörd, ingen intäkt. Köp dag 13 och eget lager fungerar fortfarande. |
| B1 | Yam, Farm, höst dag 18, 15 plantor, med och utan 56 dagars horisont | Skörd dag 28, kostnad 900 g, intäkt 2 400 g. Ingen omplantering. |
| B2 | Yam, Farm, höst dag 19 och 20, med och utan 56 dagars horisont | Ingen sådd, kostnad, skörd eller intäkt. Orsak: hinner inte skördas. |
| B3 | Corn sommar dag 20, flersäsong, och höst dag 20 | Första skörd dag 34. Höst dag 20 ger ingen vinterskörd. |
| B4 | Yam, Greenhouse eller Ginger Island, höst dag 20, 56 dagar | Skörd dag 30, 40, 50, 60 och 70. Ingen sådd dag 70. |
| A1 | Parsnip, vår dag 1 år 1, 500 g, 60 rutor, Deluxe Speed-Gro utan eget lager | Samma som utan gödsel: 4 dagars växt, skörd dag 5/9/13/17/21/25, kassa 4 620 g, gödselkostnad 0 g. |
| A2 | Samma scenario med Speed-Gro utan eget lager | Första skörden dag 5. Ingen Speed-Gro-kostnad före vår 15. Ägt lager ger 3 dagar och skörd dag 4. |
| A3 | Parsnip med Hyper Speed-Gro utan eget lager | Växt 2 dagar. Kostnad, kassa och slutsaldo är okända, inte 0 g. Eget lager ger kostnad 0 g. |
| A4 | Garlic, Unmilled Rice, Red Cabbage och Artichoke år 1, standardköp | Inget köp, ingen skörd. År 2 kan Pierre sälja till 40/40/100/30 g. Blueberry år 1 påverkas inte. |
| A5 | Speed-Gro vår dag 14 år 1, och 10 Parsnip från vår dag 1 med 10 000 g | Dag 14: inget köp, 4 dagars växt. Från dag 1: ett enda köp för 1 000 g dag 17, sju skördar, kostnad 2 400 g, netto +50 g. Texten anger köpet. |
| A6 | C2-exemplet med Hyper Speed-Gro eller Deluxe Fertilizer utan lager | Frököp dag 1 och nästa sådd kostar 500 och 860 g. Utan återinvestering en sådd. Första köp, kvar, återbetalning, saldokurva och extra nettovinst är okända. |
| A7 | 1 Parsnip vår dag 15, 120 g, Speed-Gro | 35 g från skörden räcker till omsådd på den gödslade rutan. Fyra skördar, kostnad 180 g. |
| A8 | 10 Wheat sommar dag 25, 1 100 g, Speed-Gro, skörden i kegs | Rutorna är tomma vid säsongsbytet. Utomhus köps gödsel igen dag 29, i växthuset inte. Wheat som står kvar över bytet behåller gödseln. |
| A9 | Samma gödselscenarier i `Economy.calculate` och `Ledger.planScenario` | Samma skördedagar, gödselkostnad, kostnad, netto och text, även för Speed-Gro köpt efter dag 15. |
| M1 | 400 Coffee Bean dag 11, en Keg | 9 Coffee klara dag 11. Den tionde blir klar 02:00 och hämtas dag 12. |
| M2 | Cactus Fruit på Farm, i Greenhouse och på Ginger Island | Ingen skörd på Farm. Sex skördar och 450 g på de andra platserna. |
| M3 | Sweet Gem Berry med Tiller eller vald maskin | 3 000 g per bär, sålt rått. |
| M4 | Strawberry i Greenhouse utanför våren | Inget köp. Eget lager planteras dag 1. |
| M5 | Artisan: Potato Juice och Dried Starfruit | 252 g och 7 910 g. |
| M6 | Horisont 400 respektive 401 dagar | 400 räknas klart. 401 avvisas med förklaring. |
| M7 | 1 Unmilled Rice år 2, skörd dag 9, en Keg | 1 Juice dag 13 för 67 g, 93 g med Artisan. |
| M8 | 5 Starfruit, sommar dag 1, 10 000 g, en Dehydrator | 5 ofärdiga råvaror dag 14, 0 dag 15 och netto 3 650 g. |
| G1 | 10 Potato med 0 Preserves Jar, eller med Dehydrator | Säljs rått för 800 g. Ingen annan maskin används. |
| G2 | 3 Melon, lagring till guld, 1 Keg och 3 Cask respektive 3 Keg och 1 Cask | Klara dag 47, 53, 60 respektive 47, 75, 103. Utan Keg eller utan Cask säljs de råa. |
| G3 | Gemensamt val Keg för Melon, Radish, Wheat, Hops och Poppy | Wine, Juice, Beer, Pale Ale och rå Poppy. |
| G4 | 25 % Potato med 1 000 g och 5 000 g | 5 av 20 och 25 av 100 förädlas. |
| G5 | Egna radval följt av nytt gemensamt val | Alla rader följer det nya valet. |
| G6 | 17 Melon, en Dehydrator | 15 förädlas i 3 satser, 2 säljs råa. Två satser köar, som längst 2 dagar. |
| B1 | Bäst per gröda, 4 Potato, en Preserves Jar, slut dag 8 | Rått vinner med 120 g. |
| B2 | Samma, slut dag 20 | Alla 4 förädlas: 640 g, 520 g mer än rått, sista betalning dag 17. |
| B3 | Samma, slut dag 12 | 2 av 4 förädlas: 380 g. |
| B4 | Samma, slut dag 11, 1 respektive 4 Keg | 1 i Preserves Jar (250 g), sedan 4 i Keg (520 g). |
| B5 | 4 Potato, slut dag 8, mål slutlig vinst eller ROI | Alla 4 förädlas. −200 g dag 8, 840 g senare, slutlig vinst 640 g, ROI 320 %. |
| B6 | Gratis Parsnip-frön och okänd kostnad | ROI odefinierad. Okänd kostnad rangordnas inte. |
| B7 | Vår, 50 000 g, 60 rutor, växthus, Oasis, Speed-Gro | Bandet dag 26 visar Cranberry 36 669 g med Dehydrator och Starfruit 36 000 g rått. |
| B8 | 4 Potato, två Preserves Jar, slut dag 10 | 3 arbetsdagar. Laddning 2 tillfällen och 4 satser, hämtning 1 tillfälle och 2 satser. |

Kontrollera även att varje skördad enhet redovisas exakt en gång, att kassan aldrig finansierar köp med framtida intäkter och att slutsaldo = startkapital + inbetalningar − utbetalningar. Sannolikhetsvägda enheter får inte planteras eller bearbetas som fysiska bråkdelar.
