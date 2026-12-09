# ImageCreator Pro Studio

En norskspråklig **Dark Pro-Studio** applikasjon for AI-bildegenerering drevet av en **Multi-Agent Graph-arkitektur** – bygget for å gi toppklasse **fotorealisme** og **alle andre bildesjangre** (portrett, natur, produktfoto, arkitektur, akvarell/maleri, 3D/Pixar, anime og logo/typografi) til lavest mulig pris per bilde.

---

## 1. Publiser til Vercel (1 klikk – Anbefalt)

Prosjektet er ferdig konfigurert med `vercel.json` og Serverless Functions i `api/`:

1. Gå til **[vercel.com/new](https://vercel.com/new)** og velg GitHub-repoet **`robertkolakowski-ai/imagecreator`**.
2. *(Valgfritt)* Åpne **Environment Variables** i Vercel før du trykker Deploy og legg inn én eller flere av:
   - `HF_TOKEN` = gratis token fra [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens) *(0 kr, uten bankkort – kan gi bedre gratis ZeroGPU-kvote)*
   - `FAL_KEY` = nøkkel fra [fal.ai](https://fal.ai) *(Pay-as-you-go: brukes kun når du velger betalt nivå/modell i appen)*
3. Klikk **Deploy** – både frontend og `/api/*`-backend er live på eget domene i løpet av ~45 sekunder!

**Kostnadssikkerhet (sikker som standard):** Gratis-nivået (`0 kr`) bruker gratis motorer. Serverens **betalte** nøkler (`FAL_KEY`, `TOGETHER_API_KEY`, `OPENAI_API_KEY`, `GEMINI_API_KEY`) kan kun brukes når du har satt `STUDIO_ACCESS_CODE` **og** forespørselen oppgir riktig PIN. Uten PIN er de låst (og meldes ikke som tilgjengelige i `/api/health`). Gratis `HF_TOKEN` kan brukes uten PIN så lenge ingen PIN er konfigurert. Nøkler brukeren selv legger inn i appen fungerer som før. For private/lokale deploys kan du sette `ALLOW_UNPROTECTED_SERVER_KEYS=true` for å bruke serverens nøkler uten PIN (ikke bruk dette på en offentlig URL).

**Rate limiting:** Alle `POST /api/*`-ruter er begrenset per IP (standard 30/min), og gale PIN-forsøk gir `429` etter 8 forsøk per 10 minutter. Tilstanden ligger i minnet; på Vercel/serverless er det best effort (per varm instans). Bak reverse proxy leses første hopp i `X-Forwarded-For`.

---

**Sikkerhet og kostnadstak:**
- **Dagsbudsjett:** `SERVER_DAILY_BUDGET_NOK` (standard 50, `0`/`off` skrur av) setter et tak per UTC-dag for estimert forbruk på serverens betalte nøkler. Når taket er nådd, avvises betalte kall med serverens nøkler med en norsk feilmelding, mens gratis motorer og brukerens egne nøkler fortsetter å virke. `/api/health` viser `serverBudget: { limitNok, spentNok }` kun til PIN-godkjente klienter.
- **Varig rate limiting:** Sett `UPSTASH_REDIS_REST_URL` og `UPSTASH_REDIS_REST_TOKEN` (Upstash Redis) for at rate limiting og dagsbudsjett skal holde på tvers av serverless-instanser. Uten dem, eller ved Upstash-feil, brukes minnet (best effort).
- **Sikkerhetshoder:** Alle svar har CSP, `X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy` (og HSTS i produksjon). Policyen ligger i `server/securityHeaders.ts` og speiles i `vercel.json`; legger du til nye eksterne verter i frontend må `connect-src`/`img-src` oppdateres begge steder.
- **Inputvalidering:** Alle POST-ruter valideres i `server/validation.ts` (lengder, enum-verdier, dimensjoner, kun `data:image/...`-bilder) og gir `400 { ok:false, errorMessage }` ved ugyldig input.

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
  - **Runtime Bilde-Agentgraf (6 noder):** Intensjonsanalyse → Norsk-til-engelsk visuell regi (med bruker-prioritet) → virtuell optikk/lys → pris-/modellrute → syntesemotor → kvalitets-/LUT-anbefaling.
  - **App-Bygger Agentgraf (6 noder + QA-gate):** Struktur-sjekk med `npm run agents:verify` (ikke en full E2E-test).
- **Innebygd Pro Mørkerom & 4K Eksport:**
  - 8 kino- og fotofargeprofiler (*Kodak Portra 400*, *Nordisk Skumring*, *Leica Monochrom*, m.fl.), eksponering, kontrast, fargetemperatur, skarphet, vignett, 35mm filmkorn, tekstoverlegg og eksport i **PNG**, **JPG** eller **WebP** (inkl. oppskalering i nettleser).
- **Kvalitetssikring / verifikasjon:**
  - `npm run typecheck` (TypeScript)
  - `npm test` (node:test for intent/ruting/plan-kontrakt)
  - `npm run agents:verify` (builder-graph sanity check)
  - `npm run build` (bundler `server/vercel/*` til `api/*` + bygger Vite-frontend)
