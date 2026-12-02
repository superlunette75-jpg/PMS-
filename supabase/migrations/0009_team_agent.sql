-- Kasbah La Moun PMS : métier « agent polyvalent » (jour ou nuit : accueil, bagages, petites réparations, veille de nuit). Idempotent.
alter type staff_role add value if not exists 'agent';

-- Les agents polyvalents voient le tableau des suites (arrivées, départs, occupées), comme le ménage.
create or replace function house_board(p_date date)
returns jsonb language sql stable security definer set search_path = public as $$
  select case when not (is_office() or exists (select 1 from staff where id = my_staff_id() and role::text in ('housekeeping', 'agent'))) then '[]'::jsonb else coalesce(jsonb_agg(x order by x->>'rooms'), '[]'::jsonb) end from (
    select jsonb_build_object(
      'ref', r.ref, 'name', trim(coalesce(r.last_name, '') || ' ' || coalesce(left(r.first_name, 1) || '.', '')),
      'rooms', r.rooms, 'rooms_count', r.rooms_count, 'pax', coalesce(r.adults, 0) + coalesce(r.children, 0),
      'arrival', r.arrival, 'departure', r.departure, 'eta', r.eta,
      'move', case when r.arrival = p_date then 'in' when r.departure = p_date then 'out' else 'stay' end) as x
    from lh_reservations r
    where r.status <> 'Paiement annulé' and r.arrival <= p_date and r.departure >= p_date
  ) t;
$$;
