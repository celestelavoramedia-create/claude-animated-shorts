// node render.mjs stills <outPrefix> <f,f,...> [scale]   |   node render.mjs frames <outDir> <from> <to> [concurrency]
import { bundle } from "@remotion/bundler";
import { renderStill, renderFrames, selectComposition } from "@remotion/renderer";
import path from "node:path"; import fs from "node:fs";
const [mode, out, a, b, c] = process.argv.slice(2);
const browserExecutable = process.env.CHROME || undefined, chromiumOptions = { gl: process.env.GL || "angle" };
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.tsx"), publicDir: path.resolve("public") });
const inputProps = { sound: false }, base = { serveUrl, inputProps, browserExecutable, chromiumOptions, timeoutInMilliseconds: 240000 };
const composition = await selectComposition({ ...base, id: "EmuWar" });
const onBrowserLog = (l) => { if (l.type === "error") console.log("[browser]", l.text.slice(0, 600)); };
if (mode === "stills") for (const f of a.split(",").map(Number)) {
  const t = Date.now(); await renderStill({ ...base, composition, frame: f, output: `${out}${f}.jpg`, imageFormat: "jpeg", jpegQuality: 88, scale: Number(b || 0.5), onBrowserLog });
  console.log("still", f, ((Date.now() - t) / 1000).toFixed(1) + "s");
} else {
  fs.mkdirSync(out, { recursive: true }); const t = Date.now();
  await renderFrames({ ...base, composition, frameRange: [Number(a), Number(b)], outputDir: out, imageFormat: "jpeg", jpegQuality: 95, concurrency: Number(c || 2), onBrowserLog, onStart: () => {}, onFrameUpdate: (n) => { if (n % 10 === 0) console.log(n, ((Date.now() - t) / 1000).toFixed(0) + "s"); } });
}
