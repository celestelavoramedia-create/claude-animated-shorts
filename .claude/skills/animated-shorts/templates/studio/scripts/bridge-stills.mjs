// usage: node scripts/bridge-stills.mjs <outPrefix> <frame,frame,...> [scale]  (bundles once, GPU via ANGLE, jpeg)
// COMP=<composition id> picks the short (default: the only/first one registered).
// BRIDGE_ENTRY=src/sandboxes/<name>/index.tsx renders a sandbox copy instead of the main project entry.
import fs from "node:fs";
// Remotion bundles fill the temp folder (~1.3 GB each): set REMOTION_TMP to a folder on a big drive
if (process.env.REMOTION_TMP) { fs.mkdirSync(process.env.REMOTION_TMP, { recursive: true }); process.env.TEMP = process.env.TMP = process.env.REMOTION_TMP; }
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition, getCompositions } from "@remotion/renderer";
import path from "node:path";
const [prefix, frames, scale = "0.5"] = process.argv.slice(2);
const chrome = process.env.CHROME_PATH ?? "/opt/pw-browsers/chromium";
const browserExecutable = fs.existsSync(chrome) ? chrome : null; // null = Remotion downloads its own
const chromiumOptions = { gl: "angle" }, chromeMode = "chrome-for-testing";
const serveUrl = await bundle({ entryPoint: path.resolve(process.env.BRIDGE_ENTRY || "src/index.tsx"), publicDir: path.resolve("public") });
const id = process.env.COMP ?? (await getCompositions(serveUrl, { browserExecutable, chromiumOptions, chromeMode }))[0].id;
const composition = await selectComposition({ serveUrl, id, browserExecutable, chromiumOptions, chromeMode });
fs.mkdirSync(path.dirname(prefix + "x"), { recursive: true });
const onBrowserLog = (l) => { if (!/404|GPU stall/.test(l.text) && (l.type === "error" || l.type === "warning")) console.log(`[${l.type}]`, l.text.slice(0, 300)); };
for (const f of frames.split(",").map(Number)) {
  const t0 = Date.now();
  await renderStill({ composition, serveUrl, frame: f, output: `${prefix}${f}.jpg`, imageFormat: "jpeg", jpegQuality: 88, scale: Number(scale),
    browserExecutable, chromiumOptions, chromeMode, timeoutInMilliseconds: 180000, onBrowserLog });
  console.log("still", f, ((Date.now() - t0) / 1000).toFixed(1) + "s");
}
fs.rmSync(serveUrl, { recursive: true, force: true }); // our own bundle folder
