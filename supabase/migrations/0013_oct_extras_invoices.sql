-- Kasbah La Moun PMS : extras, commissions, taxe de séjour et factures lus dans Octorate ; extras ajoutés à la main. Idempotent.
-- Octorate est la seule source des extras en comptabilité (les commandes du guide restent pour le planning de l'équipe).
-- Un extra oublié dans Octorate s'ajoute à la main sur la réservation (manual_extras), jamais en double d'un extra Octorate.

-- Détail Octorate gardé sur la réservation (regroupé depuis oct_rooms, une entrée par chambre réservée).
alter table lh_reservations add column if not exists oct_extras jsonb;          -- [{ ref, name, qty, price, product, day, room }]
alter table lh_reservations add column if not exists oct_commission numeric;    -- commission de la plateforme (lignes COMMISSION)
alter table lh_reservations add column if not exists oct_city_tax numeric;      -- taxe de séjour (lignes TOURIST_TAX)
alter table lh_reservations add column if not exists oct_paid numeric;          -- déjà payé selon Octorate
alter table lh_reservations add column if not exists oct_gross numeric;         -- total Octorate (hébergement + extras)

-- Factures et reçus émis dans Octorate (lus chaque nuit).
create table if not exists oct_invoices (
  id bigint primary key,                 -- id Octorate du document
  accommodation_id text not null,
  type text,                             -- INVOICE (facture) | GENERICRECEIPT (reçu) | …
  number text,                           -- n° lisible (« 28 »)
  day date,
  total numeric,                         -- TTC
  total_net numeric,                     -- HT
  refers text[],                         -- références Octorate des réservations
  oct_res_ids bigint[],                  -- ids Octorate des chambres réservées
  encrypted_id text,                     -- pour télécharger le PDF
  items jsonb,                           -- lignes : description, grossPrice, quantity, taxPercent, isExtra, isCityTax…
  description text,
  synced_at timestamptz not null default now()
);
create index if not exists oct_invoices_day_idx on oct_invoices (day);
create index if not exists oct_invoices_res_idx on oct_invoices using gin (oct_res_ids);

-- Extras ajoutés à la main dans le PMS (ce qu'Octorate n'a pas).
create table if not exists manual_extras (
  id uuid primary key default gen_random_uuid(),
  res_ref text not null references lh_reservations(ref) on delete cascade,
  day date not null,
  label text not null,
  category text not null default 'Autres',
  qty numeric not null default 1 check (qty > 0),
  unit_price numeric not null check (unit_price >= 0),
  note text,
  created_by uuid references staff(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists manual_extras_res_idx on manual_extras (res_ref);
create index if not exists manual_extras_day_idx on manual_extras (day);

alter table oct_invoices enable row level security;
alter table manual_extras enable row level security;
drop policy if exists oct_invoices_read on oct_invoices;  create policy oct_invoices_read on oct_invoices for select to authenticated using (is_office());
drop policy if exists manual_extras_read on manual_extras; create policy manual_extras_read on manual_extras for select to authenticated using (is_office());
drop policy if exists manual_extras_add on manual_extras;  create policy manual_extras_add on manual_extras for insert to authenticated with check (is_office() and created_by = my_staff_id());
drop policy if exists manual_extras_del on manual_extras;  create policy manual_extras_del on manual_extras for delete to authenticated using (is_manager() or created_by = my_staff_id());

-- Catégorie d'un extra d'après son nom (pour la comptabilité).
create or replace function extra_category(p_name text) returns text language sql immutable as $$
  select case
    when p_name ~* '(repas|d[îi]ner|d[ée]jeuner|petit[- ]d[ée]j|menu|plat|tajine|couscous|brunch|food|dinner|lunch)' then 'Restauration'
    when p_name ~* '(eau|th[ée]|caf[ée]|jus|soda|coca|vin|bi[èe]re|boisson|cocktail|drink|water|tea|coffee|wine)' then 'Boissons'
    when p_name ~* '(transfert|transfer|taxi|navette|a[ée]roport|airport|chauffeur)' then 'Transferts'
    when p_name ~* '(hammam|massage|spa|soin|gommage|rituel)' then 'Spa et hammam'
    when p_name ~* '(excursion|guide|visite|tour|d[ée]sert|agafay|ourika|essaouira|quad|montgolfi)' then 'Excursions'
    else 'Autres' end;
$$;

-- Le mois pour la comptabilité : hébergement (compta_nights), extras (Octorate + saisis), commissions, taxe de séjour, factures.
create or replace function compta_month(p_month date)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare m0 date := date_trunc('month', p_month)::date; m1 date := (date_trunc('month', p_month) + interval '1 month')::date;
        rooms_total int := coalesce(nullif((select value from settings where key = 'rooms_total'), '')::int, 8);
        out jsonb;
begin
  if not is_manager() then raise exception 'Réservé aux gérants'; end if;
  with n as (select * from compta_nights(m0, m1)),
  live as (select * from lh_reservations where status <> 'Paiement annulé'),
  -- Extras Octorate : comptés le jour du service (sinon le jour de départ).
  ox as (
    select r.ref, trim(coalesce(r.first_name, '') || ' ' || coalesce(r.last_name, '')) as guest, x->>'name' as label,
           coalesce(nullif(x->>'day', '')::date, r.departure - 1) as day, coalesce(nullif(x->>'qty', '')::numeric, 1) as qty,
           coalesce(nullif(x->>'price', '')::numeric, 0) as amount, 'Octorate' as src, null::uuid as id
    from live r cross join lateral jsonb_array_elements(coalesce(r.oct_extras, '[]'::jsonb)) x
  ),
  mx as (
    select e.res_ref as ref, trim(coalesce(r.first_name, '') || ' ' || coalesce(r.last_name, '')) as guest, e.label, e.day, e.qty,
           round(e.qty * e.unit_price, 2) as amount, 'PMS' as src, e.id
    from manual_extras e join lh_reservations r on r.ref = e.res_ref
  ),
  ex as (select *, extra_category(label) as category from (select * from ox union all select * from mx) a where day >= m0 and day < m1),
  -- Commission et taxe de séjour : réparties sur les nuits du séjour, comme l'hébergement.
  share as (
    select r.ref, r.channel, coalesce(r.oct_commission, 0) as commission, coalesce(r.oct_city_tax, 0) as city_tax,
           greatest(0, least(r.departure, m1) - greatest(r.arrival, m0))::numeric / greatest(1, r.departure - r.arrival) as k
    from live r where r.arrival < m1 and r.departure > m0 and r.departure > r.arrival and (r.oct_commission is not null or r.oct_city_tax is not null)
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
    'extras', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'ref', ref, 'guest', guest, 'label', label, 'category', category, 'day', day, 'qty', qty, 'amount', amount, 'src', src) order by day, ref), '[]') from ex),
    'extras_by_cat', (select coalesce(jsonb_agg(jsonb_build_object('k', category, 'n', c, 'amount', a) order by a desc), '[]') from (select category, count(*) c, round(sum(amount), 2) a from ex group by category) t),
    'commissions', (select coalesce(round(sum(commission * k), 2), 0) from share),
    'commissions_by_channel', (select coalesce(jsonb_agg(jsonb_build_object('k', channel, 'amount', a) order by a desc), '[]') from (select coalesce(channel, '—') channel, round(sum(commission * k), 2) a from share where commission > 0 group by 1) t),
    'city_tax', (select coalesce(round(sum(city_tax * k), 2), 0) from share),
    'invoices', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'type', type, 'number', number, 'day', day, 'total', total, 'total_net', total_net, 'refers', refers) order by day, id), '[]')
                 from oct_invoices where day >= m0 and day < m1),
    'invoices_synced', (select max(synced_at) from oct_invoices),
    'expenses', (select coalesce(jsonb_agg(to_jsonb(e) order by e.day, e.created_at), '[]') from expenses e where e.day >= m0 and e.day < m1)
  ) into out;
  return out;
end $$;
grant execute on function compta_month(date) to authenticated;
