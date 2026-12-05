# ImageCreator Pro Studio

En norskspråklig **Dark Pro-Studio** applikasjon for AI-bildegenerering drevet av en **Multi-Agent Graph-arkitektur** – bygget for å gi toppklasse **fotorealisme** og **alle andre bildesjangre** (portrett, natur, produktfoto, arkitektur, akvarell/maleri, 3D/Pixar, anime og logo/typografi) til lavest mulig pris per bilde.

## Høydepunkter

- **Dobbel Agent Graph-arkitektur (`agents/`):**
  - **Runtime Bilde-Agentgraf (6 noder):** Intensjonsanalyse → Norsk-til-Engelsk Magisk Prompt-regissør → Virtuell kameraoptikk & lyssetting → Pris-/modellruter → Syntesemotor → Kvalitetskritiker.
  - **App-Bygger Agentgraf (6 noder + QA-kritiker):** Komplett multi-agent spesifikasjon og automatisk verifikasjon (`npm run agents:verify` — score **9.73/10**).
  - **Interaktiv Agent Graph-visning i appen:** Utforsk nodene visuelt, inspiser inn-/utdata og test norsk prompt-ruting i sanntid.
- **Rimelig Pay-as-you-go økonomimodell:**
  - **Gratis Studio (0 kr):** Fungerer rett ut av boksen uten API-nøkkel eller betalingskort.
  - **Hurtigutkast (~4 øre / bilde):** Test 25 komposisjoner for ~1 krone med *FLUX.1 [schnell]*.
  - **Studio HD (~38 øre / bilde) & Master 4K (~42 øre):** Oppgrader blinkskuddene med låst `Seed` via *fal.ai*, *Together AI*, *OpenAI* eller *Google Imagen 3*.
- **Innebygd Pro Mørkerom & 4K Eksport:**
  - 8 kino- og fotofargeprofiler (*Kodak Portra 400*, *Nordisk Skumring*, *Leica Monochrom*, m.fl.), eksponering, kontrast, fargetemperatur, mikro-skarphet, optisk vignett, 35mm filmkorn, tekstoverlegg og eksport i **PNG**, **JPG** eller **WebP** opptil **4K**.

## Kom i gang

```bash
npm install
npm run agents:verify
npm run dev
```

Åpne deretter `http://localhost:5173` i nettleseren.
