// Builds every photograph of the website as WebP from the riad's ORIGINAL files (not from earlier copies),
// so they stay sharp and light. Map of site image -> original: scripts/site_images.json.
// Needs the sharp library once:  npm i --prefix ~/.cache/klm-img sharp
// Run:  NODE_PATH=~/.cache/klm-img/node_modules node scripts/build_site_images.mjs [--force]
import { createRequire } from "module"; import { fileURLToPath } from "url"; import fs from "fs"; import path from "path";
const require = createRequire(import.meta.url); const sharp = require("sharp");
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const IMG = path.join(ROOT, "site/img"), force = process.argv.includes("--force");
const MAP = JSON.parse(fs.readFileSync(path.join(ROOT, "scripts/site_images.json"), "utf8"));
const BIG = new Set(["patio-wide", "riad-patio-wide", "riad-night", "riad-pool-wide", "hosts", "salon-arch", "door", "verriere"]); // full-width photos
const src = s => (s.startsWith("/") ? s : path.join(ROOT, s));
async function webp(from, to, size, q, crop) {
  if (!force && fs.existsSync(to)) return;
  let p = sharp(src(from), { failOn: "none" }).rotate();
  if (crop) p = p.extract(crop);
  p = p.resize(size, size, { fit: "inside", withoutEnlargement: true, kernel: "lanczos3" });
  if (size <= 1200) p = p.sharpen({ sigma: 0.4 });   // small copies lose crispness in the downscale
  await p.webp({ quality: q, smartSubsample: true, effort: 6 }).toFile(to);
}
let n = 0;
for (const [name, from] of Object.entries(MAP)) {
  const base = path.join(IMG, name);
  if (name.startsWith("g/")) {               // gallery: -l opened full screen, -t the thumbnail strip
    const b = base.replace(/-l$/, "");
    await webp(from, b + "-l.webp", 1800, 74); await webp(from, b + "-t.webp", 600, 76);
  } else {
    // full-width photos: 2400 (large retina screens), -m 1600, -s 1000; the others 1800, 1200, 800
    // the hosts' portrait keeps more quality (faces), and its original is only 2000 px wide
    if (name === "hosts") { await webp(from, base + ".webp", 2000, 82); await webp(from, base + "-m.webp", 1600, 80); await webp(from, base + "-s.webp", 1000, 80); }
    else if (BIG.has(name)) { await webp(from, base + ".webp", 2400, 70); await webp(from, base + "-m.webp", 1600, 72); await webp(from, base + "-s.webp", 1000, 74); }
    else { await webp(from, base + ".webp", 1800, 74); await webp(from, base + "-m.webp", 1200, 76); await webp(from, base + "-s.webp", 800, 76); }
  }
  if (++n % 25 === 0) console.log(n, "/", Object.keys(MAP).length);
}
// the phone hero: a tall 9:16 cut of the palm patio, the palm and fountain in the middle
const pw = MAP["patio-wide"], meta = await sharp(src(pw)).rotate().metadata();
const H = meta.height, W = Math.round(H * 9 / 16), L = Math.max(0, Math.min(meta.width - W, Math.round(meta.width * 0.44 - W / 2)));
await webp(pw, path.join(IMG, "patio-phone.webp"), 1700, 66, { left: L, top: 0, width: W, height: H });
console.log("ok", n);
