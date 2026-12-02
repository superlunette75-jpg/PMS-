-- Kasbah La Moun PMS : comptabilité (revenus du mois, dépenses, fiche pour le comptable). Idempotent. Gérants seulement.
--
-- Revenus de l'hébergement, nuit par nuit, sans double compte :
--  - avant la bascule vers Octorate (réglage lh_cutover, 18/11/2026) : le détail par nuit exporté de Little Hotel (lh_nights) ;
--    les réservations plus anciennes, absentes de cet export, sont réparties à parts égales sur leurs nuits ;
--  - à partir de la bascule : les réservations du PMS (API Octorate, e-mails, anciennes lignes Little Hotel reprises),
--    montant réparti à parts égales sur les nuits (et par chambre pour les réservations Octorate de plusieurs chambres).
-- Montants en MAD, bruts (avant commissions des plateformes, qui se saisissent en dépenses).

-- Détail par nuit exporté de Little Hotel (Rapports > Revenus, « revenue_breakdown »).
create table if not exists lh_nights (
  id text primary key,                 -- empreinte stable de la ligne
  ref text not null,
  status text,                         -- Checked Out | Checked In | Confirmed | Cancelled
  channel text,
  guest text,
  night date not null,
  room_type text,
  rate_plan text,
  room text,                           -- « Suite prestige 4 », « Deluxe 1 »…
  amount numeric not null default 0,   -- tarif de la nuit (MAD)
  extra numeric not null default 0,    -- personne supplémentaire
  discount numeric not null default 0,
  imported_at timestamptz not null default now()
);
create index if not exists lh_nights_night_idx on lh_nights (night);
create index if not exists lh_nights_ref_idx on lh_nights (ref);
alter table lh_nights enable row level security;
drop policy if exists lh_nights_mgr on lh_nights;
create policy lh_nights_mgr on lh_nights for all to authenticated using (is_manager()) with check (is_manager());

-- Dépenses.
create table if not exists expenses (
  id uuid primary key default gen_random_uuid(),
  day date not null,
  category text not null,
  label text not null,
  supplier text,
  amount numeric not null check (amount >= 0),   -- MAD, TTC
  payment text,                                  -- Espèces | Carte | Virement | Chèque | Prélèvement
  receipt text,                                  -- chemin du justificatif (stockage privé « receipts »)
  recurring boolean not null default false,      -- reprise chaque mois (salaires, loyer, abonnements…)
  note text,
  created_by uuid references staff(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists expenses_day_idx on expenses (day);
alter table expenses enable row level security;
drop policy if exists expenses_mgr on expenses;
create policy expenses_mgr on expenses for all to authenticated using (is_manager()) with check (is_manager());

-- Justificatifs (photos, PDF) : privés, gérants seulement.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic', 'application/pdf'])
on conflict (id) do nothing;
drop policy if exists receipts_mgr_read on storage.objects;
drop policy if exists receipts_mgr_write on storage.objects;
drop policy if exists receipts_mgr_delete on storage.objects;
create policy receipts_mgr_read on storage.objects for select to authenticated using (bucket_id = 'receipts' and is_manager());
create policy receipts_mgr_write on storage.objects for insert to authenticated with check (bucket_id = 'receipts' and is_manager());
create policy receipts_mgr_delete on storage.objects for delete to authenticated using (bucket_id = 'receipts' and is_manager());

insert into settings (key, value) values ('lh_cutover', '2026-11-18'), ('accountant_email', ''), ('accountant_name', '')
on conflict (key) do nothing;

-- Une ligne par nuit et par chambre vendue dans le mois (source, canal, chambre, montant).
create or replace function compta_nights(p_from date, p_to date)
returns table (night date, room text, channel text, ref text, guest text, amount numeric, src text)
language sql stable security definer set search_path = public as $$
  with cfg as (select coalesce(nullif((select value from settings where key = 'lh_cutover'), ''), '2026-11-18')::date as cut),
  nightrefs as (select distinct n.ref from lh_nights n),
  -- 1. Little Hotel, nuit par nuit (avant la bascule).
  lh as (
    select n.night, case when n.room in ('Deluxe', 'Deluxe 1') then 'Deluxe' when coalesce(n.room, '') = '' or n.room ~* '^deluxe [0-9]' then 'Non attribuée' else n.room end,
           n.channel, n.ref, n.guest, n.amount + n.extra - n.discount, 'Little Hotel'
    from lh_nights n, cfg where n.night >= p_from and n.night < p_to and n.night < cfg.cut and coalesce(n.status, '') <> 'Cancelled'
  ),
  res as (
    select r.*, (r.departure - r.arrival) as nn from lh_reservations r
    where r.status <> 'Paiement annulé' and r.arrival < p_to and r.departure > p_from and r.departure > r.arrival
  ),
  -- 2. Réservations Octorate détaillées par chambre.
  oct as (
    select d::date as night, x.value->>'room' as room, r.channel, r.ref, trim(coalesce(r.first_name, '') || ' ' || coalesce(r.last_name, '')) as guest,
           (x.value->>'total')::numeric / greatest(1, (x.value->>'departure')::date - (x.value->>'arrival')::date) as amount, 'Octorate' as src
    from res r cross join lateral jsonb_each(r.oct_rooms) x
         cross join lateral generate_series((x.value->>'arrival')::date, (x.value->>'departure')::date - 1, interval '1 day') d
    where r.oct_rooms is not null and r.ref = r.oct_ref and not coalesce((x.value->>'cancelled')::boolean, false)
      and coalesce(x.value->>'total', '') <> '' and coalesce(x.value->>'currency', 'MAD') = 'MAD'
  ),
  -- 3. Les autres réservations : montant de l'hébergement réparti sur les nuits et les chambres.
  other as (
    select d::date as night, coalesce(nullif(trim(rm), ''), 'Non attribuée') as room, r.channel, r.ref,
           trim(coalesce(r.first_name, '') || ' ' || coalesce(r.last_name, '')) as guest,
           coalesce(r.subtotal - coalesce(r.extras, 0), r.total - coalesce(r.tourist_tax, 0)) / r.nn / greatest(1, coalesce(array_length(string_to_array(r.rooms, ','), 1), 1)) as amount,
           case when r.source like 'octorate%' then 'Octorate' else 'Little Hotel' end as src
    from res r
         cross join lateral unnest(coalesce(string_to_array(r.rooms, ','), array[''])) rm
         cross join lateral generate_series(r.arrival, r.departure - 1, interval '1 day') d
    where not (r.oct_rooms is not null and r.ref = r.oct_ref) and coalesce(r.subtotal, r.total) is not null
  ),
  alloc as (select * from oct union all select * from other)
  select * from lh
  union all
  select a.night, a.room, a.channel, a.ref, a.guest, a.amount, case when a.night >= cfg.cut then 'Octorate' else a.src end
  from alloc a, cfg
  where a.night >= p_from and a.night < p_to and (a.night >= cfg.cut or a.ref not in (select ref from nightrefs));
$$;
revoke all on function compta_nights(date, date) from public, anon;

-- Le mois complet pour l'appli : revenus (par source, canal, chambre, réservation), prestations, dépenses.
create or replace function compta_month(p_month date)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare m0 date := date_trunc('month', p_month)::date; m1 date := (date_trunc('month', p_month) + interval '1 month')::date;
        rooms_total int := coalesce(nullif((select value from settings where key = 'rooms_total'), '')::int, 8);
        out jsonb;
begin
  if not is_manager() then raise exception 'Réservé aux gérants'; end if;
  with n as (select * from compta_nights(m0, m1)),
  pres as (
    select o.kind::text as kind, count(*) as n, sum(coalesce(o.total_mad, 0)) as amount
    from orders o
    where o.status in ('confirmed', 'done')
      and coalesce((select min(e.starts_at) from events e where e.order_id = o.id), o.requested_at) >= m0
      and coalesce((select min(e.starts_at) from events e where e.order_id = o.id), o.requested_at) < m1
    group by o.kind
  )
  select jsonb_build_object(
    'month', to_char(m0, 'YYYY-MM'), 'from', m0, 'to', m1, 'days', m1 - m0, 'rooms_total', rooms_total,
    'cutover', (select value from settings where key = 'lh_cutover'),
    'nights', (select count(*) from n), 'revenue', (select coalesce(round(sum(amount), 2), 0) from n),
    'by_source', (select coalesce(jsonb_agg(jsonb_build_object('k', src, 'nights', c, 'amount', a) order by a desc), '[]') from (select src, count(*) c, round(sum(amount), 2) a from n group by src) t),
    'by_channel', (select coalesce(jsonb_agg(jsonb_build_object('k', channel, 'nights', c, 'amount', a) order by a desc), '[]') from (select coalesce(channel, '—') channel, count(*) c, round(sum(amount), 2) a from n group by 1) t),
    'by_room', (select coalesce(jsonb_agg(jsonb_build_object('k', room, 'nights', c, 'amount', a) order by room), '[]') from (select room, count(*) c, round(sum(amount), 2) a from n group by room) t),
    'by_ref', (select coalesce(jsonb_agg(jsonb_build_object('ref', ref, 'guest', guest, 'channel', channel, 'src', src, 'first', f, 'last', l, 'nights', c, 'amount', a) order by f, ref), '[]')
               from (select ref, max(guest) guest, max(channel) channel, max(src) src, min(night) f, max(night) l, count(*) c, round(sum(amount), 2) a from n group by ref) t),
    'services', (select coalesce(jsonb_agg(jsonb_build_object('k', kind, 'n', n, 'amount', amount) order by amount desc), '[]') from pres),
    'expenses', (select coalesce(jsonb_agg(to_jsonb(e) order by e.day, e.created_at), '[]') from expenses e where e.day >= m0 and e.day < m1)
  ) into out;
  return out;
end $$;
grant execute on function compta_month(date) to authenticated;
