# ImageCreator Pro Studio — Multi-Agent Graph Arkitektur

Dette prosjektet kombinerer **to Agent Graph-systemer** (DAG + betinget kritiker-loop) for å levere en norsk-først bildegenereringsapplikasjon med tydelig kostnadsstyring, prompt-regi og redigeringsflyt.

---

## 1. App-Bygger Agentgraf (`agents/builder-graph/`)

Utvikler-/designgrafen beskriver 6 roller med en kvalitetsgate (`Design & QA Critic ≥ 9.4/10`):

```mermaid
graph LR
    A[01. Produkt- & Økonomi-arkitekt] --> B[02. Visuell Design-regissør]
    A --> D[04. AI- & Agent-Pipeline-ingeniør]
    B --> C[03. UI- & Interaksjons-arkitekt]
    C --> E[05. Fullstack Studio-utvikler]
    D --> E
    E --> F{06. Kvalitetskritiker Gate >= 9.4}
    F -- Revisjon hvis < 9.4 --> B
    F -- Revisjon hvis < 9.4 --> E
    F -- Godkjent --> G((Leveranse))
```

### Viktig avgrensning
- `npm run agents:verify` kjører en **statisk/struktur-sjekk** (`createStaticVerificationReport()` + fil/trace-sanity i `runFilesystemBuilderVerification.ts`).
- Dette er **ikke** en full automatisert test-suite for runtime-oppførsel. Kjerneoppførsel dekkes i tillegg av `node:test`-tester (`npm test`).

---

## 2. Runtime Bilde-Agentgraf (`agents/studio-graph/`)

Hver genereringsforespørsel planlegges gjennom 6 noder. Noder 1–4 er planleggingsnoder (deterministisk), mens 5–6 oppdateres med faktisk utførelsesstatus av syntesemotoren i klienten.

```mermaid
graph LR
    N1[01. Intensjons- & Sjanger-analytiker] --> N2[02. Magisk Prompt-regissør NO->EN]
    N1 --> N3[03. Optikk-, Lys- & Stil-ingeniør]
    N2 --> N3
    N3 --> N4[04. Økonomi- & Modell-ruter]
    N4 --> N5[05. Syntese- & Diffusjonsmotor]
    N5 --> N6[06. Kvalitetskritiker & Mørkerom]
    N6 -. 1-klikks Seed-låst oppgradering .-> N4
```

### Node-ansvar (runtime)
1. **Intent Analyst (`intent_analyst`):** Detekterer språk (NO/EN/mixed), person/portrett-signal, sitert tekst og brukerens eksplisitte prioritet.
2. **Prompt Director (`prompt_director`):** Bygger engelsk visuell regi fra norsk input (med prioritet på brukerens fritekst) og bevarer sitert tekst/stedsnavn.
3. **Optics Engineer (`optics_engineer`):** Setter optikk/lys/sjanger-tokens, negativt skjold og redigeringsmodus (Kontext/Qwen) når referansebilde finnes.
4. **Cost/Model Router (`cost_model_router`):** Velger modell/oppløsning/seed og estimerer kostnad i NOK/øre basert på valgt nivå.
5. **Synthesis Worker (`synthesis_worker`):** Utfører faktisk generering/redigering via server + nettleser-fallback (status oppdateres til `running/completed`).
6. **Quality Critic (`quality_critic`):** Foreslår LUT/etterarbeid og oppgraderingssti; status oppdateres etter faktisk resultat.

### Viktig avgrensning
- Kvalitetsscore i planen er en **heuristisk estimat**, ikke en automatisk pikselvurdering av sluttbildet.
- Faktisk leverandør/kostnad kan avvike fra plan ved feil/fallback; klienten oppdaterer trace med faktisk brukt motor og server-rapportert kostnad.

---

## 3. API / Kjøringsgraf (Server + Klient)

```mermaid
graph TD
    UI[Studio UI] --> PLAN[/POST /api/agent-graph/plan/]
    UI --> GEN[/POST /api/generate/]
    UI --> REMBG[/POST /api/remove-bg/]
    UI --> VIDEO[/POST /api/video/]
    UI --> CRITIC[/POST /api/critic/]

    PLAN --> NLU[Semantisk intent-parser + valgfri LLM-tolk]
    NLU --> GRAPH[executeStudioGraph() plan-trace]

    GEN --> ROUTER[Provider-ruter: tier + eksplisitt provider + PIN]
    ROUTER -->|Betalt tier| PAID[FAL / Together / OpenAI / Gemini]
    ROUTER -->|Gratis tier| FREE[HF Router / ZeroGPU / Pollinations / AI Horde]
    ROUTER -->|Feil/nettverk| FALLBACK[Browser fallback (egen IP/kvote)]
```

### Routing-prinsipper (viktig)
- **Gratis-tier skal forbli gratis:** serveren bruker ikke betalte nøkler automatisk bare fordi de finnes i miljøet.
- **Betalt tier er eksplisitt:** betalte nøkler brukes når bruker velger betalt nivå/leverandør.
- **Serverens nøkler er bare for godkjente:** med innlogging satt opp krever serverens env-nøkler (også `HF_TOKEN`) en innlogget og godkjent konto, eller riktig `STUDIO_ACCESS_CODE`. Uten innlogging gjelder bare koden. Regelen ligger i `mayUseServerKeys` i `server/auth.ts`.
- **Kostnad:** server returnerer faktisk kostnad (`actualCostNok`/`actualCostOre`) for kjøringen; klienten bruker dette i historikk.

---

## 4. “Graph setup” i kode (hvor ting henger sammen)

- **Graph-kontrakter/typer:** `agents/types.ts`
- **Runtime plan-graph:** `agents/studio-graph/executeStudioGraph.ts` (noder + kanter + plan-trace)
- **Intent/NLU:** `agents/studio-graph/intentParser.ts`, `agents/studio-graph/dictionary.ts`, `server/intentInterpreter.ts`
- **Server orkestrering:** `server/providers.ts` (tier-respekt, fallback, faktisk kostnad)
- **API-kontrakt (Node/Vercel):** `server/index.ts`, `server/vercel/*` (samme responsfelter/aliaser)
- **Klient runtime-trace:** `src/services/imageEngine.ts` (oppdaterer node 5/6 med faktisk resultat)

---

## 5. Verifikasjon / kvalitetssjekk

Kjør lokalt:

```bash
npm run typecheck
npm test
npm run agents:verify
npm run build
```

- `typecheck`: TypeScript-sjekk (src + agents + server)
- `test`: node:test for intent/routing/plan-kontrakt
- `agents:verify`: statisk builder-graph sanity check
- `build`: bundler Vercel API-handlere (`scripts/bundle-api.mjs`) + bygger frontend (Vite)
