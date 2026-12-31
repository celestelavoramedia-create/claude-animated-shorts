// node render.mjs still <outDir> <w> f1,f2,..   |   node render.mjs video <out.mp4> <w> [workers] [from] [to]
import { spawn, execFileSync } from "child_process"; import fs from "fs"; import path from "path"; import { createRequire } from "module";
const require = createRequire(import.meta.url); const { chromium } = require("playwright");
const [mode, out, w, a, from, to] = process.argv.slice(2), eng = path.dirname(new URL(import.meta.url).pathname), dir = process.cwd(); // run from a film's folder: node ../spotlight/render.mjs ...
execFileSync(path.join(eng, "node_modules/.bin/esbuild"), [path.join(dir, "src/main.ts"), "--bundle", "--outfile=" + path.join(dir, "build/main.js"), "--log-level=warning"], { stdio: "inherit", env: { ...process.env, NODE_PATH: path.join(eng, "node_modules") } });
fs.writeFileSync(path.join(dir, "build/index.html"), "<!doctype html><body><script src=main.js></script>");
const open = async () => { const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--allow-file-access-from-files"] }); const p = await b.newPage(); p.on("pageerror", (e) => console.log("ERR", e.message)); p.on("console", (m) => m.type() === "error" && console.log(m.text().slice(0, 600))); await p.goto(`file://${dir}/build/index.html?w=${w}`); await p.waitForFunction("window.ready", null, { timeout: 60000 }); return [b, p]; };
if (mode === "still") {
  fs.mkdirSync(out, { recursive: true }); const fr = a.split(",").map(Number), N = Math.min(4, fr.length);
  await Promise.all([...Array(N)].map(async (_, k) => { const [b, p] = await open(); for (let i = k; i < fr.length; i += N) { const t0 = Date.now(); const d = await p.evaluate((f) => { renderFrame(f); return grab(.92); }, fr[i]); fs.writeFileSync(`${out}/${String(fr[i]).padStart(4, "0")}.jpg`, Buffer.from(d, "base64")); if (k === 0) console.log(fr[i], Date.now() - t0, "ms"); } await b.close(); }));
} else {
  const N = +(a || 4), tmp = out + ".parts"; fs.mkdirSync(tmp, { recursive: true });
  const probe = await open(); const F1 = to ? +to : await probe[1].evaluate("FRAMES"); await probe[0].close(); const F0 = +(from || 0), CH = 60, jobs = []; for (let f = F0; f < F1; f += CH) jobs.push([f, Math.min(F1, f + CH)]); const all = [...jobs];
  await Promise.all([...Array(N)].map(async () => { const [b, p] = await open(); let j; while ((j = jobs.shift())) { const n = `${tmp}/${String(j[0]).padStart(5, "0")}.mp4`; if (fs.existsSync(n)) continue;
    const ff = spawn("ffmpeg", ["-y", "-loglevel", "error", "-f", "image2pipe", "-c:v", "mjpeg", "-r", "30", "-i", "-", "-c:v", "libx264", "-preset", "medium", "-crf", "16", "-pix_fmt", "yuv420p", "-threads", "2", n + ".tmp.mp4"], { stdio: ["pipe", "inherit", "inherit"] });
    for (let f = j[0]; f < j[1]; f++) { const d = await p.evaluate((f) => { renderFrame(f); return grab(.96); }, f); if (!ff.stdin.write(Buffer.from(d, "base64"))) await new Promise((r) => ff.stdin.once("drain", r)); }
    ff.stdin.end(); await new Promise((r) => ff.on("close", r)); fs.renameSync(n + ".tmp.mp4", n); console.log("done", j[0]); } await b.close(); }));
  fs.writeFileSync(tmp + "/list.txt", all.map((j) => `file '${String(j[0]).padStart(5, "0")}.mp4'`).join("\n")); execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", tmp + "/list.txt", "-c", "copy", out]);
}
