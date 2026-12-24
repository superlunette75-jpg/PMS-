#!/usr/bin/env python3
"""Builds the French, Spanish and Portuguese pages of the website from the English ones.
   site/index.html          -> site/fr/index.html, site/es/index.html, site/pt/index.html
   site/agences/index.html  -> site/fr/agences/index.html, site/es/agences/index.html, site/pt/agences/index.html
Edit the English page, then run:  python3 scripts/build_site_i18n.py
Each (en, fr, es) line below replaces the exact English text; a line that no longer matches stops the build,
so a changed English sentence is never left untranslated. The Portuguese of each line is in site_pt.py. Words written by the scripts are in site/assets/klm/i18n.js."""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import site_seo
from site_pt import PT

SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site")

HOME = [
  # head
  # (the description, canonical, hreflang, Open Graph and JSON-LD are written by site_seo.py)
  ("<title>" + site_seo.T["title"]["en"] + "</title>", "<title>" + site_seo.T["title"]["fr"] + "</title>", "<title>" + site_seo.T["title"]["es"] + "</title>"),
  # nav
  (">Skip to content<", ">Aller au contenu<", ">Ir al contenido<"),
  ('aria-label="Main"', 'aria-label="Menu principal"', 'aria-label="Menú principal"'),
  ('href="#suites">Suites <svg', 'href="#suites">Suites <svg', 'href="#suites">Suites <svg'),
  ("Suite Amour's lounge and bed under a rose headboard", "Le salon et le lit de la suite Amour sous une tête de lit rose", "El salón y la cama de la suite Amour bajo un cabecero rosa"),
  (">Amour, the Royale suite<", ">Amour, la suite Royale<", ">Amour, la suite Royale<"),
  (">75 m², private terrace and jacuzzi<", ">75 m², terrasse privée et jacuzzi<", ">75 m², terraza privada y jacuzzi<"),
  ("Suite Joie's bed in navy and white beside carved cedar doors", "Le lit bleu marine et blanc de la suite Joie près des portes en cèdre sculpté", "La cama azul marino y blanca de la suite Joie junto a puertas de cedro tallado"),
  (">38 m², terrace over the pool<", ">38 m², terrasse sur la piscine<", ">38 m², terraza sobre la piscina<"),
  ("Suite Lumière's mustard headboard and open bathroom", "La tête de lit moutarde et la salle de bains ouverte de la suite Lumière", "El cabecero mostaza y el baño abierto de la suite Lumière"),
  (">37 m², open-plan bathroom<", ">37 m², salle de bains ouverte<", ">37 m², baño abierto<"),
  ("Suite Paix's gold headboard and damask walls", "La tête de lit dorée et les murs damassés de la suite Paix", "El cabecero dorado y las paredes adamascadas de la suite Paix"),
  (">Paix, the Deluxe suite<", ">Paix, la suite Deluxe<", ">Paix, la suite Deluxe<"),
  (">30 m², dual-aspect<", ">30 m², double exposition<", ">30 m², doble orientación<"),
  ('href="#riad">The riad<', 'href="#riad">Le riad<', 'href="#riad">El riad<'),
  ('href="#extras">Dinner and spa<', 'href="#extras">Dîner et spa<', 'href="#extras">Cena y spa<'),
  ('href="#visit">Visit<', 'href="#visit">Accès<', 'href="#visit">Cómo llegar<'),
  (">Book a suite<", ">Réserver une suite<", ">Reservar una suite<"),
  ('aria-label="Menu"', 'aria-label="Menu"', 'aria-label="Menú"'),
  # hero
  ("The riad's palm patio: a date palm beside the round green-tiled fountain strewn with petals, brass lanterns and a green lounge under an arch", "Le patio du riad : un palmier dattier près de la fontaine ronde en zellige vert parsemée de pétales, des lanternes dorées et un salon vert sous une arche", "El patio del riad: una palmera datilera junto a la fuente redonda de zellige verde cubierta de pétalos, faroles dorados y un salón verde bajo un arco"),
  (">A riad for couples in the Marrakech Kasbah<", ">Un riad pour les couples dans la Kasbah de Marrakech<", ">Un riad para parejas en la Kasbah de Marrakech<"),
  (">Eight suites for two, from 30 to 75 m², around a palm patio and a heated pool, beside the Royal Palace.<", ">Huit suites pour deux, de 30 à 75 m², autour d'un patio de palmiers et d'une piscine chauffée, à côté du Palais Royal.<", ">Ocho suites para dos, de 30 a 75 m², alrededor de un patio con palmera y una piscina climatizada, junto al Palacio Real.<"),
  ('aria-label="Check availability"', 'aria-label="Voir les disponibilités"', 'aria-label="Ver disponibilidad"'),
  (">Your stay for two<", ">Votre séjour à deux<", ">Su estancia para dos<"),
  (">Arrival<", ">Arrivée<", ">Llegada<"),
  (">Departure<", ">Départ<", ">Salida<"),
  (">Adults<", ">Adultes<", ">Adultos<"),
  (">See the rates<", ">Voir les prix<", ">Ver los precios<"),
  # visit
  (">Where the riad stands<", ">Où se trouve le riad<", ">Dónde está el riad<"),
  (">Get directions<", ">Itinéraire<", ">Cómo llegar<"),
  (">Inside the walls of the royal Kasbah quarter, a short walk from the Saadian Tombs and El Badi Palace.<", ">Dans les murs du quartier royal de la Kasbah, à quelques pas des Tombeaux saadiens et du palais El Badi.<", ">Dentro de las murallas del barrio real de la Kasbah, a pocos pasos de las Tumbas Saadíes y del palacio El Badi.<"),
  (">From the airport<", ">Depuis l'aéroport<", ">Desde el aeropuerto<"),
  (">Private transfer, 200 MAD<", ">Transfert privé, 200 MAD<", ">Traslado privado, 200 MAD<"),
  (">Booked already<", ">Déjà réservé<", ">Ya ha reservado<"),
  (">Check in online<", ">Check-in en ligne<", ">Check-in en línea<"),
  ("A curtained arch opening onto the riad's palm patio and its green-tiled fountain", "Une arche aux rideaux ouverts sur le patio du palmier et sa fontaine en zellige vert", "Un arco con cortinas abierto al patio de la palmera y su fuente de zellige verde"),
  # suites
  (">Eight suites for two, and their rates<", ">Huit suites pour deux, et leurs prix<", ">Ocho suites para dos y sus precios<"),
  ('aria-label="Your stay"', 'aria-label="Votre séjour"', 'aria-label="Su estancia"'),
  (">Stay in<", ">Séjourner dans<", ">Alójese en<"),
  ('aria-label="Previous suite"', 'aria-label="Suite précédente"', 'aria-label="Suite anterior"'),
  ('aria-label="Next suite"', 'aria-label="Suite suivante"', 'aria-label="Suite siguiente"'),
  ('aria-label="Pause the suites reel"', 'aria-label="Mettre en pause le défilé des suites"', 'aria-label="Pausar el carrusel de suites"'),
  (">30 m² · Ground floor · Shower · 180 cm bed · Dual-aspect and very bright<", ">30 m² · Rez-de-chaussée · Douche · Lit de 180 cm<", ">30 m² · Planta baja · Ducha · Cama de 180 cm<"),
  ("Suite Paix: a 180 cm bed under a gold headboard, damask walls and tall curtained windows", "Suite Paix : un lit de 180 cm sous une tête de lit dorée, murs damassés et hautes fenêtres", "Suite Paix: una cama de 180 cm bajo un cabecero dorado, paredes adamascadas y ventanales"),
  (">Rates on the booking page<", ">Prix sur la page de réservation<", ">Precios en la página de reserva<"),
  (">Book this suite<", ">Réserver cette suite<", ">Reservar esta suite<"),
  ("Suite Paix: the bed under a yellow voile canopy and damask walls", "Suite Paix : le lit sous un voilage jaune et des murs damassés", "Suite Paix: la cama bajo un dosel de visillo amarillo y paredes adamascadas"),
  (">30 m² · ground floor · dual-aspect<", ">30 m² · rez-de-chaussée · double exposition<", ">30 m² · planta baja · doble orientación<"),
  ("Suite Harmonie from the door: the bed, a glass table and the grey damask wall", "Suite Harmonie depuis la porte : le lit, une table de verre et le mur damassé gris", "Suite Harmonie desde la puerta: la cama, una mesa de cristal y la pared adamascada gris"),
  (">38 m² · ground floor · bath and twin beds<", ">38 m² · rez-de-chaussée · baignoire et lits jumeaux<", ">38 m² · planta baja · bañera y camas individuales<"),
  ("Suite Gratitude seen whole: a floral daybed, a carved table and the bed", "Suite Gratitude en entier : une banquette fleurie, une table sculptée et le lit", "Suite Gratitude entera: un diván de flores, una mesa tallada y la cama"),
  (">36 m² · ground floor · step-free bathroom<", ">36 m² · rez-de-chaussée · salle de bains de plain-pied<", ">36 m² · planta baja · baño sin escalones<"),
  ("Suite Lumière seen whole: the bed and, beside it, the freestanding bath", "Suite Lumière en entier : le lit et, à côté, la baignoire sur pieds", "Suite Lumière entera: la cama y, al lado, la bañera exenta"),
  (">37 m² · first floor · open-plan bathroom<", ">37 m² · premier étage · salle de bains ouverte<", ">37 m² · primera planta · baño abierto<"),
  ("Suite Abondance seen whole: a green headboard, a sofa and the alcove", "Suite Abondance en entier : une tête de lit verte, un canapé et l'alcôve", "Suite Abondance entera: un cabecero verde, un sofá y la alcoba"),
  (">38 m² · first floor · alcove and bath<", ">38 m² · premier étage · alcôve et baignoire<", ">38 m² · primera planta · alcoba y bañera<"),
  ("Suite Clémence seen whole: a violet sofa, the bed and a pink cabinet", "Suite Clémence en entier : un canapé violet, le lit et un meuble rose", "Suite Clémence entera: un sofá violeta, la cama y un mueble rosa"),
  (">35 m² · first floor · twin beds<", ">35 m² · premier étage · lits jumeaux<", ">35 m² · primera planta · camas individuales<"),
  ("Suite Amour seen whole: the lounge, a coffee table and the bed", "Suite Amour en entier : le salon, une table basse et le lit", "Suite Amour entera: el salón, una mesa baja y la cama"),
  (">75 m² · private terrace and jacuzzi<", ">75 m² · terrasse privée et jacuzzi<", ">75 m² · terraza privada y jacuzzi<"),
  ("Suite Joie seen whole: a navy bed, an armchair and arched windows", "Suite Joie en entier : un lit bleu marine, un fauteuil et des fenêtres en arc", "Suite Joie entera: una cama azul marino, un sillón y ventanas en arco"),
  (">38 m² · private terrace over the pool<", ">38 m² · terrasse privée sur la piscine<", ">38 m² · terraza privada sobre la piscina<"),
  # the riad
  ("The palm patio seen from above: a date palm in its round green-tiled fountain, white arcades and terraces", "Le patio vu d'en haut : un palmier dattier dans sa fontaine ronde en zellige vert, des arcades blanches et des terrasses", "El patio visto desde arriba: una palmera datilera en su fuente redonda de zellige verde, arcos blancos y terrazas"),
  (">750 m² of riad around three patios<", ">750 m² de riad autour de trois patios<", ">750 m² de riad alrededor de tres patios<"),
  (">A palm patio with its fountain, a glass-roof patio, a heated pool by the terrace, a private hammam and a salon with a fireplace: a quiet corner for two at every hour.<", ">Un patio de palmiers et sa fontaine, un patio sous verrière, une piscine chauffée près de la terrasse, un hammam privé et un salon avec cheminée : un coin tranquille à deux à toute heure.<", ">Un patio con palmera y su fuente, un patio acristalado, una piscina climatizada junto a la terraza, un hammam privado y un salón con chimenea: un rincón tranquilo para dos a cualquier hora.<"),
  ("</b> patios</li>", "</b> patios</li>", "</b> patios</li>"),
  ("</b> suites</li>", "</b> suites</li>", "</b> suites</li>"),
  ("</b> heated pool</li>", "</b> piscine chauffée</li>", "</b> piscina climatizada</li>"),
  ("<b>The patios</b>", "<b>Les patios</b>", "<b>Los patios</b>"),
  ("<b>Pool and terrace</b>", "<b>Piscine et terrasse</b>", "<b>Piscina y terraza</b>"),
  ("<b>Hammam and spa</b>", "<b>Hammam et spa</b>", "<b>Hammam y spa</b>"),
  ("<b>The salon</b>", "<b>Le salon</b>", "<b>El salón</b>"),
  ("<b>The riad at night</b>", "<b>Le riad la nuit</b>", "<b>El riad de noche</b>"),
  # hosts
  ("Mouna and Nicolas, your hosts, by the palm fountain in the patio with their small white dog", "Mouna et Nicolas, vos hôtes, près de la fontaine du patio avec leur petit chien blanc", "Mouna y Nicolas, sus anfitriones, junto a la fuente del patio con su perrito blanco"),
  (">Your hosts, Mouna and Nicolas<", ">Vos hôtes, Mouna et Nicolas<", ">Sus anfitriones, Mouna y Nicolas<"),
  (">Mouna and Nicolas come from the property world. They created Kasbah La Moun with love: a riad made by a couple, for couples, holding everything they care about most. They welcome you with a mint tea and Moroccan pastries, and breakfast is served until noon.<", ">Mouna et Nicolas viennent de l'immobilier. Ils ont créé Kasbah La Moun avec amour : un riad imaginé par un couple, pour les couples, qui porte tout ce qui leur est cher. Ils vous accueillent avec un thé à la menthe et des pâtisseries marocaines, et le petit-déjeuner est servi jusqu'à midi.<", ">Mouna y Nicolas vienen del sector inmobiliario. Crearon Kasbah La Moun con amor: un riad pensado por una pareja para las parejas, que reúne todo lo que más quieren. Les reciben con un té a la menta y pasteles marroquíes, y el desayuno se sirve hasta las 12.<"),
  # extras
  (">Dinner for two, hammam and transfers at the riad<", ">Dîner à deux, hammam et transferts au riad<", ">Cena para dos, hammam y traslados en el riad<"),
  (">Add them when you book, or later from your guest guide. The reception confirms each one on WhatsApp.<", ">Ajoutez-les en réservant, ou plus tard depuis votre guide de séjour. La réception confirme chacun sur WhatsApp.<", ">Añádalos al reservar, o más tarde desde su guía de estancia. La recepción confirma cada uno por WhatsApp.<"),
  ("<span>Dinner at the riad</span><span>495 MAD a person</span>", "<span>Dîner au riad</span><span>495 MAD par personne</span>", "<span>Cena en el riad</span><span>495 MAD por persona</span>"),
  ("<span>Traditional hammam, 45 min</span>", "<span>Hammam traditionnel, 45 min</span>", "<span>Hammam tradicional, 45 min</span>"),
  ("<span>Signature ritual, 2 h</span><span>1,000 MAD</span>", "<span>Rituel signature, 2 h</span><span>1 000 MAD</span>", "<span>Ritual firma, 2 h</span><span>1.000 MAD</span>"),
  ("<span>Airport transfer</span><span>200 MAD, 300 MAD at night</span>", "<span>Transfert aéroport</span><span>200 MAD, 300 MAD la nuit</span>", "<span>Traslado al aeropuerto</span><span>200 MAD, 300 MAD de noche</span>"),
  (">Order from your guest guide <svg", ">Commander depuis votre guide <svg", ">Pedir desde su guía <svg"),
  (">Add to my stay<", ">Ajouter à mon séjour<", ">Añadir a mi estancia<"),
  ('aria-label="Previous add-on"', 'aria-label="Extra précédent"', 'aria-label="Extra anterior"'),
  ('aria-label="Next add-on"', 'aria-label="Extra suivant"', 'aria-label="Extra siguiente"'),
  ('<p class="ticket__name">Dinner at the riad</p>', '<p class="ticket__name">Dîner au riad</p>', '<p class="ticket__name">Cena en el riad</p>'),
  (">A Moroccan dinner served on the terrace or in the patio, on reservation. 495 MAD per person.<", ">Un dîner marocain servi sur la terrasse ou dans le patio, sur réservation. 495 MAD par personne.<", ">Una cena marroquí servida en la terraza o en el patio, con reserva. 495 MAD por persona.<"),
  ("A table laid for dinner on the pool terrace, under a woven straw mirror", "Une table dressée pour le dîner sur la terrasse de la piscine, sous un miroir en paille tressée", "Una mesa puesta para la cena en la terraza de la piscina, bajo un espejo de paja trenzada"),
  (">Send my request<", ">Envoyer ma demande<", ">Enviar mi solicitud<"),
  (">See the eight suites<", ">Voir les huit suites<", ">Ver las ocho suites<"),
  (">Then plan your days with the concierge: the medina and souks, the Agafay desert, the Atlas, a hot-air balloon at dawn.<", ">Puis organisez vos journées avec la conciergerie : la médina et les souks, le désert d'Agafay, l'Atlas, une montgolfière au lever du soleil.<", ">Después organicen sus días con la conserjería: la medina y los zocos, el desierto de Agafay, el Atlas, un globo al amanecer.<"),
  (">See the experiences<", ">Voir les expériences<", ">Ver las experiencias<"),
  # footer
  (">Eight suites for two, from 30 to 75 m², on Rue du Palais Royal.<", ">Huit suites pour deux, de 30 à 75 m², rue du Palais Royal.<", ">Ocho suites para dos, de 30 a 75 m², en la calle del Palacio Real.<"),
  (">Open in Google Maps<", ">Ouvrir dans Google Maps<", ">Abrir en Google Maps<"),
  ("<h3>Contact</h3>", "<h3>Contact</h3>", "<h3>Contacto</h3>"),
  (">WhatsApp the reception<", ">Écrire à la réception sur WhatsApp<", ">Escribir a la recepción por WhatsApp<"),
  (">Email the riad<", ">Écrire au riad<", ">Escribir al riad<"),
  (">Travel agencies<", ">Agences de voyage<", ">Agencias de viaje<"),
  ('aria-label="Quick actions"', 'aria-label="Actions rapides"', 'aria-label="Acciones rápidas"'),
]

AGENCES = [
  ("<title>Kasbah La Moun: rates for travel agencies</title>", "<title>Kasbah La Moun : tarifs pour les agences de voyage</title>", "<title>Kasbah La Moun: tarifas para agencias de viaje</title>"),
  ("Agency rates for the eight suites of Kasbah La Moun, Marrakech, with the code the riad sends to partner agencies.", "Tarifs agences des huit suites de Kasbah La Moun, Marrakech, avec le code que le riad envoie aux agences partenaires.", "Tarifas de agencia de las ocho suites de Kasbah La Moun, Marrakech, con el código que el riad envía a las agencias asociadas."),
  (">Skip to content<", ">Aller au contenu<", ">Ir al contenido<"),
  ('aria-label="Agency area"', 'aria-label="Espace agences"', 'aria-label="Área de agencias"'),
  ('href="#book">Rates<', 'href="#book">Tarifs<', 'href="#book">Tarifas<'),
  ('href="#calendar">Calendar<', 'href="#calendar">Calendrier<', 'href="#calendar">Calendario<'),
  ('href="#suites-table">Suites<', 'href="#suites-table">Suites<', 'href="#suites-table">Suites<'),
  (">Sign out<", ">Se déconnecter<", ">Cerrar sesión<"),
  (">Enter your code<", ">Saisir votre code<", ">Introducir su código<"),
  ("A white arch with drawn curtains opening on the riad's salon and its chandelier", "Une arche blanche aux rideaux ouverts sur le salon du riad et son lustre", "Un arco blanco con cortinas abiertas al salón del riad y su lámpara de araña"),
  (">Agency rates for eight suites in Marrakech<", ">Tarifs agences pour huit suites à Marrakech<", ">Tarifas de agencia para ocho suites en Marrakech<"),
  (">Agency code<", ">Code agence<", ">Código de agencia<"),
  (">Write the code from the riad's email.<", ">Saisissez le code reçu par e-mail du riad.<", ">Escriba el código del correo del riad.<"),
  (">See agency rates<", ">Voir les tarifs agences<", ">Ver las tarifas de agencia<"),
  ("No code yet? <a", "Pas encore de code ? <a", "¿Aún no tiene código? <a"),
  (">Ask the riad for one<", ">Demandez-en un au riad<", ">Pídalo al riad<"),
  (">What the agency area shows<", ">Ce que montre l'espace agences<", ">Lo que muestra el área de agencias<"),
  ("<li><span>Daily rates</span><span>The day's PriceLabs rate less your agency discount</span></li>", "<li><span>Prix du jour</span><span>Le prix PriceLabs du jour moins votre remise agence</span></li>", "<li><span>Precio del día</span><span>El precio PriceLabs del día menos su descuento de agencia</span></li>"),
  ("<li><span>Calendar</span><span>Fourteen nights for the eight suites, taken nights marked</span></li>", "<li><span>Calendrier</span><span>Quatorze nuits pour les huit suites, nuits prises marquées</span></li>", "<li><span>Calendario</span><span>Catorce noches para las ocho suites, noches ocupadas marcadas</span></li>"),
  ("<li><span>Suite plan</span><span>Beds, twin set-ups, floors and terraces for group allocation</span></li>", "<li><span>Plan des suites</span><span>Lits, lits jumeaux, étages et terrasses pour répartir un groupe</span></li>", "<li><span>Plano de suites</span><span>Camas, camas individuales, plantas y terrazas para repartir un grupo</span></li>"),
  ("<li><span>Requests</span><span>The suite held for you, and the option letter with the deposit worked out</span></li>", "<li><span>Demandes</span><span>La suite gardée pour vous, et la lettre d'option avec l'acompte calculé</span></li>", "<li><span>Solicitudes</span><span>La suite guardada para usted y la carta de opción con el anticipo calculado</span></li>"),
  (">Request an agency code<", ">Demander un code agence<", ">Solicitar un código de agencia<"),
  ("The glass-roof patio with rattan armchairs around a low table and a tiled fireplace", "Le patio sous verrière avec des fauteuils en rotin autour d'une table basse et d'une cheminée en zellige", "El patio acristalado con sillones de ratán alrededor de una mesa baja y una chimenea de zellige"),
  (">Agency rates for <span", ">Tarifs agences pour <span", ">Tarifas de agencia para <span"),
  (">your agency<", ">votre agence<", ">su agencia<"),
  (">Public rate less 20%, the day's PriceLabs rate.<", ">Prix public moins 20 %, prix PriceLabs du jour.<", ">Precio público menos el 20 %, precio PriceLabs del día.<"),
  ('aria-label="Your client\'s stay"', 'aria-label="Le séjour de votre client"', 'aria-label="La estancia de su cliente"'),
  (">Arrival<", ">Arrivée<", ">Llegada<"),
  (">Departure<", ">Départ<", ">Salida<"),
  (">Guests<", ">Personnes<", ">Personas<"),
  (">Reserve<", ">Réserver<", ">Reservar<"),
  ('aria-label="Previous suite"', 'aria-label="Suite précédente"', 'aria-label="Suite anterior"'),
  ('aria-label="Next suite"', 'aria-label="Suite suivante"', 'aria-label="Suite siguiente"'),
  ("<h2>Fourteen nights at a glance</h2>", "<h2>Quatorze nuits d'un coup d'œil</h2>", "<h2>Catorce noches de un vistazo</h2>"),
  ('aria-label="Previous week"', 'aria-label="Semaine précédente"', 'aria-label="Semana anterior"'),
  ('aria-label="Next week"', 'aria-label="Semaine suivante"', 'aria-label="Semana siguiente"'),
  (">Agency rate per night and suite<", ">Tarif agence par nuit et par suite<", ">Tarifa de agencia por noche y suite<"),
  (">Rates per night for the suite, in <span data-cur>EUR</span>. A dash: the suite is taken that night. A small figure: the minimum stay from that night.<", ">Prix par nuit pour la suite, en <span data-cur>EUR</span>. Un tiret : la suite est prise cette nuit-là. Un petit chiffre : le séjour minimum à partir de cette nuit.<", ">Precio por noche de la suite, en <span data-cur>EUR</span>. Un guion: la suite está ocupada esa noche. Una cifra pequeña: la estancia mínima desde esa noche.<"),
  (">The eight suites in detail<", ">Les huit suites en détail<", ">Las ocho suites en detalle<"),
  (">We suggest the best room plan for your group once you know the final number of guests.<", ">Nous proposons la meilleure répartition pour votre groupe dès que vous connaissez le nombre final de personnes.<", ">Le proponemos el mejor reparto para su grupo en cuanto conozca el número final de personas.<"),
  ('<th scope="col">Suite</th><th scope="col">Class</th><th scope="col">Floor</th><th scope="col">View</th><th scope="col">Bathroom</th><th scope="col">Beds</th><th scope="col">Twin</th><th scope="col">m²</th><th scope="col">Terrace</th>',
   '<th scope="col">Suite</th><th scope="col">Catégorie</th><th scope="col">Étage</th><th scope="col">Vue</th><th scope="col">Salle de bains</th><th scope="col">Lits</th><th scope="col">Lits jumeaux</th><th scope="col">m²</th><th scope="col">Terrasse</th>',
   '<th scope="col">Suite</th><th scope="col">Categoría</th><th scope="col">Planta</th><th scope="col">Vista</th><th scope="col">Baño</th><th scope="col">Camas</th><th scope="col">Individuales</th><th scope="col">m²</th><th scope="col">Terraza</th>'),
  (">Send a booking request<", ">Envoyer une demande de réservation<", ">Enviar una solicitud de reserva<"),
  (">Choose the dates and the suite: the option letter follows.<", ">Choisissez les dates et la suite : la lettre d'option suit.<", ">Elija las fechas y la suite: recibirá la carta de opción.<"),
  (">The riad's website<", ">Le site du riad<", ">La web del riad<"),
  ("<h3>Reception</h3>", "<h3>Réception</h3>", "<h3>Recepción</h3>"),
  (">Email the riad<", ">Écrire au riad<", ">Escribir al riad<"),
  ("Agency rates are private: please do not publish them.", "Les tarifs agences sont confidentiels : merci de ne pas les publier.", "Las tarifas de agencia son privadas: por favor, no las publique."),
]

LANG_NAMES = {"en": "English", "fr": "Français", "es": "Español", "pt": "Português"}

def switcher(lang, page):
    """the language links of a page: page is "" (home) or "agences/" """
    links = []
    for l in site_seo.LANGS:
        href = "/" + ("" if l == "en" else l + "/") + page
        cur = ' aria-current="true"' if l == lang else ""
        links.append(f'<a href="{href}" hreflang="{l}" lang="{l}"{cur}>{l.upper()}</a>')
    label = {"en": "Language", "fr": "Langue", "es": "Idioma", "pt": "Idioma"}[lang]
    return '<span class="lang-switch" aria-label="' + label + '">' + "".join(links) + "</span>"

def alternates(page):
    out = [f'<link rel="alternate" hreflang="{l}" href="/{"" if l == "en" else l + "/"}{page}">' for l in site_seo.LANGS]
    out.append(f'<link rel="alternate" hreflang="x-default" href="/{page}">')
    return "\n".join(out)

SEO_RE = re.compile(r"<!-- seo:start -->.*?<!-- seo:end -->", re.S)
FAQ_RE = re.compile(r"<!-- faq:start -->.*?<!-- faq:end -->", re.S)

def localise(html, lang, depth):
    """the parts written by site_seo.py: the head block and the FAQ section (home page only)"""
    if "<!-- seo:start -->" in html: html = SEO_RE.sub(lambda m: site_seo.head(lang), html, count=1)
    if "<!-- faq:start -->" in html: html = FAQ_RE.sub(lambda m: site_seo.faq_html(lang, "../" * depth), html, count=1)
    return html

def build(src_rel, pairs, page, depth_src):
    src = open(os.path.join(SITE, src_rel), encoding="utf-8").read()
    # the English page itself gets its switcher and alternates (idempotent)
    src = re.sub(r'<span class="lang-switch".*?</span>', switcher("en", page), src, flags=re.S)
    # old language links go; the seo block writes absolute ones, other pages get relative ones
    src = re.sub(r'(<link rel="alternate" hreflang="[^"]+" href="[^"]*">\n?)+', "", src)
    if "<!-- seo:start -->" not in src:
        src = src.replace("</title>", "</title>\n" + alternates(page), 1)
    src = localise(src, "en", depth_src)
    open(os.path.join(SITE, src_rel), "w", encoding="utf-8").write(src)
    for i, lang in ((1, "fr"), (2, "es"), (3, "pt")):
        html = src
        for p in pairs:
            if p[0] not in html: sys.exit(f"[{lang}] {src_rel}: English text not found, update the table: {p[0][:80]}")
            if lang == "pt" and p[0] not in PT: sys.exit(f"[pt] {src_rel}: no Portuguese in site_pt.py for: {p[0][:80]}")
            html = html.replace(p[0], PT[p[0]] if lang == "pt" else p[i])
        html = html.replace('<html lang="en"', f'<html lang="{lang}"', 1)
        html = re.sub(r'<span class="lang-switch".*?</span>', switcher(lang, page), html, flags=re.S)
        # one folder deeper: every relative path gains a ../
        up = "../"
        html = re.sub(r'((?:src|href|srcset|content)=")(?!https?:|mailto:|#|/|data:|\.\./\.\./)((?:\.\./)?(?:img|assets|share\.jpg)[^"]*)"', lambda m: m.group(1) + up + m.group(2) + '"', html)
        html = re.sub(r'(srcset="[^"]*")', lambda m: re.sub(r'(?<=, )((?:\.\./)?img/)', up + r'\1', m.group(1)), html)
        html = re.sub(r'<meta name="klm-root" content="[^"]*">', '<meta name="klm-root" content="' + "../" * (depth_src + 1) + '">', html)
        html = localise(html, lang, depth_src + 1)
        out = os.path.join(SITE, lang, src_rel)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        open(out, "w", encoding="utf-8").write(html)
        print("wrote", os.path.relpath(out, SITE))

build("index.html", HOME, "", 0)
build("agences/index.html", AGENCES, "agences/", 1)
for name, text in (("robots.txt", site_seo.robots()), ("sitemap.xml", site_seo.sitemap()), ("llms.txt", site_seo.llms())):
    open(os.path.join(SITE, name), "w", encoding="utf-8").write(text); print("wrote", name)
