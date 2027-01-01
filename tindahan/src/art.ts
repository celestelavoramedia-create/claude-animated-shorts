// 2D prop drawings placed in the 3D set as cards (same 1000 x 1200 canvas, 1150 = ground)
import { Pen, INK, blobPts, mul } from "../../templates/bridge/toon";
import { sack, pan, plate, person, P2 } from "./people";
const WHITE = "#fffaf0", TAU = Math.PI * 2;
const star = (cx: number, cy: number, n: number, r0: number, r1: number, rot = 0): P2[] => Array.from({ length: n * 2 }, (_, i) => { const a = (i / (n * 2)) * TAU + rot, r = i % 2 ? r0 : r1 * (1 - 0.14 * ((i * 7) % 3)); return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as P2; });
const text = (p: Pen, s: string, x: number, y: number, size: number, fill: string, rot = 0, out = 0) => { const g = p.g; g.save(); g.translate(x, y); g.rotate(rot); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `${size}px 'Lilita One'`; if (out) { g.lineWidth = out; g.lineJoin = "round"; g.strokeStyle = INK; g.strokeText(s, 0, 0); } g.fillStyle = fill; g.fillText(s, 0, 0); g.restore(); };
const bill = (p: Pen, x: number, y: number, a: number) => { p.rot = [a, x, y]; p.ol = 7; p.poly([[x - 170, y - 74], [x + 170, y - 74], [x + 170, y + 74], [x - 170, y + 74]], "#8fb7dc", 8); p.poly([[x - 152, y - 57], [x + 152, y - 57], [x + 152, y + 57], [x - 152, y + 57]], "#b6d3ec", 3); p.ell(x + 62, y, 40, 46, "#dceaf6", 4); p.ell(x + 62, y - 8, 15, 18, "#6d93bb", 0); p.ell(x + 62, y + 30, 28, 18, "#6d93bb", 0); const [tx, ty] = p.P(x - 66, y); text(p, "₱1000", tx, ty, 56, "#2f5682", a); p.rot = null; };
export const rooster = (p: Pen, x: number, y: number, s: number, crow: number, step: number) => {
  const g = p.g; g.save(); g.translate(x, y); g.scale(s, s); p.ol = 8;
  for (const [k, c] of [[0, "#2f6f68"], [1, "#3f8f86"], [2, "#d9493c"]] as const) p.poly([[-60, -120 + k * 14], [-150 - k * 8, -250 + k * 46], [-178 + k * 6, -180 + k * 50], [-70, -80]], c, 8);
  for (const q of [-1, 1]) { const f = Math.sin(step * TAU + (q > 0 ? 0 : Math.PI)) * 16; p.stroke([[q * 18, -40], [q * 18 + f, 0], [q * 18 + f + 22, 0]], 10, "#e8992b"); }
  p.ell(0, -100, 92, 72, "#f5e6c4", 9); p.ell(-22, -104, 50, 36, "#c9742e", 6);
  g.translate(56, -140); g.rotate(-0.5 * crow); p.poly([[-26, 30], [-10, -70], [36, -70], [40, 24]], "#f5e6c4", 8); p.ell(16, -82, 36, 34, "#f5e6c4", 8);
  for (const k of [-16, 6, 28]) p.ell(12 + k, -120 - (k === 6 ? 8 : 0), 15, 19, "#d9493c", 6);
  p.poly([[46, -94], [90, -84 - 24 * crow], [46, -80]], "#e8992b", 6); p.poly([[46, -80], [80, -72 + 20 * crow], [44, -68]], "#e8992b", 6); p.ell(40, -50, 11, 18, "#d9493c", 5); p.dot(24, -88, 6); g.restore();
};
export type Art = { k: "sack" | "plateDown" | "cleanPlate" | "book" | "key" | "panFg" | "burst" | "phone" | "hands" | "pat"; v?: number; w?: number };
export const art = (p: Pen, a: Art) => {
  const v = a.v ?? 0, w = a.w ?? 0; p.rot = null; p.ol = 9;
  switch (a.k) {
    case "sack": sack(p, 500, 974 + v); break;
    case "plateDown": plate(p, 500, 1150); break;
    case "cleanPlate": {
      p.ell(500, 1000, 150, 148, "#f4f1e6", 10); p.ell(500, 1000, 98, 96, "#fffdf6", 5); for (let i = 0; i < 18; i++) p.dot(500 + Math.cos((i / 18) * TAU) * 124, 1000 + Math.sin((i / 18) * TAU) * 122, 7.5, "#4f83c4");
      p.arc(500, 1000, 82, 80, 190, 260, 12, "#ffffff"); p.band([[390, 1140], [610, 1140]], "#a8703f", 22, 6, "round"); for (const s of [-1, 1]) p.band([[500 + s * 92, 1136], [500 + s * 112, 1060]], "#a8703f", 13, 5, "round");
      const k = Math.max(0, Math.sin(v * 5)); for (const [x, y, r] of [[398, 880, 46], [618, 930, 32]]) p.poly(star(x, y, 4, r * 0.22 * k + 1, r * k + 2, 0), "#ffffff", 5 * k);
      const d = (v * 0.55) % 1, dy = 1085 + d * d * 66; p.poly([[560, dy - 22], [569, dy], [560, dy + 11], [551, dy]], "#8fd0ee", 4); break; }
    case "book": { // open notebook seen from above; v = cover opening, w = bills sliding out
      const o = v; p.poly([[130, 250], [870, 250], [870, 1010], [130, 1010]], "#8c3f38", 12);
      p.poly([[500, 272], [846, 272], [846, 988], [500, 988]], WHITE, 7); p.poly([[154, 272], [500, 272], [500, 988], [154, 988]], "#f3ebd6", 7);
      for (let i = 0; i < 11; i++) { p.stroke([[520, 350 + i * 56], [828, 350 + i * 56]], 2.5, "#9dbcd6"); p.stroke([[172, 350 + i * 56], [482, 350 + i * 56]], 2.5, "#9dbcd6"); }
      text(p, "UTANG", 327, 312, 52, "#a53f3a"); const N = [["Aling Baby", "120"], ["Mang Tonyo", "85"], ["Jojo", "50"], ["Kap", "300"], ["Nene", "35"], ["Jun", "0"], ["Pareng Ed", "210"]]; p.g.font = "600 38px 'Baloo 2'"; p.g.fillStyle = "#33435e"; N.forEach(([n, q], i) => { p.g.textAlign = "left"; p.g.fillText(n, 178, 396 + i * 56); p.g.textAlign = "right"; p.g.fillText("₱" + q, 478, 396 + i * 56); });
      p.stroke([[500, 272], [500, 988]], 7); const b = w; for (let i = 0; i < 5; i++) bill(p, 672 + (i - 2) * 26 * b, 640 + (i - 2) * 74 * b, (-0.16 + i * 0.1) * b);
      if (o < 1) { const x = 500 + 370 * Math.cos(o * Math.PI), c = o < 0.5; p.poly([[500, 250], [x, 250 - 60 * Math.sin(o * Math.PI)], [x, 1010 + 60 * Math.sin(o * Math.PI)], [500, 1010]], c ? "#a53f3a" : "#f3ebd6", 11); if (o < 0.12) { text(p, "LISTAHAN", 685, 560, 74, WHITE); text(p, "NG UTANG", 685, 640, 74, WHITE); } } break; }
    case "key": { // hand with a key, tip at (500, 600); v = turn
      const c = Math.cos(v * 1.4); p.band([[500, 600], [640, 600]], "#d6dbe0", 20, 7, "butt"); for (const x of [512, 536]) p.poly([[x, 606], [x + 14, 606], [x + 14, 606 + 26 * c], [x, 606 + 26 * c]], "#d6dbe0", 5); p.ell(686, 600, 54, 20 + 34 * Math.abs(c), "#d6dbe0", 9); p.ell(686, 600, 20, 6 + 14 * Math.abs(c), INK, 0);
      p.line([[1000, 800], [850, 690]], "#8f959c", 150); p.dot(806, 660, 84, INK); p.dot(806, 660, 74, "#a9693f"); p.line([[800, 610], [700, 575]], "#a9693f", 42); p.line([[800, 680], [706, 632]], "#a9693f", 42); break; }
    case "panFg": p.ol = 9; p.g.save(); p.g.translate(500, 900); p.g.scale(2, 2); p.g.translate(-500, -900); pan(p, 500, 900, v); p.dot(500, 905, 30, INK); p.dot(500, 905, 23, "#d39a68"); p.line([[500, 950], [520, 1080]], "#d39a68", 40); p.line([[514, 1030], [530, 1180]], "#f2b632", 78); p.dot(500, 908, 30, INK); p.dot(500, 908, 23, "#d39a68"); p.g.restore(); break;
    case "burst": { const s = v; p.poly(star(500, 600, 14, 250 * s, 480 * s, w), "#f2b632", 16); p.poly(star(500, 600, 14, 190 * s, 380 * s, w + 0.1), "#fff4d8", 8); text(p, "PAK!", 500, 608, 250 * s, "#d9493c", -0.1, 44 * s); break; }
    case "phone": { // v = time in the call, w = crow 0..1
      const g = p.g; p.poly(blobPts(500, 600, { a: 348, b: 590, nTop: 9, nBot: 9, egg: 0, asym: 0, rot: 0, noise: 0, seed: 1 }, 120), "#2f3340", 12);
      g.save(); g.beginPath(); g.roundRect(186, 62, 628, 1076, 44); g.clip(); g.fillStyle = "#d9c49a"; g.fillRect(186, 62, 628, 1076); g.fillStyle = "#cdb684"; for (let i = 0; i < 9; i++) g.fillRect(186 + i * 78, 62, 5, 1076);
      // the "Dubai" backdrop: a taped-up bedsheet with a hand-drawn skyline
      g.save(); g.translate(500, 360); g.rotate(-0.03); p.poly([[-250, -205], [250, -205], [250, 190], [-250, 190]], "#8fd0e8", 8); g.fillStyle = "#f2c84b"; g.beginPath(); g.arc(165, -130, 38, 0, 7); g.fill(); p.poly([[-20, 180], [-12, -60], [0, -180], [12, -60], [20, 180]], "#c9d3dd", 6); for (const [x, h] of [[-200, 130], [-140, 190], [-80, 110], [70, 170], [130, 120], [195, 200]]) p.poly([[x - 24, 180], [x - 24, 180 - h], [x + 24, 180 - h], [x + 24, 180]], "#e3b578", 6); text(p, "DUBAI", -140, -150, 74, "#d9493c", 0, 12); for (const [x, y] of [[-245, -200], [245, -200]]) { g.save(); g.translate(x, y); g.rotate(x > 0 ? 0.7 : -0.7); g.fillStyle = "rgba(255,246,210,.95)"; g.fillRect(-38, -14, 76, 28); g.restore(); } g.restore();
      g.fillStyle = "#a8875c"; g.fillRect(186, 905, 628, 240); 
      g.save(); g.translate(500 - 500 * 1.25 + 60, 150); g.scale(1.25, 1.25); person(p, "kuya", { tilt: 3 * Math.sin(v * 4), face: { mouth: "talk", open: 0.35 + 0.35 * Math.abs(Math.sin(v * 11)), look: w > 0.3 ? [-1, 0.2] : [0, 0], lid: 0.05, wide: w > 0.3 ? 1.2 : 1, sweat: w > 0.3, brow: w > 0.3 ? [-5, 0] : [-2, -2] }, R: [46, -60 + 14 * Math.sin(v * 12)] }); g.restore(); rooster(p, 120 + Math.min(v, 1.75) * 110, 1010, 1.05, w, Math.min(v, 1.75) * 2);
      g.fillStyle = "rgba(28,20,36,.55)"; g.fillRect(186, 62, 628, 84); g.fillStyle = "#fff"; g.font = "600 42px 'Baloo 2'"; g.textAlign = "left"; g.fillText("Jun (Dubai)", 222, 118); g.textAlign = "right"; g.fillText("00:0" + (2 + Math.floor(v)), 780, 118); g.beginPath(); g.arc(500, 1072, 42, 0, 7); g.fillStyle = "#d9493c"; g.fill(); g.restore();
      p.line([[130, 760], [176, 800]], "#c98d5f", 62); p.line([[126, 900], [178, 920]], "#c98d5f", 62); p.line([[880, 700], [828, 760]], "#c98d5f", 66); break; }
    case "hands": break; case "pat": break;
  }
};
