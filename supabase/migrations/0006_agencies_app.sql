-- Kasbah La Moun : codes agences gérés depuis l'appli équipe (Réglages > Agences, gérants seulement). Idempotent.
-- Le serveur fabrique le code (8 caractères au hasard, sans lettres ambiguës), n'en garde que l'empreinte (sha256)
-- et le renvoie une seule fois au gérant, qui l'envoie à l'agence. Un code perdu se remplace (« Nouveau code »).

-- Lecture de la liste : gérants (l'empreinte ne permet pas de retrouver le code).
drop policy if exists agencies_read on agencies;
create policy agencies_read on agencies for select to authenticated using (public.is_manager());

create or replace function agency_code_for(p_name text) returns text language plpgsql volatile set search_path = public, extensions as $$
declare
  alphabet constant text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  -- the agency's own word: "Agence Atlas Voyages" -> ATLAS
  prefix text := left(regexp_replace(split_part(regexp_replace(upper(unaccent_safe(trim(p_name))), '^(AGENCE|AGENCY|AGENCIA|AGENZIA|AGENTUR)\s+(DE\s+|D''|DES\s+)?', ''), ' ', 1), '[^A-Z]', '', 'g'), 8);
  b bytea := extensions.gen_random_bytes(8);
  tail text := '';
  i int;
begin
  for i in 0..7 loop tail := tail || substr(alphabet, 1 + (get_byte(b, i) % length(alphabet)), 1); end loop;
  return case when prefix = '' then 'AGENCE' else prefix end || '-' || tail;
end $$;

-- sans l'extension unaccent : remplace les lettres accentuées courantes
create or replace function unaccent_safe(t text) returns text language sql immutable as $$
  select translate(coalesce(t, ''), 'àâäáãåçéèêëíìîïñóòôöõúùûüýÿÀÂÄÁÃÅÇÉÈÊËÍÌÎÏÑÓÒÔÖÕÚÙÛÜÝ', 'aaaaaaceeeeiiiinooooouuuuyyAAAAAACEEEEIIIINOOOOOUUUUY');
$$;

-- Créer une agence : renvoie le code en clair (une seule fois).
create or replace function agency_create(p_name text, p_discount numeric default 0.20)
returns table (id uuid, code text) language plpgsql security definer set search_path = public, extensions as $$
declare c text; new_id uuid;
begin
  if not public.is_manager() then raise exception 'Réservé aux gérants'; end if;
  if coalesce(trim(p_name), '') = '' then raise exception 'Nom de l''agence manquant'; end if;
  if p_discount is null or p_discount < 0 or p_discount >= 0.9 then raise exception 'Remise invalide'; end if;
  c := agency_code_for(p_name);
  insert into agencies (name, code_hash, discount) values (trim(p_name), encode(extensions.digest(c, 'sha256'), 'hex'), p_discount)
  returning agencies.id into new_id;
  return query select new_id, c;
end $$;

-- Nouveau code pour une agence (l'ancien cesse de marcher aussitôt).
create or replace function agency_new_code(p_id uuid) returns text language plpgsql security definer set search_path = public, extensions as $$
declare c text; n text;
begin
  if not public.is_manager() then raise exception 'Réservé aux gérants'; end if;
  select name into n from agencies where agencies.id = p_id;
  if n is null then raise exception 'Agence introuvable'; end if;
  c := agency_code_for(n);
  update agencies set code_hash = encode(extensions.digest(c, 'sha256'), 'hex'), active = true where agencies.id = p_id;
  return c;
end $$;

-- Changer la remise, le nom ou l'accès (active = false : le code ne marche plus).
create or replace function agency_update(p_id uuid, p_name text, p_discount numeric, p_active boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_manager() then raise exception 'Réservé aux gérants'; end if;
  if p_discount is null or p_discount < 0 or p_discount >= 0.9 then raise exception 'Remise invalide'; end if;
  update agencies set name = coalesce(nullif(trim(p_name), ''), name), discount = p_discount, active = p_active where agencies.id = p_id;
end $$;

revoke all on function agency_code_for(text) from public, anon, authenticated;
revoke all on function agency_create(text, numeric), agency_new_code(uuid), agency_update(uuid, text, numeric, boolean) from public, anon;
grant execute on function agency_create(text, numeric), agency_new_code(uuid), agency_update(uuid, text, numeric, boolean) to authenticated;
