#!/usr/bin/env python3
"""Builds the inner pages of the website in four languages, after build_site_i18n.py:
   /suites/, /suites/<id>/ (8), /restaurant/, /spa/, /experiences/, /contact/  and the same under /fr/, /es/, /pt/.
The words are in site_pages.py; the nav and footer come from the home page of the same language, so they are
always the same as on the home page. Also adds the "Discover the riad" links to the four home pages' footers.
Run:  python3 scripts/build_site_i18n.py && python3 scripts/build_site_pages.py"""
import json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import site_seo as S
import site_pages as P

SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site")
LANGS = P.LANGS
ROOMS = {"paix": 953721, "harmonie": 953717, "gratitude": 953718, "lumiere": 953706, "abondance": 953719, "clemence": 953720, "amour": 953722, "joie": 953708}
ENGINE = "https://book.octorate.com/octobook/site/reservation/result.xhtml?siteKey=octosite696960&lang={lang}&pax=2"
WA = "https://wa.me/212669159387"

def esc(s): return S.esc(s)
def home(lang): return "/" if lang == "en" else f"/{lang}/"
def url(lang, path=""): return home(lang) + path
def gallery():
    s = open(os.path.join(SITE, "assets/klm/gallery.js"), encoding="utf-8").read()
    return json.loads(s[s.index("{"): s.rindex("}") + 1])
GAL = gallery()

def img(name, alt, sizes, cls="", lazy=True, eager_hi=False):
    w, h = S.webp_size(name + ".webp")
    srcset = []
    for suf, ww in (("-s", 600), ("-m", 1200), ("", w)):
        f = name + suf + ".webp"
        if os.path.exists(os.path.join(SITE, "img", f)):
            srcset.append(f"/img/{f} {S.webp_size(f)[0]}w")
    extra = ' loading="lazy"' if lazy else (' fetchpriority="high"' if eager_hi else "")
    return (f'<img{(" class=" + chr(34) + cls + chr(34)) if cls else ""} src="/img/{name}.webp" srcset="{", ".join(srcset)}" sizes="{sizes}" '
            f'width="{w}" height="{h}" alt="{esc(alt)}" decoding="async"{extra}>')

# ---------- the shell: head, nav, footer from the home page ----------
def chrome(lang):
    f = os.path.join(SITE, "index.html" if lang == "en" else f"{lang}/index.html")
    h = open(f, encoding="utf-8").read()
    html_tag = re.search(r"<html[^>]*>", h).group(0)
    nav = re.search(r'<header class="nav">.*?</header>', h, re.S).group(0)
    foot = re.search(r'<footer class="footer.*?</footer>', h, re.S).group(0)
    bar = re.search(r'<nav class="actionbar".*?</nav>', h, re.S).group(0)
    def fix(x):
        x = re.sub(r'((?:src|href|srcset)=")(?:\.\./)*(img|assets)/', r"\1/\2/", x)
        x = re.sub(r"(, )(?:\.\./)*img/", r"\1/img/", x)
        x = re.sub(r'href="#suites" data-suite="(\w+)"', lambda m: f'href="{url(lang, "suites/" + m.group(1) + "/")}"', x)
        x = x.replace('href="#top"', f'href="{home(lang)}"')
        x = re.sub(r'href="#(\w[\w-]*)"', lambda m: f'href="{home(lang)}#{m.group(1)}"', x)
        x = x.replace('href="agences/"', f'href="{url(lang, "agences/")}"')
        return x
    return html_tag, fix(nav), fix(foot), fix(bar)

def switcher(lang, path):
    label = {"en": "Language", "fr": "Langue", "es": "Idioma", "pt": "Idioma"}[lang]
    a = "".join(f'<a href="{url(l, path)}" hreflang="{l}" lang="{l}"{" aria-current=" + chr(34) + "true" + chr(34) if l == lang else ""}>{l.upper()}</a>' for l in LANGS)
    return f'<span class="lang-switch" aria-label="{label}">{a}</span>'

def pages_nav(lang):
    links = "".join(f'<a class="link" href="{url(lang, p + "/")}">{esc(P.NAV_NAMES[k][lang])}</a>' for k, p in P.NAV_PAGES)
    return (f'<!-- pages:start --><nav class="footer__pages" aria-label="{esc(P.UI["discover"][lang])}">'
            f'<h3>{esc(P.UI["discover"][lang])}</h3><p class="footer__contact">{links}</p></nav><!-- pages:end -->')

def head(lang, path, title, desc, graph, image="patio-salon.webp"):
    alts = "\n".join(f'<link rel="alternate" hreflang="{l}" href="{S.page_url(l, path)}">' for l in LANGS)
    ld = json.dumps(graph, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    return f'''<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(title)}</title>
<meta name="description" content="{esc(desc)}">
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1">
<link rel="canonical" href="{S.page_url(lang, path)}">
{alts}
<link rel="alternate" hreflang="x-default" href="{S.page_url("en", path)}">
<link rel="icon" href="/img/logo-mark.png" type="image/png">
<meta name="theme-color" content="#f5f1e9">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Kasbah La Moun">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(desc)}">
<meta property="og:url" content="{S.page_url(lang, path)}">
<meta property="og:locale" content="{S.LOCALE[lang]}">
<meta property="og:image" content="{S.img_url(image)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="site-kind" content="other">
<meta name="page-type" content="place">
<meta name="page-kind" content="place">
<meta name="klm-root" content="/">
<link rel="preconnect" href="https://xysskjvpotmpekmtgzhp.supabase.co" crossorigin>
<link rel="preload" href="/assets/fonts/Jost-400-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/EBGaramond-400-latin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css">
<script type="application/ld+json">{ld}</script>
</head>'''

def crumbs(lang, items):
    """items: [(name, path or None)]"""
    li = [f'<a href="{home(lang)}">{esc(P.UI["home"][lang])}</a>'] + [(f'<a href="{url(lang, p)}">{esc(n)}</a>' if p else f'<span aria-current="page">{esc(n)}</span>') for n, p in items]
    return f'<nav class="crumbs" aria-label="{esc(P.UI["crumbs"][lang])}">' + '<span aria-hidden="true"> / </span>'.join(li) + "</nav>"

def crumb_ld(lang, items, cur):
    el = [{"@type": "ListItem", "position": 1, "name": P.UI["home"][lang], "item": S.page_url(lang)}]
    for i, (n, p) in enumerate(items, 2): el.append({"@type": "ListItem", "position": i, "name": n, "item": S.page_url(lang, p if p else cur)})
    return {"@type": "BreadcrumbList", "itemListElement": el}

def webpage(lang, path, title, desc, extra=None, kind="WebPage"):
    d = {"@type": kind, "@id": S.page_url(lang, path) + "#webpage", "url": S.page_url(lang, path), "name": title, "description": desc,
         "inLanguage": lang, "isPartOf": {"@id": S.SITE_URL + "/#website"}, "about": {"@id": S.SITE_URL + "/#riad"}, "dateModified": S.CONTENT_DATE}
    if extra: d.update(extra)
    return d

def write(lang, path, title, desc, graph_nodes, main, image="patio-salon.webp"):
    tag, nav, foot, bar = chrome(lang)
    nav = re.sub(r'<span class="lang-switch".*?</span>', switcher(lang, path), nav, flags=re.S)
    foot = re.sub(r'<span class="lang-switch".*?</span>', switcher(lang, path), foot, flags=re.S)
    graph = {"@context": "https://schema.org", "@graph": graph_nodes}
    scripts = "\n".join(f'<script src="/assets/klm/{n}.js" defer></script>' for n in ("i18n", "config", "klm", "currency", "pages")) + \
        "\n" + "\n".join(f'<script type="module" src="/assets/{n}"></script>' for n in ("system.js", "motion/motion.js", "layout/layout.js"))
    html = f'''<!doctype html>
{tag}
{head(lang, path, title, desc, graph, image)}
<body class="page-inner">
{nav}
<main id="main">
{main}
</main>
{foot}
{bar}
{scripts}
</body>
</html>
'''
    out = os.path.join(SITE, "" if lang == "en" else lang, path, "index.html")
    os.makedirs(os.path.dirname(out), exist_ok=True)
    open(out, "w", encoding="utf-8").write(html)
    return out

def review_block(lang):
    R = P.REVIEW
    return f'''<section class="section page-sec" aria-labelledby="rev-h"><div class="wrap"><figure class="review">
<h2 id="rev-h" class="t-label">{esc(R["h"][lang])}</h2>
<blockquote><p>« {esc(R["quote"][lang])} »</p></blockquote>
<figcaption>{esc(R["who"][lang])} · <a class="link" href="{S.TRIPADVISOR_URL}" target="_blank" rel="noopener">{esc(R["more"][lang])}</a></figcaption>
</figure></div></section>'''

def suite_card(lang, s, h="h3"):
    sid, name = s[0], s[1]
    t = P.SUITE_TEXT[sid][lang]
    return (f'<li class="suite-card"><a href="{url(lang, "suites/" + sid + "/")}">'
            f'{img(s[12], S.esc(t[0]), "(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw")}'
            f'<{h}>Suite {esc(name)}</{h}><p class="t-small">{esc(P.UI["suite_label"][lang].format(cls=s[3], m2=s[4]))} · {esc(t[1])}</p></a></li>')

# ---------- suite pages ----------
def suite_page(lang, s):
    sid, name, ar, cls, m2, floor, view, bath, beds, twin, terrace, guests, photo = s
    h1, line, intro = P.SUITE_TEXT[sid][lang]
    path = f"suites/{sid}/"
    title, desc = P.suite_meta(sid, lang)
    U = P.UI
    terr = {None: U["no"][lang], "jacuzzi": U["yes_jacuzzi"][lang], "pool": U["yes_pool"][lang]}[terrace]
    facts = [(U["f_size"][lang], f"{m2} m²"), (U["f_class"][lang], cls), (U["f_floor"][lang], P.FLOOR[floor][lang]), (U["f_view"][lang], P.VIEW[view][lang]),
             (U["f_beds"][lang], P.BEDS[beds][lang] + (U["twins"][lang] if twin else "")), (U["f_bath"][lang], P.BATH[bath][lang]),
             (U["f_guests"][lang], U["guests_v"][lang].format(n=guests)), (U["f_terrace"][lang], terr)]
    dl = "".join(f"<div><dt>{esc(k)}</dt><dd>{esc(v)}</dd></div>" for k, v in facts)
    inc = "".join(f"<li>{esc(x)}</li>" for x in P.INCLUDED[lang])
    book = ENGINE.format(lang=lang) + f"&room={ROOMS[sid]}"
    wa = WA + "?text=" + __import__("urllib.parse").parse.quote(U["wa_suite"][lang].format(name=name))
    photos = "".join(f'<li><a href="/{g["l"]}" target="_blank" rel="noopener" aria-label="{esc(U["open_photo"][lang])} {i}"><img src="/{g["t"]}" width="{S.webp_size(g["t"][4:])[0]}" height="{S.webp_size(g["t"][4:])[1]}" alt="{esc(f"Suite {name}, " + str(i))}" loading="lazy" decoding="async"></a></li>'
                     for i, g in enumerate(GAL.get(sid, [])[:12], 1))
    others = "".join(suite_card(lang, o) for o in P.SUITES if o[0] != sid)
    items = [(U["suites"][lang], "suites/"), (f"Suite {name}", None)]
    main = f'''<section class="section page-hero" aria-labelledby="h1">
  <div class="wrap grid">
    <div class="page-hero__text stack-4">
      {crumbs(lang, items)}
      <p class="t-label">{esc(U["suite_label"][lang].format(cls=cls, m2=m2))}</p>
      <h1 id="h1">{esc(h1)}</h1>
      <p class="t-lead">{esc(intro)}</p>
      <p class="page-price" data-from-suite="{sid}">{esc(U["price_wait"][lang])}</p>
      <div class="page-cta"><a class="btn btn--primary" href="{book}" target="_blank" rel="noopener" aria-label="{esc(U["book"][lang])}: Suite {esc(name)}">{esc(U["book"][lang])}</a><a class="link" href="{wa}" target="_blank" rel="noopener">{esc(U["wa"][lang])}</a></div>
    </div>
    <figure class="page-hero__img">{img(photo, h1, "(min-width: 1024px) 55vw, 100vw", lazy=False, eager_hi=True)}</figure>
  </div>
</section>
<section class="section page-sec" aria-labelledby="facts-h">
  <div class="wrap grid">
    <div class="page-col stack-4"><h2 id="facts-h">{esc(U["facts"][lang])}</h2><dl class="facts">{dl}</dl></div>
    <div class="page-col stack-4"><h2>{esc(U["included_h"][lang])}</h2><ul class="ticks">{inc}</ul></div>
  </div>
</section>
<section class="section page-sec" aria-labelledby="ph-h">
  <div class="wrap stack-4"><h2 id="ph-h">{esc(U["photos"][lang].format(name=name))}</h2><ul class="photo-grid">{photos}</ul></div>
</section>
<section class="section page-sec ground-surface" aria-labelledby="ot-h">
  <div class="wrap stack-4"><h2 id="ot-h">{esc(U["others"][lang])}</h2><ul class="suite-cards">{others}</ul>
  <p><a class="link" href="{url(lang, "suites/")}">{esc(U["all_suites"][lang])}</a></p></div>
</section>'''
    room = {"@type": "HotelRoom", "@id": S.SITE_URL + "/#suite-" + sid, "name": "Suite " + name, "description": intro, "url": S.page_url(lang, path),
            "floorSize": {"@type": "QuantitativeValue", "value": m2, "unitCode": "MTK"},
            "bed": {"@type": "BedDetails", "typeOfBed": P.BEDS[beds][lang], "numberOfBeds": 2 if " and " in beds else 1},
            "occupancy": {"@type": "QuantitativeValue", "minValue": 1, "maxValue": guests},
            "image": [S.img_url(photo + ".webp")] + [S.SITE_URL + "/" + g["l"] for g in GAL.get(sid, [])[:6]],
            "containedInPlace": {"@id": S.SITE_URL + "/#riad"}}
    nodes = [webpage(lang, path, title, desc, {"mainEntity": {"@id": room["@id"]}, "breadcrumb": crumb_ld(lang, items, path)}), room]
    return write(lang, path, title, desc, nodes, main, image=photo + ".webp")

# ---------- topic pages ----------
def topic_sections(lang, secs):
    out = []
    for h2, paras in secs:
        out.append(f'<div class="page-col stack-4"><h2>{esc(h2)}</h2>' + "".join(f"<p>{esc(p)}</p>" for p in paras) + "</div>")
    return "\n".join(out)

def figure(lang, names, alts):
    return "".join(f'<figure class="page-fig">{img(n, alts.get(n, ""), "(min-width: 1024px) 30vw, 90vw")}</figure>' for n in names)

ALT = {  # short descriptions of the photos used on the topic pages
  "dinner": {"en": "A table laid for dinner on the pool terrace", "fr": "Une table dressée pour le dîner sur la terrasse de la piscine", "es": "Una mesa puesta para la cena en la terraza de la piscina", "pt": "Uma mesa posta para o jantar no terraço da piscina"},
  "breakfast": {"en": "Breakfast served at the riad", "fr": "Le petit-déjeuner servi au riad", "es": "El desayuno servido en el riad", "pt": "O pequeno-almoço servido no riad"},
  "terrace": {"en": "The riad's terrace", "fr": "La terrasse du riad", "es": "La terraza del riad", "pt": "O terraço do riad"},
  "couple": {"en": "A couple at breakfast on the terrace", "fr": "Un couple au petit-déjeuner sur la terrasse", "es": "Una pareja desayunando en la terraza", "pt": "Um casal ao pequeno-almoço no terraço"},
  "spa-hammam": {"en": "The hammam's warm stone room lit by small candles", "fr": "La salle de pierre chaude du hammam, éclairée de petites bougies", "es": "La sala de piedra caliente del hammam, con pequeñas velas", "pt": "A sala de pedra quente do hammam, iluminada por pequenas velas"},
  "spa-room": {"en": "The duo treatment room of the spa", "fr": "La cabine de soins en duo du spa", "es": "La cabina de tratamientos en pareja del spa", "pt": "A cabine de tratamentos a dois do spa"},
  "spa": {"en": "The riad's spa", "fr": "Le spa du riad", "es": "El spa del riad", "pt": "O spa do riad"},
  "riad-night": {"en": "Kasbah La Moun at night, lit by lanterns", "fr": "Kasbah La Moun la nuit, éclairé de lanternes", "es": "Kasbah La Moun de noche, con faroles", "pt": "Kasbah La Moun à noite, iluminado por lanternas"},
  "pool": {"en": "The heated pool of the riad", "fr": "La piscine chauffée du riad", "es": "La piscina climatizada del riad", "pt": "A piscina aquecida do riad"},
  "patio-night": {"en": "The patio at night", "fr": "Le patio la nuit", "es": "El patio de noche", "pt": "O pátio à noite"},
  "entrance": {"en": "A curtained arch opening onto the palm patio", "fr": "Une arche aux rideaux ouverts sur le patio du palmier", "es": "Un arco con cortinas abierto al patio de la palmera", "pt": "Um arco com cortinas aberto para o pátio da palmeira"},
}

def topic_page(lang, key):
    title, desc = P.META[key][lang]
    data = P.PAGES[key][lang]
    h1, lead = data[0], data[1]
    path = key + "/"
    items = [(P.NAV_NAMES[key][lang], None)]
    U = P.UI
    alts = {k: v[lang] for k, v in ALT.items()}
    extra_nodes, body = [], ""
    hero_img = {"suites": "s7-w", "restaurant": "dinner", "spa": "spa-hammam", "experiences": "riad-night", "contact": "entrance"}[key]
    if key == "suites":
        cards = "".join(suite_card(lang, s, "h2") for s in P.SUITES)
        inc = "".join(f"<li>{esc(x)}</li>" for x in P.INCLUDED[lang])
        body = f'''<section class="section page-sec"><div class="wrap stack-4"><ul class="suite-cards suite-cards--all">{cards}</ul></div></section>
<section class="section page-sec ground-surface"><div class="wrap grid"><div class="page-col stack-4"><h2>{esc(U["included_h"][lang])}</h2><ul class="ticks">{inc}</ul></div></div></section>
{review_block(lang)}'''
        extra_nodes.append({"@type": "ItemList", "@id": S.page_url(lang, path) + "#suites", "itemListElement": [
            {"@type": "ListItem", "position": i, "url": S.page_url(lang, f"suites/{s[0]}/"), "name": "Suite " + s[1]} for i, s in enumerate(P.SUITES, 1)]})
    elif key == "contact":
        C = P.CONTACT
        body = f'''<section class="section page-sec"><div class="wrap grid contact-cols">
<div class="page-col stack-4"><h2>{esc(C["address_h"][lang])}</h2><address>Kasbah La Moun<br>198 Tarik Dar Al Makhzen<br>Al Mechouar, Kasbah<br>Marrakech, {esc({"en": "Morocco", "fr": "Maroc", "es": "Marruecos", "pt": "Marrocos"}[lang])}</address>
<p>{esc(C["access"][lang])}</p><p><a class="link" href="{esc(S.MAPS_URL)}" target="_blank" rel="noopener">{esc(C["maps"][lang])}</a></p>
<h2>{esc(C["airport_h"][lang])}</h2><p>{esc(C["airport"][lang])}</p></div>
<div class="page-col stack-4"><h2>{esc(C["phones_h"][lang])}</h2>
<p>{esc(C["nicolas"][lang])}: <a class="link" href="https://wa.me/212669159387">{P.PHONE_NICOLAS}</a><br>{esc(C["mouna"][lang])}: <a class="link" href="https://wa.me/212661357335">{P.PHONE_MOUNA}</a><br>{esc(C["desk"][lang])}: <a class="link" href="tel:+212524390239">{P.PHONE_DESK}</a></p>
<h2>{esc(C["online_h"][lang])}</h2><p><a class="link" href="mailto:contact@kasbahlamoun.com">contact@kasbahlamoun.com</a><br><a class="link" href="https://www.instagram.com/kasbahlamoun/" target="_blank" rel="noopener">Instagram @kasbahlamoun</a><br><a class="link" href="{S.TRIPADVISOR_URL}" target="_blank" rel="noopener">TripAdvisor</a></p>
<p>{esc(C["langs"][lang])}</p></div>
</div></section>'''
    else:
        secs, photos = data[2], data[3]
        body = f'''<section class="section page-sec"><div class="wrap grid">{topic_sections(lang, secs)}</div></section>
<section class="section page-sec"><div class="wrap"><div class="page-figs">{figure(lang, photos[1:], alts)}</div></div></section>'''
        if key == "experiences": body += "\n" + review_block(lang)
        if key == "restaurant":
            extra_nodes.append({"@type": "Restaurant", "@id": S.SITE_URL + "/#restaurant", "name": "Kasbah La Moun", "servesCuisine": "Moroccan",
                                "containedInPlace": {"@id": S.SITE_URL + "/#riad"}, "acceptsReservations": True, "url": S.page_url(lang, path),
                                "address": {"@type": "PostalAddress", "streetAddress": "198 Tarik Dar Al Makhzen, Al Mechouar, Kasbah", "addressLocality": "Marrakech", "addressCountry": "MA"}})
    cta = f'<div class="page-cta"><a class="btn btn--primary" href="{home(lang)}#suites">{esc(U["book_any"][lang])}</a><a class="link" href="{WA}?text={__import__("urllib.parse").parse.quote(U["wa_hello"][lang])}" target="_blank" rel="noopener">{esc(U["wa"][lang])}</a></div>'
    main = f'''<section class="section page-hero" aria-labelledby="h1">
  <div class="wrap grid">
    <div class="page-hero__text stack-4">
      {crumbs(lang, items)}
      <h1 id="h1">{esc(h1)}</h1>
      <p class="t-lead">{esc(lead)}</p>
      {cta}
    </div>
    <figure class="page-hero__img">{img(hero_img, alts.get(hero_img, h1), "(min-width: 1024px) 55vw, 100vw", lazy=False, eager_hi=True)}</figure>
  </div>
</section>
{body}'''
    kind = "ContactPage" if key == "contact" else ("CollectionPage" if key == "suites" else "WebPage")
    nodes = [webpage(lang, path, title, desc, {"breadcrumb": crumb_ld(lang, items, path)}, kind)] + extra_nodes
    return write(lang, path, title, desc, nodes, main, image=hero_img + ".webp")

# ---------- home pages: the "Discover the riad" links in the footer ----------
def add_home_links():
    for lang in LANGS:
        f = os.path.join(SITE, "index.html" if lang == "en" else f"{lang}/index.html")
        h = open(f, encoding="utf-8").read()
        h = re.sub(r"<!-- pages:start -->.*?<!-- pages:end -->", "", h, flags=re.S)
        anchor = '<div class="footer__legal">'
        assert anchor in h
        h = h.replace(anchor, pages_nav(lang) + "\n      " + anchor, 1)
        open(f, "w", encoding="utf-8").write(h)

if __name__ == "__main__":
    add_home_links()
    n = 0
    for lang in LANGS:
        for s in P.SUITES: suite_page(lang, s); n += 1
        for key in ("suites", "restaurant", "spa", "experiences", "contact"): topic_page(lang, key); n += 1
    print("wrote", n, "inner pages")
