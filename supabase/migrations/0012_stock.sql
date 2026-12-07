-- Kasbah La Moun PMS : lingerie, blanchisserie extérieure et stock (produits d'accueil, produits d'entretien). Idempotent.
-- Lecture et saisie : réception, gérants, femmes de chambre et agents. Articles, seuils et corrections : réception et gérants.
--
-- Niveau d'un article = dernier inventaire + mouvements saisis depuis (entrée +, sortie −, retour blanchisserie +, abîmé/perdu −).
-- Le linge envoyé à la blanchisserie est du linge sale : il ne baisse pas le stock propre ; son retour l'augmente.

create table if not exists stock_items (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('linge', 'accueil', 'entretien')),
  name text not null,
  name_ar text,
  unit text not null default 'pièce',
  min_qty int not null default 0,            -- seuil d'alerte : en dessous, l'article apparaît « à racheter »
  sort int not null default 100,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (category, name)
);

create table if not exists stock_moves (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references stock_items(id) on delete cascade,
  at timestamptz not null default now(),
  kind text not null check (kind in ('count', 'in', 'out', 'laundry_out', 'laundry_in', 'damaged')),
  qty int not null check (qty >= 0),
  batch_id uuid,                              -- envoi blanchisserie concerné
  note text,
  staff_id uuid references staff(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists stock_moves_item_idx on stock_moves (item_id, at desc);

-- Envois à la blanchisserie : ce qui part, ce qui revient, les écarts.
create table if not exists laundry_batches (
  id uuid primary key default gen_random_uuid(),
  sent_at timestamptz not null default now(),
  sent_by uuid references staff(id) on delete set null,
  provider text,
  sent jsonb not null default '{}'::jsonb,    -- { item_id: quantité envoyée }
  returned jsonb,                             -- { item_id: quantité revenue }
  returned_at timestamptz,
  returned_by uuid references staff(id) on delete set null,
  missing int not null default 0,             -- pièces manquantes au retour
  note text,
  status text not null default 'open' check (status in ('open', 'closed'))
);
create index if not exists laundry_batches_status_idx on laundry_batches (status, sent_at desc);

alter table stock_items enable row level security;
alter table stock_moves enable row level security;
alter table laundry_batches enable row level security;
drop policy if exists stock_items_read on stock_items;   create policy stock_items_read on stock_items for select to authenticated using (is_office() or is_house());
drop policy if exists stock_items_write on stock_items;  create policy stock_items_write on stock_items for all to authenticated using (is_office()) with check (is_office());
drop policy if exists stock_moves_read on stock_moves;   create policy stock_moves_read on stock_moves for select to authenticated using (is_office() or is_house());
drop policy if exists stock_moves_add on stock_moves;    create policy stock_moves_add on stock_moves for insert to authenticated with check ((is_office() or is_house()) and staff_id = my_staff_id());
drop policy if exists stock_moves_del on stock_moves;    create policy stock_moves_del on stock_moves for delete to authenticated using (is_office());
drop policy if exists laundry_read on laundry_batches;   create policy laundry_read on laundry_batches for select to authenticated using (is_office() or is_house());
drop policy if exists laundry_add on laundry_batches;    create policy laundry_add on laundry_batches for insert to authenticated with check (is_office() or is_house());
drop policy if exists laundry_upd on laundry_batches;    create policy laundry_upd on laundry_batches for update to authenticated using (is_office() or is_house()) with check (is_office() or is_house());

-- Niveaux actuels.
create or replace function stock_levels()
returns table (id uuid, category text, name text, name_ar text, unit text, min_qty int, sort int, qty int, counted_at timestamptz, at_laundry int)
language sql stable security definer set search_path = public as $$
  select i.id, i.category, i.name, i.name_ar, i.unit, i.min_qty, i.sort,
    (coalesce(c.qty, 0) + coalesce((
      select sum(case m.kind when 'in' then m.qty when 'laundry_in' then m.qty when 'out' then -m.qty when 'damaged' then -m.qty else 0 end)
      from stock_moves m where m.item_id = i.id and m.kind <> 'count' and (c.at is null or m.at > c.at)), 0))::int as qty,
    c.at as counted_at,
    coalesce((select sum((b.sent ->> i.id::text)::int) from laundry_batches b where b.status = 'open' and b.sent ? i.id::text), 0)::int as at_laundry
  from stock_items i
  left join lateral (select m.qty, m.at from stock_moves m where m.item_id = i.id and m.kind = 'count' order by m.at desc limit 1) c on true
  where i.active and (is_office() or is_house() or coalesce(auth.role(), '') = 'service_role')
  order by i.category, i.sort, i.name;
$$;
revoke all on function stock_levels() from public, anon;
grant execute on function stock_levels() to authenticated;

-- Articles de départ (seuils à ajuster par la réception).
insert into stock_items (category, name, name_ar, unit, min_qty, sort) values
  ('linge', 'Draps housse', 'شراشف بمطاط', 'pièce', 16, 10),
  ('linge', 'Draps plats', 'شراشف', 'pièce', 16, 20),
  ('linge', 'Housses de couette', 'أغطية اللحاف', 'pièce', 16, 30),
  ('linge', 'Taies d''oreiller', 'أكياس الوسائد', 'pièce', 32, 40),
  ('linge', 'Serviettes de bain', 'مناشف الحمام', 'pièce', 32, 50),
  ('linge', 'Serviettes de toilette', 'مناشف اليد', 'pièce', 32, 60),
  ('linge', 'Tapis de bain', 'سجادات الحمام', 'pièce', 16, 70),
  ('linge', 'Peignoirs', 'أرواب الحمام', 'pièce', 16, 80),
  ('linge', 'Serviettes piscine / hammam', 'مناشف المسبح والحمام', 'pièce', 16, 90),
  ('accueil', 'Savons', 'صابون', 'pièce', 40, 10),
  ('accueil', 'Shampoing', 'شامبو', 'flacon', 20, 20),
  ('accueil', 'Gel douche', 'جل الاستحمام', 'flacon', 20, 30),
  ('accueil', 'Papier toilette', 'ورق المرحاض', 'rouleau', 48, 40),
  ('accueil', 'Mouchoirs', 'مناديل', 'boîte', 16, 50),
  ('accueil', 'Bouteilles d''eau', 'قنينات الماء', 'bouteille', 48, 60),
  ('accueil', 'Thé', 'شاي', 'sachet', 50, 70),
  ('accueil', 'Café', 'قهوة', 'dose', 50, 80),
  ('entretien', 'Nettoyant multi-surfaces', 'منظف متعدد الاستعمالات', 'flacon', 4, 10),
  ('entretien', 'Eau de Javel', 'ماء جافيل', 'litre', 5, 20),
  ('entretien', 'Produit vitres', 'منظف الزجاج', 'flacon', 2, 30),
  ('entretien', 'Produit WC', 'منظف المرحاض', 'flacon', 4, 40),
  ('entretien', 'Sacs poubelle', 'أكياس القمامة', 'rouleau', 6, 50),
  ('entretien', 'Éponges et chiffons', 'إسفنج وخرق', 'pièce', 10, 60),
  ('entretien', 'Désodorisant', 'معطر الجو', 'flacon', 3, 70)
on conflict (category, name) do nothing;
