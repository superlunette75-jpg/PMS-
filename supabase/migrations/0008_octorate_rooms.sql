-- Kasbah La Moun PMS : réservations Octorate de plusieurs chambres, et reprise des réservations importées de Little Hotel. Idempotent.
-- Octorate renvoie une ligne par chambre (même référence) : on les regroupe dans une seule réservation (rooms = « Deluxe, Suite prestige 2 »).
-- oct_rooms garde le détail par chambre (clé = id Octorate de la chambre réservée) pour recalculer suites, dates, montant et annulations.
-- oct_ref = référence Octorate (BDC-…, OCT-…) d'une ligne qui garde son ancienne référence (Little Hotel : paiements rattachés).
alter table lh_reservations add column if not exists oct_ref text;
alter table lh_reservations add column if not exists oct_rooms jsonb;
create index if not exists lh_res_oct_ref_idx on lh_reservations (oct_ref);
