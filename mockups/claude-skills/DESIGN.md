# Designsystem för Såfönstret

Gäller bara prototypen i den här mappen. Värdena finns som variabler överst i `styles.css`.

## Färg

- **Vägg** (`--wall`): säsongens färg. Vår grön, sommar gul, höst orange, vinter blå. Samma färg är accent på köplappen.
- **Fönster** (`--pane`): tiden mellan sådd och behov. Används bara där tid eller data visas.
- **Bläck** (`--soil-ink`): text, reglage och köplapp.
- **Växer** (`--growing`), **betalt** (`--paid`), **i jorden** (`--buried`): var guldet är. De används inte till dekor.
- **Jämförelse** (`--rival-1`, `--rival-2`): den andra linjen är också streckad, så färgen bär inte ensam.

## Typografi

Familjen Grotesk, 400 till 700, med siffror i fast bredd. Köpet är störst på köplappen, saldot störst i diagrammet. Inga versala etiketter ovanför rubriker.

## Form

Platt, utan skuggor som djup. Radie 7 till 8 px på kontroller och 14 px på köplappen. Fönstret har raka hörn eftersom kanterna är reglage.

## Rörelse

- Dragning följer pekaren direkt. Landning 180 ms.
- Radbyten 220 ms, 110 ms under dragning, ingen vid tangentbord.
- Siffror och kurvor byts direkt.

## Bredder

- Från 2200 px: hela köplappen framme, utan flikar, och belopp vid varje betalning på vald rad.
- 1140 till 2199 px: diagram och köplapp sida vid sida.
- Under 1140 px: köplappen är ett ark i nederkanten.
- Under 700 px: varje gröda får två rader.

## Text

Svenska, korta meningar, du-tilltal. Spelets egna namn är kvar på engelska. "ca" visas när kvaliteten är ett väntat medelvärde.
