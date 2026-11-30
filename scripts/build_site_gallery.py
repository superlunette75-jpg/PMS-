# NOTE: photos are now WebP, built from the originals by scripts/build_site_images.mjs; this script only writes gallery.js.
# Builds the suite galleries for the website: wide-angle shots (retouched, Downloads/archive) first,
# then the riad's own selection (KLM sub-folders). Output: site/img/g/<suite>/NN-{l,t}.jpg, the main
# wide photo site/img/<sN>-w{,-m,-s}.jpg, and site/assets/klm/gallery.js.
import glob, json, os, subprocess, sys
SITE = "/Users/zheo/Desktop/Casteliyo claude/kasbah-la-moun/site"
ARCH = "/Users/zheo/Downloads/archive"
TR = "/Users/zheo/Downloads/transfer-01a17408/00_Par pièce"
WIDE = {  # suite: [hf ids], the first is the main photo
  "paix": [],
  "harmonie": ["1122_170417", "1122_170444", "1122_170053", "1122_170140", "1122_170005", "1122_170224", "1122_170249", "1122_170315"],
  "gratitude": ["1120_134920", "1120_134928", "1121_195247", "1122_170629", "1122_171047", "1120_134937"],
  "lumiere": ["1124_155615", "1122_165343", "1121_195118", "1122_000116", "1122_000147", "1124_155547", "1122_165756"],
  "abondance": ["1124_183634", "1124_143050", "1124_145126"],
  "clemence": ["1122_165814", "1122_165853", "1122_165940", "1124_150848"],
  "amour": ["1122_171453", "1122_171818", "1121_185813", "1122_000044", "1122_171425", "1122_171647"],
  "joie": ["1018_201055", "1116_220009", "1018_202330", "1018_202613", "1116_220526", "1116_220127", "1116_220307", "1116_220842", "1119_210107"],
}
KLM = {"paix": "01_SUITE DELUXE", "harmonie": "02_SUITE PRESTIGE 2", "gratitude": "03_SUITE PRESTIGE", "lumiere": "04_SUITE PRESTIGE",
       "abondance": "05_SUITE PRESTIGE", "clemence": "06_SUITE PRESTIGE", "amour": "07_SUITE ROYALE", "joie": "08_SUITE PRESTIGE"}
NUM = {"paix": 1, "harmonie": 2, "gratitude": 3, "lumiere": 4, "abondance": 5, "clemence": 6, "amour": 7, "joie": 8}

def sips(src, out, size, q):
    subprocess.run(["sips", "-s", "format", "jpeg", "-s", "formatOptions", str(q), "-Z", str(size), src, "--out", out], check=True, capture_output=True)
def dims(p):
    o = subprocess.run(["sips", "-g", "pixelWidth", "-g", "pixelHeight", p], capture_output=True, text=True).stdout
    w = int(o.split("pixelWidth: ")[1].split()[0]); h = int(o.split("pixelHeight: ")[1].split()[0]); return w, h
def hf(i):
    c = [f for f in glob.glob(f"{ARCH}/hf_2026{i}_*.png") if "(" not in f] or glob.glob(f"{ARCH}/hf_2026{i}_*.png")
    if not c: sys.exit("missing " + i)
    return c[0]

out = {}
for s, ids in WIDE.items():
    d = f"{SITE}/img/g/{s}"; os.makedirs(d, exist_ok=True)
    srcs = [("wide", hf(i)) for i in ids]
    srcs += [("klm", f) for f in sorted(glob.glob(f"{TR}/{KLM[s]}/*/*.jpg"))]
    items = []
    for n, (kind, src) in enumerate(srcs, 1):
        l, t = f"{d}/{n:02d}-l.webp", f"{d}/{n:02d}-t.webp"
        # the photos themselves are built as WebP by scripts/build_site_images.mjs (list: scripts/site_images.json)
        if not os.path.exists(t): sys.exit(f"missing {t}: add g/{os.path.basename(d)}/{n:02d}-l -> {src} to scripts/site_images.json, then run build_site_images.mjs")
        w, h = dims(t); items.append({"l": f"img/g/{s}/{n:02d}-l.webp", "t": f"img/g/{s}/{n:02d}-t.webp", "w": w, "h": h, "wide": kind == "wide"})
    out[s] = items
    if ids:  # the main wide photo, used on the ticket and the tile
        src = hf(ids[0]); b = f"{SITE}/img/s{NUM[s]}-w"
        pass  # main wide photo: built by scripts/build_site_images.mjs
    print(s, len(items))
with open(f"{SITE}/assets/klm/gallery.js", "w") as f:
    f.write("/* Suite galleries, built by a script from the riad's photographs: wide shots first. Do not edit by hand. */\n")
    f.write("window.KLM_GALLERY = " + json.dumps(out, separators=(",", ":")) + ";\n")
