# E2E testai (TA1–TA17)

Scenarijus `run.js` naršyklėje (Playwright, Chromium) atlieka visus 17 Testavimo dokumento
atvejų su jų duomenų rinkiniais ir papildomai patikrina NF1 (be horizontalaus slinkimo 360 px
pločio ekrane). `fake-off.js` – „Open Food Facts“ API pakaitalas, kad testai būtų pakartojami
ir būtų galima imituoti API sutrikimą (TA3.5, L8b).

Paleidimas (tuščia duomenų bazė, nes pirmoji paskyra tampa administratoriumi):

```bash
npm i --no-save playwright && npx playwright install chromium
node tests/e2e/fake-off.js &
npx prisma migrate reset --force
npm run build && OFF_BASE_URL=http://localhost:4010 PORT=3100 npm start &
node tests/e2e/run.js
```

Rezultatai išvedami į konsolę ir `tests/e2e/output/results.json`, ekrano nuotraukos – į
`tests/e2e/output/`. Kamera be grafinės aplinkos neprieinama, todėl skenavimas imituojamas
atidarant `/lookup/<kodas>` – tą patį adresą atidaro skeneris nuskaitęs kodą.
