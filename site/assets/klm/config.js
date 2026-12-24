/* Kasbah La Moun website: the settings Zheo or the riad may change. No secret goes here: this file is public.
   The PriceLabs key and the agency codes live on the server (Supabase function "prices"), never in this file. */
window.KLM_CONFIG = {
  /* Prices (see kasbah-la-moun/docs/CONTEXTE-SITE-WEB.md, section 5). Until the function is deployed the site
     shows "Rates on the booking page" instead of a price, and the agency area says the rates are not online yet. */
  pricesApi: "https://xysskjvpotmpekmtgzhp.supabase.co/functions/v1/prices",

  /* Agency area: holds the suite and writes the option letter (Supabase function "agency"). */
  agencyApi: "https://xysskjvpotmpekmtgzhp.supabase.co/functions/v1/agency",

  /* Octorate booking engine. Paste the engine link Octorate gives the riad, with these markers where the dates and
     guests go: {checkin} {checkout} (YYYY-MM-DD) {adults} {children} {lang}. Example of the usual shape:
     "https://book.octorate.com/octobook/site/reservation/result.xhtml?codice=XXXXX&checkin={checkin}&checkout={checkout}&pax={adults}&lang={lang}"
     Left empty, "Book this suite" opens WhatsApp with the suite and the dates written out for the reception. */
  octorateUrl: "https://book.octorate.com/octobook/site/reservation/result.xhtml?siteKey=octosite696960&lang={lang}&checkin={checkin}&checkout={checkout}&pax={adults}",

  /* Octorate room of each suite: "Book this suite" opens the engine on that suite alone (&room=). */
  octorateRooms: { paix: 953721, harmonie: 953717, gratitude: 953718, lumiere: 953706, abondance: 953719, clemence: 953720, amour: 953722, joie: 953708 },

  /* Contacts from the riad. */
  whatsapp: "212669159387",
  email: "contact@kasbahlamoun.com",
  instagram: "https://www.instagram.com/kasbahlamoun/",

  /* The guest guide of the PMS: online check-in (passports) and in-stay orders. */
  guideUrl: "https://kasbah-la-moun-l.netlify.app/",
  checkinUrl: "https://kasbah-la-moun-l.netlify.app/checkin/",
  ordersUrl: "https://kasbah-la-moun-l.netlify.app/reserver/",

  /* How many days ahead the public "from" price looks. */
  fromWindowDays: 60
};
