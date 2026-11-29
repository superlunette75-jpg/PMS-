-- Kasbah La Moun : prix du site web (PriceLabs) et codes des agences. Idempotent.
-- Lu uniquement par la fonction « prices » (clé service) : aucune règle d'accès pour le navigateur, RLS activée sans politique.
-- Un code par agence : on le retire à une agence (active = false) sans toucher aux autres. Le code n'est jamais stocké en clair.

create extension if not exists pgcrypto with schema extensions;

create table if not exists agencies (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code_hash text not null unique,              -- sha256 hex du code en majuscules, voir agency_add()
  discount numeric not null default 0.20 check (discount >= 0 and discount < 1),
  booking_code text,                           -- code promo Octorate (plan tarifaire agences), facultatif
  contact text,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  last_used_at timestamptz
);
alter table agencies enable row level security;

create table if not exists site_price_cache (
  key text primary key,                        -- "from:to"
  payload jsonb not null,
  fetched_at timestamptz not null default now()
);
alter table site_price_cache enable row level security;

-- Ajouter une agence depuis l'éditeur SQL :  select agency_add('Agence Atlas', 'ATLAS-7Q4M');           (remise 20 %)
--                                          select agency_add('Agence Sahara', 'SAHARA-2K9P', 0.25);    (remise 25 %)
-- Retirer :                               update agencies set active = false where name = 'Agence Atlas';
create or replace function agency_add(p_name text, p_code text, p_discount numeric default 0.20, p_booking_code text default null)
returns uuid language sql security definer set search_path = public, extensions as $$
  insert into agencies (name, code_hash, discount, booking_code)
  values (p_name, encode(extensions.digest(upper(trim(p_code)), 'sha256'), 'hex'), p_discount, p_booking_code)
  on conflict (code_hash) do update set name = excluded.name, discount = excluded.discount, booking_code = excluded.booking_code, active = true
  returning id;
$$;
revoke all on function agency_add(text, text, numeric, text) from public, anon, authenticated;
