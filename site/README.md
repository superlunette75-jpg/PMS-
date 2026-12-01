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

## Langues (anglais, français, espagnol, portugais)

- La page anglaise (`index.html`, `agences/index.html`) est la source. Après l'avoir modifiée : `python3 scripts/build_site_i18n.py` écrit `fr/`, `es/` et `pt/`. Une phrase anglaise changée sans sa traduction arrête le script (rien ne reste à moitié traduit). Le portugais (du Portugal) de chaque phrase est dans `scripts/site_pt.py`, celui des textes écrits par les scripts dans `assets/klm/i18n.js`. Dans l'en-tête, les boutons de langue n'apparaissent qu'à partir de 1280 px de large ; en dessous, ils sont dans le pied de page.
- Les mots écrits par les scripts (prix, boutons, messages WhatsApp, galerie) sont dans `assets/klm/i18n.js`.

## Disponibilités en direct (Octorate)

- Quand le client choisit ses dates, le site demande à la fonction `prices?action=avail` quelles suites sont libres : elle lit la page publique du moteur Octorate (les offres schema.org), garde la réponse 10 minutes, et renvoie le prix total (non remboursable) et le prix avec annulation gratuite. Le site n'affiche que les suites libres.
- « Réserver cette suite » ouvre le moteur sur la suite seule (`&room=`, numéros dans `config.js` > `octorateRooms`) avec les dates et la langue.
- Si Octorate change sa page, la fonction répond une erreur et le site dit simplement que le moteur affiche les disponibilités.

## Photos (WebP, nettes et légères)
Toutes les photos du site sont en WebP, refaites depuis les fichiers d'origine (archive et dossier « Par pièce »), pas depuis des copies : 2400 px pour les grandes photos pleine largeur (avec une version 1600 et 1000 px que le navigateur choisit selon l'écran), 1800/1200/800 px pour les suites, 1800 px pour les galeries. La liste « photo du site → fichier d'origine » est dans `scripts/site_images.json`.
Pour ajouter ou refaire une photo : ajoutez la ligne dans ce fichier, puis
`npm i --prefix ~/.cache/klm-img sharp` (une seule fois) et `NODE_PATH=~/.cache/klm-img/node_modules node scripts/build_site_images.mjs` (`--force` pour tout refaire).
Sans outil : squoosh.app (WebP, qualité 75 environ) donne le même résultat, une photo à la fois.

## SEO et GEO (moteurs de recherche et assistants IA)

Tout ce que Google, Bing, ChatGPT, Perplexity ou Claude lisent sur le riad vient d'un seul fichier : `scripts/site_seo.py`.
Il écrit, à chaque `python3 scripts/build_site_i18n.py` :
- dans la tête des trois pages d'accueil : description, canonical, hreflang, Open Graph, Twitter, robots ;
- le graphe JSON-LD : le riad (Hotel, BedAndBreakfast) et ses huit suites (HotelRoom), Mouna et Nicolas (Person),
  les extras avec leurs prix (Offer), les photos principales (ImageObject) et la FAQ (FAQPage) ;
- la section visible « Questions couples » (mêmes questions que la FAQPage, comme Google le demande) ;
- `site/robots.txt` (robots des moteurs et des IA acceptés, espace agences exclu), `site/sitemap.xml` (avec les photos)
  et `site/llms.txt` (le résumé du riad pour les assistants IA).
Quand le domaine kasbahlamoun.com pointera vers Netlify : changer `SITE_URL` dans `scripts/site_seo.py`, relancer le build.
Après la mise en ligne : déclarer `sitemap.xml` dans Google Search Console et Bing Webmaster Tools.

## Pages intérieures, styles, polices et devises (2026-12-01)

- **Ordre de fabrication** après toute modification :
  1. `python3 scripts/build_site_css.py` : fusionne `system.css`, `ui/cards.css`, `motion/motion.css`, `layout/layout.css`, les couleurs, `klm/klm.css` et `klm/pages.css` en un seul `assets/site.css`. On modifie les fichiers sources, jamais `site.css`.
  2. `python3 scripts/build_site_i18n.py` : pages d'accueil et agences en FR, ES et PT, robots, sitemap et llms.
  3. `python3 scripts/build_site_pages.py` : les 52 pages intérieures et les liens « Découvrir le riad » du pied de page.
- **Pages intérieures** (textes dans `scripts/site_pages.py`, en 4 langues) :
  - `/suites/` (l'ancien `/hebergement`) et une page par suite, `/suites/<id>/` ;
  - `/restaurant/`, `/spa/`, `/experiences/`, `/contact/`.
- **Polices** : EB Garamond et Jost sont hébergées dans `assets/fonts/` (latin et latin-ext). Plus aucun appel à Google Fonts.
- **Devises** : `assets/klm/currency.js` convertit tout « N MAD » affiché en EUR, GBP ou USD, au taux du jour donné par open.er-api.com (gardé 12 h dans le navigateur). Par défaut : EUR en FR, ES et PT ; en anglais, USD pour les États-Unis, GBP pour le Royaume-Uni, sinon EUR. Le visiteur peut changer de devise. Le riad facture toujours en MAD, et l'espace agences reste en MAD.
- **Ancien site** : `netlify.toml` redirige en 301 les adresses de l'ancien site Wix vers les pages qui les remplacent (`/hebergement`, `/de-spa-bien-être`, `/expériences`, `/en/...`). Ces redirections ne servent qu'une fois kasbahlamoun.com branché sur Netlify.
