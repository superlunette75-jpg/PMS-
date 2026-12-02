-- Kasbah La Moun PMS : ménage et agents polyvalents. Idempotent.
-- Les tâches du jour sont calculées depuis les réservations (fonction « house ») : départ = ménage complet,
-- arrivée dans une suite vide = préparation, séjour en cours = recouche (draps tous les 3 jours).
-- Toutes les écritures passent par la fonction « house » (droits vérifiés, alertes Telegram) : ici, lecture seule.

create or replace function is_house() returns boolean language sql stable security definer set search_path = public as $$
  select coalesce(exists (select 1 from staff where id = my_staff_id() and role::text in ('housekeeping', 'agent')), false);
$$;
grant execute on function is_house() to authenticated;

create table if not exists hk_tasks (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  room text not null,                                   -- « Suite prestige 5 », « Deluxe »
  kind text not null check (kind in ('depart', 'arrivee', 'recouche')),
  linen boolean not null default false,                 -- draps à changer
  arrival_same_day boolean not null default false,      -- départ puis nouvelle arrivée dans la suite : prioritaire
  guest text, pax int, eta text, res_ref text,          -- nom court du client (pas de téléphone ni de montant)
  staff_id uuid references staff(id) on delete set null,
  status text not null default 'todo' check (status in ('todo', 'doing', 'done', 'checked')),
  checklist jsonb not null default '{}'::jsonb,
  note text,
  vacated_at timestamptz,                               -- la réception a marqué « client parti »
  started_at timestamptz, done_at timestamptz, checked_at timestamptz,
  checked_by uuid references staff(id) on delete set null,
  created_at timestamptz not null default now(),
  unique (day, room, kind)
);
create index if not exists hk_tasks_day_idx on hk_tasks (day);

-- Absences du jour (repos, congé) : la répartition automatique ne leur donne rien.
create table if not exists hk_off (
  day date not null,
  staff_id uuid not null references staff(id) on delete cascade,
  primary key (day, staff_id)
);

-- Problèmes signalés (fuite, ampoule, objet oublié…) : une tâche pour les agents polyvalents.
create table if not exists hk_issues (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  room text,
  text text not null,
  photo text,                                           -- chemin dans le stockage privé « issues »
  reported_by uuid references staff(id) on delete set null,
  status text not null default 'open' check (status in ('open', 'done')),
  done_at timestamptz,
  done_by uuid references staff(id) on delete set null
);
create index if not exists hk_issues_status_idx on hk_issues (status, created_at desc);

-- Passation (ronde de nuit cochée + note pour l'équipe du matin).
create table if not exists hk_handover (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  staff_id uuid references staff(id) on delete set null,
  rounds jsonb not null default '{}'::jsonb,
  text text
);

alter table hk_tasks enable row level security;
alter table hk_off enable row level security;
alter table hk_issues enable row level security;
alter table hk_handover enable row level security;
drop policy if exists hk_tasks_read on hk_tasks;     create policy hk_tasks_read on hk_tasks for select to authenticated using (is_office() or is_house());
drop policy if exists hk_off_read on hk_off;         create policy hk_off_read on hk_off for select to authenticated using (is_office() or is_house());
drop policy if exists hk_issues_read on hk_issues;   create policy hk_issues_read on hk_issues for select to authenticated using (is_office() or is_house());
drop policy if exists hk_handover_read on hk_handover; create policy hk_handover_read on hk_handover for select to authenticated using (is_office() or is_house());

-- Photos des problèmes : privées, lues par liens signés que donne la fonction.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('issues', 'issues', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Mises à jour en direct dans l'appli (sinon, actualisation toutes les 60 s).
do $$ begin
  begin alter publication supabase_realtime add table hk_tasks; exception when duplicate_object then null; end;
  begin alter publication supabase_realtime add table hk_issues; exception when duplicate_object then null; end;
end $$;

insert into settings (key, value) values ('hk_list_hour', '8'), ('hk_linen_every', '3') on conflict (key) do nothing;
