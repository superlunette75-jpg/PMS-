-- Kasbah La Moun : options posées par les agences (lettre d'option automatique). Idempotent.
-- Écrit par la fonction « agency » (clé service) ; l'appli équipe lit et peut libérer ou confirmer une option.
create table if not exists agency_options (
  id uuid primary key default gen_random_uuid(),
  agency_id uuid references agencies(id) on delete set null,
  agency_name text not null,
  contact_name text not null,
  contact_email text not null,
  guest_names text not null,
  suite text not null,
  checkin date not null,
  checkout date not null check (checkout > checkin),
  adults int not null,
  total numeric not null,
  city_tax numeric not null,
  deposit numeric not null,
  currency text not null default 'MAD',
  subject text not null,
  letter text not null,
  status text not null default 'held' check (status in ('held', 'confirmed', 'released')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  mailed_at timestamptz
);
create index if not exists agency_options_stay on agency_options (suite, checkin, checkout);
alter table agency_options enable row level security;
drop policy if exists agency_options_read on agency_options;
create policy agency_options_read on agency_options for select to authenticated using (public.is_office());
drop policy if exists agency_options_write on agency_options;
create policy agency_options_write on agency_options for update to authenticated using (public.is_office()) with check (public.is_office());

insert into settings (key, value) values
  ('agency_option_hours', '48'), ('agency_deposit_pct', '30'), ('agency_city_tax', '30'), ('agency_mail_seen', '')
on conflict (key) do nothing;
