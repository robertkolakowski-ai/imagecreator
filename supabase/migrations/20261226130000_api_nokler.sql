-- API-nøkler per bruker. Appens server krypterer nøkkelen (AES-256-GCM) før den lagres her,
-- så verken databasen, sikkerhetskopien eller nettleseren har den i klartekst.
create table public.user_api_keys (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  provider text not null check (provider in ('falKey', 'togetherKey', 'openaiKey', 'geminiKey')),
  ciphertext text not null check (length(ciphertext) between 1 and 2000),
  hint text not null check (length(hint) <= 4),
  updated_at timestamptz not null default now(),
  primary key (user_id, provider)
);

create trigger user_api_keys_touch
before insert or update on public.user_api_keys
for each row execute function public.touch_library_entry();

alter table public.user_api_keys enable row level security;
revoke all on public.user_api_keys from anon, authenticated;
grant select, insert, update, delete on public.user_api_keys to authenticated;

-- Lese og slette eget: alltid. Lagre: bare så lenge eieren har godkjent deg.
create policy "Les egne nøkler" on public.user_api_keys
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Legg til egne nøkler" on public.user_api_keys
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_approved_member()));

create policy "Endre egne nøkler" on public.user_api_keys
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (select public.is_approved_member()));

create policy "Slett egne nøkler" on public.user_api_keys
  for delete to authenticated
  using (user_id = (select auth.uid()));

notify pgrst, 'reload schema';
