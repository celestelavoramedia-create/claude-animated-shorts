// Our own modern cast for the spotlight short, drawn with the skill's Pen + face library (toon.ts).
// Design space 600 x 1000, soles at y = 975. One card = 2 m tall in the world.
import { Pen, INK, Expr, blobPts, headBlob, faceFront, faceSide, ellPts, rrect, curve, mul, thickAngle, taper } from "./toon";
type P2 = [number, number];
export type Look = { skin: string; hair: string; style: "short" | "spiky" | "bob" | "bun" | "curly" | "bald" | "long" | "cap" | "beanie"; top: string; pants?: string;
  kind?: "tee" | "coat" | "trench" | "bean"; print?: boolean; glasses?: boolean; seed: number; moustache?: string; tufts?: string };
export type Pose = { expr?: Expr; lid?: number; look?: number; facing?: number; back?: boolean; side?: boolean; L?: [P2, P2]; R?: [P2, P2];
  walk?: number; open?: number; item?: "shirt" | "clip" | "book" | "sandwich" | "pencil" | "yoyo" | null; tilt?: number; sweat?: boolean; asleep?: boolean;
  sit?: 1 | 2; fried?: boolean; hold?: ("cup" | "popcorn" | "spoon" | "phone" | "pot")[] };

export const HERO: Look = { skin: "#ffe2c2", hair: "#7a4524", style: "spiky", top: "#e23d86", kind: "tee", print: true, pants: "#3f5f9e", seed: 3 };
export const HERO_PLAIN: Look = { ...HERO, top: "#79b7a4", print: false };
export const DOC: Look = { skin: "#f5c9a0", hair: "#d8d3cc", style: "bun", top: "#f3f0ea", kind: "coat", pants: "#4b4a63", glasses: true, seed: 8 };
export const GUY: Look = { skin: "#ecd0b6", hair: "#2c2430", style: "short", top: "#b98a4e", kind: "trench", pants: "#3b3f52", seed: 14, moustache: "#2c2430" };
const SK = ["#ffe2c2", "#c99067", "#f5c9a0", "#8f5b3e", "#ecd0b6", "#e0ad80"], HA = ["#2c2430", "#c9762f", "#e8c25a", "#5a3524", "#a33b2e", "#3a3f5c"];
const TO = ["#e8a32e", "#3b86c9", "#58a05a", "#d8553f", "#7b5ac9", "#2f9a97", "#e6e0d2", "#c45b86"];
const ST: Look["style"][] = ["curly", "short", "bob", "cap", "long", "spiky", "bun", "beanie", "bald", "short"];
export const extra = (i: number): Look => ({ skin: SK[(i * 5 + 1) % 6], hair: HA[(i * 7 + (i >> 2)) % 6], style: ST[(i * 3) % 10], top: TO[(i * 3 + (i >> 3)) % 8], pants: ["#3f4a6e", "#54433c", "#3d4440"][i % 3], kind: "bean", glasses: i % 5 === 2, seed: 20 + i });

const LIGHT = (-120 * Math.PI) / 180;
const SH: [number, number, number] = [0.66, 0.64, 0.78];

/** the embarrassing print: a beaming, blow-dried crooner (our own cartoon). r = half height */
export const crooner = (p: Pen, x: number, y: number, r: number) => {
  const u = r / 100;
  p.ell(x, y, 98 * u, 98 * u, "#ffd84a", 4 * u);
  for (let i = 0; i < 12; i++) { const a = (i * Math.PI) / 6; p.poly([[x, y], [x + 94 * u * Math.cos(a - .12), y + 94 * u * Math.sin(a - .12)], [x + 94 * u * Math.cos(a + .12), y + 94 * u * Math.sin(a + .12)]], "#ff9e3d", 0); }
  // feathered hair
  const hair: P2[] = [];
  for (let i = 0; i <= 40; i++) { const a = Math.PI * (0.80 + (1.40 * i) / 40), k = 1 + 0.07 * Math.abs(Math.sin(i * 1.18)); hair.push([x + 74 * u * k * Math.cos(a), y - 6 * u + 78 * u * k * Math.sin(a)]); }
  p.poly(hair, "#a8602a", 4.5 * u);
  p.poly([[x - 40 * u, y + 60 * u], [x - 6 * u, y + 74 * u], [x - 40 * u, y + 92 * u]], "#3158c4", 3.5 * u);
  p.poly([[x + 40 * u, y + 60 * u], [x + 6 * u, y + 74 * u], [x + 40 * u, y + 92 * u]], "#3158c4", 3.5 * u);
  p.ell(x, y + 14 * u, 46 * u, 54 * u, "#ffd7b0", 4.5 * u);
  p.poly([[x - 48 * u, y - 4 * u], [x - 40 * u, y - 44 * u], [x, y - 58 * u], [x + 44 * u, y - 42 * u], [x + 48 * u, y - 4 * u], [x + 28 * u, y - 26 * u], [x + 2 * u, y - 20 * u], [x - 22 * u, y - 30 * u]], "#a8602a", 4 * u);
  for (const s of [-1, 1]) { p.ell(x + s * 18 * u, y + 2 * u, 5 * u, 8 * u, INK, 0); p.dot(x + s * 18 * u + 1.6 * u, y - 1 * u, 2 * u, "#fff"); taper(p, [x + s * 8 * u, y - 13 * u], [x + s * 29 * u, y - 12 * u], 5 * u, 2 * u, "#7a431c"); }
  p.stroke([[x + 1 * u, y + 4 * u], [x + 9 * u, y + 23 * u], [x - 3 * u, y + 24 * u]], 3.5 * u);
  p.ell(x, y + 32 * u, 26 * u, 22 * u, "#fff", 4 * u, 0, 180);
  for (const j of [-13, 0, 13]) p.stroke([[x + j * u, y + 33 * u], [x + j * .9 * u, y + 48 * u]], 1.5 * u);
  const sx = x + 24 * u, sy = y + 33 * u; p.poly([[sx, sy - 13 * u], [sx + 3 * u, sy - 3 * u], [sx + 13 * u, sy], [sx + 3 * u, sy + 3 * u], [sx, sy + 13 * u], [sx - 3 * u, sy + 3 * u], [sx - 13 * u, sy], [sx - 3 * u, sy - 3 * u]], "#fff", 2 * u);
};

/** T-shirt outline; w = half width, top/bot = y, sleeves out */
const teePts = (x: number, t: number, b: number, w: number): P2[] => {
  const k = (b - t);
  return [[x - .30 * w, t], [x, t + .06 * k], [x + .30 * w, t], [x + .78 * w, t + .06 * k], [x + 1.36 * w, t + .36 * k], [x + 1.04 * w, t + .50 * k], [x + .86 * w, t + .38 * k],
    [x + .94 * w, b - .02 * k], [x + .4 * w, b + .02 * k], [x - .4 * w, b + .02 * k], [x - .94 * w, b - .02 * k], [x - .86 * w, t + .38 * k], [x - 1.04 * w, t + .50 * k], [x - 1.36 * w, t + .36 * k], [x - .78 * w, t + .06 * k]];
};
export const tee = (p: Pen, x: number, t: number, b: number, w: number, col: string, print: boolean, ow = 9) => {
  const s = teePts(x, t, b, w);
  p.gradFill(s, col, mul(col, SH), LIGHT); p.poly(s, null, ow);
  p.arc(x, t - .01 * (b - t), .30 * w, .10 * (b - t), 5, 175, ow * .6);
  if (print) crooner(p, x, t + .57 * (b - t), .72 * w);
};

const hairBack = (p: Pen, o: Look, cx: number, hc: number, a: number, b: number) => {
  const c = o.hair, S = mul(c, SH);
  const blob = (w: number, h: number, y: number) => { const B = blobPts(cx, y, { a: w, b: h, nTop: 2, nBot: 2.6, egg: .05, asym: 0, rot: 0, noise: .01, seed: o.seed }); p.shadedFill(B, c, S, LIGHT, w); p.poly(B, null, 9); };
  if (o.style === "long") blob(a * 1.2, b * 1.45, hc + b * .35);
  if (o.style === "bob") blob(a * 1.22, b * 1.12, hc + b * .02);
  if (o.style === "curly") { const pts: P2[] = []; for (let i = 0; i < 88; i++) { const t = (i / 88) * Math.PI * 2, k = 1.26 + .07 * Math.abs(Math.sin(t * 5.5)); pts.push([cx + a * k * Math.cos(t), hc - b * .14 + b * k * Math.sin(t)]); } p.shadedFill(pts, c, S, LIGHT, a * 1.3); p.poly(pts, null, 9); }
  if (o.style === "bun") p.ell(cx, hc - b * 1.18, a * .42, a * .38, c, 9);
};
const hairTop = (p: Pen, o: Look, cx: number, hc: number, a: number, b: number, back: boolean) => {
  if (o.style === "bald") return;
  const c = o.style === "cap" ? o.top : o.style === "beanie" ? "#d8553f" : o.hair, S = mul(c, SH), K = 1.05;
  const low = back ? .74 : o.style === "cap" || o.style === "beanie" ? -.30 : -.36;
  const pts: P2[] = [];
  const a0 = Math.asin(Math.max(-1, Math.min(1, low)));
  if (o.style === "spiky") { const n = 9; for (let i = 0; i <= n * 2; i++) { const t = Math.PI - a0 + ((Math.PI + 2 * a0) * i) / (n * 2), k = i % 2 ? (i === 1 || i === n * 2 - 1 ? 1.07 : 1.24) : 1.05; pts.push([cx + a * k * Math.cos(t), hc + b * k * Math.sin(t)]); } }
  else for (let i = 0; i <= 30; i++) { const t = Math.PI - a0 + ((Math.PI + 2 * a0) * i) / 30; pts.push([cx + a * K * Math.cos(t), hc + b * K * Math.sin(t)]); }
  const n = o.style === "cap" || o.style === "beanie" || back ? 1 : 5, L = pts[0], R = pts[pts.length - 1];
  for (let i = 1; i < n * 2; i++) { const t = i / (n * 2); pts.push([R[0] + (L[0] - R[0]) * t, R[1] + (i % 2 ? -.20 : .02) * b - .12 * b * Math.sin(t * Math.PI)]); }
  p.shadedFill(pts, c, S, LIGHT, a * 1.1); p.poly(pts, null, 9);
  if (o.style === "cap" && !back) p.poly(ellPts(cx, hc + low * b, a * 1.12, b * .2, 0, 360), mul(c, [.85, .85, .9]), 8);
  if (o.style === "beanie") { p.poly(rrect(cx - a * 1.08, hc + (low - .2) * b, cx + a * 1.08, hc + (low + .1) * b, 14), "#f1e6cf", 8); p.ell(cx, hc - b * 1.14, 22, 20, "#f1e6cf", 8); }
};

export const drawChar = (g: CanvasRenderingContext2D, o: Look, q: Pose) => {
  const p = new Pen(g); p.ol = 9;
  const cx = 300, a = 104, H = headBlob(o.seed, a, q.facing || 0), b = H.b, ow = 9;
  const w = q.walk, swing = w === undefined ? 0 : Math.sin(w * Math.PI * 2);
  const isTee = o.kind === "tee", hip = 752, top = 505, hc = 408 - (w === undefined ? 0 : 6 * Math.abs(swing));
  const arms = (front: boolean) => {
    for (const s of [-1, 1]) {
      const A = s < 0 ? q.L : q.R, S: P2 = [cx + s * (isTee ? 118 : 74), top + (isTee ? 92 : 62)];
      const e: P2 = A ? A[0] : [S[0] + s * 26, S[1] + 70], h: P2 = A ? A[1] : [S[0] + s * (16) + swing * 46, S[1] + 150 - Math.abs(swing) * 14];
      const f = !!A && Math.abs(h[0] - cx) < 100; if (f !== front) continue;
      p.stroke(curve(S, e, h), 13); p.dot(h[0], h[1], 14);
    }
  };
  // legs (sit 1 = on a chair, seen from the front; 2 = cross-legged on the ground)
  if (q.sit === 2) for (const s of [-1, 1]) { p.stroke(curve([cx + s * 40, 750], [cx + s * 150, 790], [cx - s * 20, 822]), 34, INK); p.stroke(curve([cx + s * 40, 750], [cx + s * 150, 790], [cx - s * 20, 822]), 22, o.pants || "#444"); p.ell(cx - s * 44, 822, 30, 15, "#f4f1ea", 8); }
  else for (const s of [-1, 1]) {
    const sx = w === undefined ? 0 : (q.side ? swing * s * 72 : 0), lift = w === undefined ? 0 : Math.max(0, Math.cos(w * Math.PI * 2) * s) * (q.side ? 26 : 34);
    const x = cx + s * (q.side ? 14 : 38);
    p.stroke(curve([x, hip - 20], [x + sx * .45 + (q.side ? lift * .6 : 0), 860 - lift * .5], [x + sx, 958 - lift]), 24, INK); p.stroke(curve([x, hip - 20], [x + sx * .45 + (q.side ? lift * .6 : 0), 860 - lift * .5], [x + sx, 940 - lift]), 13, o.pants || "#444");
    p.ell(x + sx + (q.side ? 14 : s * 8), 960 - lift, 30, 15, "#f4f1ea", 8);
  }
  g.save();
  if (q.tilt) { g.translate(cx, 900); g.rotate(q.tilt); g.translate(-cx, -900); }
  arms(false);
  if (o.style === "long" || o.style === "curly" || o.style === "bob" || o.style === "bun") hairBack(p, o, cx, hc, a, b);
  // body
  const body = (c: string, ww = 84, bot = hip) => { const B = blobPts(cx, (top - 20 + bot) / 2, { a: ww, b: (bot - top + 20) / 2, nTop: 2.1, nBot: 3, egg: .12, asym: 0, rot: 0, noise: .005, seed: o.seed }); p.gradFill(B, c, mul(c, SH), LIGHT); p.inkRing(B, ow + 1, thickAngle(LIGHT)); return B; };
  if (isTee) tee(p, cx, top - 18, hip + 14, 128, o.top, !!o.print && !q.back);
  else if (o.kind === "coat" || o.kind === "trench") {
    const B = body(o.top, 96, 850);
    if (!q.back) p.clip(B, () => {
      if (o.kind === "coat") p.poly([[cx - 26, 480], [cx + 26, 480], [cx, 640]], "#6fa3c7", 7);
      p.stroke([[cx, 640], [cx, 870]], 7);
      p.stroke([[cx - 26, 480], [cx - 40, 560], [cx, 640], [cx + 40, 560], [cx + 26, 480]], 7);
      if (o.kind === "trench") { p.poly([[190, 690], [410, 690], [410, 720], [190, 720]], mul(o.top, [.7, .7, .75]), 7); p.poly([[284, 682], [316, 682], [316, 728], [284, 728]], "#e8c45a", 6); } else p.poly([[326, 610], [368, 610], [368, 650], [326, 650]], "#fff", 6);
    });
    if (q.open) { // trench flung open: the same shirt underneath
      const k = q.open; tee(p, cx, top - 14, hip + 14, 96 + 14 * k, "#e23d86", true);
      for (const s of [-1, 1]) { const f: P2[] = [[cx + s * 58, 494], [cx + s * (60 + 120 * k), 540], [cx + s * (70 + 160 * k), 850], [cx + s * 88, 850], [cx + s * (92 - 0 * k), 640]]; p.poly(f, "#8d6433", 9); p.poly([[cx + s * 58, 494], [cx + s * (60 + 120 * k), 540], [cx + s * (70 + 160 * k), 850], [cx + s * (46 + 160 * k), 850], [cx + s * (42 + 112 * k), 560]], o.top, 8); }
    }
  } else body(o.top);
  // head
  const hy = hc + (q.asleep ? 60 : 0);
  if (o.tufts) for (const s of [-1, 1]) for (const [x, y, k] of [[1.0, .30, 30], [1.12, .05, 32], [1.02, -.20, 27]]) p.ell(cx + s * a * x, hy + b * y, k, k, o.tufts, 8);
  const hp = blobPts(cx, hy, H);
  p.shadedFill(hp, o.skin, mul(o.skin, [.93, .82, .84]), LIGHT, a); p.inkRing(hp, ow + 1, thickAngle(LIGHT));
  if (q.fried) { const z: P2[] = []; for (let i = 0; i <= 18; i++) { const t = Math.PI * (1.10 + (.80 * i) / 18), k = i % 2 ? 1.72 : 1.12; z.push([cx + a * k * Math.cos(t), hy + b * k * Math.sin(t)]); } p.poly(z, "#3a2a30", 9); for (const [x, y] of [[-.5, .3], [.55, .1], [.2, .62]] as P2[]) p.ell(cx + a * x, hy + b * y, 15, 10, "rgba(60,40,50,.45)", 0); } else hairTop(p, o, cx, hy, a, b, !!q.back);
  if (!q.back) {
    const W = 2 * a, u = W / 100;
    const f0 = q.asleep ? "smile_closed" : q.expr || "neutral";
    if (q.side) faceSide(p, cx, hy + 14, W, f0, q.lid || 0, true, o.skin, o.moustache);
    else {
      faceFront(p, cx, hy + 14, W, f0, q.facing || 0, q.look || 0, q.lid || 0, true, o.skin, o.moustache);
      if (o.glasses) { const fx = cx + 7 * u * (q.facing || 0); for (const s of [-1, 1]) p.ell(fx + s * 14 * u, hy + 14, 12.5 * u, 12 * u, null, 5); p.stroke([[fx - 2 * u, hy + 12], [fx + 2 * u, hy + 12]], 5); }
    }
    if (q.sweat) for (const [x, y] of [[-1.05, -.35], [1.1, -.1], [-.8, .5]] as P2[]) { const X = cx + a * x, Y = hy + b * y; p.poly([[X, Y - 24], [X + 11, Y], [X + 8, Y + 10], [X, Y + 14], [X - 8, Y + 10], [X - 11, Y]], "#8fd6ff", 5); }
  }
  // items in front
  if (q.item === "clip") { const [x, y] = q.R ? q.R[1] : [300, 640]; p.poly([[x - 52, y - 80], [x + 40, y - 88], [x + 48, y + 34], [x - 44, y + 42]], "#a86a35", 8); p.poly([[x - 42, y - 66], [x + 31, y - 72], [x + 38, y + 25], [x - 35, y + 31]], "#fffdf4", 5); for (const j of [0, 1, 2, 3]) p.stroke([[x - 30, y - 44 + j * 19], [x + 22, y - 48 + j * 19]], 4); p.poly([[x - 22, y - 96], [x + 10, y - 98], [x + 11, y - 76], [x - 21, y - 74]], "#c9ccd2", 6); }
  if (q.item === "book") { p.poly([[190, 640], [300, 662], [410, 640], [410, 760], [300, 784], [190, 760]], "#c0353a", 9); p.stroke([[300, 662], [300, 784]], 7); p.poly([[330, 690], [385, 678], [385, 706], [330, 718]], "#ffd84a", 5); }
  if (q.item === "sandwich") { p.poly([[230, 560], [370, 560], [300, 480]], "#f0cf92", 9); p.stroke([[232, 562], [260, 576], [285, 562], [312, 576], [340, 562], [368, 574]], 12, "#58a05a"); }
  if (q.item === "yoyo") { p.stroke([[q.R![1][0], q.R![1][1]], [q.R![1][0], q.R![1][1] + 90]], 4); p.ell(q.R![1][0], q.R![1][1] + 104, 24, 24, "#3b86c9", 8); }
  arms(true);
  const H0 = (s: number): P2 => (s < 0 ? (q.L ? q.L[1] : [230, 700]) : (q.R ? q.R[1] : [370, 700]));
  for (const h of q.hold || []) {
    if (h === "cup") { const [x, y] = H0(1); p.arc(x + 34, y - 26, 20, 20, -90, 90, 9); p.poly([[x - 34, y - 58], [x + 34, y - 58], [x + 26, y + 10], [x - 26, y + 10]], "#ffd23f", 8); p.ell(x, y - 58, 34, 9, "#8a4b2e", 7); p.dot(x - 30, y - 14, 13); }
    if (h === "popcorn") { const [x, y] = [300, 660]; for (let i = 0; i < 9; i++) p.ell(x - 60 + (i % 5) * 30 + (i > 4 ? 15 : 0), y - 62 - (i > 4 ? 22 : 0), 21, 19, "#fff3c4", 6); p.poly([[x - 78, y - 58], [x + 78, y - 58], [x + 56, y + 70], [x - 56, y + 70]], "#fff", 9); for (const j of [-1, 0, 1]) p.poly([[x + j * 48 - 11, y - 54], [x + j * 48 + 11, y - 54], [x + j * 35 + 8, y + 66], [x + j * 35 - 8, y + 66]], "#d8353f", 0); p.dot(x - 66, y + 6, 14); p.dot(x + 66, y + 6, 14); }
    if (h === "spoon") { const [x, y] = H0(1); p.stroke([[x, y + 34], [x - 6, y - 62]], 9, "#8d949c"); p.ell(x - 8, y - 82, 17, 25, "#d5dae2", 6); p.ell(x - 8, y - 96, 20, 15, "#ffd9e4", 6); p.dot(x, y, 14); }
    if (h === "phone") { const [x, y] = [300, 670]; p.poly([[x - 32, y - 50], [x + 32, y - 50], [x + 32, y + 50], [x - 32, y + 50]], "#39405c", 8); p.dot(x - 40, y + 14, 14); p.dot(x + 40, y + 14, 14); }
  }
  if (q.item === "shirt") { const l = q.L![1], r = q.R![1], x = (l[0] + r[0]) / 2, y = Math.min(l[1], r[1]); tee(p, x, y - 10, y + 250, 118, "#e23d86", true); p.dot(l[0], l[1], 14); p.dot(r[0], r[1], 14); }
  g.restore();
};
