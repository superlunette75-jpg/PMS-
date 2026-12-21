"""SEO and GEO layer of the Kasbah La Moun website, in English, French, Spanish and Portuguese.
Used by build_site_i18n.py, which writes it into the four home pages and writes
site/robots.txt, site/sitemap.xml and site/llms.txt.

Everything a search engine or an AI assistant reads about the riad comes from this one file:
  - the head of each page: description, canonical, hreflang, Open Graph, Twitter, robots
  - the JSON-LD graph: WebSite, WebPage + FAQPage, the riad (Hotel / BedAndBreakfast) with its
    eight suites (HotelRoom), its hosts (Person), its paid extras (Offer) and its main photos (ImageObject)
  - the visible FAQ section (the same questions and answers as the FAQPage, as Google asks)
  - the image sitemap and llms.txt
Only facts the riad gave are written here. Change SITE_URL once the own domain points to Netlify."""
import json, os, struct
from datetime import date

SITE_URL = "https://www.kasbahlamoun.com"
MAPS_URL = "https://www.google.com/maps/search/?api=1&query=Riad%20Kasbah%20La%20Moun%2C%20198%20Tarik%20Dar%20Al%20Makhzen%2C%20Marrakech"
TRIPADVISOR_URL = "https://www.tripadvisor.fr/Hotel_Review-g293734-d34062816-Reviews-Kasbah_La_Moun_Luxury_Riad_Spa-Marrakech_Marrakech_Safi.html"
CONTENT_DATE = "2026-12-01"   # the day the pages' words or photos last changed: set it by hand when they change (sitemap lastmod, dateModified)   # the live address; becomes https://www.kasbahlamoun.com when the domain points here
LANGS = ("en", "fr", "es", "pt")
LOCALE = {"en": "en_GB", "fr": "fr_FR", "es": "es_ES", "pt": "pt_PT"}
IMG_DIR = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site", "img")

def page_url(lang, page=""):
    return SITE_URL + "/" + ("" if lang == "en" else lang + "/") + page

def img_url(name):
    return SITE_URL + "/img/" + name

def webp_size(name):
    """width and height of a WebP in site/img, read from its header"""
    b = open(os.path.join(IMG_DIR, name), "rb").read(40)
    c = b[12:16]
    if c == b"VP8X": return 1 + int.from_bytes(b[24:27], "little"), 1 + int.from_bytes(b[27:30], "little")
    if c == b"VP8 ": return struct.unpack("<H", b[26:28])[0] & 0x3FFF, struct.unpack("<H", b[28:30])[0] & 0x3FFF
    v = int.from_bytes(b[21:25], "little"); return (v & 0x3FFF) + 1, ((v >> 14) & 0x3FFF) + 1

T = {  # the words of the head and the graph
  "title": {"en": "Adults-only luxury riad in Marrakech | Kasbah La Moun",
            "fr": "Riad de luxe à Marrakech, piscine chauffée | Kasbah La Moun",
            "es": "Riad con piscina climatizada en Marrakech | Kasbah La Moun",
            "pt": "Riad em Marraquexe com piscina aquecida | Kasbah La Moun"},
  "desc": {"en": "Adults-only luxury riad for couples in the Marrakech Kasbah: eight suites, a heated pool, a private hammam and spa, breakfast until noon. Book direct.",
            "fr": "Riad de luxe pour couples dans la Kasbah de Marrakech : huit suites, piscine chauffée, spa et hammam privatisé, adultes uniquement. Réservez en direct.",
            "es": "Riad romántico solo para adultos en la Kasbah de Marrakech: ocho suites, piscina climatizada, spa y hammam privado. Reserve directamente.",
            "pt": "Riad romântico só para adultos na Kasbah de Marraquexe (Marrakech): oito suites, piscina aquecida, spa e hammam privado. Reserve diretamente."},
  "og_desc": {"en": "Eight suites for two around a palm patio and a heated pool, beside the Royal Palace of Marrakech.",
              "fr": "Huit suites pour deux autour d'un patio de palmiers et d'une piscine chauffée, à côté du Palais Royal de Marrakech.",
              "es": "Ocho suites para dos alrededor de un patio con palmera y una piscina climatizada, junto al Palacio Real de Marrakech.",
            "pt": "Oito suites para dois à volta de um pátio com palmeira e de uma piscina aquecida, ao lado do Palácio Real de Marraquexe."},
  "share_alt": {"en": "The palm patio of Kasbah La Moun, a riad for couples in Marrakech",
                "fr": "Le patio aux palmiers de Kasbah La Moun, un riad pour les couples à Marrakech",
                "es": "El patio con palmera de Kasbah La Moun, un riad para parejas en Marrakech",
            "pt": "O pátio com palmeira de Kasbah La Moun, um riad para casais em Marraquexe"},
  "about": {"en": ("Kasbah La Moun is a riad of eight suites for couples in the Kasbah of Marrakech, on Rue du Palais Royal, "
                   "beside the Royal Palace and a short walk from the Saadian Tombs and El Badi Palace. Its 750 m² open onto three patios: "
                   "a palm patio with a fountain, a glass-roof patio and a heated pool by the terrace, with a private hammam and a salon with a fireplace. "
                   "The suites measure 30 to 75 m²; the Royale suite, Amour, has a private terrace with a jacuzzi. "
                   "Breakfast is included and served until noon. The riad is for adults only (18 and over) and its hammam is privatised for each booking. The hosts, Mouna and Nicolas, came from the property world and created the riad with love, as a couple, for couples; the team speaks Arabic, French and English."),
            "fr": ("Kasbah La Moun est un riad de huit suites pour les couples dans la Kasbah de Marrakech, rue du Palais Royal, "
                   "à côté du Palais Royal et à quelques pas des Tombeaux saadiens et du palais El Badi. Ses 750 m² s'ouvrent sur trois patios : "
                   "un patio de palmiers avec sa fontaine, un patio sous verrière et une piscine chauffée près de la terrasse, avec un hammam privé et un salon avec cheminée. "
                   "Les suites font de 30 à 75 m² ; la suite Royale, Amour, a une terrasse privée avec jacuzzi. "
                   "Le petit-déjeuner est inclus et servi jusqu'à midi. Le riad est réservé aux adultes (18 ans et plus) et son hammam est privatisé à chaque réservation. Les hôtes, Mouna et Nicolas, viennent de l'immobilier et ont créé le riad avec amour, en couple, pour les couples ; l'équipe parle arabe, français et anglais."),
            "es": ("Kasbah La Moun es un riad de ocho suites para parejas en la Kasbah de Marrakech, en la calle del Palacio Real, "
                   "junto al Palacio Real y a pocos pasos de las Tumbas Saadíes y del palacio El Badi. Sus 750 m² se abren a tres patios: "
                   "un patio con palmera y fuente, un patio acristalado y una piscina climatizada junto a la terraza, con un hammam privado y un salón con chimenea. "
                   "Las suites miden de 30 a 75 m²; la suite Royale, Amour, tiene una terraza privada con jacuzzi. "
                   "El desayuno está incluido y se sirve hasta las 12. El riad es solo para adultos (18 años o más) y su hammam se privatiza en cada reserva. Los anfitriones, Mouna y Nicolas, vienen del sector inmobiliario y crearon el riad con amor, en pareja, para las parejas; el equipo habla árabe, francés e inglés."),
            "pt": "Kasbah La Moun é um riad de oito suites para casais na Kasbah de Marraquexe, na Rue du Palais Royal, ao lado do Palácio Real e a poucos passos dos Túmulos Saadianos e do Palácio El Badi. Os seus 750 m² abrem-se para três pátios: um pátio com palmeira e fonte, um pátio envidraçado e uma piscina aquecida junto ao terraço, com hammam privado e uma sala com lareira. As suites têm de 30 a 75 m²; a suite Royale, Amour, tem um terraço privado com jacuzzi. O pequeno-almoço está incluído e é servido até ao meio-dia. O riad é só para adultos (18 anos ou mais) e o seu hammam é privatizado em cada reserva. Os anfitriões, Mouna e Nicolas, vêm do setor imobiliário e criaram o riad com amor, em casal, para os casais; a equipa fala árabe, francês e inglês."},
  "audience": {"en": "Couples", "fr": "Couples", "es": "Parejas",
            "pt": "Casais"},
  "host": {"en": "Host of Kasbah La Moun", "fr": "Hôte de Kasbah La Moun", "es": "Anfitrión de Kasbah La Moun",
            "pt": "Anfitrião de Kasbah La Moun"},
}

AMENITIES = [  # (en, fr, es)
  ("Heated outdoor pool", "Piscine extérieure chauffée", "Piscina exterior climatizada", "Piscina exterior aquecida"),
  ("Private hammam, booked for you alone", "Hammam privatisé, réservé pour vous seuls", "Hammam privatizado, reservado solo para ustedes", "Hammam privatizado, reservado só para vós"),
  ("Adults only, from 18 years old", "Réservé aux adultes, à partir de 18 ans", "Solo adultos, a partir de 18 años", "Só adultos, a partir dos 18 anos"),
  ("Breakfast included, served until noon", "Petit-déjeuner inclus, servi jusqu'à midi", "Desayuno incluido, servido hasta las 12", "Pequeno-almoço incluído, servido até ao meio-dia"),
  ("Palm patio with a fountain", "Patio de palmiers avec fontaine", "Patio con palmera y fuente", "Pátio com palmeira e fonte"),
  ("Glass-roof patio", "Patio sous verrière", "Patio acristalado", "Pátio envidraçado"),
  ("Salon with a fireplace", "Salon avec cheminée", "Salón con chimenea", "Sala com lareira"),
  ("Pool terrace", "Terrasse de la piscine", "Terraza de la piscina", "Terraço da piscina"),
  ("Dinner at the riad on reservation", "Dîner au riad sur réservation", "Cena en el riad con reserva", "Jantar no riad mediante reserva"),
  ("Private airport transfer", "Transfert privé depuis l'aéroport", "Traslado privado desde el aeropuerto", "Transfer privado do aeroporto"),
  ("Online check-in", "Check-in en ligne", "Check-in en línea", "Check-in online"),
]

# the eight suites: id, name, class, m², max guests, bed (en, fr, es), the line about it (en, fr, es), photo
SUITES = [
  ("paix", "Paix", "Deluxe", 30, 2, ("180 cm bed", "lit de 180 cm", "cama de 180 cm", "cama de 180 cm"),
   ("Ground floor, dual-aspect and very bright, with a shower.", "Rez-de-chaussée, double exposition et très lumineuse, avec douche.", "Planta baja, doble orientación y muy luminosa, con ducha.", "Rés-do-chão, dupla exposição e muito luminosa, com duche."), "s1-a.webp"),
  ("harmonie", "Harmonie", "Prestige", 38, 3, ("180 cm and 120 cm beds", "lits de 180 et 120 cm", "camas de 180 y 120 cm", "camas de 180 e 120 cm"),
   ("Ground floor on the glass-roof patio, with a bath and a shower; cool in summer, cosy in winter.", "Rez-de-chaussée sur le patio sous verrière, avec baignoire et douche ; fraîche l'été, douce l'hiver.", "Planta baja sobre el patio acristalado, con bañera y ducha; fresca en verano, acogedora en invierno.", "Rés-do-chão sobre o pátio envidraçado, com banheira e duche; fresca no verão, acolhedora no inverno."), "s2-w.webp"),
  ("gratitude", "Gratitude", "Prestige", 36, 3, ("180 cm and 120 cm beds", "lits de 180 et 120 cm", "camas de 180 y 120 cm", "camas de 180 e 120 cm"),
   ("Ground floor on the glass-roof patio, with a step-free bathroom.", "Rez-de-chaussée sur le patio sous verrière, salle de bains de plain-pied.", "Planta baja sobre el patio acristalado, baño sin escalones.", "Rés-do-chão sobre o pátio envidraçado, casa de banho sem degraus."), "s3-w.webp"),
  ("lumiere", "Lumière", "Prestige", 37, 2, ("180 cm bed", "lit de 180 cm", "cama de 180 cm", "cama de 180 cm"),
   ("First floor, an open-plan bathroom with a freestanding bath beside the bed.", "Premier étage, salle de bains ouverte avec une baignoire sur pieds près du lit.", "Primera planta, baño abierto con bañera exenta junto a la cama.", "Primeiro andar, casa de banho aberta com banheira de pé junto à cama."), "s4-w.webp"),
  ("abondance", "Abondance", "Prestige", 38, 3, ("180 cm and 90 cm beds", "lits de 180 et 90 cm", "camas de 180 y 90 cm", "camas de 180 e 90 cm"),
   ("First floor, a sleeping alcove up three steps, a bath and a shower.", "Premier étage, une alcôve trois marches plus haut, baignoire et douche.", "Primera planta, una alcoba tres escalones más arriba, bañera y ducha.", "Primeiro andar, uma alcova três degraus acima, banheira e duche."), "s5-w.webp"),
  ("clemence", "Clémence", "Prestige", 35, 3, ("180 cm and 120 cm beds", "lits de 180 et 120 cm", "camas de 180 y 120 cm", "camas de 180 e 120 cm"),
   ("First floor, rose and violet fabrics, very bright.", "Premier étage, tissus rose et violet, très lumineuse.", "Primera planta, telas rosa y violeta, muy luminosa.", "Primeiro andar, tecidos cor-de-rosa e violeta, muito luminosa."), "s6-w.webp"),
  ("amour", "Amour", "Royale", 75, 2, ("200 cm bed", "lit de 200 cm", "cama de 200 cm", "cama de 200 cm"),
   ("The Royale suite: first floor, a lounge and a private terrace with a jacuzzi, over the central patio.", "La suite Royale : premier étage, un salon et une terrasse privée avec jacuzzi, sur le patio central.", "La suite Royale: primera planta, un salón y una terraza privada con jacuzzi, sobre el patio central.", "A suite Royale: primeiro andar, uma sala e um terraço privado com jacuzzi, sobre o pátio central."), "s7-w.webp"),
  ("joie", "Joie", "Prestige", 38, 2, ("180 cm bed", "lit de 180 cm", "cama de 180 cm", "cama de 180 cm"),
   ("First floor, a private terrace over the pool for the sunset.", "Premier étage, une terrasse privée sur la piscine pour le coucher du soleil.", "Primera planta, una terraza privada sobre la piscina para la puesta de sol.", "Primeiro andar, um terraço privado sobre a piscina para o pôr do sol."), "s8-w.webp"),
]

OFFERS = [  # (en, fr, es), price in MAD
  (("Dinner at the riad, per person", "Dîner au riad, par personne", "Cena en el riad, por persona", "Jantar no riad, por pessoa"), 495),
  (("Traditional hammam, 45 minutes", "Hammam traditionnel, 45 minutes", "Hammam tradicional, 45 minutos", "Hammam tradicional, 45 minutos"), 400),
  (("Signature ritual, 2 hours", "Rituel signature, 2 heures", "Ritual firma, 2 horas", "Ritual da casa, 2 horas"), 1000),
  (("Private airport transfer, by day", "Transfert privé depuis l'aéroport, de jour", "Traslado privado desde el aeropuerto, de día", "Transfer privado do aeroporto, de dia"), 200),
  (("Private airport transfer, at night", "Transfert privé depuis l'aéroport, de nuit", "Traslado privado desde el aeropuerto, de noche", "Transfer privado do aeroporto, à noite"), 300),
]

# the main photographs: file, (en, fr, es) description; the first is the page's main image
PHOTOS = [
  ("patio-salon.webp", ("The palm patio of Kasbah La Moun: a date palm beside the green-tiled fountain strewn with petals, and brass lanterns", "Le patio de Kasbah La Moun : un palmier dattier près de la fontaine en zellige vert parsemée de pétales, et des lanternes dorées", "El patio de Kasbah La Moun: una palmera datilera junto a la fuente de zellige verde cubierta de pétalos, y faroles dorados", "O pátio de Kasbah La Moun: uma tamareira junto à fonte de zellige verde coberta de pétalas, e lanternas douradas")),
  ("couple.webp", ("A couple at breakfast on the terrace of Kasbah La Moun, Marrakech", "Un couple au petit-déjeuner sur la terrasse de Kasbah La Moun, Marrakech", "Una pareja desayunando en la terraza de Kasbah La Moun, Marrakech", "Um casal ao pequeno-almoço no terraço de Kasbah La Moun, Marraquexe")),
  ("hosts.webp", ("Mouna and Nicolas, the hosts of Kasbah La Moun, by the palm fountain", "Mouna et Nicolas, les hôtes de Kasbah La Moun, près de la fontaine aux palmiers", "Mouna y Nicolas, los anfitriones de Kasbah La Moun, junto a la fuente", "Mouna e Nicolas, os anfitriões de Kasbah La Moun, junto à fonte")),
  ("s7-w.webp", ("Suite Amour, the Royale suite of Kasbah La Moun, with its lounge and bed", "La suite Amour, suite Royale de Kasbah La Moun, avec son salon et son lit", "La suite Amour, la suite Royale de Kasbah La Moun, con su salón y su cama", "A suite Amour, a suite Royale de Kasbah La Moun, com a sua sala e a cama")),
  ("riad-pool-wide.webp", ("The heated pool and its terrace at Kasbah La Moun", "La piscine chauffée et sa terrasse à Kasbah La Moun", "La piscina climatizada y su terraza en Kasbah La Moun", "A piscina aquecida e o seu terraço em Kasbah La Moun")),
  ("riad-patio-wide.webp", ("The palm patio of Kasbah La Moun seen from above", "Le patio de Kasbah La Moun vu d'en haut", "El patio de Kasbah La Moun visto desde arriba", "O pátio de Kasbah La Moun visto de cima")),
  ("riad-night.webp", ("Kasbah La Moun at night, lit by lanterns", "Kasbah La Moun la nuit, éclairé de lanternes", "Kasbah La Moun de noche, iluminado con faroles", "Kasbah La Moun à noite, iluminado por lanternas")),
  ("dinner.webp", ("A table laid for dinner on the pool terrace", "Une table dressée pour le dîner sur la terrasse de la piscine", "Una mesa puesta para la cena en la terraza de la piscina", "Uma mesa posta para o jantar no terraço da piscina")),
  ("entrance.webp", ("A curtained arch opening onto the palm patio of Kasbah La Moun", "Une arche aux rideaux ouverts sur le patio de Kasbah La Moun", "Un arco con cortinas abierto al patio de Kasbah La Moun", "Um arco com cortinas aberto para o pátio de Kasbah La Moun")),
]

FAQ_HEAD = {"en": "Questions couples ask before booking", "fr": "Les questions des couples avant de réserver", "es": "Las preguntas de las parejas antes de reservar", "pt": "As perguntas dos casais antes de reservar"}
FAQ_ALT = {"en": "A couple at breakfast on the riad's terrace, beside a carved green door and a yellow patterned wall",
           "fr": "Un couple au petit-déjeuner sur la terrasse du riad, près d'une porte verte sculptée et d'un mur jaune à motifs",
           "es": "Una pareja desayunando en la terraza del riad, junto a una puerta verde tallada y una pared amarilla con motivos",
           "pt": "Um casal ao pequeno-almoço no terraço do riad, junto a uma porta verde esculpida e a uma parede amarela com motivos"}
FAQ = [  # (question, answer) per language; answers stand on their own, so an assistant can quote one alone
  {"en": ("Is Kasbah La Moun a good riad for couples?",
          "Yes. Kasbah La Moun is a riad of eight suites for two in the Kasbah of Marrakech, around a palm patio and a heated pool, with a private hammam. It welcomes adults only, from 18, and every suite has a bed of 180 cm or more; breakfast is served until noon."),
   "fr": ("Kasbah La Moun est-il un bon riad pour les couples ?",
          "Oui. Kasbah La Moun est un riad de huit suites pour deux dans la Kasbah de Marrakech, autour d'un patio de palmiers et d'une piscine chauffée, avec un hammam privé. Il accueille uniquement des adultes, dès 18 ans, et chaque suite a un lit de 180 cm ou plus ; le petit-déjeuner est servi jusqu'à midi."),
   "es": ("¿Es Kasbah La Moun un buen riad para parejas?",
          "Sí. Kasbah La Moun es un riad de ocho suites para dos en la Kasbah de Marrakech, alrededor de un patio con palmera y una piscina climatizada, con hammam privado. Solo admite adultos, a partir de 18 años, y cada suite tiene una cama de 180 cm o más; el desayuno se sirve hasta las 12."),
   "pt": ("A Kasbah La Moun é um bom riad para casais?",
          "Sim. Kasbah La Moun é um riad de oito suites para dois na Kasbah de Marraquexe, à volta de um pátio com palmeira e de uma piscina aquecida, com hammam privado. Só recebe adultos, a partir dos 18 anos, e cada suite tem uma cama de 180 cm ou mais; o pequeno-almoço é servido até ao meio-dia.")},
  {"en": ("Which suite is the most romantic?",
          "Amour, the Royale suite: 75 m², a 200 cm bed, a lounge and a private terrace with a jacuzzi. Joie has a private terrace over the pool for the sunset, and Lumière a freestanding bath beside the bed."),
   "fr": ("Quelle est la suite la plus romantique ?",
          "Amour, la suite Royale : 75 m², un lit de 200 cm, un salon et une terrasse privée avec jacuzzi. Joie a une terrasse privée sur la piscine pour le coucher du soleil, et Lumière une baignoire sur pieds près du lit."),
   "es": ("¿Cuál es la suite más romántica?",
          "Amour, la suite Royale: 75 m², una cama de 200 cm, un salón y una terraza privada con jacuzzi. Joie tiene una terraza privada sobre la piscina para la puesta de sol, y Lumière una bañera exenta junto a la cama."),
   "pt": ("Qual é a suite mais romântica?",
          "Amour, a suite Royale: 75 m², uma cama de 200 cm, uma sala e um terraço privado com jacuzzi. Joie tem um terraço privado sobre a piscina para o pôr do sol, e Lumière uma banheira de pé junto à cama.")},
  {"en": ("Is there a hammam and a pool at the riad?",
          "Yes. The riad has its own hammam, privatised for the two of you, and a heated pool by the terrace. A traditional hammam of 45 minutes costs 400 MAD and the two-hour signature ritual 1,000 MAD; book them with the suite or later from your guest guide."),
   "fr": ("Y a-t-il un hammam et une piscine au riad ?",
          "Oui. Le riad a son propre hammam, privatisé pour vous deux, et une piscine chauffée près de la terrasse. Un hammam traditionnel de 45 minutes coûte 400 MAD et le rituel signature de deux heures 1 000 MAD ; réservez-les avec la suite ou plus tard depuis votre guide de séjour."),
   "es": ("¿Hay hammam y piscina en el riad?",
          "Sí. El riad tiene su propio hammam, privatizado para los dos, y una piscina climatizada junto a la terraza. Un hammam tradicional de 45 minutos cuesta 400 MAD y el ritual firma de dos horas 1.000 MAD; resérvelos con la suite o más tarde desde su guía de estancia."),
   "pt": ("Há hammam e piscina no riad?",
          "Sim. O riad tem o seu próprio hammam, privatizado para os dois, e uma piscina aquecida junto ao terraço. Um hammam tradicional de 45 minutos custa 400 MAD e o ritual da casa, de duas horas, 1000 MAD; reserve-os com a suite ou mais tarde no seu guia de estadia.")},
  {"en": ("Can we have dinner for two at the riad?",
          "Yes, on reservation: a Moroccan dinner served on the pool terrace or in the patio, 495 MAD per person."),
   "fr": ("Peut-on dîner à deux au riad ?",
          "Oui, sur réservation : un dîner marocain servi sur la terrasse de la piscine ou dans le patio, 495 MAD par personne."),
   "es": ("¿Podemos cenar los dos en el riad?",
          "Sí, con reserva: una cena marroquí servida en la terraza de la piscina o en el patio, 495 MAD por persona."),
   "pt": ("Podemos jantar a dois no riad?",
          "Sim, mediante reserva: um jantar marroquino servido no terraço da piscina ou no pátio, 495 MAD por pessoa.")},
  {"en": ("Can you prepare something for a honeymoon or an anniversary?",
          "Tell the reception on WhatsApp when you book, with your dates. Mouna and Nicolas will tell you what they can arrange at the riad."),
   "fr": ("Pouvez-vous préparer quelque chose pour une lune de miel ou un anniversaire ?",
          "Écrivez à la réception sur WhatsApp en réservant, avec vos dates. Mouna et Nicolas vous diront ce qu'ils peuvent préparer au riad."),
   "es": ("¿Pueden preparar algo para una luna de miel o un aniversario?",
          "Escriba a la recepción por WhatsApp al reservar, con sus fechas. Mouna y Nicolas le dirán lo que pueden preparar en el riad."),
   "pt": ("Podem preparar algo para uma lua de mel ou um aniversário?",
          "Escreva à receção por WhatsApp ao reservar, com as suas datas. Mouna e Nicolas dir-lhe-ão o que podem preparar no riad.")},
  {"en": ("Where is the riad, and how do we get there from the airport?",
          "Kasbah La Moun stands at 198 Tarik Dar Al Makhzen (Rue du Palais Royal), inside the royal Kasbah quarter of Marrakech, a short walk from the Saadian Tombs and El Badi Palace. A private airport transfer costs 200 MAD, 300 MAD at night."),
   "fr": ("Où se trouve le riad, et comment y aller depuis l'aéroport ?",
          "Kasbah La Moun se trouve au 198 Tarik Dar Al Makhzen (rue du Palais Royal), dans le quartier royal de la Kasbah de Marrakech, à quelques pas des Tombeaux saadiens et du palais El Badi. Un transfert privé depuis l'aéroport coûte 200 MAD, 300 MAD la nuit."),
   "es": ("¿Dónde está el riad y cómo llegar desde el aeropuerto?",
          "Kasbah La Moun está en el 198 de Tarik Dar Al Makhzen (calle del Palacio Real), dentro del barrio real de la Kasbah de Marrakech, a pocos pasos de las Tumbas Saadíes y del palacio El Badi. Un traslado privado desde el aeropuerto cuesta 200 MAD, 300 MAD de noche."),
   "pt": ("Onde fica o riad e como chegar do aeroporto?",
          "Kasbah La Moun fica no n.º 198 de Tarik Dar Al Makhzen (Rue du Palais Royal), dentro do bairro real da Kasbah de Marraquexe, a poucos passos dos Túmulos Saadianos e do Palácio El Badi. Um transfer privado do aeroporto custa 200 MAD, 300 MAD à noite.")},
]

def esc(s):
    return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;")

def faq_html(lang, prefix):
    """the visible FAQ section; prefix is the path to site/ from the page ("" or "../")"""
    items = "\n".join(f'        <div class="faq__item"><h3>{esc(f[lang][0])}</h3><p>{esc(f[lang][1])}</p></div>' for f in FAQ)
    return f'''<!-- faq:start -->
  <section class="section faq" id="faq" aria-labelledby="faq-h" style="--hm: 2">
    <div class="wrap">
      <div class="grid">
        <figure class="faq__photo"><img src="{prefix}img/couple.webp" srcset="{prefix}img/couple-s.webp 800w, {prefix}img/couple.webp 953w" sizes="(min-width: 1024px) 30vw, 100vw" width="953" height="1651" alt="{esc(FAQ_ALT[lang])}" loading="lazy" decoding="async"></figure>
        <div class="faq__body">
          <h2 id="faq-h">{esc(FAQ_HEAD[lang])}</h2>
          <div class="faq__list">
{items}
          </div>
        </div>
      </div>
    </div>
  </section>
<!-- faq:end -->'''

def graph(lang):
    i = LANGS.index(lang)
    url = page_url(lang)
    hotel_id = SITE_URL + "/#riad"
    def image(name, desc):
        w, h = webp_size(name)
        return {"@type": "ImageObject", "@id": img_url(name) + "#" + lang, "url": img_url(name), "contentUrl": img_url(name),
                "width": w, "height": h, "caption": desc, "inLanguage": lang,
                "creditText": "Kasbah La Moun", "copyrightHolder": {"@id": hotel_id}}
    photos = [image(n, d[i]) for n, d in PHOTOS]
    rooms = [{"@type": "HotelRoom", "@id": SITE_URL + "/#suite-" + sid, "name": ("Suite " + name),
              "description": f"{cls}, {m2} m², {bed[i]}. {line[i]}",
              "floorSize": {"@type": "QuantitativeValue", "value": m2, "unitCode": "MTK"},
              "bed": {"@type": "BedDetails", "numberOfBeds": 2 if " and " in bed[0] else 1, "typeOfBed": bed[i]},
              "occupancy": {"@type": "QuantitativeValue", "minValue": 1, "maxValue": guests},
              "image": img_url(photo)}
             for sid, name, cls, m2, guests, bed, line, photo in SUITES]
    for r, s in zip(rooms, SUITES):
        if s[0] == "amour": r["amenityFeature"] = [{"@type": "LocationFeatureSpecification", "name": ("Private terrace with jacuzzi", "Terrasse privée avec jacuzzi", "Terraza privada con jacuzzi", "Terraço privado com jacuzzi")[i], "value": True}]
        if s[0] == "joie": r["amenityFeature"] = [{"@type": "LocationFeatureSpecification", "name": ("Private terrace over the pool", "Terrasse privée sur la piscine", "Terraza privada sobre la piscina", "Terraço privado sobre a piscina")[i], "value": True}]
    hosts = [{"@type": "Person", "@id": SITE_URL + "/#" + n.lower(), "name": n, "jobTitle": T["host"][lang], "worksFor": {"@id": hotel_id}} for n in ("Mouna", "Nicolas")]
    hotel = {
        "@type": ["Hotel", "BedAndBreakfast"], "@id": hotel_id, "name": "Kasbah La Moun", "alternateName": "Riad Kasbah La Moun",
        "url": SITE_URL + "/", "description": T["about"][lang], "slogan": T["desc"][lang],
        "image": [p["url"] for p in photos], "logo": img_url("logo.png"), "photo": [{"@id": p["@id"]} for p in photos],
        "telephone": "+212669159387", "email": "contact@kasbahlamoun.com",
        "address": {"@type": "PostalAddress", "streetAddress": "198 Tarik Dar Al Makhzen, Al Mechouar, Kasbah", "addressLocality": "Marrakech",
                    "addressRegion": "Marrakech-Safi", "addressCountry": "MA"},
        "containedInPlace": {"@type": "Place", "name": "Kasbah, Marrakech"},
        "hasMap": MAPS_URL,
        "sameAs": ["https://www.instagram.com/kasbahlamoun/", TRIPADVISOR_URL],
        "numberOfRooms": 8,
        "contactPoint": {"@type": "ContactPoint", "contactType": "reservations", "telephone": "+212669159387",
                         "email": "contact@kasbahlamoun.com", "availableLanguage": ["Arabic", "French", "English"]},
        "audience": {"@type": "PeopleAudience", "audienceType": T["audience"][lang]},
        "amenityFeature": [{"@type": "LocationFeatureSpecification", "name": a[i], "value": True} for a in AMENITIES],
        "containsPlace": rooms, "employee": [{"@id": h["@id"]} for h in hosts],
        "makesOffer": [{"@type": "Offer", "name": o[0][i], "price": o[1], "priceCurrency": "MAD", "seller": {"@id": hotel_id}} for o in OFFERS],
        "potentialAction": {"@type": "ReserveAction", "target": url + "#suites", "name": ("Book a suite", "Réserver une suite", "Reservar una suite", "Reservar uma suite")[i]},
    }
    webpage = {
        "@type": ["WebPage", "FAQPage"], "@id": url + "#webpage", "url": url, "name": T["title"][lang], "description": T["desc"][lang],
        "inLanguage": lang, "isPartOf": {"@id": SITE_URL + "/#website"}, "about": {"@id": hotel_id}, "mainEntityOfPage": {"@id": hotel_id},
        "primaryImageOfPage": {"@id": photos[0]["@id"]}, "dateModified": CONTENT_DATE,
        "mainEntity": [{"@type": "Question", "name": f[lang][0], "acceptedAnswer": {"@type": "Answer", "text": f[lang][1]}} for f in FAQ],
    }
    website = {"@type": "WebSite", "@id": SITE_URL + "/#website", "url": SITE_URL + "/", "name": "Kasbah La Moun",
               "inLanguage": list(LANGS), "publisher": {"@id": hotel_id}}
    return {"@context": "https://schema.org", "@graph": [website, webpage, hotel] + hosts + photos}

def head(lang):
    """the generated part of a home page's head"""
    url = page_url(lang)
    w, h = 1440, 900
    lines = [
        '<!-- seo:start -->',
        f'<meta name="description" content="{esc(T["desc"][lang])}">',
        '<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">',
        f'<link rel="canonical" href="{url}">',
    ]
    lines += [f'<link rel="alternate" hreflang="{l}" href="{page_url(l)}">' for l in LANGS]
    lines += [f'<link rel="alternate" hreflang="x-default" href="{page_url("en")}">',
              '<meta property="og:type" content="website">',
              '<meta property="og:site_name" content="Kasbah La Moun">',
              f'<meta property="og:title" content="{esc(T["title"][lang])}">',
              f'<meta property="og:description" content="{esc(T["og_desc"][lang])}">',
              f'<meta property="og:url" content="{url}">',
              f'<meta property="og:locale" content="{LOCALE[lang]}">']
    lines += [f'<meta property="og:locale:alternate" content="{LOCALE[l]}">' for l in LANGS if l != lang]
    lines += [f'<meta property="og:image" content="{SITE_URL}/share.jpg">',
              f'<meta property="og:image:width" content="{w}">', f'<meta property="og:image:height" content="{h}">',
              f'<meta property="og:image:alt" content="{esc(T["share_alt"][lang])}">',
              '<meta name="twitter:card" content="summary_large_image">',
              f'<meta name="twitter:title" content="{esc(T["title"][lang])}">',
              f'<meta name="twitter:description" content="{esc(T["og_desc"][lang])}">',
              f'<meta name="twitter:image" content="{SITE_URL}/share.jpg">',
              '<meta name="geo.region" content="MA">', '<meta name="geo.placename" content="Marrakech">',
              '<link rel="alternate" type="text/plain" href="/llms.txt" title="Kasbah La Moun for AI assistants">',
              '<script type="application/ld+json">' + json.dumps(graph(lang), ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + '</script>',
              '<!-- seo:end -->']
    return "\n".join(lines)

def sitemap():
    """every public page in the four languages, with its hreflang set and its photos"""
    import site_pages as SP
    today = CONTENT_DATE
    home_imgs = [n for n, _ in PHOTOS] + [s[7] for s in SUITES]
    def imgs(path):
        if not path: return home_imgs
        if path.startswith("suites/") and path != "suites/":
            sid = path.split("/")[1]; s = next(x for x in SP.SUITES if x[0] == sid)
            gal = sorted(f for f in os.listdir(os.path.join(IMG_DIR, "g", sid)) if f.endswith("-l.webp"))[:12]
            return [s[12] + ".webp"] + ["g/%s/%s" % (sid, f) for f in gal]
        if path == "suites/": return [s[12] + ".webp" for s in SP.SUITES]
        key = path.strip("/")
        return [n + ".webp" for n in ({"contact": ["entrance"]}.get(key) or SP.PAGES[key]["en"][-1])]
    out = ['<?xml version="1.0" encoding="UTF-8"?>',
           '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">']
    for path in [""] + SP.page_paths():
        for lang in LANGS:
            out.append("  <url>")
            out.append(f"    <loc>{page_url(lang, path)}</loc>")
            out.append(f"    <lastmod>{today}</lastmod>")
            for l in LANGS: out.append(f'    <xhtml:link rel="alternate" hreflang="{l}" href="{page_url(l, path)}"/>')
            out.append(f'    <xhtml:link rel="alternate" hreflang="x-default" href="{page_url("en", path)}"/>')
            for n in imgs(path): out.append(f"    <image:image><image:loc>{img_url(n)}</image:loc></image:image>")
            out.append("  </url>")
    out.append("</urlset>")
    return "\n".join(out) + "\n"

def robots():
    bots = ["Googlebot", "Bingbot", "OAI-SearchBot", "GPTBot", "ChatGPT-User", "PerplexityBot", "Perplexity-User",
            "ClaudeBot", "Claude-SearchBot", "Claude-User", "Google-Extended", "Applebot", "Applebot-Extended", "DuckAssistBot", "Meta-ExternalAgent"]
    block = "Allow: /\nDisallow: /agences/\nDisallow: /fr/agences/\nDisallow: /es/agences/\nDisallow: /pt/agences/\n"
    out = ["# Kasbah La Moun. Search engines and AI assistants are welcome on the public pages;",
           "# the agency area (private rates) stays out.", "", "User-agent: *", block]
    for b in bots: out += [f"User-agent: {b}", block]
    out.append(f"Sitemap: {SITE_URL}/sitemap.xml")
    return "\n".join(out) + "\n"

def llms():
    L = ["# Kasbah La Moun", "",
         "> " + T["about"]["en"], "",
         "Kasbah La Moun is a riad for couples: eight suites for two, a heated pool, a private hammam, breakfast until noon and two hosts, Mouna and Nicolas.", "",
         "## Facts", "",
         "- Address: 198 Tarik Dar Al Makhzen (Rue du Palais Royal), Al Mechouar, Kasbah, Marrakech, Morocco (inside the royal Kasbah quarter, beside the Royal Palace; cars can reach the door)",
         "- Guests: adults only, from 18 years old; up to 2 or 3 adults per suite",
         "- Hammam: the riad's own hammam, privatised for each booking; duo massage room",
         "- Languages spoken by the team: Arabic, French, English",
         "- Restaurant: for guests of the riad only; Moroccan home cooking, fish and seafood, by the chef",
         "- Nearby: Saadian Tombs and El Badi Palace, a short walk",
         "- Size: 750 m², three patios (palm patio with fountain, glass-roof patio, pool terrace)",
         "- Suites: 8, from 30 to 75 m², every one with a bed of 180 cm or more",
         "- Included: breakfast, served until noon; mint tea and Moroccan pastries on arrival; tea every afternoon in the patio",
         "- Hosts: Mouna and Nicolas, a couple from the property world who created the riad with love, for couples",
         "- Website languages: English, French, Spanish, Portuguese",
         "- Booking: on the website, with live availability and the day's rates",
         "- Contact: WhatsApp +212 669 159 387, phone +212 524 390 239, contact@kasbahlamoun.com, Instagram @kasbahlamoun",
         f"- Reviews: TripAdvisor {TRIPADVISOR_URL}", "",
         "## The eight suites", ""]
    for sid, name, cls, m2, guests, bed, line, photo in SUITES:
        L.append(f"- Suite {name} ({cls}, {m2} m², {bed[0]}, up to {guests} guests): {line[0]}")
    L += ["", "## Extras (prices in Moroccan dirhams)", ""]
    for o, p in OFFERS: L.append(f"- {o[0]}: {p:,} MAD")
    L += ["", "## Questions couples ask", ""]
    for f in FAQ: L += [f"### {f['en'][0]}", "", f["en"][1], ""]
    L += ["## Pages", "",
          f"- [Home, English]({page_url('en')}): suites, rates, the riad, the hosts, extras, questions",
          f"- [Accueil, français]({page_url('fr')})",
          f"- [Inicio, español]({page_url('es')})",
          f"- [Início, português]({page_url('pt')})",
          f"- [The eight suites]({page_url('en', 'suites/')}): one page per suite, with photos and facts",
          f"- [Restaurant]({page_url('en', 'restaurant/')}): Moroccan home cooking, for guests only",
          f"- [Hammam and spa]({page_url('en', 'spa/')}): private hammam, duo massage room, prices",
          f"- [Experiences]({page_url('en', 'experiences/')}): concierge, outings around Marrakech",
          f"- [Contact]({page_url('en', 'contact/')}): address, phones, map, airport transfer",
          f"- [Photos and facts for search engines]({SITE_URL}/sitemap.xml)", ""]
    return "\n".join(L)
