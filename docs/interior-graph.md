# Interiørgraf: arbeidsoppsett

Interiørgrafen i **AI-agentene → Interiør · arbeidsplan** organiserer de seks foreslåtte forbedringene. Den er en statisk produkt- og implementeringsplan, ikke en orkestrator som starter agenter, genererer bilder eller håndhever porter. Hver node viser eksisterende situasjon («delvis»/«planlagt»), oppgaver, inndata/utdata og hva som må dokumenteres før pakken regnes som ferdig. Status er manuelt satt i `agents/interior-graph/blueprint.ts`, ikke målt automatisk.

## Rekkefølge

1. **Kvalitet og forventninger:** Kjør det manuelle evalueringssettet (`docs/interior-evaluation.md`), undersøk leverandørstøtte, kostnad og personvern. Dette gir grunnlaget for de neste pakkene.
2. **Presis romredigering:** Verifiser faktisk maskestøtte før områdemarkering implementeres eller markedsføres. Uten støtte: gi et eksplisitt alternativ, aldri lat som masken brukes.
3. **Visuell stil og materialer:** Kan utvikles parallelt med redigeringsløpet etter at kvalitetskravene er avklart.
4. **Sammenligning og varianter:** Knytt genereringer til prosjektet og bygg videre på eksisterende før/etter- og studiofunksjoner.
5. **Prosjekt og presentasjon:** Samle rombrief, original og varianter. Sørg for kompatibilitet med eksisterende lokale prosjekter og sikker import før deling.
6. **Fra inspirasjon til handling:** Legg til redigerbare tiltak, kilder og budsjetter uten å finne på priser eller mål.

Avhengighetspilene viser anbefalt rekkefølge, ikke automatisk blokkering. Valider hver pakke med typecheck, tester, bygg og relevante manuelle tester. Brukeren velger leverandør; ingen nye tjenester eller automatiske kjøp aktiveres av grafen.

## Integrasjon

Grafen og arbeidskontraktene eksponeres som `interiorGraph` og `interiorWorkPackages` på `/api/graphs` i både Express og Vercel. Eksisterende nøkler beholdes. Grafen ligger separat fra runtime-bildegrafen og endrer ikke generering, modellvalg, prisruting eller lagring.
