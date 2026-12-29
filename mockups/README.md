# Fas 5A · mockups

Separata, klickbara layoutförslag för Crops. Produktionsappen i `web/` är oförändrad.

## Starta lokalt

Från reporoten:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Öppna [förhandsvisningen](http://127.0.0.1:8000/mockups/).

Direktlänkar: [B1](http://127.0.0.1:8000/mockups/b1.html), [B2](http://127.0.0.1:8000/mockups/b2.html), [B3](http://127.0.0.1:8000/mockups/b3.html).

## Scenario

Vår dag 1–28, 5 000 g, 15 rutor, 15 önskade plantor, Pierre, normal kvalitet, direktbetalning, återinvestering och en Preserves Jar. Siffrorna är förberäknade med `Ledger.planScenario`.

Potato vid 100 % förädling: −900 g under våren, 4 100 g i saldo dag 28, 10 500 g senare och 9 600 g i slutvinst. 50 % av 20 skördade enheter är 10.

Bygg om underlaget med `node mockups/build-scenario.js`.

## Typsnitt

- Figtree, SIL Open Font License 1.1. Se `fonts/OFL-Figtree.txt`.
- Press Start 2P, SIL Open Font License 1.1. Se `fonts/OFL-PressStart2P.txt`.

Landskap och grödikoner är egna SVG-former.
