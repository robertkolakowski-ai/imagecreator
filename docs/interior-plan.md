# Plan: Interiør som høydepunkt i ImageCreator

## Mål og avgrensning

Gjør det enkelt å gå fra en idé om et rom til et troverdig, personlig og redigerbart interiørbilde – uten å skjule pris eller overskrive brukerens ønsker. Første målgruppe er mennesker som vil visualisere boligrom; profesjonelle bolig- og interiørpresentasjoner er et naturlig neste steg. Start med tekst-til-bilde; bevaring av et faktisk rom fra et opplastet bilde må ikke loves før bildebasert redigering er verifisert hos leverandørene.

## Utgangspunkt i kodebasen

- `src/data/promptLibrary/image/architecture.ts` har allerede interiørprompter, men interiør deler kategori med arkitektur. Søk støtter norske og engelske synonymer i `src/data/promptLibrary/search.ts`.
- `agents/studio-graph/catalog.ts` har en felles arkitektur-/interiørsjanger med vidvinkel, blåtime og nordisk uttrykk som standard. Dette kan være feil for andre rom, stiler og lysforhold.
- `src/components/StudioView.tsx` og `src/services/imageEngine.ts` er inngangen til generering; `src/components/DarkroomView.tsx` og galleriet gir etterbehandling og historikk.
- Bibliotekstesten i `tests/prompt-library.test.ts` låser i dag antall prompter og kategorier. Kategori- eller innholdsutvidelser krever bevisst oppdatering av kontrakten og testene.

## Prioritert gjennomføring

### Gruppe 1 – Interiørgrunnlag og oppdagbarhet

1. Kartlegg eksisterende interiørprompter og brukerreisen fra bibliotek til studio. Definer et lite, mangfoldig sett med rom: stue, kjøkken, soverom, bad og hjemmekontor.
2. Gjør interiør lett å finne i biblioteket, med norske og engelske søkeord og tydelige romtyper. Vurder egen kategori mot en tydelig underkategori; behold eksisterende prompt-ID-er og lenker.
3. Kurater maler med reelle variasjoner i stil, materialer og dagslys, ikke bare nordisk luksus. Hver mal skal ha redigerbar tekst, relevante negative føringer og realistiske kamera-/lysvalg der de støttes.
4. Test søk, kategorifiltrering, unike ID-er, begge språk, forhåndsvisning og overføring til studio. Oppdater eventuelle antallskontrakter eksplisitt.

**Ferdig når:** En bruker finner minst én relevant mal for hver av de fem romtypene og kan åpne den i studio med innstillingene intakt. Eksisterende arkitekturprompter og søk fungerer fortsatt.

### Gruppe 2 – Veiledet rombrief

Lag et kompakt, valgfritt interiørpanel i studio: romtype, stil, fargepalett, materialer, lys og utsnitt. Vis den genererte briefen som redigerbar tekst, og la eksplisitt brukerinput ha forrang. Unngå motstridende standarder som blåtime når brukeren ber om dagslys. Definer tomme valg og en tydelig nullstilling; eksisterende fritekstflyt skal fungere uendret.

**Ferdig når:** Valg kan kombineres, endres og fjernes uten dupliserte eller motstridende instruksjoner, og tastatur/mobil støttes. Legg til enhetstester for briefbygging og regresjonstester for brukerprioritet i agentgrafen.

### Gruppe 3 – Fotorealisme og kontroll

Forbedre interiørspesifikk regi: troverdig romgeometri og vertikaler, konsistent lys, materialtekstur, møbelskala og gjennomførbare kameravinkler. Skill rominteriør fra eksteriør i planleggingen uten å endre andre sjangre. Ikke legg til stil eller gjenstander som motsier briefen. Kontroller modell-/leverandørstøtte før negative prompter eller spesielle innstillinger vises som virksomme.

**Ferdig når:** Kontraktstester dekker rom, lys og eksplisitte brukerønsker; et dokumentert manuelt testsett sammenligner flere rom og stiler på tilgjengelige motorer. Heuristiske planestimater omtales ikke som faktisk bildekvalitet.

### Gruppe 4 – Iterasjon og presentasjon

Gjør det enkelt å gjenbruke brief og innstillinger fra et resultat, lage en ny variant og åpne bildet i mørkerommet. Undersøk før/etter og rombevarende redigering som separat funksjon: avklar modellstøtte, personvern, kostnad og lagring først. Tydeliggjør at vanlige nygenereringer ikke garanterer samme rom eller møbler.

**Ferdig når:** Brukeren kan gå fra resultat tilbake til redigerbar brief og generere på nytt uten å miste valg; eksport og eksisterende galleri fungerer fortsatt.

## Kvalitet og måling

- Kjør `npm run typecheck`, `npm test`, `npm run agents:verify` og `npm run build` per implementeringsgruppe. Suppler med manuell mobil-, tastatur- og skjermlesersjekk.
- Opprett et fast evalueringssett med fem rom, minst tre ulike stiler og både dagslys og kveldslys. Sammenlign etter brief-troskap, geometri, lys, materialer og møbelskala; noter modell, innstillinger og kostnad. Ikke trekk bastante kvalitetskonklusjoner fra ett bilde.
- Mål først baseline for om brukere finner en mal, kommer til første generering og ønsker å iterere. Sett mål etter at baseline finnes; samle kun nødvendige data med tydelig samtykke der det kreves.
- Behold gratisnivåets kostnadsgarantier og vis faktisk leverandør/kostnad når tilgjengelig. Ikke send rombilder eller personopplysninger til nye tjenester uten eksplisitt informasjon og samtykke.

## Åpne produktbeslutninger

Skal interiør være egen hovedkategori eller en fremhevet del av arkitektur? Hvilke rom og stiler er viktigst for målgruppen? Skal rombevarende bildeopplasting prioriteres foran flere maler når leverandørstøtte og kostnader er avklart? Avklar disse med faktiske brukere før større investeringer i gruppe 4.
