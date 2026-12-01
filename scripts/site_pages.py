# -*- coding: utf-8 -*-
"""The words of the website's inner pages, in English, French, Spanish and Portuguese (Portugal).
Used by build_site_pages.py. Facts only: the riad's own documents, the old site kasbahlamoun.com and what the owners
told Zheo (adults only from 18, private hammam, team speaks Arabic, French and English, the hosts' story).
Pages:  /suites/            the eight suites (the old /hebergement)
        /suites/<id>/       one page per suite
        /restaurant/        the riad's table (the old /restaurant)
        /spa/               hammam and spa (the old /de-spa-bien-être)
        /experiences/       concierge and outings (the old /expériences)
        /contact/           address, phones, map (the old /contact)
Each exists at /<page>, /fr/<page>, /es/<page>, /pt/<page>."""

LANGS = ("en", "fr", "es", "pt")

PHONE_NICOLAS = "+212 669 159 387"
PHONE_MOUNA = "+212 661 357 335"
PHONE_DESK = "+212 524 390 239"
ADDRESS = "198 Tarik Dar Al Makhzen, Al Mechouar, Kasbah, Marrakech"

UI = {
  "home": {"en": "Home", "fr": "Accueil", "es": "Inicio", "pt": "Início"},
  "suites": {"en": "Suites", "fr": "Suites", "es": "Suites", "pt": "Suites"},
  "crumbs": {"en": "Breadcrumb", "fr": "Fil d'Ariane", "es": "Ruta de navegación", "pt": "Percurso"},
  "book": {"en": "Book this suite", "fr": "Réserver cette suite", "es": "Reservar esta suite", "pt": "Reservar esta suite"},
  "book_any": {"en": "Book a suite", "fr": "Réserver une suite", "es": "Reservar una suite", "pt": "Reservar uma suite"},
  "wa": {"en": "Ask on WhatsApp", "fr": "Demander sur WhatsApp", "es": "Preguntar por WhatsApp", "pt": "Perguntar por WhatsApp"},
  "wa_suite": {"en": "Hello, I would like information about suite {name}.", "fr": "Bonjour, je souhaite des informations sur la suite {name}.",
               "es": "Hola, me gustaría información sobre la suite {name}.", "pt": "Olá, gostaria de informações sobre a suite {name}."},
  "wa_hello": {"en": "Hello, I have a question about a stay at Kasbah La Moun.", "fr": "Bonjour, j'ai une question sur un séjour à Kasbah La Moun.",
               "es": "Hola, tengo una pregunta sobre una estancia en Kasbah La Moun.", "pt": "Olá, tenho uma pergunta sobre uma estadia em Kasbah La Moun."},
  "facts": {"en": "The suite in detail", "fr": "La suite en détail", "es": "La suite en detalle", "pt": "A suite em pormenor"},
  "photos": {"en": "Photos of suite {name}", "fr": "Photos de la suite {name}", "es": "Fotos de la suite {name}", "pt": "Fotos da suite {name}"},
  "others": {"en": "The other suites", "fr": "Les autres suites", "es": "Las otras suites", "pt": "As outras suites"},
  "see": {"en": "See the suite", "fr": "Voir la suite", "es": "Ver la suite", "pt": "Ver a suite"},
  "all_suites": {"en": "All eight suites", "fr": "Les huit suites", "es": "Las ocho suites", "pt": "As oito suites"},
  "price_wait": {"en": "Rates on the booking page", "fr": "Prix sur la page de réservation", "es": "Precios en la página de reserva", "pt": "Preços na página de reserva"},
  "included_h": {"en": "In every suite", "fr": "Dans chaque suite", "es": "En cada suite", "pt": "Em cada suite"},
  "discover": {"en": "Discover the riad", "fr": "Découvrir le riad", "es": "Descubrir el riad", "pt": "Descobrir o riad"},
  "open_photo": {"en": "Open the photo", "fr": "Ouvrir la photo", "es": "Abrir la foto", "pt": "Abrir a foto"},
  # fact labels
  "f_size": {"en": "Size", "fr": "Surface", "es": "Superficie", "pt": "Área"},
  "f_class": {"en": "Category", "fr": "Catégorie", "es": "Categoría", "pt": "Categoria"},
  "f_floor": {"en": "Floor", "fr": "Étage", "es": "Planta", "pt": "Andar"},
  "f_view": {"en": "View", "fr": "Vue", "es": "Vista", "pt": "Vista"},
  "f_bath": {"en": "Bathroom", "fr": "Salle de bains", "es": "Baño", "pt": "Casa de banho"},
  "f_beds": {"en": "Beds", "fr": "Lits", "es": "Camas", "pt": "Camas"},
  "f_guests": {"en": "Guests", "fr": "Personnes", "es": "Personas", "pt": "Pessoas"},
  "f_terrace": {"en": "Private terrace", "fr": "Terrasse privée", "es": "Terraza privada", "pt": "Terraço privado"},
  "guests_v": {"en": "Up to {n} adults (18+)", "fr": "Jusqu'à {n} adultes (18 ans et plus)", "es": "Hasta {n} adultos (18 años o más)", "pt": "Até {n} adultos (18 anos ou mais)"},
  "yes_jacuzzi": {"en": "Yes, with a jacuzzi", "fr": "Oui, avec jacuzzi", "es": "Sí, con jacuzzi", "pt": "Sim, com jacuzzi"},
  "yes_pool": {"en": "Yes, over the pool", "fr": "Oui, sur la piscine", "es": "Sí, sobre la piscina", "pt": "Sim, sobre a piscina"},
  "no": {"en": "No", "fr": "Non", "es": "No", "pt": "Não"},
  "twins": {"en": ", can be set as twins", "fr": ", séparables en lits jumeaux", "es": ", separables en camas individuales", "pt": ", separáveis em camas individuais"},
  "suite_label": {"en": "{cls} suite · {m2} m²", "fr": "Suite {cls} · {m2} m²", "es": "Suite {cls} · {m2} m²", "pt": "Suite {cls} · {m2} m²"},
}

# included in every suite (the welcome guide, "Dans votre suite")
INCLUDED = {
  "en": ["Breakfast included, served until noon", "Air conditioning", "Minibar, coffee and tea", "Drinking water filtered and UV-treated", "Safe and hair dryer", "Wi-Fi throughout the riad"],
  "fr": ["Petit-déjeuner inclus, servi jusqu'à midi", "Climatisation", "Mini-bar, café et thé", "Eau potable filtrée et traitée aux UV", "Coffre-fort et sèche-cheveux", "Wi-Fi dans tout le riad"],
  "es": ["Desayuno incluido, servido hasta las 12", "Aire acondicionado", "Minibar, café y té", "Agua potable filtrada y tratada con UV", "Caja fuerte y secador de pelo", "Wi-Fi en todo el riad"],
  "pt": ["Pequeno-almoço incluído, servido até ao meio-dia", "Ar condicionado", "Minibar, café e chá", "Água potável filtrada e tratada por UV", "Cofre e secador de cabelo", "Wi-Fi em todo o riad"],
}

FLOOR = {"Ground floor": {"en": "Ground floor", "fr": "Rez-de-chaussée", "es": "Planta baja", "pt": "Rés-do-chão"},
         "First floor": {"en": "First floor", "fr": "Premier étage", "es": "Primera planta", "pt": "Primeiro andar"}}
BATH = {"Shower": {"en": "Shower", "fr": "Douche", "es": "Ducha", "pt": "Duche"},
        "Shower and bathtub": {"en": "Shower and bathtub", "fr": "Douche et baignoire", "es": "Ducha y bañera", "pt": "Duche e banheira"}}
BEDS = {"180 cm bed": {"en": "180 cm bed", "fr": "Lit de 180 cm", "es": "Cama de 180 cm", "pt": "Cama de 180 cm"},
        "200 cm bed": {"en": "200 cm bed (wider than a US king)", "fr": "Lit de 200 cm", "es": "Cama de 200 cm", "pt": "Cama de 200 cm"},
        "180 cm and 120 cm beds": {"en": "180 cm and 120 cm beds", "fr": "Lits de 180 et 120 cm", "es": "Camas de 180 y 120 cm", "pt": "Camas de 180 e 120 cm"},
        "180 cm and 90 cm beds": {"en": "180 cm and 90 cm beds", "fr": "Lits de 180 et 90 cm", "es": "Camas de 180 y 90 cm", "pt": "Camas de 180 e 90 cm"}}
VIEW = {"Glass-roof patio and central patio": {"en": "Glass-roof patio and central patio", "fr": "Patio verrière et patio central", "es": "Patio acristalado y patio central", "pt": "Pátio envidraçado e pátio central"},
        "Glass-roof patio": {"en": "Glass-roof patio", "fr": "Patio verrière", "es": "Patio acristalado", "pt": "Pátio envidraçado"},
        "Central patio and Majorelle terrace": {"en": "Central patio and Majorelle terrace", "fr": "Patio central et terrasse Majorelle", "es": "Patio central y terraza Majorelle", "pt": "Pátio central e terraço Majorelle"},
        "The pool": {"en": "The pool", "fr": "La piscine", "es": "La piscina", "pt": "A piscina"}}

# id, name, Arabic name, class, m², floor, view, bath, beds, twin, terrace (None, "jacuzzi", "pool"), max adults, photo
SUITES = [
  ("paix", "Paix", "Salam", "Deluxe", 30, "Ground floor", "Glass-roof patio and central patio", "Shower", "180 cm bed", False, None, 2, "s1-a"),
  ("harmonie", "Harmonie", "Insijam", "Prestige", 38, "Ground floor", "Glass-roof patio", "Shower and bathtub", "180 cm and 120 cm beds", True, None, 3, "s2-w"),
  ("gratitude", "Gratitude", "Shoukr", "Prestige", 36, "Ground floor", "Glass-roof patio", "Shower", "180 cm and 120 cm beds", True, None, 3, "s3-w"),
  ("lumiere", "Lumière", "Noor", "Prestige", 37, "First floor", "Glass-roof patio and central patio", "Shower and bathtub", "180 cm bed", False, None, 2, "s4-w"),
  ("abondance", "Abondance", "Imtilaa", "Prestige", 38, "First floor", "Glass-roof patio", "Shower and bathtub", "180 cm and 90 cm beds", True, None, 3, "s5-w"),
  ("clemence", "Clémence", "Rahma", "Prestige", 35, "First floor", "Glass-roof patio", "Shower", "180 cm and 120 cm beds", True, None, 3, "s6-w"),
  ("amour", "Amour", "Houb", "Royale", 75, "First floor", "Central patio and Majorelle terrace", "Shower", "200 cm bed", False, "jacuzzi", 2, "s7-w"),
  ("joie", "Joie", "Farah", "Prestige", 38, "First floor", "The pool", "Shower", "180 cm bed", False, "pool", 2, "s8-w"),
]

SUITE_TEXT = {  # h1, short line (cards), intro paragraph
 "paix": {
  "en": ("Suite Paix, the Deluxe suite", "Dual-aspect and very bright",
         "Paix is the riad's Deluxe suite: 30 m² on the ground floor, open on two sides to the glass-roof patio and the central patio, so it stays very bright all day. A 180 cm bed under a gold headboard, damask walls, tall curtained windows and a shower room make a calm nest for two. Its Arabic name is Salam, peace."),
  "fr": ("Suite Paix, la suite Deluxe", "Double exposition, très lumineuse",
         "Paix est la suite Deluxe du riad : 30 m² en rez-de-chaussée, ouverte sur deux côtés vers le patio verrière et le patio central, si bien qu'elle reste lumineuse toute la journée. Un lit de 180 cm sous une tête de lit dorée, des murs damassés, de hautes fenêtres et une salle de douche en font un cocon pour deux. Son nom arabe est Salam, la paix."),
  "es": ("Suite Paix, la suite Deluxe", "Doble orientación, muy luminosa",
         "Paix es la suite Deluxe del riad: 30 m² en planta baja, abierta por dos lados al patio acristalado y al patio central, por eso es luminosa todo el día. Una cama de 180 cm bajo un cabecero dorado, paredes adamascadas, ventanales con cortinas y un baño con ducha forman un refugio para dos. Su nombre árabe es Salam, la paz."),
  "pt": ("Suite Paix, a suite Deluxe", "Dupla exposição, muito luminosa",
         "Paix é a suite Deluxe do riad: 30 m² no rés-do-chão, aberta de dois lados para o pátio envidraçado e o pátio central, por isso é luminosa todo o dia. Uma cama de 180 cm sob uma cabeceira dourada, paredes adamascadas, janelas altas e uma casa de banho com duche fazem dela um refúgio para dois. O seu nome árabe é Salam, a paz.")},
 "harmonie": {
  "en": ("Suite Harmonie, cool in summer and cosy in winter", "Bath and shower, on the glass-roof patio",
         "Harmonie is a 38 m² Prestige suite on the ground floor, opening onto the glass-roof patio, which keeps it cool in summer and cosy in winter. It has a 180 cm bed and a 120 cm bed that can be set as twins, grey damask walls, a glass table, a bath and a shower. Its Arabic name is Insijam, harmony."),
  "fr": ("Suite Harmonie, fraîche l'été, douillette l'hiver", "Baignoire et douche, sur le patio verrière",
         "Harmonie est une suite Prestige de 38 m² en rez-de-chaussée, ouverte sur le patio verrière, qui la garde fraîche l'été et douillette l'hiver. Elle a un lit de 180 cm et un lit de 120 cm séparables en lits jumeaux, des murs damassés gris, une table de verre, une baignoire et une douche. Son nom arabe est Insijam, l'harmonie."),
  "es": ("Suite Harmonie, fresca en verano y acogedora en invierno", "Bañera y ducha, sobre el patio acristalado",
         "Harmonie es una suite Prestige de 38 m² en planta baja, abierta al patio acristalado, que la mantiene fresca en verano y acogedora en invierno. Tiene una cama de 180 cm y otra de 120 cm separables en camas individuales, paredes adamascadas grises, una mesa de cristal, bañera y ducha. Su nombre árabe es Insijam, la armonía."),
  "pt": ("Suite Harmonie, fresca no verão e acolhedora no inverno", "Banheira e duche, sobre o pátio envidraçado",
         "Harmonie é uma suite Prestige de 38 m² no rés-do-chão, aberta para o pátio envidraçado, que a mantém fresca no verão e acolhedora no inverno. Tem uma cama de 180 cm e outra de 120 cm separáveis em camas individuais, paredes adamascadas cinzentas, uma mesa de vidro, banheira e duche. O seu nome árabe é Insijam, a harmonia.")},
 "gratitude": {
  "en": ("Suite Gratitude, with a step-free bathroom", "Step-free bathroom, on the glass-roof patio",
         "Gratitude is a 36 m² Prestige suite on the ground floor, on the glass-roof patio, with a step-free shower room. A floral daybed, a carved table, a 180 cm bed and a 120 cm bed that can be set as twins share its calm, light space. Its Arabic name is Shoukr, gratitude."),
  "fr": ("Suite Gratitude, salle de bains de plain-pied", "Salle de bains de plain-pied, sur le patio verrière",
         "Gratitude est une suite Prestige de 36 m² en rez-de-chaussée, sur le patio verrière, avec une salle de douche de plain-pied. Une banquette fleurie, une table sculptée, un lit de 180 cm et un lit de 120 cm séparables en lits jumeaux partagent cet espace calme et clair. Son nom arabe est Shoukr, la gratitude."),
  "es": ("Suite Gratitude, con baño sin escalones", "Baño sin escalones, sobre el patio acristalado",
         "Gratitude es una suite Prestige de 36 m² en planta baja, sobre el patio acristalado, con un baño con ducha sin escalones. Un diván de flores, una mesa tallada, una cama de 180 cm y otra de 120 cm separables en camas individuales comparten su espacio tranquilo y claro. Su nombre árabe es Shoukr, la gratitud."),
  "pt": ("Suite Gratitude, com casa de banho sem degraus", "Casa de banho sem degraus, sobre o pátio envidraçado",
         "Gratitude é uma suite Prestige de 36 m² no rés-do-chão, sobre o pátio envidraçado, com uma casa de banho com duche sem degraus. Um divã florido, uma mesa esculpida, uma cama de 180 cm e outra de 120 cm separáveis em camas individuais partilham o seu espaço calmo e claro. O seu nome árabe é Shoukr, a gratidão.")},
 "lumiere": {
  "en": ("Suite Lumière, a bath beside the bed", "Open-plan bathroom with a freestanding bath",
         "Lumière is a 37 m² Prestige suite on the first floor, looking over the glass-roof patio and the central patio. Its bathroom opens onto the room: a freestanding bath stands beside the 180 cm bed, with a mustard headboard and a separate shower. Its Arabic name is Noor, light."),
  "fr": ("Suite Lumière, une baignoire près du lit", "Salle de bains ouverte, baignoire sur pieds",
         "Lumière est une suite Prestige de 37 m² au premier étage, avec vue sur le patio verrière et le patio central. Sa salle de bains s'ouvre sur la chambre : une baignoire sur pieds se tient près du lit de 180 cm, à tête de lit moutarde, avec une douche à part. Son nom arabe est Noor, la lumière."),
  "es": ("Suite Lumière, una bañera junto a la cama", "Baño abierto con bañera exenta",
         "Lumière es una suite Prestige de 37 m² en la primera planta, con vistas al patio acristalado y al patio central. Su baño se abre a la habitación: una bañera exenta junto a la cama de 180 cm, de cabecero mostaza, con una ducha aparte. Su nombre árabe es Noor, la luz."),
  "pt": ("Suite Lumière, uma banheira junto à cama", "Casa de banho aberta com banheira de pé",
         "Lumière é uma suite Prestige de 37 m² no primeiro andar, com vista para o pátio envidraçado e o pátio central. A casa de banho abre-se para o quarto: uma banheira de pé fica junto à cama de 180 cm, de cabeceira cor de mostarda, com um duche à parte. O seu nome árabe é Noor, a luz.")},
 "abondance": {
  "en": ("Suite Abondance, with a sleeping alcove", "A sleeping alcove three steps up",
         "Abondance is a 38 m² Prestige suite on the first floor, over the glass-roof patio. A sleeping alcove three steps up, a green headboard, a sofa, a bath and a shower give it a cosy, layered feel; it has a 180 cm bed and a 90 cm bed that can be set as twins. Its Arabic name is Imtilaa, abundance."),
  "fr": ("Suite Abondance, avec son alcôve", "Une alcôve trois marches plus haut",
         "Abondance est une suite Prestige de 38 m² au premier étage, sur le patio verrière. Une alcôve trois marches plus haut, une tête de lit verte, un canapé, une baignoire et une douche lui donnent un charme douillet ; elle a un lit de 180 cm et un lit de 90 cm séparables en lits jumeaux. Son nom arabe est Imtilaa, l'abondance."),
  "es": ("Suite Abondance, con su alcoba", "Una alcoba tres escalones más arriba",
         "Abondance es una suite Prestige de 38 m² en la primera planta, sobre el patio acristalado. Una alcoba tres escalones más arriba, un cabecero verde, un sofá, bañera y ducha le dan un aire acogedor; tiene una cama de 180 cm y otra de 90 cm separables en camas individuales. Su nombre árabe es Imtilaa, la abundancia."),
  "pt": ("Suite Abondance, com a sua alcova", "Uma alcova três degraus acima",
         "Abondance é uma suite Prestige de 38 m² no primeiro andar, sobre o pátio envidraçado. Uma alcova três degraus acima, uma cabeceira verde, um sofá, banheira e duche dão-lhe um ar acolhedor; tem uma cama de 180 cm e outra de 90 cm separáveis em camas individuais. O seu nome árabe é Imtilaa, a abundância.")},
 "clemence": {
  "en": ("Suite Clémence, in rose and violet", "Rose and violet fabrics, very bright",
         "Clémence is a 35 m² Prestige suite on the first floor, over the glass-roof patio, dressed in rose and violet fabrics and very bright. A violet sofa, a pink cabinet, a 180 cm bed and a 120 cm bed that can be set as twins, and a shower room. Its Arabic name is Rahma, clemency."),
  "fr": ("Suite Clémence, en rose et violet", "Tissus rose et violet, très lumineuse",
         "Clémence est une suite Prestige de 35 m² au premier étage, sur le patio verrière, habillée de tissus rose et violet et très lumineuse. Un canapé violet, un meuble rose, un lit de 180 cm et un lit de 120 cm séparables en lits jumeaux, et une salle de douche. Son nom arabe est Rahma, la clémence."),
  "es": ("Suite Clémence, en rosa y violeta", "Telas rosas y violetas, muy luminosa",
         "Clémence es una suite Prestige de 35 m² en la primera planta, sobre el patio acristalado, vestida con telas rosas y violetas y muy luminosa. Un sofá violeta, un mueble rosa, una cama de 180 cm y otra de 120 cm separables en camas individuales, y un baño con ducha. Su nombre árabe es Rahma, la clemencia."),
  "pt": ("Suite Clémence, em cor-de-rosa e violeta", "Tecidos cor-de-rosa e violeta, muito luminosa",
         "Clémence é uma suite Prestige de 35 m² no primeiro andar, sobre o pátio envidraçado, vestida com tecidos cor-de-rosa e violeta e muito luminosa. Um sofá violeta, um móvel cor-de-rosa, uma cama de 180 cm e outra de 120 cm separáveis em camas individuais, e uma casa de banho com duche. O seu nome árabe é Rahma, a clemência.")},
 "amour": {
  "en": ("Suite Amour, the Royale suite with a private jacuzzi", "Private terrace with a jacuzzi, 75 m²",
         "Amour is the riad's Royale suite and its most romantic: 75 m² on the first floor, over the central patio and the Majorelle terrace. A 200 cm bed under a rose headboard, a lounge with a coffee table, a shower room and a private terrace with a jacuzzi, for two. Its Arabic name is Houb, love."),
  "fr": ("Suite Amour, la suite Royale avec jacuzzi privé", "Terrasse privée avec jacuzzi, 75 m²",
         "Amour est la suite Royale du riad et la plus romantique : 75 m² au premier étage, sur le patio central et la terrasse Majorelle. Un lit de 200 cm sous une tête de lit rose, un salon avec table basse, une salle de douche et une terrasse privée avec jacuzzi, pour deux. Son nom arabe est Houb, l'amour."),
  "es": ("Suite Amour, la suite Royale con jacuzzi privado", "Terraza privada con jacuzzi, 75 m²",
         "Amour es la suite Royale del riad y la más romántica: 75 m² en la primera planta, sobre el patio central y la terraza Majorelle. Una cama de 200 cm bajo un cabecero rosa, un salón con mesa baja, un baño con ducha y una terraza privada con jacuzzi, para dos. Su nombre árabe es Houb, el amor."),
  "pt": ("Suite Amour, a suite Royale com jacuzzi privado", "Terraço privado com jacuzzi, 75 m²",
         "Amour é a suite Royale do riad e a mais romântica: 75 m² no primeiro andar, sobre o pátio central e o terraço Majorelle. Uma cama de 200 cm sob uma cabeceira cor-de-rosa, uma sala com mesa de centro, uma casa de banho com duche e um terraço privado com jacuzzi, para dois. O seu nome árabe é Houb, o amor.")},
 "joie": {
  "en": ("Suite Joie, a private terrace over the pool", "Private terrace over the pool, for the sunset",
         "Joie is a 38 m² Prestige suite on the first floor with its own terrace over the heated pool, made for the sunset. A navy and white 180 cm bed beside carved cedar doors, an armchair, arched windows and a shower room. Its Arabic name is Farah, joy."),
  "fr": ("Suite Joie, une terrasse privée sur la piscine", "Terrasse privée sur la piscine, pour le coucher du soleil",
         "Joie est une suite Prestige de 38 m² au premier étage, avec sa propre terrasse sur la piscine chauffée, faite pour le coucher du soleil. Un lit de 180 cm bleu marine et blanc près des portes en cèdre sculpté, un fauteuil, des fenêtres en arc et une salle de douche. Son nom arabe est Farah, la joie."),
  "es": ("Suite Joie, una terraza privada sobre la piscina", "Terraza privada sobre la piscina, para el atardecer",
         "Joie es una suite Prestige de 38 m² en la primera planta, con su propia terraza sobre la piscina climatizada, hecha para el atardecer. Una cama de 180 cm azul marino y blanca junto a puertas de cedro tallado, un sillón, ventanas en arco y un baño con ducha. Su nombre árabe es Farah, la alegría."),
  "pt": ("Suite Joie, um terraço privado sobre a piscina", "Terraço privado sobre a piscina, para o pôr do sol",
         "Joie é uma suite Prestige de 38 m² no primeiro andar, com o seu próprio terraço sobre a piscina aquecida, feito para o pôr do sol. Uma cama de 180 cm azul-marinho e branca junto a portas de cedro esculpido, uma poltrona, janelas em arco e uma casa de banho com duche. O seu nome árabe é Farah, a alegria.")},
}

# meta title / description per page (≤60 / ≤155)
META = {
 "suites": {
  "en": ("Suites for couples in Marrakech | Kasbah La Moun", "Eight suites for two in the Marrakech Kasbah, 30 to 75 m²: Deluxe, Prestige and the Royale suite with a private jacuzzi. Adults only, breakfast until noon."),
  "fr": ("Suites pour couples à Marrakech | Kasbah La Moun", "Huit suites pour deux dans la Kasbah de Marrakech, de 30 à 75 m² : Deluxe, Prestige et la suite Royale avec jacuzzi privé. Adultes uniquement."),
  "es": ("Suites para parejas en Marrakech | Kasbah La Moun", "Ocho suites para dos en la Kasbah de Marrakech, de 30 a 75 m²: Deluxe, Prestige y la suite Royale con jacuzzi privado. Solo adultos."),
  "pt": ("Suites para casais em Marraquexe | Kasbah La Moun", "Oito suites para dois na Kasbah de Marraquexe, de 30 a 75 m²: Deluxe, Prestige e a suite Royale com jacuzzi privado. Só adultos.")},
 "restaurant": {
  "en": ("Moroccan home cooking at the riad | Kasbah La Moun", "The riad's table, for guests only: Moroccan home cooking, fish and seafood, breakfast until noon and dinner for two in the patio, 495 MAD."),
  "fr": ("Cuisine marocaine de maison au riad | Kasbah La Moun", "La table du riad, réservée aux hôtes : cuisine marocaine de maison, poissons, petit-déjeuner jusqu'à midi et dîner à deux dans le patio."),
  "es": ("Cocina marroquí casera en el riad | Kasbah La Moun", "La mesa del riad, solo para huéspedes: cocina marroquí casera, pescados, desayuno hasta las 12 y cena para dos en el patio."),
  "pt": ("Cozinha marroquina caseira no riad | Kasbah La Moun", "A mesa do riad, só para hóspedes: cozinha marroquina caseira, peixe, pequeno-almoço até ao meio-dia e jantar a dois no pátio.")},
 "spa": {
  "en": ("Private hammam and spa for couples | Kasbah La Moun", "A private hammam and a duo massage room in a historic borj of the Marrakech Kasbah: traditional hammam 400 MAD, signature ritual 1,000 MAD."),
  "fr": ("Hammam privatisé et spa en duo | Kasbah La Moun", "Un hammam privatisé et une cabine de massage en duo dans un borj historique de la Kasbah de Marrakech : hammam 400 MAD, rituel 1 000 MAD."),
  "es": ("Hammam privado y spa en pareja | Kasbah La Moun", "Un hammam privatizado y una cabina de masaje en pareja en un borj histórico de la Kasbah de Marrakech: hammam 400 MAD, ritual 1.000 MAD."),
  "pt": ("Hammam privado e spa a dois | Kasbah La Moun", "Um hammam privatizado e uma cabine de massagem a dois num borj histórico da Kasbah de Marraquexe: hammam 400 MAD, ritual 1000 MAD.")},
 "experiences": {
  "en": ("Marrakech experiences and concierge | Kasbah La Moun", "The riad's concierge plans your Marrakech: medina and souks, Agafay desert, Atlas, Ourika, Essaouira, hot-air balloon, restaurants and drivers."),
  "fr": ("Expériences et conciergerie à Marrakech | Kasbah La Moun", "La conciergerie du riad organise votre Marrakech : médina, souks, désert d'Agafay, Atlas, Ourika, Essaouira, montgolfière et chauffeurs."),
  "es": ("Experiencias y conserjería en Marrakech | Kasbah La Moun", "La conserjería del riad organiza su Marrakech: medina, zocos, desierto de Agafay, Atlas, Ourika, Essaouira, globo y chóferes."),
  "pt": ("Experiências e concierge em Marraquexe | Kasbah La Moun", "O concierge do riad organiza o seu Marraquexe: medina, souks, deserto de Agafay, Atlas, Ourika, Essaouira, balão e motoristas.")},
 "contact": {
  "en": ("Contact and address in Marrakech | Kasbah La Moun", "Kasbah La Moun, 198 Tarik Dar Al Makhzen, Kasbah, Marrakech. WhatsApp +212 669 159 387, contact@kasbahlamoun.com. Cars reach the door."),
  "fr": ("Contact et adresse à Marrakech | Kasbah La Moun", "Kasbah La Moun, 198 Tarik Dar Al Makhzen, Kasbah, Marrakech. WhatsApp +212 669 159 387, contact@kasbahlamoun.com. Accès en voiture."),
  "es": ("Contacto y dirección en Marrakech | Kasbah La Moun", "Kasbah La Moun, 198 Tarik Dar Al Makhzen, Kasbah, Marrakech. WhatsApp +212 669 159 387, contact@kasbahlamoun.com. Acceso en coche."),
  "pt": ("Contacto e morada em Marraquexe | Kasbah La Moun", "Kasbah La Moun, 198 Tarik Dar Al Makhzen, Kasbah, Marraquexe. WhatsApp +212 669 159 387, contact@kasbahlamoun.com. Acesso de carro.")},
}

def suite_meta(sid, lang):
    s = next(x for x in SUITES if x[0] == sid)
    h1 = SUITE_TEXT[sid][lang][0]
    t = {"en": f"Suite {s[1]}, {s[4]} m² riad suite in Marrakech | Kasbah La Moun",
         "fr": f"Suite {s[1]}, {s[4]} m², riad à Marrakech | Kasbah La Moun",
         "es": f"Suite {s[1]}, {s[4]} m², riad en Marrakech | Kasbah La Moun",
         "pt": f"Suite {s[1]}, {s[4]} m², riad em Marraquexe | Kasbah La Moun"}[lang]
    if len(t) > 60: t = f"Suite {s[1]} · {s[4]} m² | Kasbah La Moun"
    d = SUITE_TEXT[sid][lang][2]
    d = d if len(d) <= 155 else d[:d.rfind(" ", 0, 152)].rstrip(",;:") + "…"
    return t, d

# topic pages: h1, lead, sections [(h2, [paragraphs] or list), ...], photos
PAGES = {
 "suites": {
  "en": ("The eight suites of Kasbah La Moun", "Eight suites for two, from 30 to 75 m², in three categories: Deluxe, Prestige and Royale. Moroccan craftsmanship, natural materials and modern comfort, around the patios of a riad in the royal Kasbah of Marrakech. Adults only, from 18."),
  "fr": ("Les huit suites de Kasbah La Moun", "Huit suites pour deux, de 30 à 75 m², en trois catégories : Deluxe, Prestige et Royale. Artisanat marocain, matières naturelles et confort contemporain, autour des patios d'un riad de la Kasbah royale de Marrakech. Réservé aux adultes, dès 18 ans."),
  "es": ("Las ocho suites de Kasbah La Moun", "Ocho suites para dos, de 30 a 75 m², en tres categorías: Deluxe, Prestige y Royale. Artesanía marroquí, materiales naturales y confort actual, alrededor de los patios de un riad en la Kasbah real de Marrakech. Solo adultos, a partir de 18 años."),
  "pt": ("As oito suites de Kasbah La Moun", "Oito suites para dois, de 30 a 75 m², em três categorias: Deluxe, Prestige e Royale. Artesanato marroquino, materiais naturais e conforto atual, à volta dos pátios de um riad na Kasbah real de Marraquexe. Só adultos, a partir dos 18 anos.")},
 "restaurant": {
  "en": ("The riad's table: Moroccan home cooking", "At Kasbah La Moun, Moroccan cuisine is served the way families share it at home: fresh, generous and made with good produce. The restaurant is for the riad's guests only, in the calm of the patios and the garden, with no loud music.",
         [("Breakfast, until noon", ["Breakfast is one of the pleasures of the house. Generous and different every day, it brings Moroccan specialities, homemade breads, fresh fruit and vegetables, pressed juices, jams and eggs cooked as you like them.", "It is included in every stay and served until noon: wake up when you want."]),
          ("Dinner, another taste of Morocco", ["In the evening the chef cooks Moroccan family recipes that go beyond the dishes of tourist menus: fish and seafood, seasonal vegetables, Moroccan salads, slow-cooked dishes and specialities from several regions, following the market and the season.", "Dinner is served on the pool terrace or in the patio, on reservation, at 495 MAD per person. Book it with your suite, or later from your guest guide."])],
         ["dinner", "breakfast", "terrace", "couple"]),
  "fr": ("La table du riad : une cuisine marocaine de maison", "À Kasbah La Moun, la cuisine marocaine se sert comme dans les familles : fraîche, généreuse et préparée avec de bons produits. Le restaurant est réservé aux hôtes du riad, dans le calme des patios et du jardin, sans musique envahissante.",
         [("Le petit-déjeuner, jusqu'à midi", ["Le petit-déjeuner fait partie des plaisirs de la maison. Généreux et différent chaque jour, il réunit spécialités marocaines, pains maison, fruits et légumes frais, jus pressés, confitures et œufs préparés selon vos envies.", "Il est inclus dans chaque séjour et servi jusqu'à midi : réveillez-vous quand vous voulez."]),
          ("Le dîner, un autre goût du Maroc", ["Le soir, le chef cuisine des recettes marocaines familiales qui vont au-delà des cartes touristiques : poissons et produits de la mer, légumes de saison, salades marocaines, plats mijotés et spécialités de plusieurs régions, selon le marché et la saison.", "Le dîner est servi sur la terrasse de la piscine ou dans le patio, sur réservation, à 495 MAD par personne. Réservez-le avec votre suite, ou plus tard depuis votre guide de séjour."])],
         ["dinner", "breakfast", "terrace", "couple"]),
  "es": ("La mesa del riad: cocina marroquí casera", "En Kasbah La Moun, la cocina marroquí se sirve como se comparte en casa: fresca, generosa y hecha con buenos productos. El restaurante es solo para los huéspedes del riad, en la calma de los patios y del jardín, sin música alta.",
         [("El desayuno, hasta las 12", ["El desayuno es uno de los placeres de la casa. Generoso y distinto cada día, reúne especialidades marroquíes, panes caseros, fruta y verdura fresca, zumos recién exprimidos, mermeladas y huevos a su gusto.", "Está incluido en cada estancia y se sirve hasta las 12: despiértense cuando quieran."]),
          ("La cena, otro sabor de Marruecos", ["Por la noche, el chef cocina recetas marroquíes familiares que van más allá de las cartas turísticas: pescados y mariscos, verduras de temporada, ensaladas marroquíes, guisos y especialidades de varias regiones, según el mercado y la temporada.", "La cena se sirve en la terraza de la piscina o en el patio, con reserva, a 495 MAD por persona. Resérvenla con su suite, o más tarde desde su guía de estancia."])],
         ["dinner", "breakfast", "terrace", "couple"]),
  "pt": ("A mesa do riad: cozinha marroquina caseira", "Em Kasbah La Moun, a cozinha marroquina é servida como se partilha em casa: fresca, generosa e feita com bons produtos. O restaurante é só para os hóspedes do riad, na calma dos pátios e do jardim, sem música alta.",
         [("O pequeno-almoço, até ao meio-dia", ["O pequeno-almoço é um dos prazeres da casa. Generoso e diferente todos os dias, junta especialidades marroquinas, pão caseiro, fruta e legumes frescos, sumos espremidos, compotas e ovos a seu gosto.", "Está incluído em cada estadia e é servido até ao meio-dia: acordem quando quiserem."]),
          ("O jantar, outro sabor de Marrocos", ["À noite, o chef cozinha receitas marroquinas de família que vão além das cartas turísticas: peixe e marisco, legumes da época, saladas marroquinas, pratos estufados e especialidades de várias regiões, conforme o mercado e a época.", "O jantar é servido no terraço da piscina ou no pátio, mediante reserva, a 495 MAD por pessoa. Reservem-no com a suite, ou mais tarde no guia de estadia."])],
         ["dinner", "breakfast", "terrace", "couple"])},
 "spa": {
  "en": ("A private hammam and spa for two", "Set in a historic borj of the royal Kasbah, the spa of Kasbah La Moun has a traditional Moroccan hammam and a duo massage room. The hammam is privatised for each booking: only the two of you.",
         [("Hammam and massages, as a couple", ["Hammam beldi, relaxing or toning massages and tailored treatments are taken in a quiet, confidential setting. The rituals follow the Moroccan hammam tradition with natural products such as black soap and argan oil, which cleanse, nourish and soften the skin."]),
          ("The treatments and their prices", ["Traditional hammam, 45 minutes: steam, black soap and a kessa glove scrub, 400 MAD per person.", "La Moun signature ritual, 2 hours: hammam, ghassoul, body massage and a facial with a mineral mask, 1,000 MAD per person.", "Massages from 500 MAD. Book with your suite, or later from your guest guide; the reception confirms each one on WhatsApp."])],
         ["spa-hammam", "spa-room", "spa"]),
  "fr": ("Un hammam privatisé et un spa pour deux", "Niché dans un borj historique de la Kasbah royale, le spa de Kasbah La Moun abrite un hammam marocain traditionnel et une cabine de massage en duo. Le hammam est privatisé à chaque réservation : rien que vous deux.",
         [("Hammam et massages, en duo", ["Hammam beldi, massages relaxants ou toniques et soins personnalisés se vivent dans une atmosphère paisible et confidentielle. Les rituels suivent la tradition du hammam marocain avec des produits naturels comme le savon noir et l'huile d'argan, qui purifient, nourrissent et adoucissent la peau."]),
          ("Les soins et leurs prix", ["Hammam traditionnel, 45 minutes : vapeur, savon noir et gommage au gant kessa, 400 MAD par personne.", "Rituel signature La Moun, 2 heures : hammam, ghassoul, massage du corps et soin du visage au masque minéral, 1 000 MAD par personne.", "Massages à partir de 500 MAD. Réservez avec votre suite, ou plus tard depuis votre guide de séjour ; la réception confirme chaque soin sur WhatsApp."])],
         ["spa-hammam", "spa-room", "spa"]),
  "es": ("Un hammam privado y un spa para dos", "En un borj histórico de la Kasbah real, el spa de Kasbah La Moun tiene un hammam marroquí tradicional y una cabina de masaje en pareja. El hammam se privatiza en cada reserva: solo para los dos.",
         [("Hammam y masajes, en pareja", ["Hammam beldi, masajes relajantes o tonificantes y tratamientos a medida en un ambiente tranquilo y discreto. Los rituales siguen la tradición del hammam marroquí con productos naturales como el jabón negro y el aceite de argán, que purifican, nutren y suavizan la piel."]),
          ("Los tratamientos y sus precios", ["Hammam tradicional, 45 minutos: vapor, jabón negro y exfoliación con guante kessa, 400 MAD por persona.", "Ritual de la casa La Moun, 2 horas: hammam, ghassoul, masaje corporal y tratamiento facial con mascarilla mineral, 1.000 MAD por persona.", "Masajes desde 500 MAD. Resérvelos con su suite, o más tarde desde su guía de estancia; la recepción confirma cada uno por WhatsApp."])],
         ["spa-hammam", "spa-room", "spa"]),
  "pt": ("Um hammam privado e um spa para dois", "Num borj histórico da Kasbah real, o spa de Kasbah La Moun tem um hammam marroquino tradicional e uma cabine de massagem a dois. O hammam é privatizado em cada reserva: só para os dois.",
         [("Hammam e massagens, a dois", ["Hammam beldi, massagens relaxantes ou tonificantes e tratamentos à medida num ambiente calmo e discreto. Os rituais seguem a tradição do hammam marroquino com produtos naturais como o sabão preto e o óleo de argão, que purificam, nutrem e suavizam a pele."]),
          ("Os tratamentos e os preços", ["Hammam tradicional, 45 minutos: vapor, sabão preto e esfoliação com luva kessa, 400 MAD por pessoa.", "Ritual da casa La Moun, 2 horas: hammam, ghassoul, massagem corporal e tratamento facial com máscara mineral, 1000 MAD por pessoa.", "Massagens desde 500 MAD. Reservem com a suite, ou mais tarde no guia de estadia; a receção confirma cada uma por WhatsApp."])],
         ["spa-hammam", "spa-room", "spa"])},
 "experiences": {
  "en": ("Your Marrakech, made to measure", "The riad's concierge plans a stay that looks like you: private outings, guided visits of the medina and the souks, restaurant bookings, the Agafay desert, the Atlas and the Berber valleys, hot-air balloon flights, culture and quiet addresses, with the care of a house of only eight suites.",
         [("Marrakech, your way", ["Medina, souks, craftsmen, museums, gardens, heritage, shopping and good addresses: the concierge helps you discover Marrakech by your interests and at your pace."]),
          ("Beyond Marrakech", ["Agafay desert, Atlas mountains, Ourika valley, Zat valley, Essaouira: the riad arranges private day trips and drivers from Kasbah La Moun."]),
          ("Moments to share", ["A hot-air balloon flight, an e-bike ride, a night in the desert, food, crafts or culture: tell the team what you enjoy and they will find the outing that suits you. Restaurants, private transfers, guides, the spa and celebrations are arranged before and during your stay."])],
         ["riad-night", "pool", "patio-night"]),
  "fr": ("Votre Marrakech, sur mesure", "La conciergerie du riad imagine avec vous un séjour qui vous ressemble : excursions privées, visites guidées de la médina et des souks, réservations de restaurants, désert d'Agafay, Atlas et vallées berbères, montgolfière, culture et adresses confidentielles, avec l'attention d'une maison de seulement huit suites.",
         [("Marrakech, à votre façon", ["Médina, souks, artisans, musées, jardins, patrimoine, shopping et bonnes adresses : la conciergerie vous aide à découvrir Marrakech selon vos envies et à votre rythme."]),
          ("Au-delà de Marrakech", ["Désert d'Agafay, montagnes de l'Atlas, vallée de l'Ourika, vallée du Zat, Essaouira : le riad organise excursions privées, chauffeurs et escapades à la journée au départ de Kasbah La Moun."]),
          ("Des moments à partager", ["Vol en montgolfière, balade à vélo électrique, nuit dans le désert, gastronomie, artisanat ou culture : dites à l'équipe ce que vous aimez, elle trouvera l'expérience qui vous correspond. Restaurants, transferts privés, guides, spa et célébrations s'organisent avant et pendant votre séjour."])],
         ["riad-night", "pool", "patio-night"]),
  "es": ("Su Marrakech, a medida", "La conserjería del riad prepara una estancia a su imagen: excursiones privadas, visitas guiadas de la medina y los zocos, reservas de restaurantes, el desierto de Agafay, el Atlas y los valles bereberes, vuelos en globo, cultura y direcciones discretas, con la atención de una casa de solo ocho suites.",
         [("Marrakech, a su manera", ["Medina, zocos, artesanos, museos, jardines, patrimonio, compras y buenas direcciones: la conserjería les ayuda a descubrir Marrakech según sus intereses y a su ritmo."]),
          ("Más allá de Marrakech", ["Desierto de Agafay, montañas del Atlas, valle del Ourika, valle del Zat, Essaouira: el riad organiza excursiones privadas, chóferes y escapadas de un día desde Kasbah La Moun."]),
          ("Momentos para compartir", ["Un vuelo en globo, un paseo en bicicleta eléctrica, una noche en el desierto, gastronomía, artesanía o cultura: cuenten al equipo lo que les gusta y encontrará la experiencia que les va. Restaurantes, traslados privados, guías, spa y celebraciones se organizan antes y durante la estancia."])],
         ["riad-night", "pool", "patio-night"]),
  "pt": ("O seu Marraquexe, à medida", "O concierge do riad prepara uma estadia à vossa imagem: excursões privadas, visitas guiadas à medina e aos souks, reservas de restaurantes, o deserto de Agafay, o Atlas e os vales berberes, voos de balão, cultura e moradas discretas, com a atenção de uma casa de apenas oito suites.",
         [("Marraquexe, à vossa maneira", ["Medina, souks, artesãos, museus, jardins, património, compras e boas moradas: o concierge ajuda-vos a descobrir Marraquexe segundo os vossos interesses e ao vosso ritmo."]),
          ("Para lá de Marraquexe", ["Deserto de Agafay, montanhas do Atlas, vale do Ourika, vale do Zat, Essaouira: o riad organiza excursões privadas, motoristas e escapadinhas de um dia a partir de Kasbah La Moun."]),
          ("Momentos a partilhar", ["Um voo de balão, um passeio de bicicleta elétrica, uma noite no deserto, gastronomia, artesanato ou cultura: digam à equipa do que gostam e ela encontrará a experiência certa. Restaurantes, transfers privados, guias, spa e celebrações organizam-se antes e durante a estadia."])],
         ["riad-night", "pool", "patio-night"])},
 "contact": {
  "en": ("Contact Kasbah La Moun", "A question, a wish or a stay to plan? The team answers on WhatsApp, by phone and by email, in Arabic, French and English.", [], ["entrance"]),
  "fr": ("Contacter Kasbah La Moun", "Une question, une envie ou un séjour à imaginer ? L'équipe répond sur WhatsApp, par téléphone et par e-mail, en arabe, en français et en anglais.", [], ["entrance"]),
  "es": ("Contactar con Kasbah La Moun", "¿Una pregunta, un deseo o una estancia que preparar? El equipo responde por WhatsApp, por teléfono y por correo, en árabe, francés e inglés.", [], ["entrance"]),
  "pt": ("Contactar Kasbah La Moun", "Uma pergunta, um desejo ou uma estadia a preparar? A equipa responde por WhatsApp, por telefone e por e-mail, em árabe, francês e inglês.", [], ["entrance"])},
}

CONTACT = {
  "address_h": {"en": "Address", "fr": "Adresse", "es": "Dirección", "pt": "Morada"},
  "access": {"en": "Inside the royal Kasbah quarter, beside the Royal Palace and a short walk from the Saadian Tombs and El Badi Palace. Cars can drive right to the door.",
             "fr": "Dans le quartier royal de la Kasbah, à côté du Palais Royal et à quelques pas des Tombeaux saadiens et du palais El Badi. Les voitures arrivent jusqu'à la porte.",
             "es": "En el barrio real de la Kasbah, junto al Palacio Real y a pocos pasos de las Tumbas Saadíes y del palacio El Badi. Los coches llegan hasta la puerta.",
             "pt": "No bairro real da Kasbah, ao lado do Palácio Real e a poucos passos dos Túmulos Saadianos e do Palácio El Badi. Os carros chegam até à porta."},
  "maps": {"en": "Open in Google Maps", "fr": "Ouvrir dans Google Maps", "es": "Abrir en Google Maps", "pt": "Abrir no Google Maps"},
  "phones_h": {"en": "Phone and WhatsApp", "fr": "Téléphone et WhatsApp", "es": "Teléfono y WhatsApp", "pt": "Telefone e WhatsApp"},
  "nicolas": {"en": "Nicolas, WhatsApp", "fr": "Nicolas, WhatsApp", "es": "Nicolas, WhatsApp", "pt": "Nicolas, WhatsApp"},
  "mouna": {"en": "Mouna, WhatsApp", "fr": "Mouna, WhatsApp", "es": "Mouna, WhatsApp", "pt": "Mouna, WhatsApp"},
  "desk": {"en": "Reception", "fr": "Standard", "es": "Recepción", "pt": "Receção"},
  "online_h": {"en": "Email and online", "fr": "E-mail et en ligne", "es": "Correo y en línea", "pt": "E-mail e online"},
  "langs": {"en": "Languages spoken: Arabic, French, English.", "fr": "Langues parlées : arabe, français, anglais.", "es": "Idiomas: árabe, francés, inglés.", "pt": "Línguas faladas: árabe, francês, inglês."},
  "airport_h": {"en": "From the airport", "fr": "Depuis l'aéroport", "es": "Desde el aeropuerto", "pt": "Do aeroporto"},
  "airport": {"en": "A private driver meets you at Marrakech Menara airport and drives you to the door: 200 MAD a trip by day, 300 MAD from 8 pm.",
              "fr": "Un chauffeur privé vous attend à l'aéroport de Marrakech-Ménara et vous conduit jusqu'à la porte : 200 MAD le trajet en journée, 300 MAD après 20 h.",
              "es": "Un chófer privado les espera en el aeropuerto de Marrakech-Menara y les lleva hasta la puerta: 200 MAD el trayecto de día, 300 MAD desde las 20 h.",
              "pt": "Um motorista privado espera-vos no aeroporto de Marraquexe-Menara e leva-vos até à porta: 200 MAD o trajeto de dia, 300 MAD a partir das 20h."},
}

# a real guest review, from the old site (Google, July 2026). Shown with its source; never put in the JSON-LD.
REVIEW = {
  "quote": {"fr": "C'est un lieu paisible où le calme règne. Le personnel s'est toujours montré serviable et disponible. […] C'est de loin le meilleur logement où j'ai séjourné à Marrakech.",
            "en": "A peaceful place where calm reigns. The staff were always helpful and available. […] It is by far the best place I have stayed in Marrakech.",
            "es": "Es un lugar tranquilo donde reina la calma. El personal siempre fue servicial y atento. […] Es, de lejos, el mejor alojamiento en el que me he quedado en Marrakech.",
            "pt": "É um lugar sereno onde reina a calma. O pessoal foi sempre prestável e disponível. […] É de longe o melhor alojamento onde fiquei em Marraquexe."},
  "who": {"fr": "Mallory, France · avis Google 5/5, juillet 2026", "en": "Mallory, France · Google review 5/5, July 2026 (translated from French)",
          "es": "Mallory, Francia · reseña de Google 5/5, julio de 2026 (traducida del francés)", "pt": "Mallory, França · avaliação Google 5/5, julho de 2026 (traduzida do francês)"},
  "h": {"en": "What guests say", "fr": "Ce que disent nos hôtes", "es": "Lo que dicen los huéspedes", "pt": "O que dizem os hóspedes"},
  "more": {"en": "Read the reviews on TripAdvisor", "fr": "Lire les avis sur TripAdvisor", "es": "Leer las opiniones en TripAdvisor", "pt": "Ler as avaliações no TripAdvisor"},
}

NAV_PAGES = [("suites", "suites"), ("restaurant", "restaurant"), ("spa", "spa"), ("experiences", "experiences"), ("contact", "contact")]
NAV_NAMES = {
  "suites": {"en": "The suites", "fr": "Les suites", "es": "Las suites", "pt": "As suites"},
  "restaurant": {"en": "Restaurant", "fr": "Restaurant", "es": "Restaurante", "pt": "Restaurante"},
  "spa": {"en": "Hammam and spa", "fr": "Hammam et spa", "es": "Hammam y spa", "pt": "Hammam e spa"},
  "experiences": {"en": "Experiences", "fr": "Expériences", "es": "Experiencias", "pt": "Experiências"},
  "contact": {"en": "Contact", "fr": "Contact", "es": "Contacto", "pt": "Contacto"},
}

def page_paths():
    """every inner page path (without language prefix), for the sitemap"""
    return ["suites/"] + [f"suites/{s[0]}/" for s in SUITES] + ["restaurant/", "spa/", "experiences/", "contact/"]
