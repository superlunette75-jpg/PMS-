/* Kasbah La Moun website: the words the scripts write, in English, French and Spanish.
   The page's language is <html lang>. The static text of /fr/ and /es/ comes from scripts/build_site_i18n.py. */
(function () {
  "use strict";
  var D = {
    en: {
      from_night: "From <b>{p}</b> a night", from_tile: "from {p}", final_rate: "The booking page has the final rate",
      stay_total: "<b>{p}</b> for {n} {nights}", about_night: "About {p} a night; the booking page has the final rate",
      night: "night", nights: "nights", on_booking: "Rates on the booking page", cls_suite: "{cls} suite",
      taken: "Taken on these dates", taken_hint: "Try other dates or another suite", min_nights: "{n} nights at least", on_dates: "on these dates",
      book_suite: "Book this suite", see_photos: "See the {n} photos", suite_name: "Suite {name}", n_photos: "{n} photos",
      oct_total: "<b>{p}</b> for {n} {nights}, breakfast included", oct_flex: "{p} with free cancellation", oct_nonref: "Non-refundable rate",
      checking: "Checking which suites are free on these dates…", free_some: "{n} of 8 suites are free from {a} to {b}.",
      free_all: "All 8 suites are free from {a} to {b}.", free_none: "No suite is free from {a} to {b}. Try other dates, or write to the reception.",
      show_all: "Show all 8 suites", avail_error: "Availability could not be checked just now; the booking page shows it.",
      confirm_wa: "Confirmed by the reception on WhatsApp", send_request: "Send my request",
      wa_book: "Hello, I would like to book suite {name} ({cls}).", wa_dates: "Arrival {a}, departure {b}.", wa_guests: "Guests: {n}.",
      wa_extra: "Hello, I would like to add to my stay: {name}.", wa_stay: "Stay: {a}{b}.", wa_to: " to {b}", wa_people: "People: {n}.", wa_trips: "Trips: {n}.",
      pause: "Pause the suites reel", play: "Play the suites reel",
      g_close: "Close the photos", g_prev: "Previous photo", g_next: "Next photo", g_all: "All photos", g_open: "Open photograph {i} of {n}",
      g_photos: "{n} photographs", g_photo: "photograph {i}", g_photo_of: "photograph {i} of {n}",
      f_size: "Size", f_class: "Class", f_floor: "Floor", f_view: "View", f_bath: "Bathroom", f_beds: "Beds", f_terrace: "Private terrace", f_touch: "Its own touch",
      twins: ", can be set as twins", yes: "Yes", no: "No", jacuzzi: "Yes, with a jacuzzi",
      ag_code_empty: "Write the code from the riad's email.", ag_checking: "Checking the code", ag_bad: "This code does not open the agency rates. Check it, or ask the riad for a new one.", ag_load: "The rates could not be loaded just now. Try again in a minute, or email the reception.", ag_your: "your agency", ag_req_from: "Agency booking request from {a}.", ag_req_suite: "Suite {name} ({cls}).", ag_req_rate: "Agency rate shown: {p} for {n} {nights}.", ag_req_client: "Client name: ", ag_rate_total: "Agency rate <b>{p}</b> for {n} {nights}", ag_about: "About {p} a night", ag_choose: "Choose the dates", ag_next14: "Agency rate, next 14 nights", ag_subject: "Agency booking request: suite {name}", ag_request: "Request this suite", ag_book_code: "Book with code {c}", ag_rule: "Public rate less {d}%, from the day's PriceLabs rate.", ag_rule2: "Your agreed rate, from the day's PriceLabs rate.", ag_to: "{a} to {b}", ag_cap: "Agency rate per night and suite, in {c}", ag_taken: "Taken", ag_n: "n"
    },
    fr: {
      from_night: "À partir de <b>{p}</b> la nuit", from_tile: "dès {p}", final_rate: "Le prix final est celui de la page de réservation",
      stay_total: "<b>{p}</b> pour {n} {nights}", about_night: "Environ {p} la nuit ; le prix final est celui de la page de réservation",
      night: "nuit", nights: "nuits", on_booking: "Prix sur la page de réservation", cls_suite: "Suite {cls}",
      taken: "Prise à ces dates", taken_hint: "Essayez d'autres dates ou une autre suite", min_nights: "{n} nuits minimum", on_dates: "à ces dates",
      book_suite: "Réserver cette suite", see_photos: "Voir les {n} photos", suite_name: "Suite {name}", n_photos: "{n} photos",
      oct_total: "<b>{p}</b> pour {n} {nights}, petit-déjeuner inclus", oct_flex: "{p} avec annulation gratuite", oct_nonref: "Tarif non remboursable",
      checking: "Nous regardons quelles suites sont libres à ces dates…", free_some: "{n} suites sur 8 sont libres du {a} au {b}.",
      free_all: "Les 8 suites sont libres du {a} au {b}.", free_none: "Aucune suite n'est libre du {a} au {b}. Essayez d'autres dates, ou écrivez à la réception.",
      show_all: "Voir les 8 suites", avail_error: "Les disponibilités n'ont pas pu être vérifiées ; la page de réservation les affiche.",
      confirm_wa: "Confirmé par la réception sur WhatsApp", send_request: "Envoyer ma demande",
      wa_book: "Bonjour, je souhaite réserver la suite {name} ({cls}).", wa_dates: "Arrivée le {a}, départ le {b}.", wa_guests: "Personnes : {n}.",
      wa_extra: "Bonjour, je souhaite ajouter à mon séjour : {name}.", wa_stay: "Séjour : {a}{b}.", wa_to: " au {b}", wa_people: "Personnes : {n}.", wa_trips: "Trajets : {n}.",
      pause: "Mettre en pause le défilé des suites", play: "Relancer le défilé des suites",
      g_close: "Fermer les photos", g_prev: "Photo précédente", g_next: "Photo suivante", g_all: "Toutes les photos", g_open: "Ouvrir la photo {i} sur {n}",
      g_photos: "{n} photos", g_photo: "photo {i}", g_photo_of: "photo {i} sur {n}",
      f_size: "Surface", f_class: "Catégorie", f_floor: "Étage", f_view: "Vue", f_bath: "Salle de bains", f_beds: "Lits", f_terrace: "Terrasse privée", f_touch: "Sa particularité",
      twins: ", séparables en lits jumeaux", yes: "Oui", no: "Non", jacuzzi: "Oui, avec jacuzzi",
      ag_code_empty: "Saisissez le code reçu par e-mail du riad.", ag_checking: "Vérification du code", ag_bad: "Ce code n'ouvre pas les tarifs agences. Vérifiez-le, ou demandez-en un nouveau au riad.", ag_load: "Les tarifs n'ont pas pu être chargés. Réessayez dans une minute, ou écrivez à la réception.", ag_your: "votre agence", ag_req_from: "Demande de réservation de l'agence {a}.", ag_req_suite: "Suite {name} ({cls}).", ag_req_rate: "Tarif agence affiché : {p} pour {n} {nights}.", ag_req_client: "Nom du client : ", ag_rate_total: "Tarif agence <b>{p}</b> pour {n} {nights}", ag_about: "Environ {p} la nuit", ag_choose: "Choisissez les dates", ag_next14: "Tarif agence, 14 prochaines nuits", ag_subject: "Demande de réservation agence : suite {name}", ag_request: "Demander cette suite", ag_book_code: "Réserver avec le code {c}", ag_rule: "Prix public moins {d} %, prix PriceLabs du jour.", ag_rule2: "Votre tarif convenu, à partir du prix PriceLabs du jour.", ag_to: "{a} au {b}", ag_cap: "Tarif agence par nuit et par suite, en {c}", ag_taken: "Prise", ag_n: " n."
    },
    es: {
      from_night: "Desde <b>{p}</b> la noche", from_tile: "desde {p}", final_rate: "El precio final es el de la página de reserva",
      stay_total: "<b>{p}</b> por {n} {nights}", about_night: "Unos {p} la noche; el precio final es el de la página de reserva",
      night: "noche", nights: "noches", on_booking: "Precios en la página de reserva", cls_suite: "Suite {cls}",
      taken: "Ocupada en estas fechas", taken_hint: "Pruebe otras fechas u otra suite", min_nights: "Mínimo {n} noches", on_dates: "en estas fechas",
      book_suite: "Reservar esta suite", see_photos: "Ver las {n} fotos", suite_name: "Suite {name}", n_photos: "{n} fotos",
      oct_total: "<b>{p}</b> por {n} {nights}, desayuno incluido", oct_flex: "{p} con cancelación gratuita", oct_nonref: "Tarifa no reembolsable",
      checking: "Comprobamos qué suites están libres en estas fechas…", free_some: "{n} de las 8 suites están libres del {a} al {b}.",
      free_all: "Las 8 suites están libres del {a} al {b}.", free_none: "Ninguna suite está libre del {a} al {b}. Pruebe otras fechas o escriba a la recepción.",
      show_all: "Ver las 8 suites", avail_error: "No se pudo comprobar la disponibilidad; la página de reserva la muestra.",
      confirm_wa: "Confirmado por la recepción por WhatsApp", send_request: "Enviar mi solicitud",
      wa_book: "Hola, me gustaría reservar la suite {name} ({cls}).", wa_dates: "Llegada el {a}, salida el {b}.", wa_guests: "Personas: {n}.",
      wa_extra: "Hola, me gustaría añadir a mi estancia: {name}.", wa_stay: "Estancia: {a}{b}.", wa_to: " al {b}", wa_people: "Personas: {n}.", wa_trips: "Trayectos: {n}.",
      pause: "Pausar el carrusel de suites", play: "Reanudar el carrusel de suites",
      g_close: "Cerrar las fotos", g_prev: "Foto anterior", g_next: "Foto siguiente", g_all: "Todas las fotos", g_open: "Abrir la foto {i} de {n}",
      g_photos: "{n} fotos", g_photo: "foto {i}", g_photo_of: "foto {i} de {n}",
      f_size: "Superficie", f_class: "Categoría", f_floor: "Planta", f_view: "Vista", f_bath: "Baño", f_beds: "Camas", f_terrace: "Terraza privada", f_touch: "Su detalle",
      twins: ", separables en camas individuales", yes: "Sí", no: "No", jacuzzi: "Sí, con jacuzzi",
      ag_code_empty: "Escriba el código del correo del riad.", ag_checking: "Comprobando el código", ag_bad: "Este código no abre las tarifas de agencia. Compruébelo o pida uno nuevo al riad.", ag_load: "No se pudieron cargar las tarifas. Vuelva a intentarlo en un minuto o escriba a la recepción.", ag_your: "su agencia", ag_req_from: "Solicitud de reserva de la agencia {a}.", ag_req_suite: "Suite {name} ({cls}).", ag_req_rate: "Tarifa de agencia mostrada: {p} por {n} {nights}.", ag_req_client: "Nombre del cliente: ", ag_rate_total: "Tarifa de agencia <b>{p}</b> por {n} {nights}", ag_about: "Unos {p} la noche", ag_choose: "Elija las fechas", ag_next14: "Tarifa de agencia, próximas 14 noches", ag_subject: "Solicitud de reserva de agencia: suite {name}", ag_request: "Solicitar esta suite", ag_book_code: "Reservar con el código {c}", ag_rule: "Precio público menos el {d} %, precio PriceLabs del día.", ag_rule2: "Su tarifa acordada, a partir del precio PriceLabs del día.", ag_to: "{a} al {b}", ag_cap: "Tarifa de agencia por noche y suite, en {c}", ag_taken: "Ocupada", ag_n: " n."
    }
  };

  /* the suites' details, the add-ons and the riad's spaces, in French and Spanish (English is in klm.js) */
  var DATA = {
    fr: {
      floor: { "Ground floor": "Rez-de-chaussée", "First floor": "Premier étage" },
      bath: { "Shower": "Douche", "Shower and bathtub": "Douche et baignoire" },
      beds: { "180 cm bed": "Lit de 180 cm", "200 cm bed": "Lit de 200 cm", "180 cm and 120 cm beds": "Lits de 180 cm et 120 cm", "180 cm and 90 cm beds": "Lits de 180 cm et 90 cm" },
      view: { "Glass-roof patio and central patio": "Patio verrière et patio central", "Glass-roof patio": "Patio verrière", "Central patio and Majorelle terrace": "Patio central et terrasse Majorelle", "The pool": "La piscine" },
      note: { paix: "Double exposition, très lumineuse", harmonie: "Fraîche en été, douillette en hiver", gratitude: "Salle de bains de plain-pied", lumiere: "Salle de bains ouverte sur la chambre", abondance: "Une alcôve pour dormir, trois marches plus haut", clemence: "Tissus rose et violet, très lumineuse", amour: "Terrasse privée avec jacuzzi", joie: "Terrasse privée, coucher de soleil sur la piscine" },
      alt: { paix: "Suite Paix : un lit de 180 cm sous une tête de lit dorée, murs damassés et hautes fenêtres", harmonie: "Suite Harmonie depuis la porte : le lit, une table de verre et le mur damassé gris", gratitude: "Suite Gratitude en entier : une banquette fleurie, une table sculptée et le lit", lumiere: "Suite Lumière en entier : le lit et, à côté, la baignoire sur pieds", abondance: "Suite Abondance en entier : une tête de lit verte, un canapé et l'alcôve", clemence: "Suite Clémence en entier : un canapé violet, le lit et un meuble rose", amour: "Suite Amour en entier : le salon, une table basse et le lit sous une tête de lit rose", joie: "Suite Joie en entier : un lit bleu marine, un fauteuil et des fenêtres en arc" },
      extras: {
        dinner: { name: "Dîner au riad", text: "Un dîner marocain servi sur la terrasse ou dans le patio, sur réservation.", price: "495 MAD par personne", alt: "Une table dressée pour le dîner sur la terrasse de la piscine, sous un miroir en paille tressée" },
        hammam: { name: "Hammam traditionnel", text: "Vapeur, savon noir et gommage au gant kessa dans le spa privé du riad, 45 minutes.", price: "400 MAD par personne", alt: "La salle de pierre chaude du hammam, éclairée de petites bougies" },
        ritual: { name: "Rituel signature La Moun", text: "Hammam, ghassoul, massage du corps et soin du visage au masque minéral, 2 heures.", price: "1 000 MAD par personne", alt: "La salle de soins du spa avec une table de massage, une lumière chaude et des bougies" },
        transfer: { name: "Transfert aéroport", text: "Un chauffeur privé vous attend à l'aéroport de Marrakech-Ménara et vous conduit jusqu'à la porte.", price: "200 MAD le trajet en journée, 300 MAD après 20 h", alt: "La porte d'entrée en bois sculpté du riad dans un mur ocre" }
      },
      spaces: {
        patio: { title: "Les patios", sub: "Trois patios", facts: [["Patio du palmier", "Un palmier dattier dans une fontaine ronde en zellige vert"], ["Patio verrière", "Des fauteuils autour d'une cheminée en zellige"], ["Jardin", "Bambous, bananiers et lanternes"]] },
        pool: { title: "Piscine et terrasse", sub: "Piscine chauffée", facts: [["Piscine", "Chauffée, entre des arcades roses"], ["Terrasse", "Transats et salle à manger sous les arches"], ["Petit-déjeuner", "Inclus, servi jusqu'à midi"]] },
        spa: { title: "Hammam et spa", sub: "Privé, pour deux", facts: [["Hammam", "Traditionnel, 45 minutes, 400 MAD"], ["Massages", "À partir de 500 MAD"], ["Rituel signature", "2 heures, 1 000 MAD"]] },
        salon: { title: "Le salon", sub: "Bibliothèque et cheminée", facts: [["Salon", "Fauteuils club au coin du feu"], ["Accueil", "Thé à la menthe et pâtisseries à l'arrivée"], ["Wi-Fi", "Dans tout le riad"]] },
        night: { title: "Le riad la nuit", sub: "Lanternes et piscine éclairée", facts: [["Dîner", "495 MAD par personne, sur réservation"], ["Le patio", "Palmier et fontaine éclairés"], ["La piscine", "Éclairée après le coucher du soleil"]] }
      }
    },
    es: {
      floor: { "Ground floor": "Planta baja", "First floor": "Primera planta" },
      bath: { "Shower": "Ducha", "Shower and bathtub": "Ducha y bañera" },
      beds: { "180 cm bed": "Cama de 180 cm", "200 cm bed": "Cama de 200 cm", "180 cm and 120 cm beds": "Camas de 180 cm y 120 cm", "180 cm and 90 cm beds": "Camas de 180 cm y 90 cm" },
      view: { "Glass-roof patio and central patio": "Patio acristalado y patio central", "Glass-roof patio": "Patio acristalado", "Central patio and Majorelle terrace": "Patio central y terraza Majorelle", "The pool": "La piscina" },
      note: { paix: "Doble orientación, muy luminosa", harmonie: "Fresca en verano, acogedora en invierno", gratitude: "Baño sin escalones", lumiere: "Baño abierto a la habitación", abondance: "Una alcoba para dormir, tres escalones más arriba", clemence: "Telas rosas y violetas, muy luminosa", amour: "Terraza privada con jacuzzi", joie: "Terraza privada, atardecer sobre la piscina" },
      alt: { paix: "Suite Paix: una cama de 180 cm bajo un cabecero dorado, paredes adamascadas y ventanales", harmonie: "Suite Harmonie desde la puerta: la cama, una mesa de cristal y la pared adamascada gris", gratitude: "Suite Gratitude entera: un diván de flores, una mesa tallada y la cama", lumiere: "Suite Lumière entera: la cama y, al lado, la bañera exenta", abondance: "Suite Abondance entera: un cabecero verde, un sofá y la alcoba", clemence: "Suite Clémence entera: un sofá violeta, la cama y un mueble rosa", amour: "Suite Amour entera: el salón, una mesa baja y la cama bajo un cabecero rosa", joie: "Suite Joie entera: una cama azul marino, un sillón y ventanas en arco" },
      extras: {
        dinner: { name: "Cena en el riad", text: "Una cena marroquí servida en la terraza o en el patio, con reserva.", price: "495 MAD por persona", alt: "Una mesa puesta para la cena en la terraza de la piscina, bajo un espejo de paja trenzada" },
        hammam: { name: "Hammam tradicional", text: "Vapor, jabón negro y exfoliación con guante kessa en el spa privado del riad, 45 minutos.", price: "400 MAD por persona", alt: "La sala de piedra caliente del hammam, iluminada con pequeñas velas" },
        ritual: { name: "Ritual firma La Moun", text: "Hammam, ghassoul, masaje corporal y tratamiento facial con mascarilla mineral, 2 horas.", price: "1.000 MAD por persona", alt: "La sala de tratamientos del spa con una camilla, luz cálida y velas" },
        transfer: { name: "Traslado al aeropuerto", text: "Un chófer privado le espera en el aeropuerto de Marrakech-Menara y le lleva hasta la puerta.", price: "200 MAD el trayecto de día, 300 MAD desde las 20 h", alt: "La puerta de madera tallada del riad en un muro ocre" }
      },
      spaces: {
        patio: { title: "Los patios", sub: "Tres patios", facts: [["Patio de la palmera", "Una palmera datilera en una fuente redonda de zellige verde"], ["Patio acristalado", "Sillones alrededor de una chimenea de zellige"], ["Jardín", "Bambúes, plataneras y faroles"]] },
        pool: { title: "Piscina y terraza", sub: "Piscina climatizada", facts: [["Piscina", "Climatizada, entre arcos rosas"], ["Terraza", "Tumbonas y comedor bajo los arcos"], ["Desayuno", "Incluido, servido hasta las 12"]] },
        spa: { title: "Hammam y spa", sub: "Privado, para dos", facts: [["Hammam", "Tradicional, 45 minutos, 400 MAD"], ["Masajes", "Desde 500 MAD"], ["Ritual firma", "2 horas, 1.000 MAD"]] },
        salon: { title: "El salón", sub: "Biblioteca y chimenea", facts: [["Salón", "Sillones de cuero junto a la chimenea"], ["Bienvenida", "Té a la menta y pasteles a la llegada"], ["Wi-Fi", "En todo el riad"]] },
        night: { title: "El riad de noche", sub: "Faroles y piscina iluminada", facts: [["Cena", "495 MAD por persona, con reserva"], ["El patio", "Palmera y fuente iluminadas"], ["La piscina", "Iluminada al anochecer"]] }
      }
    }
  };

  var lang = (document.documentElement.lang || "en").slice(0, 2);
  if (!D[lang]) lang = "en";
  window.KLM_LANG = lang;
  window.KLM_DATA_I18N = DATA[lang] || null;
  window.KLM_T = function (key, vars) {
    var s = (D[lang] && D[lang][key]) || D.en[key] || key;
    if (vars) s = s.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; });
    return s;
  };
})();
