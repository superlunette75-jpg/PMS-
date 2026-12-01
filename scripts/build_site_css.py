#!/usr/bin/env python3
"""One stylesheet for the website, and the two fonts hosted on the site itself.
   site/assets/site.css = the fonts (@font-face) + system.css + ui/cards.css + motion/motion.css
                          + layout/layout.css + the riad's colours + klm/klm.css, comments and blank lines removed.
   The fonts (EB Garamond and Jost, SIL Open Font License, from Google Fonts) are downloaded once into
   site/assets/fonts/ (latin and latin-ext only, the alphabets of English, French, Spanish and Portuguese).
   Run after changing any of those CSS files:  python3 scripts/build_site_css.py
   Edit the source files, never site.css."""
import os, re, urllib.request

SITE = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site")
A = os.path.join(SITE, "assets")
FONTS_CSS = "https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400..600&family=Jost:wght@400..600&display=swap"
UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130 Safari/537.36"
SOURCES = ["system.css", "ui/cards.css", "motion/motion.css", "layout/layout.css", "PALETTE", "klm/klm.css", "klm/pages.css"]
PALETTE = """:root {
  --p-bg: #f5f1e9; --p-surface: #ebe4d6; --p-ink: #1d2928; --p-muted: #5b6360;
  --p-accent: #0d4741; --p-accent-ink: #f5f1e9; --p-action: #0d4741; --p-action-ink: #f5f1e9;
  --p-inv-bg: #1d2928; --p-inv-surface: #2a3533; --p-inv-ink: #f5f1e9; --p-inv-muted: #9b9f99;
  --p-inv-accent: #f5f1e9; --p-inv-accent-ink: #1d2928; --p-inv-action: #f5f1e9; --p-inv-action-ink: #1d2928;
  --font-display: "EB Garamond", Georgia, serif;
  --font-text: "Jost", system-ui, sans-serif;
  --display-weight: 400;
  --display-tracking: -0.012em;
}"""

def fonts():
    """@font-face rules pointing at /assets/fonts/, downloading the files the first time"""
    d = os.path.join(A, "fonts"); os.makedirs(d, exist_ok=True)
    cache = os.path.join(d, "fonts.css")
    if os.path.exists(cache): return open(cache, encoding="utf-8").read()
    css = urllib.request.urlopen(urllib.request.Request(FONTS_CSS, headers={"User-Agent": UA})).read().decode()
    out = []
    for subset, block in re.findall(r"/\* ([\w-]+) \*/\s*(@font-face \{.*?\})", css, re.S):
        if subset not in ("latin", "latin-ext"): continue
        fam = re.search(r"font-family: '([^']+)'", block).group(1).replace(" ", "")
        wt = re.search(r"font-weight: (\d+)", block).group(1)
        url = re.search(r"url\((https://[^)]+\.woff2)\)", block).group(1)
        name = f"{fam}-{wt}-{subset}.woff2"
        path = os.path.join(d, name)
        if not os.path.exists(path):
            with open(path, "wb") as f: f.write(urllib.request.urlopen(url).read())
        out.append(block.replace(url, "/assets/fonts/" + name))
    text = "\n".join(out) + "\n"
    open(cache, "w", encoding="utf-8").write(text)
    return text

def squeeze(css):
    css = re.sub(r"/\*.*?\*/", "", css, flags=re.S)
    return "\n".join(l.strip() for l in css.splitlines() if l.strip())

parts = [fonts()]
for s in SOURCES:
    parts.append(PALETTE if s == "PALETTE" else open(os.path.join(A, s), encoding="utf-8").read())
out = "/* Kasbah La Moun: built by scripts/build_site_css.py from the files listed there. Do not edit. */\n" + squeeze("\n".join(parts)) + "\n"
open(os.path.join(A, "site.css"), "w", encoding="utf-8").write(out)
print("wrote assets/site.css", len(out) // 1024, "KB;", len(os.listdir(os.path.join(A, "fonts"))) - 1, "font files")
