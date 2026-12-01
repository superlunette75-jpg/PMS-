-- Kasbah La Moun PMS : API Octorate en lecture seule (OAuth + webhooks). Idempotent.
-- Les jetons d'accès d'Octorate restent côté serveur : table sans aucune règle de lecture (seules les fonctions y accèdent).

create table if not exists octorate_links (
  accommodation_id text primary key,       -- identifiant de l'établissement chez Octorate
  name text,
  refresh_token text not null,             -- n'expire pas : à ne jamais exposer
  access_token text,
  expires_at timestamptz,
  sandbox boolean not null default true,
  connected_at timestamptz not null default now(),
  last_sync timestamptz,
  last_error text
);
alter table octorate_links enable row level security;

-- Chaque webhook reçu est gardé tel quel (comme les e-mails) : relisible, réanalysable.
create table if not exists octorate_events (
  id bigserial primary key,
  received_at timestamptz not null default now(),
  type text,                               -- RESERVATION_CREATED | RESERVATION_CHANGE | RESERVATION_CANCELLED | RESERVATION_CONFIRMED | SYNC
  reference text,
  accommodation_id text,
  signature_ok boolean not null default false,
  status text not null default 'new',      -- applied | test | ignored | error | bad_signature
  ref text,                                -- référence de la réservation dans le PMS
  error text,
  parsed jsonb,
  payload jsonb
);
create index if not exists octorate_events_received_idx on octorate_events (received_at desc);
alter table octorate_events enable row level security;
drop policy if exists octorate_events_read on octorate_events;
create policy octorate_events_read on octorate_events for select to authenticated using (is_manager());

-- Mode : 'test' tant qu'on travaille sur la zone de test d'Octorate (rien n'est écrit dans les réservations, l'équipe
-- n'est pas prévenue) ; 'live' une fois branché sur le vrai compte du riad.
insert into settings (key, value) values
  ('octorate_api_mode', 'test'),
  ('octorate_oauth_state_secret', '')
on conflict (key) do nothing;
