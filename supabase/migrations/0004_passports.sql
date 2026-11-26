-- Kasbah La Moun PMS : passeports des voyageurs adultes (check-in en ligne). Idempotent.
-- Chaque adulte (18 ans et plus) donne son nom, son numéro de passeport et une photo du passeport.
-- Les photos vont dans un espace de stockage privé : seules la réception et les gérants peuvent les ouvrir.

alter table stays add column if not exists adults int;
alter table stays add column if not exists children int;
alter table stays add column if not exists travellers jsonb not null default '[]'::jsonb;  -- [{first, last, passport, photo: chemin dans le stockage}]

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('passports', 'passports', false, 5242880, array['image/jpeg', 'image/png'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- Lecture : réception et gérants. Suppression : gérants. Envoi : uniquement par le serveur (fonction checkin).
drop policy if exists passports_read on storage.objects;
drop policy if exists passports_delete on storage.objects;
create policy passports_read on storage.objects for select to authenticated using (bucket_id = 'passports' and public.is_office());
create policy passports_delete on storage.objects for delete to authenticated using (bucket_id = 'passports' and public.is_manager());
