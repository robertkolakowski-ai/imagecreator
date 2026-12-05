# ImageCreator Pro Studio

En norskspråklig **Dark Pro-Studio** applikasjon for AI-bildegenerering drevet av en **Multi-Agent Graph-arkitektur** – bygget for å gi toppklasse **fotorealisme** og **alle andre bildesjangre** (portrett, natur, produktfoto, arkitektur, akvarell/maleri, 3D/Pixar, anime og logo/typografi) til lavest mulig pris per bilde.

---

## 1. Publiser til Vercel (1 klikk – Anbefalt)

Prosjektet er ferdig konfigurert med `vercel.json` og Serverless Functions i `api/`:

1. Gå til **[vercel.com/new](https://vercel.com/new)** og velg GitHub-repoet **`robertkolakowski-ai/imagecreator`**.
2. *(Valgfritt, men anbefalt for raskest toppkvalitet)* Åpne **Environment Variables** i Vercel før du trykker Deploy og legg inn én eller flere av:
   - `HF_TOKEN` = gratis token fra [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens) *(0 kr, uten bankkort – gir rask FLUX.1-schnell tilgang)*
   - `FAL_KEY` = nøkkel fra [fal.ai](https://fal.ai) *(Pay-as-you-go: ~4 øre per bilde for FLUX Schnell, ~38 øre for FLUX 1.1 Pro HD)*
3. Klikk **Deploy** – både frontend og `/api/*`-backend er live på eget domene i løpet av ~45 sekunder!

---

## 2. Kjør på egen server / VPS (Docker eller Node.js)

### Alternativ A: Med Docker Compose (1 kommando)
```bash
git clone https://github.com/robertkolakowski-ai/imagecreator.git
cd imagecreator
cp .env.example .env   # (Valgfritt: legg inn HF_TOKEN eller FAL_KEY i .env)
docker compose up -d --build
```
Appen kjører da i produksjonsmodus på **`http://<din-server-ip>:3000`**.

### Alternativ B: Direkte med Node.js (PM2 / Systemd / Lokal PC)
```bash
npm install
npm run build
npm start
```
*(Eller `npm run dev` under utvikling på `http://localhost:5173`.)*

---

## Høydepunkter i arkitekturen

- **Dobbel Agent Graph-arkitektur (`agents/`):**
  - **Runtime Bilde-Agentgraf (6 noder):** Intensjonsanalyse → Fullspråklig Norsk-til-Engelsk oversettelse & Magisk Prompt → Virtuell kameraoptikk & lys → Pris-/modellruter → Syntesemotor → Kvalitetskritiker.
  - **App-Bygger Agentgraf (6 noder + QA-kritiker):** Verifiseres med `npm run agents:verify`.
- **Innebygd Pro Mørkerom & 4K Eksport:**
  - 8 kino- og fotofargeprofiler (*Kodak Portra 400*, *Nordisk Skumring*, *Leica Monochrom*, m.fl.), eksponering, kontrast, fargetemperatur, skarphet, vignett, 35mm filmkorn, tekstoverlegg og eksport i **PNG**, **JPG** eller **WebP** opptil **4K**.
