# Arbete i detta repo

Läs docs/HANDOFF.md och aktuell fas i docs/PLAN.md. Läs endast berörda testfall och källor. Svara Jonas på svenska. Håll ändringar små och verifierbara.

- Arbeta i en fas åt gången. Bevara Food & Energy, sortering, filter och befintliga länkar. Ändra inte den publicerade Sites-versionen.
- Håll ekonomin fristående från DOM. Separera indata, spelregler, händelser och presentation allt eftersom de behövs. Börja med befintlig JavaScript. Undvik en ramverksmigrering utan konkret behov.
- Skriv reproducerbara tester för ändrad logik. Dokumentera spelversion, källa och antaganden för nya värden. Skilj uppskattat utfall från garanterat utfall.
- Kontrollera båda sidorna efter ändringar. Rapportera testkommandon, utfall och kvarvarande osäkerheter. Uppdatera status och nästa steg i docs/PLAN.md vid avslutad etapp.
- Hämta referenskod selektivt. Importera inte andras kod, bilder eller typsnitt utan verifierade rättigheter. Lägg inga inloggningsuppgifter eller lokala inställningar i Git.
- Reproducera beräkningsfel via den väg användaren kör. Härled förväntat värde från en spelregel eller ett oberoende räkneexempel, lägg till ett regressionstest och kör `node --test`. Vid ändringar i C2, jämför ett berört scenario i gränssnittet med motorn.
