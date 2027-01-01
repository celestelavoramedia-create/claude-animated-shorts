// Start a new short from the bridge template.  usage: node scripts/new-short.mjs <kebab-name>
//   src/videos/<name>/     picture source (edit story.ts, build.ts, cast.ts ...)
//   shorts/<name>/         SCRIPT.md, script.txt (spoken lines), voice/, audio/
import fs from "node:fs";
import path from "node:path";
const name = process.argv[2];
if (!/^[a-z][a-z0-9-]*$/.test(name ?? "")) { console.error("usage: node scripts/new-short.mjs <kebab-name>"); process.exit(1); }
const pic = `src/videos/${name}`, work = `shorts/${name}`;
for (const d of [pic, work]) if (fs.existsSync(d)) { console.error(`${d} already exists, nothing changed`); process.exit(1); }
const tpl = path.resolve("template");
fs.cpSync(`${tpl}/bridge`, pic, { recursive: true });
fs.cpSync(`${tpl}/audio`, `${work}/audio`, { recursive: true });
fs.copyFileSync(`${tpl}/SCRIPT_example.md`, `${work}/SCRIPT.md`);
fs.copyFileSync(`${tpl}/script_example.txt`, `${work}/script.txt`);
fs.mkdirSync(`${work}/voice`, { recursive: true });
const id = name.split("-").map((s) => s[0].toUpperCase() + s.slice(1)).join("");
const idx = "src/index.tsx";
let s = fs.readFileSync(idx, "utf8");
s = s.replace("// @imports", `import { BridgeShort as ${id}, BRIDGE_FRAMES as ${id}Frames } from "./videos/${name}/Bridge";\n// @imports`)
  .replace("  // @shorts", `  { id: "${id}", component: ${id}, frames: ${id}Frames },\n  // @shorts`);
fs.writeFileSync(idx, s);
console.log(`created ${pic} and ${work}; composition id: ${id}`);
