-- PropCode Supabase Schema (Free Tier Compatible)
-- Run this entire script once in: Supabase Dashboard -> SQL Editor -> New Query -> Run

-- 1. Properties table
create table if not exists public.properties (
  code text primary key,
  category text not null check (category in ('Sale', 'Rental')),
  property_type text not null default 'Flat / Apartment',
  title text not null,
  status text not null default 'Available' check (status in ('Available', 'Sold', 'Rented', 'Inactive')),
  date_added timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  data jsonb not null
);

-- 2. Persistent sequence counters (so deleted codes are never reused)
create table if not exists public.app_counters (
  prefix text primary key check (prefix in ('S', 'R')),
  last_number integer not null default 0
);

insert into public.app_counters (prefix, last_number)
values ('S', 0), ('R', 0)
on conflict (prefix) do nothing;

-- 3. Shared app settings (single row id = 1)
create table if not exists public.app_settings (
  id integer primary key default 1 check (id = 1),
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.app_settings (id, settings)
values (1, '{}'::jsonb)
on conflict (id) do nothing;

-- 4. Atomic code allocator (prevents duplicate codes when 2 team members save simultaneously)
create or replace function public.allocate_property_code(p_category text)
returns text
language plpgsql
security definer
as $$
declare
  v_prefix text;
  v_max_existing integer;
  v_next integer;
begin
  if p_category = 'Rental' then
    v_prefix := 'R';
  elsif p_category = 'Sale' then
    v_prefix := 'S';
  else
    raise exception 'Invalid category: %', p_category;
  end if;

  -- Lock the counter row for this prefix
  insert into public.app_counters (prefix, last_number)
  values (v_prefix, 0)
  on conflict (prefix) do nothing;

  select coalesce(max(substring(code from 2)::integer), 0)
    into v_max_existing
    from public.properties
   where code ~ ('^' || v_prefix || '[0-9]+$');

  update public.app_counters
     set last_number = greatest(last_number, v_max_existing) + 1
   where prefix = v_prefix
  returning last_number into v_next;

  return v_prefix || lpad(v_next::text, 3, '0');
end;
$$;

-- 5. Keep counters monotonic during JSON import / merge
create or replace function public.bump_counters(p_s integer, p_r integer)
returns void
language plpgsql
security definer
as $$
begin
  update public.app_counters set last_number = greatest(last_number, coalesce(p_s, 0)) where prefix = 'S';
  update public.app_counters set last_number = greatest(last_number, coalesce(p_r, 0)) where prefix = 'R';
end;
$$;

-- 6. Row Level Security (RLS)
-- NOTE: For immediate team setup on a private URL, these policies allow access with the anon key.
-- For extra security on a public URL, replace `to anon, authenticated` with `to authenticated`
-- and create team login accounts in Supabase Authentication.
alter table public.properties enable row level security;
alter table public.app_counters enable row level security;
alter table public.app_settings enable row level security;

drop policy if exists "propcode_properties_all" on public.properties;
create policy "propcode_properties_all"
  on public.properties for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "propcode_counters_all" on public.app_counters;
create policy "propcode_counters_all"
  on public.app_counters for all
  to anon, authenticated
  using (true)
  with check (true);

drop policy if exists "propcode_settings_all" on public.app_settings;
create policy "propcode_settings_all"
  on public.app_settings for all
  to anon, authenticated
  using (true)
  with check (true);

-- Grant schema, table & RPC privileges (required on newer Supabase projects)
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.properties to anon, authenticated;
grant select, insert, update, delete on table public.app_counters to anon, authenticated;
grant select, insert, update, delete on table public.app_settings to anon, authenticated;
grant execute on function public.allocate_property_code(text) to anon, authenticated;
grant execute on function public.bump_counters(integer, integer) to anon, authenticated;

-- 7. Enable Realtime sync across all 3 team members' browsers
alter publication supabase_realtime add table public.properties;
