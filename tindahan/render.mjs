// node render.mjs [out dir] [scale] [names...]   renders stills (1080x1920 x scale) with headless Chromium
import { build } from "esbuild"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const [out = "out/stills", sc = "1", ...only] = process.argv.slice(2), here = import.meta.dirname; fs.mkdirSync(out, { recursive: true });
await build({ entryPoints: [path.join(here, "src/main.ts")], bundle: true, outfile: path.join(here, "dist/main.js"), format: "iife", loader: { ".woff2": "dataurl" }, nodePaths: [path.join(here, "node_modules")], logLevel: "error" });
fs.writeFileSync(path.join(here, "dist/index.html"), '<!doctype html><meta charset="utf-8"><body><script src="main.js"></script>');
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage();
p.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/ReadPixels|GPU stall/.test(m.text())) console.log(m.text().slice(0, 600)); }); p.on("pageerror", (e) => console.log("ERR", e.message, e.stack?.slice(0, 400)));
await p.goto("file://" + path.join(here, "dist/index.html")); await p.evaluate(() => window.init());
const save = (n, d) => fs.writeFileSync(path.join(out, n + ".png"), Buffer.from(d.split(",")[1], "base64"));
const hold = { L: [-58, 108], R: [-58, 108], frontL: true, frontR: true };
const SHEETS = {
  sheet_mama: ["mama", "MAMA", "Aling Cora, may-ari ng tindahan", "#e6c9dc", [{ face: { mouth: "smile", lid: .25 } }, { face: { mouth: "flat", wide: 1.2, lid: 0, look: [-.9, 0], brow: [-4, 1], sweat: true } }, { turn: .4, face: { mouth: "soft", lid: .42, look: [.7, 0], brow: [0, -4] } }, { face: { mouth: "wobble", tears: .8, brow: [-6, 3], lid: .25 } }], ["Masaya", "“Huwag.”", "May alam", "Naiiyak"], [{ item: "plate", ...hold, face: { mouth: "smile", lid: .25 } }, { turn: .3, face: { mouth: "soft", look: [.5, 0] }, L: [52, 92], R: [22, 205] }]],
  sheet_kuya: ["kuya", "KUYA", "Jun, “nasa Dubai” daw", "#bcd3e2", [{ mask: true, face: { look: [.8, 0], brow: [2, -2] } }, { face: { mouth: "gasp", wide: 1.25, lid: 0, brow: [-4, -3] }, bump: true }, { tilt: 5, face: { mouth: "frown", lid: .4, look: [0, .8], brow: [-5, 3] } }, { face: { squeeze: true, mouth: "laughcry", tears: 1, brow: [-5, 3] }, bump: true }], ["“Magnanakaw”", "Nahuli!", "Nahihiya", "Tawa, tapos hagulgol"], [{ mask: true, item: "sack", L: [34, 232], R: [34, 232], frontL: true, frontR: true, face: { look: [.8, 0] } }, { face: { mouth: "soft" } }]],
  sheet_mika: ["mika", "MIKA", "Bunso at tagapagsalaysay", "#bfe0d2", [{ tilt: 4, face: { mouth: "flat", lid: .4, look: [.9, 0], brow: [1, -6] } }, { face: { mouth: "wobble", wide: 1.15, lid: 0, look: [.8, 0], brow: [-5, 2], sweat: true } }, { face: { mouth: "shout", brow: [6, -4], lid: .12 } }, { face: { mouth: "gasp", wide: 1.3, lid: 0, brow: [-6, -5] } }], ["Nagdududa", "Kinakabahan", "PAK!", "“Kuya?!”"], [{ item: "pan", R: [44, -20], itemRot: 14, L: [44, 92], face: { mouth: "grit", brow: [6, -4] } }, { face: { mouth: "smile" } }]],
};
const all = [...Object.keys(SHEETS), ...await p.evaluate(() => window.names)];
for (const n of only.length ? only : all) { const t = Date.now(), s = +sc; save(n, SHEETS[n] ? await p.evaluate((a) => window.sheet(...a), SHEETS[n]) : await p.evaluate(([n, w, h]) => window.shot(n, w, h), [n, Math.round(1080 * s), Math.round(1920 * s)])); console.log(n, Date.now() - t, "ms"); }
await b.close();
