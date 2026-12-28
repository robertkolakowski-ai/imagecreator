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

**Kostnadssikkerhet:** Gratis-nivået (`0 kr`) bruker gratis motorer. Serverens betalte nøkler brukes ikke automatisk bare fordi de er konfigurert; de brukes når du velger et betalt kvalitetsnivå/leverandør. Er innlogging satt opp, kan bare godkjente brukere bruke serverens env-nøkler. `STUDIO_ACCESS_CODE` er en felles PIN som åpner dem uten konto.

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

## 3. Innlogging for flere brukere (valgfritt)

Med Supabase får hver bruker sitt eget bibliotek på alle enheter. Se [docs/innlogging.md](docs/innlogging.md).

---

## Vern mot misbruk

- **Grense på antall kall:** 60 POST-kall per minutt og 8 feil koder per 10 minutter, per adresse. Endres med `RATE_LIMIT_POST_PER_MIN` og `RATE_LIMIT_PIN_FAILS`.
- **På Vercel** teller hver serverinstans for seg. Sett `UPSTASH_REDIS_REST_URL` og `UPSTASH_REDIS_REST_TOKEN` (gratis database hos Upstash) for én felles telling.
- **Bak egen proxy** (nginx, Caddy): sett `TRUST_PROXY=true`, ellers telles alle besøkende som én adresse.
- **Sikkerhetshoder** sendes på alle svar. Innholdsreglene (CSP) står foreløpig i varslingsmodus: brudd vises i nettleserens konsoll, men ingenting stoppes. Se `server/securityHeaders.ts`.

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
  - `npm run test:e2e` (Playwright i mobilstørrelse mot den ferdigbygde appen, med etterlignet bildetjeneste; kjør `npm run build` først)
