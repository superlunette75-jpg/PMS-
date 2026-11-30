# Kasbah La Moun : site public + espace agences

Site statique, sans build (comme le guide et l'appli équipe). Deux pages :

| Page | Adresse | Rôle |
|---|---|---|
| `index.html` | `/` | Site public : suites (sélecteur « ticket » inspiré de trawelt.com), le riad, dîner/spa/transferts, accès, réservation |
| `agences/index.html` | `/agences/` (et `/agencies` redirigé) | Espace agences protégé par un code : prix agences, calendrier 14 nuits, fiche des suites, demande de réservation |

## Ce qui se règle sans toucher au code : `assets/klm/config.js`

- `octorateUrl` : le lien du moteur Octorate, avec `{checkin}` `{checkout}` `{adults}` `{lang}` à la place des valeurs. Vide → « Book this suite » ouvre WhatsApp avec la suite et les dates.
- `pricesApi` : la fonction Supabase `prices`. Tant qu'elle n'est pas déployée, le site affiche « Rates on the booking page » et l'espace agences refuse poliment.
- WhatsApp, e-mail, Instagram, liens du guide (check-in en ligne, commandes).

Les suites (noms, m², lits, vues…) viennent du document « Suites Description » et sont dans `assets/klm/klm.js` (`SUITES`). Les prix des extras (dîner 495 MAD, hammam 400, rituel 1 000, transfert 200/300) sont ceux du guide.

## Prix et agences (serveur)

- `supabase/functions/prices/index.ts` : lit PriceLabs (`POST /v1/listing_prices`, en-tête `X-API-Key`), garde la réponse 3 h (`site_price_cache`), applique la remise de l'agence. La clé et les codes ne sont jamais dans le navigateur.
- `supabase/migrations/0005_site_prices.sql` : tables `agencies` (un code par agence, stocké haché, remise par agence, 20 % par défaut, code promo Octorate facultatif) et `site_price_cache`.
- Ajouter une agence : appli équipe > Réglages > Agences (gérants) : nom + remise, le code s'affiche une fois avec le message à envoyer. En secours, éditeur SQL Supabase : `select agency_add('Agence Atlas', 'ATLAS-7Q4M');` ou avec 25 % : `select agency_add('Agence Atlas', 'ATLAS-7Q4M', 0.25);`. Retirer : `update agencies set active = false where name = 'Agence Atlas';`
- Secrets à poser dans Supabase : `PRICELABS_API_KEY`, `PRICELABS_LISTINGS` = `{"paix":{"id":"…","pms":"…"},"harmonie":{…},"gratitude":{…},"lumiere":{…},"abondance":{…},"clemence":{…},"amour":{…},"joie":{…}}`.
- Déployer : migration 0005 dans l'éditeur SQL, puis `supabase functions deploy prices --no-verify-jwt`.

## Lien avec le PMS

- Réservation faite sur Octorate → arrive déjà dans le PMS par l'e-mail Octorate (rien à faire côté site).
- « Check in online » (bloc Accès) → le check-in du guide (`checkinUrl`). « Order from your guest guide » → les commandes du guide (`ordersUrl`).
- Les demandes d'extras faites avant l'arrivée partent sur WhatsApp à la réception.

## Aperçu local

```
node site/dev-server.local.mjs 8796
```
Sert le site avec de faux prix (code agence de test : `DEMO-AGENCE`). Ce fichier n'est jamais déployé.

## Mise en ligne (Netlify)

Publier le dossier `site/` (fichier `netlify.toml` inclus : redirection `/agencies`, `noindex` sur `/agences/`). Ne pas publier `dev-server.local.mjs` ni `.taste-skill/` (voir `.gitignore`).
