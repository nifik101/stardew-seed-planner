# Projektplan

**Aktuellt** · V2 importerad. Nästa steg är fas 1. Samtliga faser nedan återstår.

**Mål** · Inför och under en säsong ska spelaren kunna jämföra realistiska alternativ, se när pengarna blir tillgängliga och bedöma arbetsinsatsen. Visa både enkel direktförsäljning och effekten av att förädla en del av skörden.

Ordningen och beräkningsprinciperna nedan är initiala tekniska förslag. Budget, separat odlingstak, återinvestering, tidslinje, delvis förädling och grafisk slutbearbetning är efterfrågade funktioner.

## 1. Rätta befintliga beräkningar

- Reproducera T1–T3 i [testfallen](../tests/SCENARIOS.md). Skilj fröpris per källa från grödans säljpris. Välj billigaste faktiskt tillgängliga erbjudande bland markerade butiker. Visa vald butik, pris och begränsningar. Skilj okänt pris, gratis lager och köpta frön åt.
- Kontrollera första skörd, återväxt, omplantering, säsongsbyte, fasta och slumpmässiga extra enheter samt avrundning. Separera basutfall och förväntat utfall. Märk ej verifierade specialfall.
- Definiera netto som intäkter minus kostnader, ROI som netto delat med totala utgifter, vinst per dag med synlig period. Visa streck vid odefinierad ROI. Skilj första skörd från hela perioden.
- Klart när T1–T3 har körbara tester, felaktiga belopp är korrigerade eller tydligt avgränsade och båda vyerna fungerar.

## 2. Anpassa till spelaren

- Säsong, startdag, startkapital, max aktiva rutor och önskat antal plantor är separata indata. Visa faktiskt antal, bindande begränsning, kostnad och pengar kvar. Jämför varje gröda med samma startläge.
- Farming, relevanta professions, Foraging där det gäller, temporära bonusar, gödselkostnad och Speed-Gro. Visa bara relevanta val. Automatisk kvalitet samt manuellt läge och enbart normal kvalitet. Spara profil lokalt med återställning.
- Farm, Greenhouse och Ginger Island med giltiga säsonger och valfri horisont. Visa alternativ som inte hinner skördas och varför. Kontrollera T4 och gränsfall där snabbare tillväxt ger en extra skörd.

## 3. Kassaflöde och arbetskalender

- Skapa en gemensam händelselista per scenario med tid, gröda, antal, aktivitet, belopp och saldo. Stöd flera planteringsdagar. Separera skörd, försäljning och betalning. Modellera direktförsäljning och leveranslåda.
- Återinvestering av/på. Ange om intäkter får finansiera nya köp. Visa när en plan saknar pengar. Återplantera endast när nästa skörd ryms och respektera lediga rutor, lager och betalningsdag.
- Klick på en gröda öppnar kort med investering, intäkter, nettovinst, ROI, slutsaldo och första återbetalningsdag. Visa saldokurva med in- och utbetalningar samt kalender för sådd, skörd och omplantering. Summera arbetsdagar och antal åtgärder. Kontrollera T5–T6.
- Visa separat vad som betalats inom perioden och vad som kommer senare. Samma händelser ska ge identiska belopp i tabell, kort, graf och kalender.

## 4. Förädling och maskinkö

- Jämför alltid med samma skörd såld rå. Börja med Potato och Preserves Jar. Utöka till Keg, Dehydrator och Cask för giltiga produkter. Fertilizer påverkar odlingen före skörd.
- Synkronisera slider 0–100 % och heltalsfält per skörd. Visa faktiskt antal, resterande råvaror och avrundning. Ta hänsyn till kvalitet, receptstorlek, antal maskiner, arbetstid i spelet och kö. Ange hur ofullständiga satser hanteras.
- Egen kalender för start, färdig produkt, hämtning och betalning. Visa fördröjd likviditet, merintäkt, extra nettovinst och vinst per maskindag. Låt intäkter påverka framtida köp först när de är tillgängliga. Visa jämförelse med och utan återinvestering när nästa skörd påverkas. Kontrollera T7–T8.

## 5. Visuell slutbearbetning

- Utgå från Stardew Profits visuella känsla. Landskapsbakgrund, pixeltypografi i rubriker, träpaneler och grödikoner med klarlagda rättigheter. Prioritera läsbara siffror, kontrast och tydliga markeringar även utan färg.
- Behåll sorterbar tabell. Komplettera med jämförande staplar och vald grödas detaljvy. Visa tydligt högst nettovinst, högst ROI och snabbast återbetalning. Göm avancerade inställningar tills de behövs.
- Verifiera mobil och bred skärm, tangentbord, diagrammens textalternativ samt båda befintliga sidorna.

**Senare förslag** · Blandade grödor, Seed Maker med lager inför nästa år och automatisk optimering av en hel odlingsplan. Vänta tills enskilda scenarier går att lita på.
