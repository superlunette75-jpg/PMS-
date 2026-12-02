/* Riad Kasbah La Moun, check-in en ligne (reprend la fiche client papier).
   Envoi : fonction /checkin du serveur (RT.API.base), qui enregistre le séjour, recopie la fiche dans la Google Sheet
   et prévient la réception. Le serveur renvoie un jeton de séjour, gardé sur le téléphone pour les commandes suivantes.
   Sans serveur configuré, la fiche part sur WhatsApp.
   Après l'envoi : pop-up de bienvenue, puis transfert (pré-rempli) ou retour au guide. */
(function () {
  "use strict";
  var esc = RT.esc;

  var PURPOSES = ["leisure", "honeymoon", "birthday", "business", "other"];
  var SOURCES = ["booking", "google", "instagram", "recommendation", "agency", "other"];
  var PURPOSE_FR = { leisure: "Vacances", honeymoon: "Lune de miel", birthday: "Anniversaire", business: "Affaires", other: "Autre" };
  var SOURCE_FR = { booking: "Booking.com", google: "Google", instagram: "Instagram", recommendation: "Recommandation", agency: "Agence de voyage", other: "Autre" };
  var LANG_FR = { fr: "français", en: "anglais", es: "espagnol", de: "allemand", ar: "arabe" };

  var T = {
    fr: { title: "Riad Kasbah La Moun | Check-in en ligne", header: "Check-in en ligne", eyebrow: "À compléter avant votre arrivée • 1 minute", h1: "Votre check-in",
      intro: "Une seule fiche par chambre. À votre arrivée, tout est prêt.",
      s1: "Vos coordonnées", s2: "Votre séjour", s3: "Pour mieux vous recevoir",
      first: "Prénom", last: "Nom", nationality: "Nationalité", country: "Pays de résidence", city: "Ville", email: "E-mail", mobile: "Mobile (WhatsApp)", mobilePh: "+33 6 12 34 56 78",
      people: "Nombre de voyageurs", arrival: "Date d'arrivée", departure: "Date de départ", flightOut: "Heure de votre vol retour, si applicable",
      transfer: "Souhaitez-vous un transfert aéroport ?", yes: "Oui", no: "Non", maybe: "Je ne sais pas encore",
      purpose: "Motif du séjour", purposes: ["Vacances", "Lune de miel", "Anniversaire", "Affaires", "Autre"], otherPh: "Précisez",
      source: "Comment avez-vous connu Kasbah La Moun ?", sources: ["Booking.com", "Google", "Instagram", "Recommandation", "Agence de voyage", "Autre"],
      offers: "Recevoir nos actualités", offersSub: "Par e-mail, quelques fois par an : nos actualités et événements. Désinscription en un clic.",
      consent: "Je certifie que ces informations sont exactes. Elles servent uniquement à préparer mon séjour.", req: "Champ obligatoire", privacyTitle: "Comment vos données sont protégées", privacy: "Vos informations et les photos de passeport sont transmises de façon chiffrée (HTTPS) et hébergées chez Supabase, sur des serveurs situés en Irlande (Union européenne). Les photos sont rangées dans un espace privé, jamais public. Seules la réception et la direction du riad y ont accès, avec un identifiant personnel ; une copie de la fiche, sans les photos, est gardée dans le registre de l'établissement (Google). Ces données servent uniquement à préparer votre séjour et à établir la fiche de police exigée par la loi marocaine. Elles ne sont jamais vendues ni utilisées à d'autres fins. Conformément à la loi marocaine n° 09-08, vous pouvez y accéder, les faire corriger ou demander leur suppression en écrivant à contact@kasbahlamoun.com.",
      bar: "1 minute • Données confidentielles", send: "Valider mon check-in", sending: "Envoi…", missing: "À compléter : ", errEmail: "L'adresse e-mail semble incorrecte.", errDates: "La date de départ doit suivre la date d'arrivée.", errConsent: "Merci de cocher la case de confirmation.", errSend: "L'envoi a échoué. Vérifiez votre connexion et réessayez.",
      thanks: "Merci, ", welcome: "Bienvenue à Kasbah La Moun", received: "Votre check-in est bien reçu. Nous préparons votre arrivée.", waNote: "Votre fiche s'est ouverte dans WhatsApp : appuyez sur Envoyer pour la transmettre à l'équipe.",
      transferTitle: "Souhaitez-vous un transfert aéroport → riad ?", transferText: "Véhicule premium garanti, chauffeur qui connaît le trajet. À partir de 200 MAD HT, jusqu'à 5 personnes, même prix.", toTransfer: "Organiser mon transfert", later: "Retour au guide" },
    en: { title: "Riad Kasbah La Moun | Online check-in", header: "Online check-in", eyebrow: "To complete before you arrive • 1 minute", h1: "Your check-in",
      intro: "One form per room. Everything is ready when you arrive.",
      s1: "Your details", s2: "Your stay", s3: "To welcome you better",
      first: "First name", last: "Last name", nationality: "Nationality", country: "Country of residence", city: "City", email: "Email", mobile: "Mobile (WhatsApp)", mobilePh: "+44 7700 900123",
      people: "Number of guests", arrival: "Arrival date", departure: "Departure date", flightOut: "Departure flight time, if applicable",
      transfer: "Would you like an airport transfer?", yes: "Yes", no: "No", maybe: "Not sure yet",
      purpose: "Purpose of your stay", purposes: ["Leisure", "Honeymoon", "Birthday", "Business", "Other"], otherPh: "Please specify",
      source: "How did you discover Kasbah La Moun?", sources: ["Booking.com", "Google", "Instagram", "Recommendation", "Travel agency", "Other"],
      offers: "Receive our news", offersSub: "By email, a few times a year: our news and events. Unsubscribe in one click.",
      consent: "I confirm this information is accurate. It is only used to prepare my stay.", req: "Required field", privacyTitle: "How your data is protected", privacy: "Your information and passport photos are sent encrypted (HTTPS) and stored with Supabase, on servers in Ireland (European Union). Photos are kept in a private space, never public. Only the riad's reception and management can access them, with a personal login; a copy of the form, without photos, is kept in the property's register (Google). This data is only used to prepare your stay and to complete the police registration form required by Moroccan law. It is never sold or used for anything else. Under Moroccan law no. 09-08, you can access it, have it corrected or ask for it to be deleted by writing to contact@kasbahlamoun.com.",
      bar: "1 minute • Kept confidential", send: "Complete my check-in", sending: "Sending…", missing: "Please fill in: ", errEmail: "The email address looks incorrect.", errDates: "The departure date must come after the arrival date.", errConsent: "Please tick the confirmation box.", errSend: "Sending failed. Check your connection and try again.",
      thanks: "Thank you, ", welcome: "Welcome to Kasbah La Moun", received: "Your check-in has been received. We are preparing your arrival.", waNote: "Your form opened in WhatsApp: tap Send to pass it to the team.",
      transferTitle: "Would you like an airport → riad transfer?", transferText: "Premium vehicle guaranteed, a driver who knows the way. From 200 MAD excl. tax, up to 5 people, same price.", toTransfer: "Arrange my transfer", later: "Back to the guide" },
    es: { title: "Riad Kasbah La Moun | Check-in online", header: "Check-in online", eyebrow: "Para completar antes de tu llegada • 1 minuto", h1: "Tu check-in",
      intro: "Una sola ficha por habitación. A tu llegada, todo estará listo.",
      s1: "Tus datos", s2: "Tu estancia", s3: "Para recibirte mejor",
      first: "Nombre", last: "Apellido", nationality: "Nacionalidad", country: "País de residencia", city: "Ciudad", email: "Correo", mobile: "Móvil (WhatsApp)", mobilePh: "+34 612 34 56 78",
      people: "Número de viajeros", arrival: "Fecha de llegada", departure: "Fecha de salida", flightOut: "Hora de tu vuelo de regreso, si procede",
      transfer: "¿Deseas un traslado al aeropuerto?", yes: "Sí", no: "No", maybe: "Aún no lo sé",
      purpose: "Motivo de la estancia", purposes: ["Vacaciones", "Luna de miel", "Cumpleaños", "Negocios", "Otro"], otherPh: "Especifica",
      source: "¿Cómo conociste Kasbah La Moun?", sources: ["Booking.com", "Google", "Instagram", "Recomendación", "Agencia de viajes", "Otro"],
      offers: "Recibir nuestras novedades", offersSub: "Por correo, unas pocas veces al año: nuestras novedades y eventos. Baja en un clic.",
      consent: "Certifico que estos datos son correctos. Solo sirven para preparar mi estancia.", req: "Campo obligatorio", privacyTitle: "Cómo se protegen tus datos", privacy: "Tus datos y las fotos de pasaporte se envían cifrados (HTTPS) y se alojan en Supabase, en servidores situados en Irlanda (Unión Europea). Las fotos se guardan en un espacio privado, nunca público. Solo la recepción y la dirección del riad tienen acceso, con un usuario personal; una copia de la ficha, sin fotos, se guarda en el registro del establecimiento (Google). Estos datos solo sirven para preparar tu estancia y para la ficha de policía que exige la ley marroquí. Nunca se venden ni se usan para otros fines. Según la ley marroquí n.º 09-08, puedes acceder a ellos, corregirlos o pedir su supresión escribiendo a contact@kasbahlamoun.com.",
      bar: "1 minuto • Datos confidenciales", send: "Validar mi check-in", sending: "Enviando…", missing: "Completa: ", errEmail: "El correo parece incorrecto.", errDates: "La fecha de salida debe ser posterior a la de llegada.", errConsent: "Marca la casilla de confirmación.", errSend: "El envío ha fallado. Revisa tu conexión e inténtalo de nuevo.",
      thanks: "Gracias, ", welcome: "Bienvenido a Kasbah La Moun", received: "Hemos recibido tu check-in. Preparamos tu llegada.", waNote: "Tu ficha se ha abierto en WhatsApp: pulsa Enviar para transmitirla al equipo.",
      transferTitle: "¿Quieres un traslado aeropuerto → riad?", transferText: "Vehículo premium garantizado, chófer que conoce el camino. Desde 200 MAD sin impuestos, hasta 5 personas, mismo precio.", toTransfer: "Organizar mi traslado", later: "Volver a la guía" },
    de: { title: "Riad Kasbah La Moun | Online-Check-in", header: "Online-Check-in", eyebrow: "Vor Ihrer Ankunft ausfüllen • 1 Minute", h1: "Ihr Check-in",
      intro: "Ein Formular pro Zimmer. Bei Ihrer Ankunft ist alles bereit.",
      s1: "Ihre Angaben", s2: "Ihr Aufenthalt", s3: "Damit wir Sie besser empfangen",
      first: "Vorname", last: "Nachname", nationality: "Staatsangehörigkeit", country: "Wohnsitzland", city: "Stadt", email: "E-Mail", mobile: "Mobil (WhatsApp)", mobilePh: "+49 151 23456789",
      people: "Anzahl Reisende", arrival: "Ankunftsdatum", departure: "Abreisedatum", flightOut: "Uhrzeit Ihres Rückflugs, falls zutreffend",
      transfer: "Möchten Sie einen Flughafentransfer?", yes: "Ja", no: "Nein", maybe: "Noch nicht sicher",
      purpose: "Anlass des Aufenthalts", purposes: ["Urlaub", "Flitterwochen", "Geburtstag", "Geschäftlich", "Sonstiges"], otherPh: "Bitte angeben",
      source: "Wie haben Sie Kasbah La Moun entdeckt?", sources: ["Booking.com", "Google", "Instagram", "Empfehlung", "Reisebüro", "Sonstiges"],
      offers: "Unsere Neuigkeiten erhalten", offersSub: "Per E-Mail, wenige Male im Jahr: unsere Neuigkeiten und Veranstaltungen. Abmeldung mit einem Klick.",
      consent: "Ich bestätige, dass diese Angaben korrekt sind. Sie dienen nur der Vorbereitung meines Aufenthalts.", req: "Pflichtfeld", privacyTitle: "So werden Ihre Daten geschützt", privacy: "Ihre Angaben und Passfotos werden verschlüsselt (HTTPS) übertragen und bei Supabase auf Servern in Irland (Europäische Union) gespeichert. Die Fotos liegen in einem privaten, nie öffentlichen Bereich. Nur Rezeption und Leitung des Riads haben mit persönlichem Zugang Einsicht; eine Kopie des Formulars ohne Fotos wird im Register des Hauses (Google) aufbewahrt. Die Daten dienen nur der Vorbereitung Ihres Aufenthalts und dem nach marokkanischem Recht vorgeschriebenen Meldeschein. Sie werden nie verkauft oder anderweitig verwendet. Nach dem marokkanischen Gesetz Nr. 09-08 können Sie sie einsehen, berichtigen oder löschen lassen: schreiben Sie an contact@kasbahlamoun.com.",
      bar: "1 Minute • Vertraulich", send: "Check-in abschließen", sending: "Senden…", missing: "Bitte ausfüllen: ", errEmail: "Die E-Mail-Adresse scheint falsch zu sein.", errDates: "Das Abreisedatum muss nach dem Ankunftsdatum liegen.", errConsent: "Bitte bestätigen Sie das Kästchen.", errSend: "Senden fehlgeschlagen. Prüfen Sie Ihre Verbindung und versuchen Sie es erneut.",
      thanks: "Danke, ", welcome: "Willkommen in der Kasbah La Moun", received: "Ihr Check-in ist eingegangen. Wir bereiten Ihre Ankunft vor.", waNote: "Ihr Formular wurde in WhatsApp geöffnet: tippen Sie auf Senden, um es dem Team zu schicken.",
      transferTitle: "Möchten Sie einen Transfer Flughafen → Riad?", transferText: "Premium-Fahrzeug garantiert, ein Fahrer, der den Weg kennt. Ab 200 MAD zzgl. Steuern, bis 5 Personen zum gleichen Preis.", toTransfer: "Transfer organisieren", later: "Zurück zum Guide" },
    ar: { title: "رياض قصبة لا مون | تسجيل الوصول عبر الإنترنت", header: "تسجيل الوصول", eyebrow: "يُملأ قبل وصولكم • دقيقة واحدة", h1: "تسجيل وصولكم",
      intro: "بطاقة واحدة لكل غرفة. عند وصولكم، كل شيء جاهز.",
      s1: "معلوماتكم", s2: "إقامتكم", s3: "لنستقبلكم بشكل أفضل",
      first: "الاسم", last: "اللقب", nationality: "الجنسية", country: "بلد الإقامة", city: "المدينة", email: "البريد الإلكتروني", mobile: "الهاتف (واتساب)", mobilePh: "+212 6 12 34 56 78",
      people: "عدد المسافرين", arrival: "تاريخ الوصول", departure: "تاريخ المغادرة", flightOut: "وقت رحلة العودة، إن وجدت",
      transfer: "هل ترغبون في نقل من المطار؟", yes: "نعم", no: "لا", maybe: "لم أقرر بعد",
      purpose: "سبب الإقامة", purposes: ["عطلة", "شهر العسل", "عيد ميلاد", "عمل", "آخر"], otherPh: "يرجى التوضيح",
      source: "كيف تعرّفتم على قصبة لا مون؟", sources: ["Booking.com", "Google", "Instagram", "توصية", "وكالة أسفار", "آخر"],
      offers: "تلقّي أخبارنا", offersSub: "عبر البريد الإلكتروني، بضع مرات في السنة: أخبارنا وفعالياتنا. إلغاء الاشتراك بنقرة.",
      consent: "أؤكد صحة هذه المعلومات. تُستخدم فقط لتحضير إقامتي.", req: "حقل إلزامي", privacyTitle: "كيف نحمي بياناتكم", privacy: "تُرسل معلوماتكم وصور جوازات السفر بشكل مشفّر (HTTPS) وتُحفظ لدى Supabase على خوادم في إيرلندا (الاتحاد الأوروبي). تُحفظ الصور في مساحة خاصة وليست عامة أبداً. لا يطّلع عليها إلا الاستقبال وإدارة الرياض بحساب شخصي؛ وتُحفظ نسخة من البطاقة، دون الصور، في سجل المؤسسة (Google). تُستخدم هذه البيانات فقط لتحضير إقامتكم ولبطاقة الشرطة التي يفرضها القانون المغربي، ولا تُباع ولا تُستعمل لأي غرض آخر. وفقاً للقانون المغربي رقم 09-08، يمكنكم الاطلاع عليها أو تصحيحها أو طلب حذفها بمراسلة contact@kasbahlamoun.com.",
      bar: "دقيقة واحدة • بيانات سرية", send: "تأكيد تسجيل الوصول", sending: "جارٍ الإرسال…", missing: "يرجى إكمال: ", errEmail: "يبدو أن البريد الإلكتروني غير صحيح.", errDates: "يجب أن يكون تاريخ المغادرة بعد تاريخ الوصول.", errConsent: "يرجى تحديد خانة التأكيد.", errSend: "فشل الإرسال. تحقّقوا من الاتصال وأعيدوا المحاولة.",
      thanks: "شكراً، ", welcome: "مرحباً بكم في قصبة لا مون", received: "تم استلام تسجيل وصولكم. نحن نحضّر لوصولكم.", waNote: "فُتحت بطاقتكم في واتساب: اضغطوا إرسال لإيصالها إلى الفريق.",
      transferTitle: "هل ترغبون في نقل من المطار إلى الرياض؟", transferText: "سيارة فاخرة مضمونة وسائق يعرف الطريق. ابتداءً من 200 درهم قبل الضرائب، حتى 5 أشخاص بنفس السعر.", toTransfer: "نظّم نقلي", later: "العودة إلى الدليل" }
  };

  /* Passeports : obligatoires au Maroc pour chaque voyageur de 18 ans et plus (fiche de police). */
  var P = {
    fr: { s4: "Passeports", passNote: "Une seule fiche par chambre : ajoutez ici le passeport de chaque adulte, vous et la personne qui vous accompagne. Obligatoire au Maroc pour la fiche de police.", companion: "Personne qui vous accompagne", photoLabel: "Photo du passeport",
      adults: "Adultes (18 ans et plus)", children: "Enfants (moins de 18 ans)", you: "Vous", traveller: "Voyageur", passport: "Numéro de passeport", photoBtn: "Prendre ou choisir la photo",
      photoHint: "La page avec la photo, bien lisible et sans reflet.", photoChange: "Changer la photo", photoBusy: "Préparation…", photoOk: "Photo ajoutée", errPass: "Passeport à compléter : ", errPhoto: "Cette photo n'a pas pu être lue. Essayez-en une autre." },
    en: { s4: "Passports", passNote: "One form per room: add the passport of each adult here, yours and your travel companion's. Required in Morocco for the police registration form.", companion: "Your travel companion", photoLabel: "Passport photo",
      adults: "Adults (18 and over)", children: "Children (under 18)", you: "You", traveller: "Guest", passport: "Passport number", photoBtn: "Take or choose the photo",
      photoHint: "The page with the photo, easy to read and without glare.", photoChange: "Change the photo", photoBusy: "Preparing…", photoOk: "Photo added", errPass: "Passport to complete: ", errPhoto: "This photo could not be read. Please try another one." },
    es: { s4: "Pasaportes", passNote: "Una sola ficha por habitación: añade aquí el pasaporte de cada adulto, el tuyo y el de tu acompañante. Obligatorio en Marruecos para la ficha de policía.", companion: "Tu acompañante", photoLabel: "Foto del pasaporte",
      adults: "Adultos (18 años o más)", children: "Niños (menores de 18)", you: "Tú", traveller: "Viajero", passport: "Número de pasaporte", photoBtn: "Hacer o elegir la foto",
      photoHint: "La página con la foto, legible y sin reflejos.", photoChange: "Cambiar la foto", photoBusy: "Preparando…", photoOk: "Foto añadida", errPass: "Pasaporte por completar: ", errPhoto: "No se ha podido leer esta foto. Prueba con otra." },
    de: { s4: "Reisepässe", passNote: "Ein Formular pro Zimmer: Fügen Sie hier den Reisepass jedes Erwachsenen hinzu, Ihren und den Ihrer Begleitperson. In Marokko für den Meldeschein vorgeschrieben.", companion: "Ihre Begleitperson", photoLabel: "Foto des Reisepasses",
      adults: "Erwachsene (ab 18 Jahren)", children: "Kinder (unter 18)", you: "Sie", traveller: "Reisende(r)", passport: "Reisepassnummer", photoBtn: "Foto aufnehmen oder auswählen",
      photoHint: "Die Seite mit dem Foto, gut lesbar und ohne Spiegelung.", photoChange: "Foto ändern", photoBusy: "Wird vorbereitet…", photoOk: "Foto hinzugefügt", errPass: "Reisepass unvollständig: ", errPhoto: "Dieses Foto konnte nicht gelesen werden. Bitte ein anderes versuchen." },
    ar: { s4: "جوازات السفر", passNote: "بطاقة واحدة لكل غرفة: أضيفوا هنا جواز سفر كل بالغ، جوازكم وجواز مرافقكم. إلزامي في المغرب لبطاقة الشرطة.", companion: "مرافقكم", photoLabel: "صورة جواز السفر",
      adults: "البالغون (18 سنة فما فوق)", children: "الأطفال (أقل من 18 سنة)", you: "أنتم", traveller: "المسافر", passport: "رقم جواز السفر", photoBtn: "التقاط الصورة أو اختيارها",
      photoHint: "الصفحة التي تحمل الصورة، واضحة ودون انعكاس.", photoChange: "تغيير الصورة", photoBusy: "جارٍ التحضير…", photoOk: "تمت إضافة الصورة", errPass: "جواز سفر غير مكتمل: ", errPhoto: "تعذّرت قراءة هذه الصورة. جرّبوا صورة أخرى." }
  };
  Object.keys(P).forEach(function (l) { Object.keys(P[l]).forEach(function (k) { T[l][k] = P[l][k]; }); });

  var g0 = RT.getGuest() || {};
  var state = { first: g0.first || "", last: g0.last || "", nationality: g0.nationality || "", country: g0.country || "", city: g0.city || "",
    email: g0.email || "", mobile: g0.mobile || "", people: g0.people || 2, arrival: g0.arrival || "", departure: g0.departure || "",
    checkout: g0.checkout || "", flightOut: g0.flightOut || "", transfer: g0.transfer || "", purpose: g0.purpose || "", purposeOther: g0.purposeOther || "",
    source: g0.source || "", sourceOther: g0.sourceOther || "", offers: !!g0.offers, consent: false, trap: "", error: "", busy: false, stayToken: g0.stayToken || "",
    adults: g0.adults || g0.people || 2, children: g0.children || 0, travellers: [] };
  function tv(i) { return state.travellers[i] || (state.travellers[i] = { first: "", last: "", passport: "", photo: "" }); }
  function cleanPassport(v) { return String(v || "").toUpperCase().replace(/\s+/g, ""); }

  function stepper(key, min) {
    return '<div class="field"><span>' + "%LABEL%" + '</span><div class="stepper big"><button type="button" data-step="' + key + '" data-d="-1" aria-label="−"' + (state[key] > min ? "" : " disabled") + '>−</button><output data-out="' + key + '" aria-live="polite">' + state[key] + '</output><button type="button" data-step="' + key + '" data-d="1" aria-label="+">+</button></div></div>';
  }
  function star(label, on) { return esc(label) + (on ? ' <b class="req" aria-hidden="true">*</b>' : ""); }
  function tfield(i, key, label, extra) {
    return '<label class="field"><span>' + star(label, true) + '</span><input type="text" data-tv="' + i + '" data-tk="' + key + '" value="' + esc(tv(i)[key]) + '"' + (extra || "") + "></label>";
  }
  function photoBox(i, t, busy) {
    var ph = tv(i).photo;
    return '<span class="pass-label">' + star(t.photoLabel, true) + "</span>" + (ph ? '<img src="' + ph + '" alt="">' : "") + '<label class="button button-line pass-pick"><input class="sr-file" type="file" accept="image/*" data-photo="' + i + '">' + esc(busy ? t.photoBusy : ph ? t.photoChange : t.photoBtn) + "</label><small>" + esc(ph ? t.photoOk : t.photoHint) + "</small>";
  }
  function passHtml(t) {
    var h = "<h2>" + esc(t.s4) + '</h2><p class="pass-note">' + esc(t.passNote) + "</p>";
    for (var i = 0; i < state.adults; i++) {
      h += '<div class="pass-card"><h3>' + esc(i === 0 ? t.you : i === 1 ? t.companion : t.traveller + " " + (i + 1)) + '</h3><div class="fields two">' +
        (i > 0 ? tfield(i, "first", t.first, ' autocomplete="off"') + tfield(i, "last", t.last, ' autocomplete="off"') : "") +
        tfield(i, "passport", t.passport, ' autocapitalize="characters" autocomplete="off" spellcheck="false"') + "</div>" +
        '<div class="pass-photo" data-photo-box="' + i + '">' + photoBox(i, t) + "</div></div>";
    }
    return h;
  }
  /* Photo réduite sur le téléphone (1600 px, JPEG) avant l'envoi : rapide même en 4G faible. */
  function shrink(file) {
    return new Promise(function (ok, ko) {
      var url = URL.createObjectURL(file), img = new Image();
      img.onload = function () {
        var w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, 1600 / Math.max(w, h)), c = document.createElement("canvas");
        c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        var d = c.toDataURL("image/jpeg", 0.82); if (d.length > 1000) ok(d); else ko(new Error("empty"));
      };
      img.onerror = function () { URL.revokeObjectURL(url); ko(new Error("decode")); };
      img.src = url;
    });
  }

  function field(key, label, type, extra, cls) {
    return '<label class="field' + (cls ? " " + cls : "") + '"><span>' + star(label, / required/.test(extra || "")) + '</span><input type="' + type + '" data-key="' + key + '" value="' + esc(state[key]) + '"' + (extra || "") + "></label>";
  }
  function choices(key, values, labels) {
    return '<div class="choices" role="radiogroup">' + values.map(function (v, i) {
      return '<label class="choice"><input type="radio" name="' + key + '" value="' + v + '" data-choice="' + key + '"' + (state[key] === v ? " checked" : "") + "><span>" + esc(labels[i]) + "</span></label>";
    }).join("") + "</div>";
  }

  function render(lang) {
    var t = T[lang], h = "";
    h += RT.subHeader(lang, t.header);
    h += RT.pageHero(t.eyebrow, t.h1, t.intro);
    h += '<form class="sheet form" novalidate autocomplete="on">';
    h += '<p class="req-legend"><b class="req" aria-hidden="true">*</b> ' + esc(t.req) + "</p>";
    h += '<div class="category"><h2>' + esc(t.s1) + '</h2><div class="fields two">' +
      field("first", t.first, "text", ' autocomplete="given-name" required') + field("last", t.last, "text", ' autocomplete="family-name" required') +
      field("email", t.email, "email", ' autocomplete="email" inputmode="email" required') + field("mobile", t.mobile, "tel", ' autocomplete="tel" inputmode="tel" placeholder="' + esc(t.mobilePh) + '" required') +
      field("city", t.city, "text", ' autocomplete="address-level2"') + field("country", t.country, "text", ' autocomplete="country-name"') +
      field("nationality", t.nationality, "text", ' required') + "</div>" +
      '<label class="trap" aria-hidden="true">Site<input type="text" tabindex="-1" autocomplete="off" data-key="trap"></label></div>';
    h += '<div class="category"><h2>' + esc(t.s2) + '</h2><div class="fields two">' +
      field("arrival", t.arrival, "date", " required") + field("departure", t.departure, "date", " required") +
      stepper("adults", 1).replace("%LABEL%", esc(t.adults)) + stepper("children", 0).replace("%LABEL%", esc(t.children)) +
      field("flightOut", t.flightOut, "time") + "</div>" +
      '<div class="field choice-field"><span>' + esc(t.transfer) + "</span>" + choices("transfer", ["yes", "no", "maybe"], [t.yes, t.no, t.maybe]) + "</div></div>";
    h += '<div class="category" data-pass>' + passHtml(t) + "</div>";
    h += '<div class="category"><h2>' + esc(t.s3) + "</h2>" +
      '<div class="field choice-field"><span>' + esc(t.purpose) + "</span>" + choices("purpose", PURPOSES, t.purposes) +
      '<div class="reveal" data-reveal="purpose"' + (state.purpose === "other" ? "" : " hidden") + ">" + field("purposeOther", t.otherPh, "text", "", "sr-label") + "</div></div>" +
      '<div class="field choice-field"><span>' + esc(t.source) + "</span>" + choices("source", SOURCES, t.sources) +
      '<div class="reveal" data-reveal="source"' + (state.source === "other" ? "" : " hidden") + ">" + field("sourceOther", t.otherPh, "text", "", "sr-label") + "</div></div>" +
      '<label class="switch-row offers-row"><span><strong>' + esc(t.offers) + "</strong><small>" + esc(t.offersSub) + '</small></span><input type="checkbox" data-offers' + (state.offers ? " checked" : "") + '><i aria-hidden="true"></i></label>' +
      '<label class="consent"><input type="checkbox" data-consent' + (state.consent ? " checked" : "") + "><span>" + star(t.consent, true) + "</span></label>" +
      '<details class="privacy"><summary>' + esc(t.privacyTitle) + "</summary><p>" + esc(t.privacy) + "</p></details></div>";
    h += "</form>";
    h += '<div class="submit-bar"><div><span>' + esc(t.bar) + '</span><em class="form-error" data-error role="alert">' + esc(state.error) + "</em></div>" +
      '<button type="button" class="button button-solid" data-send' + (state.busy ? " disabled" : "") + ">" + esc(state.busy ? t.sending : t.send) + "</button></div>";
    h += '<div class="bottom-action"><div class="button-stack">' + RT.contactButtons(lang) + "</div></div>";
    return h;
  }

  function validate(t) {
    var m = [];
    [["first", t.first], ["last", t.last], ["nationality", t.nationality], ["email", t.email], ["mobile", t.mobile], ["arrival", t.arrival], ["departure", t.departure]]
      .forEach(function (x) { if (!String(state[x[0]]).trim()) m.push(x[1]); });
    if (m.length) return { msg: t.missing + m.join(", "), key: null };
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(state.email.trim())) return { msg: t.errEmail, key: "email" };
    if (state.departure <= state.arrival) return { msg: t.errDates, key: "departure" };
    var bad = [];
    for (var i = 0; i < state.adults; i++) {
      var x = tv(i);
      if ((i > 0 && (!x.first.trim() || !x.last.trim())) || !/^[A-Z0-9<-]{5,20}$/.test(cleanPassport(x.passport)) || !x.photo) bad.push(i === 0 ? t.you : i === 1 ? t.companion : t.traveller + " " + (i + 1));
    }
    if (bad.length) return { msg: t.errPass + bad.join(", "), key: null };
    if (!state.consent) return { msg: t.errConsent, key: null };
    return null;
  }

  function fullName() { return (state.first.trim() + " " + state.last.trim()).trim(); }
  function purposeText() { return state.purpose === "other" ? "Autre : " + state.purposeOther.trim() : PURPOSE_FR[state.purpose] || ""; }
  function sourceText() { return state.source === "other" ? "Autre : " + state.sourceOther.trim() : SOURCE_FR[state.source] || ""; }
  var TRANSFER_FR = { yes: "Oui", no: "Non", maybe: "Pas encore décidé" };

  /* Une ligne de la Google Sheet. Les clés deviennent les en-têtes des colonnes. */
  function basePayload(lang) {
    return {
      "Prénom": state.first.trim(), "Nom": state.last.trim(), "Nationalité": state.nationality.trim(), "Pays": state.country.trim(), "Ville": state.city.trim(),
      "E-mail": state.email.trim(), "Mobile": state.mobile.trim(), "Voyageurs": state.adults + state.children, "Adultes": state.adults, "Enfants": state.children,
      "Arrivée": state.arrival, "Départ": state.departure, "Heure du vol": state.flightOut,
      "Transfert aéroport": TRANSFER_FR[state.transfer] || "", "Motif du séjour": purposeText(), "Connu via": sourceText(),
      "Offres privées": state.offers ? "Oui" : "Non", "Langue": LANG_FR[lang], "Certifié exact": "Oui"
    };
  }
  function payload(lang) {
    var p = basePayload(lang);
    for (var i = 0; i < state.adults; i++) {
      var x = tv(i);
      p["Voyageur " + (i + 1)] = i === 0 ? fullName() : (x.first.trim() + " " + x.last.trim()).trim();
      p["Passeport " + (i + 1)] = cleanPassport(x.passport);
    }
    p["Photos passeport"] = "Appli équipe > Clients";
    return p;
  }
  function waMessage(lang) {
    var p = payload(lang), L = ["Bonjour, voici mon check-in en ligne pour le Riad Kasbah La Moun.", "", "*CHECK-IN EN LIGNE*"];
    Object.keys(p).forEach(function (k) {
      var v = p[k]; if (v === "" || k === "Certifié exact" || k === "Photos passeport") return;
      if (k === "Arrivée" || k === "Départ") v = RT.frDate(v);
      L.push(k + " : " + v);
    });
    return L.join("\n");
  }

  function send(lang) {
    if (!RT.API.base) {
      var url = RT.waLink(waMessage(lang)), w = window.open(url, "_blank");
      if (!w) { remember(); window.location.href = url; return Promise.resolve("wa-redirect"); }
      return Promise.resolve("wa");
    }
    var guest = { first: state.first, last: state.last, nationality: state.nationality, country: state.country, city: state.city, email: state.email, mobile: state.mobile,
      people: state.adults + state.children, adults: state.adults, children: state.children, arrival: state.arrival, departure: state.departure, flightOut: state.flightOut, transfer: state.transfer,
      purpose: state.purpose, purposeOther: state.purposeOther, source: state.source, sourceOther: state.sourceOther, offers: state.offers, lang: lang, trap: state.trap,
      travellers: state.travellers.slice(0, state.adults).map(function (x, i) { return { first: i === 0 ? state.first : x.first.trim(), last: i === 0 ? state.last : x.last.trim(), passport: cleanPassport(x.passport), photo: x.photo }; }) };
    return RT.api("/checkin", { guest: guest, sheet: payload(lang), stayToken: state.stayToken }, "POST", 90000).then(function (r) {
      if (r.stayToken) state.stayToken = r.stayToken;
      return "api";
    });
  }

  function remember() {
    RT.saveGuest({ first: state.first.trim(), last: state.last.trim(), nationality: state.nationality.trim(), country: state.country.trim(), city: state.city.trim(),
      email: state.email.trim(), mobile: state.mobile.trim(), people: state.adults + state.children, adults: state.adults, children: state.children, arrival: state.arrival, departure: state.departure,
      flightOut: state.flightOut, transfer: state.transfer, purpose: state.purpose, purposeOther: state.purposeOther, source: state.source, sourceOther: state.sourceOther,
      offers: state.offers, done: true, stayToken: state.stayToken || "" });
  }

  function thankYou(lang, via) {
    var t = T[lang], h = '<button type="button" class="modal-close" data-close aria-label="×">×</button>' + RT.logoMark("modal-mark") +
      '<p class="eyebrow">' + esc(t.thanks + state.first.trim()) + "</p><h2>" + esc(t.welcome) + "</h2><p>" + esc(t.received) + "</p>" +
      (via === "wa" ? '<p class="note">' + esc(t.waNote) + "</p>" : "");
    if (state.transfer === "no") {
      h += RT.upsell(lang, state.purpose) + '<div class="modal-actions"><a class="button button-line" href="/">' + esc(t.later) + "</a></div>";
    } else {
      h += '<div class="modal-offer">' + RT.icon("car") + "<div><strong>" + esc(t.transferTitle) + "</strong><p>" + esc(t.transferText) + "</p></div></div>" +
        '<div class="modal-actions"><a class="button button-solid" href="/transfert/">' + esc(t.toTransfer) + ' <span aria-hidden="true">→</span></a><a class="button button-line" href="/">' + esc(t.later) + "</a></div>";
    }
    RT.openModal(h, function () { window.location.href = "/"; });
  }

  var root = document.getElementById("app");
  function refresh() {
    var lang = RT.getLang(), t = T[lang], e = root.querySelector("[data-error]"), b = root.querySelector("[data-send]");
    if (e) e.textContent = state.error;
    if (b) { b.disabled = state.busy; b.textContent = state.busy ? t.sending : t.send; }
  }
  root.addEventListener("click", function (ev) {
    var s = ev.target.closest && ev.target.closest("[data-step]");
    if (s) {
      var k = s.getAttribute("data-step"), min = k === "adults" ? 1 : 0;
      state[k] = Math.max(min, Math.min(20, state[k] + Number(s.getAttribute("data-d"))));
      root.querySelector('[data-out="' + k + '"]').textContent = state[k];
      root.querySelector('[data-step="' + k + '"][data-d="-1"]').disabled = state[k] <= min;
      if (k === "adults") root.querySelector("[data-pass]").innerHTML = passHtml(T[RT.getLang()]);
      return;
    }
    if (!(ev.target.closest && ev.target.closest("[data-send]")) || state.busy) return;
    var lang = RT.getLang(), t = T[lang], err = validate(t);
    if (err) {
      state.error = err.msg; refresh();
      if (err.key) { var f = root.querySelector('[data-key="' + err.key + '"]'); if (f) f.focus(); }
      return;
    }
    if (state.trap) { thankYou(lang, "sheet"); return; } /* robot : on ne transmet rien */
    state.error = ""; state.busy = true; refresh();
    send(lang).then(function (via) {
      state.busy = false; refresh();
      if (via === "wa-redirect") return;
      remember(); thankYou(lang, via);
    }, function () { state.busy = false; state.error = t.errSend; refresh(); });
  });
  function onField(ev) {
    var el = ev.target;
    if (el.hasAttribute && el.hasAttribute("data-photo")) {
      if (ev.type !== "change" || !el.files || !el.files[0]) return;
      var i = Number(el.getAttribute("data-photo")), t = T[RT.getLang()], box = root.querySelector('[data-photo-box="' + i + '"]');
      box.innerHTML = photoBox(i, t, true); box.classList.add("busy");
      shrink(el.files[0]).then(function (d) { tv(i).photo = d; box.classList.remove("busy"); box.innerHTML = photoBox(i, t); },
        function () { box.classList.remove("busy"); box.innerHTML = photoBox(i, t); state.error = t.errPhoto; refresh(); });
      return;
    }
    if (el.hasAttribute && el.hasAttribute("data-tv")) { tv(Number(el.getAttribute("data-tv")))[el.getAttribute("data-tk")] = el.value; if (state.error) { state.error = ""; refresh(); } return; }
    if (el.hasAttribute && el.hasAttribute("data-choice")) {
      var k = el.getAttribute("data-choice"); state[k] = el.value;
      var r = root.querySelector('[data-reveal="' + k + '"]'); if (r) r.hidden = el.value !== "other";
    } else if (el.hasAttribute && el.hasAttribute("data-offers")) state.offers = el.checked;
    else if (el.hasAttribute && el.hasAttribute("data-consent")) state.consent = el.checked;
    else { var key = el.getAttribute && el.getAttribute("data-key"); if (!key) return; state[key] = el.value; }
    if (state.error) { state.error = ""; refresh(); }
  }
  root.addEventListener("input", onField);
  root.addEventListener("change", onField);
  root.addEventListener("submit", function (e) { e.preventDefault(); });

  RT.checkinPayload = payload; RT.checkinState = state;
  RT.mount({ render: render, title: function (l) { return T[l].title; } });
})();
