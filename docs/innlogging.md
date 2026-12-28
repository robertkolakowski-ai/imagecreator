# Innlogging og personlig bibliotek

Innlogging er valgfritt. Uten oppsettet under virker appen som før, og alt lagres bare i nettleseren.
Med oppsettet får hver bruker sine egne bilder, oppskrifter og interiørprosjekter på alle enheter.

## Oppsett (én gang)

1. **Supabase:** Lag et prosjekt på [supabase.com](https://supabase.com/dashboard), helst i en EU-region.
2. **Database:** Åpne *SQL Editor*, lim inn hele `supabase/migrations/20261224150000_brukerbibliotek.sql` og kjør den.
3. **Google-innlogging:** Følg [Supabase sin veiledning](https://supabase.com/docs/guides/auth/social-login/auth-google).
   Du lager en OAuth-klient hos Google og limer klient-ID og hemmelighet inn i Supabase under *Authentication → Providers → Google*.
4. **Adresser:** Under *Authentication → URL Configuration* setter du *Site URL* til adressen til appen.
   Legg den også inn under *Redirect URLs*.
5. **Vercel:** Legg inn disse under *Environment Variables*, og deploy på nytt:
   - `VITE_SUPABASE_URL`: prosjektets URL
   - `VITE_SUPABASE_PUBLISHABLE_KEY`: nøkkelen som begynner med `sb_publishable_`

   De to over er offentlige. Nøkkelen `sb_secret_…` / `service_role` skal **aldri** legges i en `VITE_`-variabel.

6. **API-nøkler på kontoen:** Kjør `supabase/migrations/20261226130000_api_nokler.sql`, og legg inn
   `API_KEY_ENCRYPTION_SECRET` i Vercel med verdien fra `openssl rand -base64 48`. Den er hemmelig og skal ikke ha `VITE_`
   foran. Uten den lagres nøklene i nettleseren som før. Byttes eller mistes den, må alle legge inn API-nøklene sine på nytt.

   **Nøkler i serverens miljøvariabler** (`FAL_KEY`, `HF_TOKEN` og de andre) kan bare brukes av innloggede som er godkjent.
   Gjester og kontoer som venter på godkjenning, får gratisversjonen uten disse nøklene.
7. **Dele fal.ai-nøkkelen (valgfritt):** Kjør `supabase/migrations/20261226140000_delt_nokkel.sql`, og velg hvem som er eier:
   `update public.approved_members set is_owner = true where email = 'navn@example.com';`
   Eieren slår deling av og på under *Nøkler og kode*, og setter månedsgrensen per person der. Databasen håndhever grensen,
   og de andre får aldri se nøkkelen.

Med Docker legges verdiene i `.env` før `docker compose up -d --build`, fordi de bygges inn i nettsiden.

## Godkjenne familie og venner

Alle kan logge inn, men bare godkjente e-postadresser får lagre i skyen. Kjør dette i *SQL Editor*, med små bokstaver:

```sql
insert into public.approved_members (email, note) values ('navn@example.com', 'Søster');
```

Husk å legge til deg selv. Fjerner du en adresse, kan personen fortsatt hente og slette sitt eget, men ikke lagre nytt.

La *Confirm email* stå på under *Authentication → Providers → Email*. Uten den kan noen registrere seg med en
godkjent adresse de ikke eier.

## Innlogging med e-postlenke

Den innebygde e-posten i Supabase når bare medlemmer av prosjektets eget team. Koble derfor til
[egen SMTP](https://supabase.com/docs/guides/auth/auth-smtp) først, og sett så `VITE_AUTH_EMAIL=true`.
Lenken må åpnes i samme nettleser som den ble bestilt fra.

## Slik virker det

- Nettleseren har en kopi per bruker. Den synkroniseres ved oppstart, etter endringer og når vinduet får fokus.
- Endres det samme på to enheter samtidig, vinner den som lagrer sist.
- Når innlogging er satt opp, åpner appen med en velkomstside. Man kan fortsette uten konto. Valget gjelder til fanen lukkes.
- Logger du ut, slettes kopien fra nettleseren hvis alt er lagret i skyen. Ellers blir den liggende til neste innlogging.
- API-nøkler (fal.ai, Together, OpenAI og Google) lagres kryptert på kontoen. Nettleseren får bare vite de siste tegnene.
  Appens server låser opp nøkkelen når et bilde skal lages. Hugging Face-token og PIN-kode ligger fortsatt i nettleseren,
  fordi tokenet brukes direkte derfra.
- Databasen håndhever at ingen kan lese andres rader eller filer (RLS). Den som eier Supabase-prosjektet, har teknisk tilgang til alt.
- «Slett kontoen min» fjerner bildefiler, rader og konto.
