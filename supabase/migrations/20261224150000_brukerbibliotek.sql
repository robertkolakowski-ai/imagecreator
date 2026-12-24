-- Innlogging og personlig bibliotek for ImageCreator.
-- Kjøres én gang i Supabase: SQL Editor (lim inn hele filen) eller `supabase db push`.

-- ---------------------------------------------------------------------------
-- 1. Hvem som får lagre i skyen. Redigeres bare av eieren, i Supabase-dashbordet.
--      insert into public.approved_members (email, note) values ('navn@example.com', 'Søster');
-- ---------------------------------------------------------------------------
create table public.approved_members (
  email text primary key check (email = lower(trim(email))),
  note text,
  created_at timestamptz not null default now()
);

-- RLS uten policyer: ingen klient kan lese eller endre listen.
alter table public.approved_members enable row level security;
revoke all on public.approved_members from anon, authenticated;

create function public.is_approved_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from auth.users u
    join public.approved_members m on m.email = lower(u.email)
    where u.id = (select auth.uid())
      and u.email_confirmed_at is not null
  );
$$;

revoke all on function public.is_approved_member() from public, anon;
grant execute on function public.is_approved_member() to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Biblioteket: bilder, oppskrifter og interiørprosjekter.
--    Bildefilene ligger i Storage; `blobs` er stiene raden bruker.
-- ---------------------------------------------------------------------------
create table public.library_entries (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('image', 'recipe', 'interior')),
  id text not null check (length(id) between 1 and 200),
  data jsonb not null,
  blobs text[] not null default '{}',
  updated_at timestamptz not null default now(),
  primary key (user_id, kind, id)
);

create index library_entries_blobs_idx on public.library_entries using gin (blobs);

create function public.touch_library_entry()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

create trigger library_entries_touch
before insert or update on public.library_entries
for each row execute function public.touch_library_entry();

alter table public.library_entries enable row level security;
revoke all on public.library_entries from anon, authenticated;
grant select, insert, update, delete on public.library_entries to authenticated;

-- Lese og slette eget: alltid. Lagre: bare så lenge eieren har godkjent deg.
create policy "Les egne" on public.library_entries
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "Legg til egne" on public.library_entries
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_approved_member()));

create policy "Endre egne" on public.library_entries
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (select public.is_approved_member()));

create policy "Slett egne" on public.library_entries
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ---------------------------------------------------------------------------
-- 3. Privat bildelager. Hver bruker har sin egen mappe: <bruker-id>/<sha256>.<ext>
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'library', 'library', false, 52428800,
  array['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/gif']
);

create policy "Bibliotek: les egne filer" on storage.objects
  for select to authenticated
  using (bucket_id = 'library' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Bibliotek: last opp egne filer" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'library'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_approved_member())
  );

create policy "Bibliotek: slett egne filer" on storage.objects
  for delete to authenticated
  using (bucket_id = 'library' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------------------
-- 4. Brukeren kan slette kontoen sin. Appen sletter bildefilene først
--    (filer må slettes gjennom Storage-API-et); radene følger med kontoen.
-- ---------------------------------------------------------------------------
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'Ikke innlogget';
  end if;
  if exists (
    select 1 from storage.objects
    where bucket_id = 'library' and (storage.foldername(name))[1] = auth.uid()::text
  ) then
    raise exception 'Bildefilene må slettes før kontoen';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
