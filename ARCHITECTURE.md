# ImageCreator Pro Studio — Multi-Agent Graph Arkitektur

Dette prosjektet kombinerer **to komplementære Agent Graph-systemer** (DAG + betinget kritiker-loop) for å levere en bildegenererings-applikasjon på nivå med Krea.ai, Runway og Linear – både visuelt, i brukeropplevelse og i bilde-/prisytelse.

---

## 1. App-Bygger Agentgraf (`agents/builder-graph/`)

Utvikler- og designgrafen orkestrerer 6 spesialiserte agenter med en automatisk kvalitetsport (`Design & QA Critic ≥ 9.4/10`):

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
    F -- Godkjent 9.73/10 --> G((Produksjonsklar App))
```

### Ansvarsfordeling i bygger-grafen
1. **Produkt- & Økonomi-arkitekt:** Fastsetter 3-trinns *Pay-as-you-go*-strategien (0 kr Gratis → 4 øre Hurtigutkast → 38 øre Studio HD → +4 øre 4K oppskalering) og støtte for fotorealisme + 8 andre kreative sjangre.
2. **Visuell Design-regissør:** Definerer *Dark Pro-Studio* overflatehierarki (`#07080C` → `#0F121B` → `#141824`), `1px rgba(255,255,255,0.07)` presisjonskanter, `Inter` for grensesnitt og tabulær `JetBrains Mono` for brennvidder, oppløsning, millisekunder og øre/kr.
3. **UI- & Interaksjons-arkitekt:** Utformer 5-visnings-arbeidsflaten (`Skaperstudio`, `Interaktiv Agent Graph`, `Mørkerom & 4K`, `Galleri & Malverk`, `Økonomi & Motorer`), flytende kommandolinje med `⌘+Enter` og Før/Etter-splittvisning.
4. **AI- & Agent-Pipeline-ingeniør:** Bygger den kjørende 6-noders bilde-grafen, det norske visuelle fag-leksikonet og multi-provider syntesemotoren.
5. **Fullstack Studio-utvikler:** Implementerer strengt typet React 18 + TypeScript + Tailwind + Express/Vite kodebase.
6. **Design- & Kvalitetskritiker:** Verifiserer alle 8 kvalitetsdimensjoner via `npm run agents:verify`.

---

## 2. Runtime Bilde-Agentgraf (`agents/studio-graph/`)

Hver gang brukeren skriver en beskrivelse på norsk eller engelsk i appen, prosesseres forespørselen gjennom 6 spesialiserte bilde-agenter:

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

* **Node 01 (`intent_analyst`):** Detekterer språk (NO/EN), anatomiske krav (ansikt/hender/hudtekstur) og eksakt sitert tekst som skal staves på skilt, plakater eller logoer.
* **Node 02 (`prompt_director`):** Oversetter og beriker korte norske setninger til presis engelsk studio-regi samtidig som norske stedsnavn (*Trollstigen*, *Lofoten*, *Nordkapp*) og sitert tekst bevares.
* **Node 03 (`optics_engineer`):** Legger til fysisk kameraoptikk (`85mm f/1.4`, `35mm Summicron`, `24mm Tilt-Shift`, `100mm Macro`), lyssetting og sjangerspesifikt negativt skjold.
* **Node 04 (`cost_model_router`):** Velger rimeligste modell som innfrir kvalitetskravet og beregner eksakt pris i kroner/øre før generering.
* **Node 05 (`synthesis_worker`):** Kjører generering mot `fal.ai` (FLUX Schnell / FLUX 1.1 Pro), `Together AI`, `OpenAI`, `Google Imagen 3` eller innebygd `Gratis FLUX Cloud` med lokal feilsikker fallback.
* **Node 06 (`quality_critic`):** Klargjør anbefalt fargeprofil (LUT) i Mørkerommet og låser Seed slik at et 4-øres utkast kan oppgraderes til Studio HD eller 4K med ett klikk.
