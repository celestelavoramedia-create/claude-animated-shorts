// builds the page and opens it in headless Chromium
import { build } from "esbuild"; import fs from "node:fs"; import path from "node:path"; import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright"), here = import.meta.dirname;
export const bundle = async () => { fs.mkdirSync(path.join(here, "dist"), { recursive: true });
await build({ entryPoints: [path.join(here, "src/main.ts")], bundle: true, alias: { three: path.join(here, "node_modules/three") }, outfile: path.join(here, "dist/main.js"), format: "iife", loader: { ".woff2": "dataurl" }, nodePaths: [path.join(here, "node_modules"), path.join(here, "../tindahan/node_modules")], logLevel: "error" });
fs.writeFileSync(path.join(here, "dist/index.html"), '<!doctype html><meta charset="utf-8"><body><script src="main.js"></script>');
};
export const open = async () => {
const b = await chromium.launch({ args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] }), p = await b.newPage();
p.on("console", (m) => { if (["error", "warning"].includes(m.type()) && !/ReadPixels|GPU stall/.test(m.text())) console.log(m.text().slice(0, 600)); }); p.on("pageerror", (e) => console.log("ERR", e.message, e.stack?.slice(0, 400)));
await p.goto("file://" + path.join(here, "dist/index.html")); await p.evaluate(() => window.init());
return { b, p }; };
