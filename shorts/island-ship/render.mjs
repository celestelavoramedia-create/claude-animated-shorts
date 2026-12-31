// node render.mjs stills <dir> <width> f1,f2,..   |   node render.mjs video <out.mp4> <width> [workers]
// Bundles src/main.ts, opens it in headless Chromium and grabs window.grab(f) frames; workers split the frame range.
import { build } from "esbuild"; import { createRequire } from "module"; import fs from "fs"; import path from "path"; import { spawnSync } from "child_process"; import { fileURLToPath } from "url";
const require = createRequire(import.meta.url), { chromium } = require("playwright"), here = path.dirname(fileURLToPath(import.meta.url));
const [mode, out, width = "540", arg] = process.argv.slice(2), tmp = path.join(here, ".build"); fs.mkdirSync(tmp, { recursive: true });
await build({ entryPoints: [path.join(here, "src/main.ts")], bundle: true, outfile: path.join(tmp, "app.js"), format: "iife", logLevel: "warning", nodePaths: (process.env.NODE_PATH ?? "").split(":").filter(Boolean) });
fs.writeFileSync(path.join(tmp, "index.html"), "<!doctype html><body style='margin:0'><script src=app.js></script>");
const open = async () => { const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--allow-file-access-from-files"] }); const p = await b.newPage(); p.on("console", (m) => { if (m.type() === "error") console.log("[page]", m.text().slice(0, 600)); }); p.on("pageerror", (e) => { console.log("[err]", e.stack?.slice(0, 400)); process.exit(1); }); await p.goto(`file://${tmp}/index.html?w=${width}`); await p.waitForFunction("window.TOTAL", null, { timeout: 60000 }); return [b, p]; };
const save = async (p, f, file) => { const d = await p.evaluate((f) => window.grab(f), f); fs.writeFileSync(file + ".tmp", Buffer.from(d, "base64")); fs.renameSync(file + ".tmp", file); };
if (mode === "stills") {
  fs.mkdirSync(out, { recursive: true }); const fr = arg.split(",").map(Number), N = Math.min(3, fr.length); let i = 0;
  await Promise.all(Array.from({ length: N }, async () => { const [b, p] = await open(); while (i < fr.length) { const f = fr[i++], t0 = Date.now(); await save(p, f, path.join(out, `f${String(f).padStart(4, "0")}.jpg`)); if (process.env.V) console.log(f, Date.now() - t0, "ms"); } await b.close(); }));
} else {
  const dir = path.join(tmp, "frames" + width); fs.mkdirSync(dir, { recursive: true }); const N = +(arg ?? 4); let next = 0, total = 1e9, t0 = Date.now(), done = 0;
  await Promise.all(Array.from({ length: N }, async () => { let [b, p] = await open(), n = 0; total = await p.evaluate("TOTAL"); while (next < total) { const c = next; next += 15; if (++n % 6 === 0) { await b.close(); [b, p] = await open(); } // fresh browser every 90 frames: long-lived SwiftShader processes slow to a crawl
    for (let f = c; f < Math.min(total, c + 15); f++) { const file = path.join(dir, `${String(f).padStart(5, "0")}.jpg`); for (let k = 0; !fs.existsSync(file); k++) { // watchdog: a hung browser is replaced and the frame retried
      if (k > 5) throw new Error("frame " + f + " keeps hanging");
      const job = save(p, f, file).then(() => true, () => false); if (await Promise.race([job, new Promise((r) => setTimeout(r, 25000, false))])) break;
      console.log("restart at frame", f); b.close().catch(() => {}); [b, p] = await open(); } if (++done % 150 === 0) console.log(done, "/", total, ((Date.now() - t0) / 1000).toFixed(0) + " s"); } } await b.close(); }));
  const r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-framerate", "30", "-i", path.join(dir, "%05d.jpg"), "-c:v", "libx264", "-preset", "medium", "-crf", "19", "-pix_fmt", "yuv420p", "-color_range", "tv", "-vf", "scale=out_range=tv:out_color_matrix=bt709", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", out], { stdio: "inherit" }); process.exit(r.status ?? 1);
}
