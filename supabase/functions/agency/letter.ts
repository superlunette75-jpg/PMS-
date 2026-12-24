// Lettre d'option envoyée à l'agence : texte de Nicolas Dandres, chiffres calculés. Aucune dépendance (testable seule).
export const SUITES: Record<string, { name: string; cls: string }> = {
  paix: { name: "Paix", cls: "Deluxe" }, harmonie: { name: "Harmonie", cls: "Prestige" }, gratitude: { name: "Gratitude", cls: "Prestige" },
  lumiere: { name: "Lumière", cls: "Prestige" }, abondance: { name: "Abondance", cls: "Prestige" }, clemence: { name: "Clémence", cls: "Prestige" },
  amour: { name: "Amour", cls: "Royale" }, joie: { name: "Joie", cls: "Prestige" },
};
export type Stay = { suite: string; checkin: string; checkout: string; adults: number; nightly: number[]; currency: string };
export type Terms = { taxPerPersonNight: number; depositPct: number };

export function nightsBetween(a: string, b: string) { return Math.round((Date.parse(b) - Date.parse(a)) / 864e5); }

export function amounts(s: Stay, t: Terms) {
  const nights = nightsBetween(s.checkin, s.checkout);
  const total = s.nightly.reduce((x, y) => x + y, 0);
  const tax = t.taxPerPersonNight * s.adults * nights;
  return { nights, total, perNight: Math.round(total / nights), varies: new Set(s.nightly).size > 1, tax, grand: total + tax, deposit: Math.round(total * t.depositPct / 100) };
}

/* L'option finit après N heures, et au plus tard la veille de l'arrivée à midi (UTC). null : trop tard pour une option. */
export function expiry(now: Date, checkin: string, hours: number): Date | null {
  const end = Math.min(now.getTime() + hours * 36e5, Date.parse(checkin + "T12:00:00Z") - 864e5);
  return end - now.getTime() < 2 * 36e5 ? null : new Date(end);
}

const num = (n: number) => Math.round(n).toLocaleString("en-GB");
function day(d: Date, tz: string) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: tz, weekday: "long", day: "numeric", month: "long", year: "numeric" }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.weekday}, ${p.day} ${p.month} ${p.year}`;
}
const plural = (n: number, w: string) => `${n} ${w}${n > 1 ? "s" : ""}`;

export function letter(o: { contact: string; agency: string; guests: string; stay: Stay; terms: Terms; expires: Date; tz: string }) {
  const s = o.stay, a = amounts(s, o.terms), cur = s.currency, su = SUITES[s.suite];
  const time = new Intl.DateTimeFormat("en-GB", { timeZone: o.tz, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(o.expires);
  return `Dear ${o.contact},

Thank you for choosing Kasbah La Moun for your clients’ stay in Marrakech.

We are pleased to place the following reservation on hold for your agency.

RESERVATION DETAILS

• Travel agency: ${o.agency}
• Guest name(s): ${o.guests}
• Accommodation: ${su.cls} Suite ${su.name}
• Check-in: ${day(new Date(s.checkin + "T12:00:00Z"), "UTC")}
• Check-out: ${day(new Date(s.checkout + "T12:00:00Z"), "UTC")}
• Length of stay: ${plural(a.nights, "night")}
• Number of guests: ${plural(s.adults, "adult")}
• Meal plan: Bed & Breakfast

AGENCY RATES

• Net agency rate per night: ${num(a.perNight)} ${cur}${a.varies ? " (average over the stay)" : ""}
• Total accommodation: ${num(a.total)} ${cur}
• City tax: ${num(a.tax)} ${cur} (${o.terms.taxPerPersonNight} ${cur} per person, per night)
• Total including city tax: ${num(a.grand)} ${cur}

BOOKING CONDITIONS

• Option expiry date: ${day(o.expires, o.tz)} at ${time} (Marrakech local time)
• Deposit required to confirm the reservation: ${o.terms.depositPct}% of the total accommodation amount, equivalent to ${num(a.deposit)} ${cur}.

The suite will be held exclusively for your agency until the option expiry date indicated above. Should the deposit not be received by this deadline, the suite will automatically be released for sale.

We remain at your disposal for any further assistance or special arrangements for your guests.

We look forward to welcoming them to Kasbah La Moun.

Warm regards,

Nicolas Dandres
Kasbah La Moun
The Art of Hospitality – Marrakech`;
}
