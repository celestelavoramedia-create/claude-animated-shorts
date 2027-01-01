// node frames.mjs <out dir> <scale> <story seconds...>   single frames of the film for checking
import fs from "node:fs"; import { bundle, open } from "./browser.mjs";
const [dir, k, ...ts] = process.argv.slice(2); fs.mkdirSync(dir, { recursive: true }); await bundle(); const { b, p } = await open(), info = await p.evaluate(() => window.info);
const list = ts[0] === "cuts" ? info.cuts.flatMap(([, t], i) => { const e = info.cuts[i + 1]?.[1] ?? info.total / info.fps / info.scale; return (ts[1] ?? "0.5").split(",").map((f) => t + (e - t) * +f); }) : ts.map(Number);
const t0 = Date.now(); let i = 0; for (const t of list) { const d = await p.evaluate(([n, k]) => window.frame(n, k), [Math.round(t * info.scale * info.fps), +k]); fs.writeFileSync(`${dir}/${String(i++).padStart(3, "0")}.jpg`, Buffer.from(d.split(",")[1], "base64")); } console.log(list.length, "frames", Date.now() - t0, "ms", JSON.stringify(info.cuts.map((c) => c[0]))); await b.close();
