# Kasbah La Moun : contexte partagé entre le site web et le PMS

Ce fichier relie deux conversations Claude :
- **la conversation PMS**, qui s'occupe du dossier `kasbah-la-moun/` (guide client, appli équipe, Supabase, Telegram, Octorate) ;
- **la conversation Site web**, qui s'occupe du site public et du site des agences.

Chaque conversation lit ce fichier avant de commencer, puis l'enrichit quand elle prend une décision ou change quelque chose qui concerne l'autre. Elle le fait dans « Décisions », « Contrat technique » ou « Journal ». Aucun secret ne va ici (clés API, mots de passe, jetons) : ils restent dans `~/.lamoun-secrets`.

Dernière mise à jour : 2026-11-29, par la conversation Site web.

## 1. Le riad

- Riad Kasbah La Moun : 8 suites, Marrakech, dans le quartier royal de la Kasbah. Les propriétaires sont Mouna et Nicolas ; Usama est à la réception.
- Site actuel : https://www.kasbahlamoun.com, Instagram `kasbahlamoun`, e-mail contact@kasbahlamoun.com.
- WhatsApp des demandes : +212 669 159 387.
- Textes, photos et charte : les textes du guide client, en 5 langues, sont dans `kasbah-la-moun/guide/assets/*.js`. La charte est claire, ivoire et ardoise (`guide/assets/styles.css`). Les logos sont dans `guide/assets/logo.png` et `logo-mark.png`.

## 2. Ce qui existe déjà (PMS)

| Élément | Où |
|---|---|
| Guide client (check-in en ligne avec passeports, transfert, spa, dîner, « Mon séjour ») | https://kasbah-la-moun-l.netlify.app (dépôt `Lamoun-guide`) |
| Appli équipe (agenda, demandes, clients, tableau de bord, réglages) | https://lamoun-equip.netlify.app (dépôt `Lamoun-ekip`) |
| Serveur | Supabase, projet `xysskjvpotmpekmtgzhp`, fonctions sur `https://xysskjvpotmpekmtgzhp.supabase.co/functions/v1/…` |
| Réservations des chambres | **Octorate** (channel manager depuis le 18/11/2026). Chaque e-mail Octorate est transmis par un script Gmail et crée ou met à jour la réservation dans le PMS (table `lh_reservations`). Les liens iCal des suites sont aussi synchronisés chaque heure. |
| Lien du check-in | Un lien unique, placé dans le message automatique d'Octorate. Zheo ne veut pas de liens pré-remplis. |
| Équipe prévenue | Bot Telegram et notifications de l'appli |

**Conséquence pour le site :** une réservation faite sur le moteur Octorate arrive toute seule dans le PMS, par l'e-mail d'Octorate. Le site n'a rien à envoyer au PMS pour les réservations.

## 3. Décisions (prises par Zheo)

1. **Moteur de réservation : celui d'Octorate.** On ne construit pas notre propre moteur. Le site affiche le moteur, en lien ou intégré, et Octorate encaisse et confirme.
2. **Prix : PriceLabs fixe les prix et les envoie à Octorate.** Le site public peut afficher les prix de PriceLabs, mais le moteur Octorate fait foi au moment de réserver.
3. **Deux sites :**
   - **Site public**, pour les clients directs : présentation, suites, photos, prix, bouton « Réserver » vers le moteur Octorate.
   - **Site agences** : protégé par un code envoyé aux agences. Les agences y consultent elles-mêmes les prix.
4. **Prix agences = prix PriceLabs moins 20 %** (taux fixe, réglable). À confirmer avec Zheo : s'agit-il d'une remise (l'agence paie 80 %) ou d'une commission (l'agence revend au prix public et garde 20 %) ? Le calcul est le même, mais pas le texte affiché.

## 4. Points techniques à respecter (recommandations de la conversation PMS)

1. **La clé PriceLabs ne va jamais dans le navigateur.**
   - Les prix passent par une petite fonction serveur, qui lit l'API PriceLabs et garde le résultat en cache quelques heures.
   - L'API PriceLabs coûte 1 $ par annonce et par mois, avec des limites de 60 requêtes par minute et 1000 par heure. On s'identifie avec l'en-tête `X-API-Key`, et les prix se lisent avec `POST /v1/listing_prices`.
2. **Le code des agences se vérifie sur le serveur, pas dans la page.**
   - Un mot de passe écrit dans le JavaScript d'un site statique se lit en deux clics, et les prix à −20 % avec.
   - La fonction ne renvoie les prix agences que si le code est bon.
   - Mieux : un code par agence, que l'on peut retirer à une agence sans changer celui des autres. Les codes iraient dans une table `agencies` du Supabase de Kasbah, et l'appli équipe pourrait les gérer plus tard.
3. **Que l'agence paie vraiment −20 % sur le moteur.** Le moteur Octorate affiche le tarif public. Deux solutions, à décider avec Octorate et le riad :
   - un plan tarifaire dérivé « Agences −20 % » dans Octorate, accessible par un code promo dans le moteur ;
   - pas de réservation en ligne pour les agences : elles envoient une demande (e-mail ou WhatsApp) et la réception réserve.
4. **Prix affiché ≠ prix réservé** : PriceLabs met un moment à pousser vers Octorate. Écrire « à partir de » sur le site ; le prix final est celui du moteur.
5. **Devise** : le PMS compte en MAD et garde à part les montants en euros. Choisir une devise d'affichage et l'écrire clairement.
6. **Hébergement** : Netlify, comme le guide et l'appli équipe. La fonction des prix peut vivre dans le Supabase de Kasbah (voir 5) ou en fonction Netlify, au choix.

## 5. Contrat technique entre les deux conversations (construit le 2026-11-29, pas encore déployé)

La conversation Site web a écrit la fonction (`supabase/functions/prices`) et la migration `0005_site_prices.sql` ; le site (`kasbah-la-moun/site/`) les utilise. Réponse en plus du contrat : `bookingCode` (code promo Octorate de l'agence, facultatif).

```
GET  https://xysskjvpotmpekmtgzhp.supabase.co/functions/v1/prices?from=2026-12-01&to=2026-12-31
     -> public : prix du site public
POST https://xysskjvpotmpekmtgzhp.supabase.co/functions/v1/prices   corps { "code": "<code agence>", "from": "...", "to": "..." }
     -> prix agences (prix public × (1 − remise)), 401 si le code est faux

Réponse : { ok: true, currency: "EUR", audience: "public" | "agency", agency?: "Nom",
            rooms: [ { id, name, days: [ { date: "2026-12-01", price: 180, minStay: 2, available: true } ] } ],
            updatedAt: "2026-11-29T10:00:00Z" }
```

À fournir par Zheo avant la construction : la clé API PriceLabs (rangée dans `~/.lamoun-secrets`, jamais dans la conversation), le lien du moteur Octorate, la liste des suites telles qu'elles apparaissent dans PriceLabs et Octorate, et le taux agence définitif.

## 6. Questions ouvertes

- Remise ou commission pour les agences ? Un code par agence, ou un code unique ?
- Les agences réservent-elles en ligne (code promo Octorate), ou par demande ?
- Le moteur Octorate est-il intégré dans la page, ou ouvert dans un nouvel onglet ?
- Devise affichée : EUR, MAD, ou les deux ?
- Domaine : le site remplace-t-il kasbahlamoun.com ? Le site agences sera-t-il sur `agences.kasbahlamoun.com` ?

## 7. Journal (chaque conversation ajoute une ligne quand elle change quelque chose qui concerne l'autre)

- 2026-11-29, PMS : création de ce fichier. Rien n'est encore construit pour les prix.
- 2026-11-29, Site web : site construit dans `kasbah-la-moun/site/` (public + `/agences/`), fonction `supabase/functions/prices` et migration `0005_site_prices.sql` écrites et testées en local (PriceLabs simulé). Rien n'est déployé. Suites identifiées par `paix harmonie gratitude lumiere abondance clemence amour joie`. Codes agences : table `agencies`, un code haché par agence, remise 20 % par défaut. Le site renvoie vers `checkinUrl` et `ordersUrl` du guide.
- 2026-11-30, Site web : migration 0005 appliquée et fonction `prices` déployée sur Supabase ; secret `PRICELABS_LISTINGS` posé (8 annonces PriceLabs Octorate `696960___9537xx`). Manque le secret `PRICELABS_API_KEY` (à poser par Zheo). Moteur Octorate branché : `result.xhtml?siteKey=octosite696960&checkin&checkout&pax`.
- 2026-11-30, Site web : clé PriceLabs posée par Zheo, prix réels en MAD vérifiés. Codes agences gérés dans l'appli équipe (Réglages > Agences, gérants) : migration 0006 (agency_create / agency_new_code / agency_update, code fabriqué par le serveur, montré une fois), carte `admin/assets/agencies.js`. Réglage `site_url` pour le lien envoyé aux agences.
- 2026-11-30, Site web : site en anglais, français, espagnol (`/`, `/fr/`, `/es/`). Disponibilités en direct : `prices?action=avail` lit le moteur Octorate (offres schema.org de result.xhtml) ; numéros de chambres Octorate = ids PriceLabs (paix 953721, harmonie 953717, gratitude 953718, lumiere 953706, abondance 953719, clemence 953720, amour 953722, joie 953708). « Réserver cette suite » = moteur filtré `&room=`.
- 2026-11-30 : photos refaites en WebP depuis les originaux (plus nettes, 107 → 77 Mo au total), page d'accueil en plein écran avec titre et réservation sur un panneau en verre, boutons « patios / piscine / hammam / salon / nuit » de même taille sur téléphone.
- 2026-12-01 (site) : site en ligne sur https://lamoun.netlify.app. Accueil recentré sur les couples (titre, textes, section « Questions couples » avec la photo du couple au petit-déjeuner). Couche SEO/GEO générée par scripts/site_seo.py (JSON-LD Hotel + 8 HotelRoom + FAQPage, canonical/hreflang absolus, sitemap avec images, robots.txt ouvert aux IA, llms.txt). Hero : panneau à droite, le palmier en entier. Photo des hôtes non recouverte.
- 2026-12-01 (site) : version portugaise (Portugal) en ligne sur `/pt/` et `/pt/agences/` : textes dans scripts/site_pt.py, SEO (titre, description, JSON-LD, FAQ) dans site_seo.py, hreflang pt sur toutes les pages, sitemap et robots.txt mis à jour. Cahier des charges SEO (marchés France, Royaume-Uni, Espagne, États-Unis, Portugal) rédigé pour Nicolas.
- 2026-12-01 (site) : audit SEO complet (11 analyses). Corrigé : titres « riad romantique » et descriptions ≤155 car. (4 langues), noindex sur toutes les pages agences, en-têtes de sécurité, cache /assets, ContactPoint et url unique du riad dans le JSON-LD, date de contenu fixe (CONTENT_DATE dans site_seo.py), langues dans le menu sur téléphone.
- 2026-12-01 (site) : 52 pages intérieures en EN, FR, ES et PT : les 8 suites, l'hébergement, le restaurant, le spa, les expériences et le contact. Elles remplacent les 6 pages de l'ancien site, avec des redirections 301 dans netlify.toml. Conversion des prix MAD vers EUR, GBP et USD (currency.js). Un seul fichier de styles, site.css, et les polices hébergées sur le site. Faits ajoutés : adultes seulement (18 ans et plus), hammam privatisé, l'équipe parle arabe, français et anglais, l'histoire de Mouna et Nicolas, l'adresse 198 Tarik Dar Al Makhzen, le lien TripAdvisor. Manquent toujours : les heures d'arrivée et de départ, les coordonnées GPS et le code postal.
- 2026-12-01 (site) : nouvelle photo d'accueil, celle de l'ancien site kasbahlamoun.com (patio du palmier, fontaine en zellige vert, img/patio-salon*). La porte en bois est remplacée partout par l'arche aux rideaux ouverte sur le patio (img/entrance*). share.jpg est refait. Manifeste de marque (sept. 2026) reçu : « Take Your Time », L'Art de l'Hospitalité.
- 2026-12-01 (site) : titres et descriptions refaits à partir des vrais volumes Google Ads (FR « riad de luxe… piscine chauffée », UK « adults-only luxury riad », ES « piscina climatizada », PT « Marraquexe com piscina »). Photo d'accueil téléphone 186 Ko. Le site n'est pas encore indexé par Google : il faut Search Console.
- 2026-12-20 (site) : ordre de l'accueil revu pour vendre étape par étape : le riad, les hôtes, les suites, l'arrivée et le transfert, la table et le spa, puis les expériences et les questions. Boutons « Voir les huit suites » et « Voir les expériences » ajoutés.
- 2026-12-20 (site) : site validé dans Google Search Console (fichier site/googlec185ffa91aba9972.html, à ne jamais supprimer), sitemap envoyé.
- 2026-12-24 (site + PMS) : lettre d'option automatique pour les agences (texte de Nicolas). Dans `/agences/`, l'agence choisit suite et dates, donne nom, e-mail et voyageurs ; la fonction `agency` revérifie la suite (Octorate + options en cours), recalcule prix, taxe de séjour et acompte, enregistre dans `agency_options` (migration 0013) et prévient l'équipe (Telegram, notifications). Conditions modifiables dans l'appli équipe, Réglages > Agences : `agency_option_hours` (48, valeur choisie par défaut, à confirmer par le riad), `agency_deposit_pct` (30), `agency_city_tax` (30 MAD). Envoi par un script Gmail à part (bouton « Copier le script »), qui lit `agency?action=outbox` chaque minute ; tant qu'il n'est pas installé, la lettre s'affiche à l'agence et la réception l'envoie. Octorate est en lecture seule : la suite est à fermer à la main. Une agence nommée « TEST … » ne prévient personne.
- 2026-12-24 (site) : le pourcentage de remise n'est plus montré aux agences (page, message d'accès, réponse de `prices`). Il reste visible et modifiable dans l'appli équipe seulement.
- 2026-12-24 (site) : sur téléphone et tablette, le texte des hôtes est à côté de Mouna et Nicolas (photo plein écran) ; le grand nom du pied de page suit la largeur de la colonne et la hauteur de l'écran, sans lettres serrées.
