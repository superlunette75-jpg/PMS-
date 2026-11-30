# NOTE: photos are now WebP, built from the originals by scripts/build_site_images.mjs; this script only writes gallery.js.
# Galleries of the riad's shared spaces + the hosts photo. Adds to site/assets/klm/gallery.js (keeps the suites).
import glob, json, os, subprocess, sys
SITE = "/Users/zheo/Desktop/Casteliyo claude/kasbah-la-moun/site"
ARCH = "/Users/zheo/Downloads/archive"
TR = "/Users/zheo/Downloads/transfer-01a17408/00_Par pièce"
HOSTS = "/private/tmp/claude-501/-Users-zheo-Desktop-Casteliyo-claude/0ffdda30-c5ac-4608-837f-771034a3cac0/images/2.webp"
SPACES = {
  "patio": {"wide": ["1124_144016", "1124_143529", "1122_165456", "1122_165315", "1124_145210"], "dirs": ["GRAND PATIO/01_KLM_Grand Patio", "PATIO VERRIERE/06_KLM_Patio verriere"]},
  "pool": {"wide": ["1122_165240", "1124_184508", "1124_185405", "1124_144806", "1124_144843"], "dirs": ["PISCINE/05_KLM_Piscine", "TERRASSE PISCINE/03_KLM_Terrasse piscine"]},
  "spa": {"wide": ["1124_153955", "1124_144029"], "dirs": ["SPA/02_KLM_SPA"]},
  "salon": {"wide": ["1124_143852", "1124_144628", "1124_144705", "1124_183153", "1124_143119"], "dirs": ["SALON/04_KLM_Salon"]},
  "night": {"wide": ["1124_154105"], "dirs": ["PHOTOS NUIT"]},
}
def sips(src, out, size, q):
    subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", str(q), "-Z", str(size), src, "--out", out], check=True, capture_output=True)
def dims(p):
    o = subprocess.run(["sips", "-g", "pixelWidth", "-g", "pixelHeight", p], capture_output=True, text=True).stdout
    return int(o.split("pixelWidth: ")[1].split()[0]), int(o.split("pixelHeight: ")[1].split()[0])
def hf(i):
    c = [f for f in glob.glob(f"{ARCH}/hf_2026{i}_*.png") if "(" not in f] or glob.glob(f"{ARCH}/hf_2026{i}_*.png")
    return c[0] if c else None

src_js = open(f"{SITE}/assets/klm/gallery.js").read()
data = json.loads(src_js.split("window.KLM_GALLERY = ", 1)[1].rsplit(";", 1)[0])
for k, sp in SPACES.items():
    d = f"{SITE}/img/g/{k}"; os.makedirs(d, exist_ok=True)
    srcs = [hf(i) for i in sp["wide"] if hf(i)]
    for dd in sp["dirs"]:
        files = sorted(glob.glob(f"{TR}/{dd}/*.jpg"))
        if k == "night": files = files[:14]
        srcs += files
    items = []
    for n, src in enumerate(srcs, 1):
        l, t = f"{d}/{n:02d}-l.webp", f"{d}/{n:02d}-t.webp"
        # the photos themselves are built as WebP by scripts/build_site_images.mjs (list: scripts/site_images.json)
        if not os.path.exists(t): sys.exit(f"missing {t}: add g/{os.path.basename(d)}/{n:02d}-l -> {src} to scripts/site_images.json, then run build_site_images.mjs")
        w, h = dims(t); items.append({"l": f"img/g/{k}/{n:02d}-l.webp", "t": f"img/g/{k}/{n:02d}-t.webp", "w": w, "h": h, "wide": n <= len(sp["wide"])})
    data[k] = items
    print(k, len(items))
# the hosts in the palm patio, and full-width riad photographs for the glass sections
# (the hosts photo and the full-width riad photos are built by scripts/build_site_images.mjs)
with open(f"{SITE}/assets/klm/gallery.js", "w") as f:
    f.write("/* Galleries of the suites and of the riad's shared spaces, built by scripts/build_site_gallery.py and riad.py. Do not edit by hand. */\n")
    f.write("window.KLM_GALLERY = " + json.dumps(data, separators=(",", ":")) + ";\n")
print("ok")
