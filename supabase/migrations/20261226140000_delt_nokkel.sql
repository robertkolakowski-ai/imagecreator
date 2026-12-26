-- Eieren kan dele fal.ai-nøkkelen sin med de godkjente brukerne, med en månedsgrense per person.
-- Deling er av til eieren slår den på i appen. Velg eieren én gang, som administrator:
--   update public.approved_members set is_owner = true where email = 'navn@example.com';
alter table public.approved_members add column is_owner boolean not null default false;
create unique index approved_members_one_owner on public.approved_members (is_owner) where is_owner;

create table public.key_sharing (
  id boolean primary key default true check (id),
  enabled boolean not null default false,
  monthly_limit_ore integer not null default 5000 check (monthly_limit_ore between 0 and 1000000),
  updated_at timestamptz not null default now()
);
insert into public.key_sharing default values;

-- Forbruket følger e-postadressen, så grensen ikke nullstilles ved å slette kontoen.
create table public.shared_key_usage (
  id uuid primary key default gen_random_uuid(),
  email text not null references public.approved_members (email) on update cascade on delete cascade,
  cost_ore integer not null check (cost_ore >= 0),
  -- Bare appens server kjenner koden bak, så brukeren kan ikke rette sitt eget forbruk.
  settle_hash text,
  created_at timestamptz not null default now()
);
create index shared_key_usage_month_idx on public.shared_key_usage (email, created_at);

-- RLS uten policyer: alt går gjennom funksjonene under.
alter table public.key_sharing enable row level security;
alter table public.shared_key_usage enable row level security;
revoke all on public.key_sharing, public.shared_key_usage from anon, authenticated;

-- E-posten til den innloggede, bare når den er godkjent.
create function public.current_member_email()
returns text
language sql stable security definer set search_path = ''
as $$
  select m.email
  from auth.users u
  join public.approved_members m on m.email = lower(u.email)
  where u.id = (select auth.uid()) and u.email_confirmed_at is not null;
$$;

create function public.is_key_owner()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select 1 from public.approved_members where is_owner and email = public.current_member_email());
$$;

create function public.shared_use_this_month(member text)
returns integer
language sql stable security definer set search_path = ''
as $$
  select coalesce(sum(cost_ore), 0)::integer
  from public.shared_key_usage
  where email = member
    and created_at >= date_trunc('month', now() at time zone 'Europe/Oslo') at time zone 'Europe/Oslo';
$$;

-- Eierens krypterte fal.ai-nøkkel. Bare til bruk i funksjonene her.
create function public.owner_fal_key()
returns table (user_id uuid, ciphertext text)
language sql stable security definer set search_path = ''
as $$
  select k.user_id, k.ciphertext
  from public.user_api_keys k
  join auth.users u on u.id = k.user_id and u.email_confirmed_at is not null
  join public.approved_members m on m.email = lower(u.email) and m.is_owner
  where k.provider = 'falKey'
  limit 1;
$$;

revoke all on function public.current_member_email(), public.is_key_owner(), public.shared_use_this_month(text),
  public.owner_fal_key() from public, anon, authenticated;

create function public.shared_key_status()
returns jsonb
language sql stable security definer set search_path = ''
as $$
  select case when public.current_member_email() is null then null else jsonb_build_object(
    'isOwner', public.is_key_owner(),
    'enabled', s.enabled,
    'hasKey', exists (select 1 from public.owner_fal_key()),
    'limitOre', s.monthly_limit_ore,
    'usedOre', public.shared_use_this_month(public.current_member_email())
  ) end
  from public.key_sharing s;
$$;

create function public.set_key_sharing(new_enabled boolean, new_limit_ore integer)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not public.is_key_owner() then
    raise exception 'Bare eieren kan endre delingen';
  end if;
  update public.key_sharing
  set enabled = new_enabled, monthly_limit_ore = new_limit_ore, updated_at = now()
  where id;
end;
$$;

create function public.key_sharing_members()
returns table (name text, used_ore integer)
language sql stable security definer set search_path = ''
as $$
  select coalesce(nullif(trim(m.note), ''), m.email), public.shared_use_this_month(m.email)
  from public.approved_members m
  where public.is_key_owner() and not m.is_owner
  order by 1;
$$;

-- Trekker prisen fra månedsgrensen før bildet lages, og gir serveren den krypterte nøkkelen.
create function public.reserve_shared_key(price_ore integer, new_settle_hash text)
returns jsonb
language plpgsql security definer set search_path = ''
as $$
declare
  member text := public.current_member_email();
  sharing public.key_sharing;
  owner_key record;
  used integer;
  new_id uuid;
begin
  select * into sharing from public.key_sharing;
  select * into owner_key from public.owner_fal_key();
  if member is null or not sharing.enabled or owner_key.ciphertext is null then
    return jsonb_build_object('problem', 'off');
  end if;
  if price_ore is null or price_ore <= 0 or length(coalesce(new_settle_hash, '')) <> 64 then
    raise exception 'Ugyldig forespørsel';
  end if;
  -- Én om gangen per person, så to bilder samtidig ikke kommer forbi grensen.
  perform pg_advisory_xact_lock(hashtextextended('shared_key:' || member, 0));
  used := public.shared_use_this_month(member);
  if used + price_ore > sharing.monthly_limit_ore then
    return jsonb_build_object('problem', 'limit', 'limitOre', sharing.monthly_limit_ore, 'usedOre', used);
  end if;
  insert into public.shared_key_usage (email, cost_ore, settle_hash)
  values (member, price_ore, new_settle_hash)
  returning id into new_id;
  return jsonb_build_object('id', new_id, 'userId', owner_key.user_id, 'ciphertext', owner_key.ciphertext);
end;
$$;

-- Retter beløpet til det som faktisk ble brukt. Kan gjøres én gang, og bare med koden fra serveren.
create function public.settle_shared_key(usage_id uuid, settle_code text, actual_ore integer)
returns void
language sql security definer set search_path = ''
as $$
  update public.shared_key_usage
  set cost_ore = greatest(actual_ore, 0), settle_hash = null
  where id = usage_id
    and email = public.current_member_email()
    and settle_hash = encode(sha256(convert_to(settle_code, 'UTF8')), 'hex');
$$;

revoke all on function public.shared_key_status(), public.set_key_sharing(boolean, integer), public.key_sharing_members(),
  public.reserve_shared_key(integer, text), public.settle_shared_key(uuid, text, integer) from public, anon;
grant execute on function public.shared_key_status(), public.set_key_sharing(boolean, integer), public.key_sharing_members(),
  public.reserve_shared_key(integer, text), public.settle_shared_key(uuid, text, integer) to authenticated;

notify pgrst, 'reload schema';
