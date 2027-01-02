// Cast of "Nag-Reply si Lolo": Lola Nena, Bea and the delivery rider (Migs), plus Lolo in his photo. Flat ink drawings on a 1000 x 1200 canvas,
// soles at y = 1150, x = 500 is the body axis. Every pose is explicit (hand targets, lean, legs), so animation can key it.
import { Pen, INK, blobPts, headBlob, thickAngle, mul, mix, shade, Blob } from "../../templates/bridge/toon";
export type P2 = [number, number];
export const CW = 1000, CH = 1200, SOLE = 1150, SU = 0.0022; // metres per unit
const TAU = Math.PI * 2, rad = (d: number) => (d * Math.PI) / 180;
const SHK: [number, number, number] = [0.86, 0.76, 0.76], SHC: [number, number, number] = [0.68, 0.68, 0.78];
const LIGHT = rad(-125), THICK = thickAngle(LIGHT);
const WHITE = "#fffaf0";

export type Who = "lola" | "rider" | "bea" | "lolo";
type Def = { skin: string; a: number; b: number; torso: number; legs: number; tw: number; seed: number; sleeve: string; sleeveLen: number; shape: Partial<Blob> };
const DEF: Record<Who, Def> = {
  lola: { skin: "#c68c62", a: 106, b: 102, torso: 222, legs: 205, tw: 200, seed: 6, sleeve: "#6fa3bd", sleeveLen: 0.6, shape: { egg: 0.12, nTop: 2.0, nBot: 2.5, asym: 0, rot: 0 } },
  rider: { skin: "#b87747", a: 98, b: 112, torso: 245, legs: 310, tw: 200, seed: 8, sleeve: "#e8862e", sleeveLen: 2, shape: { egg: -0.08, nTop: 2.2, nBot: 2.3, asym: 0, rot: 0 } },
  bea: { skin: "#d8a071", a: 106, b: 104, torso: 215, legs: 270, tw: 176, seed: 11, sleeve: "#df6f5c", sleeveLen: 0.9, shape: { egg: -0.14, nTop: 2.1, nBot: 2.1, asym: 0, rot: 0 } },
  lolo: { skin: "#b97f56", a: 104, b: 112, torso: 250, legs: 300, tw: 215, seed: 3, sleeve: "#efe6cf", sleeveLen: 2, shape: { egg: 0.04, nTop: 2.2, nBot: 2.6, asym: 0, rot: 0 } },
};
export type Mouth = "flat" | "smile" | "soft" | "frown" | "gasp" | "shout" | "laughcry" | "grit" | "wobble" | "talk";
export type Face = { look?: P2; lid?: number; squeeze?: boolean; wide?: number; brow?: [number, number]; mouth?: Mouth; tears?: number; sweat?: boolean; lower?: number; open?: number; dazed?: number };
export type Item = "meal" | "pitcher" | "phone" | "spoon" | null;
export type Pose = {
  face?: Face; turn?: number; lean?: number; tilt?: number; legs?: "stand" | "walk" | "sit" | "crouch";
  /** hand targets relative to each shoulder; x is outward-positive, y down */
  L?: P2; R?: P2; item?: Item; itemRot?: number; frontL?: boolean; frontR?: boolean; helmet?: boolean; bag?: boolean; wet?: boolean; towel?: boolean;
  /** walk phase (1 = two steps), crouch depth 0..1, pale 0..1 */ step?: number; cr?: number; pale?: number;
};
const ik = (s: P2, h: P2, l: number, bend: number): P2 => {
  const dx = h[0] - s[0], dy = h[1] - s[1], d = Math.min(Math.hypot(dx, dy), 2 * l - 1) || 1, k = Math.sqrt(l * l - (d * d) / 4);
  return [s[0] + dx / 2 + (-dy / d) * k * bend, s[1] + dy / 2 + (dx / d) * k * bend];
};
const qb = (a: P2, k: P2, b: P2, n = 14): P2[] => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 1 - t; return [s * s * a[0] + 2 * s * t * k[0] + t * t * b[0], s * s * a[1] + 2 * s * t * k[1] + t * t * b[1]] as P2; });
const bend3 = (a: P2, k: P2, b: P2) => qb(a, [2 * k[0] - (a[0] + b[0]) / 2, 2 * k[1] - (a[1] + b[1]) / 2], b);

const flower = (p: Pen, x: number, y: number, r: number, c: string) => {
  for (let i = 0; i < 5; i++) p.dot(x + Math.cos((i * TAU) / 5 + x) * r, y + Math.sin((i * TAU) / 5 + x) * r, r * 0.72, c);
  p.dot(x, y, r * 0.55, "#f7d774");
};
const tear = (p: Pen, x: number, y: number, r: number) => {
  p.poly([[x, y - 1.9 * r], [x + 0.85 * r, y], [x + 0.6 * r, y + 0.75 * r], [x, y + r], [x - 0.6 * r, y + 0.75 * r], [x - 0.85 * r, y]], "#a9defa", 3);
};

/** outlined solid-colour shape with our shading */
const solid = (p: Pen, pts: P2[], c: string, ow = 10) => { p.gradFill(pts, c, mul(c, SHC), LIGHT); p.inkRing(pts, ow, THICK); };

const solidM = (p: Pen, pts: P2[], c: string, w: number) => p.poly(pts, c, w);
export const drawFace = (p: Pen, who: Who, skin: string, cx: number, cy: number, u: number, turn: number, f: Face) => {
  const fx = cx + turn * 15 * u, dark = mul(skin, [0.62, 0.5, 0.5]);
  const look = f.look ?? [0, 0], lid = f.lid ?? 0.18, wide = f.wide ?? 1, [bi, bo] = f.brow ?? [0, 0];
  const ey = cy + (who === "lola" ? -1 : 0) * u, rx = (who === "bea" ? 11.5 : 10) * u * (0.92 + 0.08 * wide), ry = (who === "bea" ? 13.5 : 11.5) * u * wide;
  for (const s of [-1, 1]) {
    const near = s * turn >= 0, ex = fx + s * 18.5 * u * (near ? 1 : 1 - 0.25 * Math.abs(turn)), w = rx * (near ? 1 : 1 - 0.18 * Math.abs(turn));
    if (f.dazed !== undefined) {
      p.ell(ex, ey, w, ry, WHITE, 2.3 * u); const sp: P2[] = []; for (let k = 0; k < 26; k++) { const a = k * 0.55 + f.dazed * s; sp.push([ex + Math.cos(a) * k * 0.34 * u, ey + Math.sin(a) * k * 0.38 * u]); } p.stroke(sp, 2.2 * u);
    } else if (f.squeeze) {
      p.stroke([[ex - s * 9 * u, ey - 6 * u], [ex + s * 7 * u - s * 0, ey - 0], [ex - s * 9 * u, ey + 6 * u]].map(([x, y]) => [2 * ex - x, y] as P2), 4.4 * u);
    } else {
      p.ell(ex, ey, w, ry, WHITE, 0);
      const eyePts = blobPts(ex, ey, { a: w, b: ry, nTop: 2, nBot: 2, egg: 0, asym: 0, rot: 0, noise: 0, seed: 1 }, 40);
      p.clip(eyePts, () => {
        const px = ex + look[0] * 4.6 * u + turn * 1.5 * u, py = ey + look[1] * 4.6 * u + lid * 1.5 * u;
        p.ell(px, py, 5.6 * u / Math.sqrt(wide), 6.6 * u / Math.sqrt(wide), "#2a1713", 0);
        p.dot(px - 1.8 * u, py - 2.6 * u, 1.7 * u, "#ffffff");
        const top = ey - ry + lid * 2 * ry;
        p.poly([[ex - w * 1.2, ey - ry * 1.3], [ex + w * 1.2, ey - ry * 1.3], [ex + w * 1.2, top + s * bo * 0.25 * u], [ex - w * 1.2, top - s * bo * 0.25 * u]], mul(skin, [0.9, 0.84, 0.84]), 0);
        if (f.lower) { const b = ey + ry - f.lower * 2 * ry; p.poly([[ex - w * 1.2, b], [ex, b - 2 * u], [ex + w * 1.2, b], [ex + w * 1.2, ey + ry * 1.3], [ex - w * 1.2, ey + ry * 1.3]], skin, 0); }
      });
      p.ell(ex, ey, w, ry, null, 2.3 * u);
      // heavy upper lash line follows the lid
      const ty = ey - ry + lid * 2 * ry, hw = w * Math.sqrt(Math.max(0.05, 1 - ((ty - ey) / ry) ** 2));
      p.stroke(qb([ex - hw, ty + (lid > 0.02 ? 0 : 3 * u)], [ex, ty - (lid < 0.35 ? 3 * u : 0)], [ex + hw, ty + (lid > 0.02 ? 0 : 3 * u)]), 3.8 * u);
      if (who === "bea") p.stroke([[ex + s * hw, ty], [ex + s * (hw + 5 * u), ty - 4 * u]], 3 * u);
    }
    // brows: inner / outer offsets
    const by = ey - ry - 7.5 * u, bc = who === "lola" || who === "lolo" ? "#8d8488" : INK, bw = (who === "rider" ? 5.6 : who === "lolo" ? 6.5 : 4.4) * u;
    const a: P2 = [ex - s * 10 * u, by + bi * u], b: P2 = [ex + s * 11 * u, by + 2 * u + bo * u];
    p.stroke(qb(a, [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 2.5 * u], b), bw, bc);
    if (who === "lola") {
      p.stroke(qb([ex - 7 * u, ey + ry + 4 * u], [ex, ey + ry + 7 * u], [ex + 7 * u, ey + ry + 4 * u]), 1.7 * u, dark);
      for (const k of [-1, 1]) p.stroke([[ex + s * (w + 3.5 * u), ey + k * 2 * u], [ex + s * (w + 8.5 * u), ey + k * 5 * u]], 1.7 * u, dark);
    }
    if (f.tears) {
      const ty = ey + ry;
      p.stroke(qb([ex + s * 3 * u, ty], [ex + s * 7 * u, ty + 10 * u], [ex + s * 6 * u, ty + (10 + 16 * f.tears) * u]), 5 * u, "#a9defa");
      tear(p, ex + s * 6 * u, ty + (14 + 18 * f.tears) * u, 4.6 * u);
    }
  }
  if (who === "lola" || who === "lolo") { // round reading glasses
    const gc = who === "lola" ? "#8a4b3a" : "#3d3a42";
    for (const s of [-1, 1]) { const ex = fx + s * 19 * u; p.ell(ex, ey + 1 * u, 16.5 * u, 16.5 * u, null, 3.1 * u); p.arc(ex, ey + 1 * u, 16.5 * u, 16.5 * u, 0, 360, 1.7 * u, gc); p.stroke([[ex + s * 16 * u, ey - 2 * u], [ex + s * 27 * u, ey - 5 * u]], 2.6 * u, gc); }
    p.stroke(qb([fx - 3 * u, ey], [fx, ey - 3 * u], [fx + 3 * u, ey]), 2.8 * u, gc);
  }
  // small rounded nose, one nostril wing each side
  const nx = fx + turn * 5 * u, ny = cy + 15.5 * u;
  p.stroke(qb([nx - 6.5 * u, ny - 1 * u], [nx, ny + 6.5 * u], [nx + 6.5 * u, ny - 1 * u]), 2.7 * u, mix(dark, INK, 0.45));
  const mx = fx + turn * 3 * u, my = cy + (who === "rider" ? 34 : 29.5) * u, w = 3.4 * u, MO = "#5c1c26";
  const D2 = (rw: number, rh: number, teeth: boolean, tongue: boolean) => {
    const pts: P2[] = [...qb([mx - rw, my - 2 * u], [mx, my + 1 * u], [mx + rw, my - 2 * u]), ...qb([mx + rw, my - 2 * u], [mx + rw * 0.75, my + rh * 1.6], [mx, my + rh * 1.0]), ...qb([mx, my + rh], [mx - rw * 0.75, my + rh * 1.6], [mx - rw, my - 2 * u])];
    p.poly(pts, MO, 0);
    p.clip(pts, () => { if (tongue) p.ell(mx, my + rh * 1.1, rw * 0.6, rh * 0.42, "#d9656d", 0); if (teeth) p.poly([[mx - rw, my - 4 * u], [mx + rw, my - 4 * u], [mx + rw, my + 2.8 * u], [mx - rw, my + 2.8 * u]], WHITE, 0); });
    p.poly(pts, null, 3 * u);
  };
  switch (f.mouth ?? "flat") {
    case "flat": p.stroke([[mx - 8 * u, my], [mx + 8 * u, my]], w); break;
    case "smile": p.stroke(qb([mx - 13 * u, my - 3 * u], [mx, my + 8 * u], [mx + 13 * u, my - 3 * u]), w); break;
    case "soft": p.stroke(qb([mx - 11 * u, my - 1 * u], [mx + 2 * u, my + 6 * u], [mx + 12 * u, my - 3.5 * u]), w); break;
    case "frown": p.stroke(qb([mx - 10 * u, my + 4 * u], [mx, my - 4 * u], [mx + 10 * u, my + 4 * u]), w); break;
    case "wobble": p.stroke(Array.from({ length: 22 }, (_, i) => [mx + (i - 10.5) * 1.15 * u, my + Math.sin(i * 0.95) * 1.9 * u + Math.abs(i - 10.5) * 0.25 * u] as P2), w); break;
    case "gasp": p.ell(mx, my + 3 * u, 7.5 * u, 9.5 * u, MO, 3 * u); break;
    case "shout": D2(15 * u, 14 * u, true, true); break;
    case "talk": { const o = f.open ?? 0.5; if (o < 0.12) p.stroke([[mx - 8 * u, my], [mx + 8 * u, my]], w); else D2((9 + 3 * o) * u, 13 * o * u, o > 0.45, o > 0.6); break; }
    case "laughcry": D2(17 * u, 12 * u, true, true); break;
    case "grit": {
      const m: P2[] = [[mx - 13 * u, my - 4 * u], [mx + 13 * u, my - 4 * u], [mx + 12 * u, my + 5 * u], [mx - 12 * u, my + 5 * u]];
      p.poly(m, WHITE, 3 * u); p.stroke([[mx - 12 * u, my + 0.5 * u], [mx + 12 * u, my + 0.5 * u]], 1.6 * u);
      for (const k of [-6, 0, 6]) p.stroke([[mx + k * u, my - 4 * u], [mx + k * u, my + 5 * u]], 1.6 * u);
    }
  }
  if (who === "lola") for (const s of [-1, 1]) p.stroke(qb([mx + s * 17 * u, my - 9 * u], [mx + s * 21 * u, my - 2 * u], [mx + s * 18.5 * u, my + 4 * u]), 1.9 * u, dark);
  if (who === "lolo") for (const s of [-1, 1]) solidM(p, [[mx, my - 9 * u], [mx + s * 12 * u, my - 11 * u], [mx + s * 23 * u, my - 2 * u], [mx + s * 12 * u, my - 3 * u], [mx, my - 3 * u]], "#f4f1ee", 2.6 * u);
  if (f.sweat) { tear(p, cx + 38 * u, cy - 20 * u, 4.2 * u); tear(p, cx - 36 * u, cy + 4 * u, 3.4 * u); }
};

/** plate of rice with fried fish and egg; (x, y) = bottom centre */
export const meal = (p: Pen, x: number, y: number, s = 1, eaten = 0) => {
  const rim = [...qb([x - 104 * s, y - 24 * s], [x, y + 20 * s], [x + 104 * s, y - 24 * s]), ...qb([x + 104 * s, y - 24 * s], [x, y - 46 * s], [x - 104 * s, y - 24 * s])];
  solid(p, rim, "#f4f1e6", 7 * s); for (let i = -3; i <= 3; i++) p.dot(x + i * 25 * s, y - 15 * s - Math.abs(i) * 1.6 * s + 3, 5 * s, "#d2574f");
  const h = 62 * s * (1 - 0.6 * eaten); solid(p, [...qb([x - 66 * s, y - 28 * s], [x - 46 * s, y - 34 * s - h * 1.5], [x + 18 * s, y - 28 * s], 12)], "#fffdf5", 6 * s);
  for (const [a, b] of [[-38, 46], [-22, 58], [-12, 42], [-46, 36]]) p.stroke([[x + a * s, y - b * s * (1 - 0.3 * eaten)], [x + (a + 7) * s, y - (b + 3) * s * (1 - 0.3 * eaten)]], 2.4 * s, "#d9d2bd");
  if (eaten < 0.8) { p.poly([[x + 6 * s, y - 32 * s], [x + 30 * s, y - 52 * s], [x + 70 * s, y - 50 * s], [x + 84 * s, y - 40 * s], [x + 100 * s, y - 56 * s], [x + 98 * s, y - 24 * s], [x + 82 * s, y - 32 * s], [x + 40 * s, y - 24 * s]], "#c98a3c", 6 * s); p.dot(x + 24 * s, y - 40 * s, 4 * s, INK); for (const k of [42, 54, 66]) p.stroke([[x + k * s, y - 46 * s], [x + (k - 5) * s, y - 32 * s]], 3 * s, "#8a5322"); }
};
export const pitcher = (p: Pen, hx: number, hy: number, rot: number) => {
  const keep = p.rot; p.rot = [rad(rot), hx, hy]; const x = hx - 78, y = hy;
  p.stroke(qb([x + 44, y - 50], [x + 104, y - 4], [x + 44, y + 50]), 24); p.stroke(qb([x + 44, y - 50], [x + 104, y - 4], [x + 44, y + 50]), 11, "#9fd0dd");
  p.poly([[x - 84, y - 104], [x + 46, y - 92], [x + 54, y + 92], [x - 54, y + 92]], "#bfe3ec", 10); p.poly([[x - 57, y - 20], [x + 44, y - 20], [x + 47, y + 84], [x - 48, y + 84]], "#5fb0cc", 0); p.stroke([[x - 56, y - 20], [x + 43, y - 20]], 5, "#2f7f9c"); p.poly([[x - 74, y - 104], [x + 50, y - 96], [x + 50, y - 72], [x - 66, y - 80]], "#3f8fae", 8); p.stroke([[x - 34, y - 50], [x - 30, y + 62]], 9, "#f2fbff"); p.rot = keep;
};
export const phoneSmall = (p: Pen, x: number, y: number) => { p.poly([[x - 27, y - 52], [x + 27, y - 52], [x + 27, y + 52], [x - 27, y + 52]], "#2f3340", 8); p.poly([[x - 19, y - 42], [x + 19, y - 42], [x + 19, y + 38], [x - 19, y + 38]], "#8fd6e8", 0); };
export const person = (p: Pen, who: Who, o: Pose = {}) => {
  const D = { ...DEF[who] }; if (o.pale) D.skin = mix(D.skin, "#e9dccb", o.pale); const cr = o.cr ?? 1, step = o.step;
  const { face = {}, turn = 0, lean = 0, tilt = 0, legs = "stand" } = o;
  const H: Blob = { ...headBlob(D.seed, D.a, 0), b: D.b, noise: 0.006, ...D.shape };
  const u = (2 * D.a) / 100 * (who === "rider" ? 1.06 : 1), cx = 500, sit = legs === "sit" || legs === "crouch";
  const hipY = legs === "sit" ? SOLE - 62 : legs === "crouch" ? SOLE - 130 * cr - D.legs * (1 - cr) : SOLE - D.legs + (step === undefined ? 0 : 7 * Math.cos(step * 2 * TAU)), chin = hipY - D.torso, hc = chin - D.b * 0.8;
  const pants = who === "rider" ? "#39455e" : "#4d5b8c";
  // ---------------- legs ----------------
  p.ol = 9; p.rot = null;
  for (const s of [-1, 1]) {
    const hx = cx + s * D.tw * 0.24, st = legs === "walk" && step === undefined ? s * 1 : 0, up = step === undefined ? 0 : Math.max(0, Math.sin((step + (s > 0 ? 0.5 : 0)) * TAU)) * 46;
    const foot: P2 = legs === "sit" ? [cx + s * 205, SOLE - 16] : legs === "crouch" ? [cx + s * (D.tw * 0.27 * (1 - cr) + 92 * cr), SOLE - 16] : [cx + s * (D.tw * 0.27) + (st ? 34 * s : 0), SOLE - 16 - (st > 0 ? 12 : 0) - up];
    const knee: P2 = legs === "sit" ? [cx + s * 150, SOLE - 205] : legs === "crouch" ? [cx + s * (60 + 90 * cr), (hipY + SOLE) / 2 - 120 * cr] : [(hx + foot[0]) / 2 + s * (6 + up * 0.3), (hipY + foot[1]) / 2];
    const pts = sit ? [[hx, hipY] as P2, knee, foot] : bend3([hx, hipY - 10], knee, foot);
    if (who === "lola") { p.line(pts, D.skin, 33); }
    else {
      p.line(pts.slice(-3), D.skin, 28);
      const e = pts[pts.length - 1], q = pts[pts.length - 2], l = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1, cut = Math.min(l - 1, who === "rider" ? 22 : 34);
      const pp: P2[] = [...pts.slice(0, -1), [e[0] - ((e[0] - q[0]) / l) * cut, e[1] - ((e[1] - q[1]) / l) * cut]];
      p.line(pp, pants, who === "rider" ? 54 : 62);
      if (who === "bea") for (let i = 1; i < pp.length; i += 2) for (const k of [-15, 10]) p.dot(pp[i][0] + k + ((i * 7) % 9), pp[i][1] + k * 0.5, 5.5, "#f7d774");
      
    }
    // footwear: boots for Kuya, tsinelas for the others
    if (who === "rider") {
      const b: P2[] = [[foot[0] - 30, foot[1] - 36], [foot[0] + 26, foot[1] - 36], [foot[0] + 30 + s * 16, foot[1] + 2], [foot[0] + 30 + s * 16, foot[1] + 15], [foot[0] - 32 + s * 14, foot[1] + 15], [foot[0] - 32 + s * 10, foot[1]]];
      p.poly(b, "#2f333d", 9); p.stroke([[b[4][0] + 4, foot[1] + 9], [b[3][0] - 4, foot[1] + 9]], 8, "#f1ead8");
    } else {
      p.ell(foot[0] + s * 8, foot[1] + 2, 36, 15, D.skin, 8);
      p.stroke([[foot[0] + s * 8 - 32, foot[1] + 14], [foot[0] + s * 8 + 32, foot[1] + 14]], 15); p.stroke([[foot[0] + s * 8 - 31, foot[1] + 12], [foot[0] + s * 8 + 31, foot[1] + 12]], 8, who === "lola" ? "#8c5a86" : "#3f6fae");
      p.stroke([[foot[0] + s * 8 - 15, foot[1] - 6], [foot[0] + s * 8 + 3, foot[1] + 4], [foot[0] + s * 8 + 21, foot[1] - 6]], 7, who === "lola" ? "#8c5a86" : "#3f6fae");
    }
  }
  // ---------------- torso ----------------
  p.rot = lean ? [rad(lean), cx, hipY] : null;
  const shY = chin + 52, sx = D.tw / 2 - 20;
  const arm = (s: number, tgt: P2 | undefined) => {
    const S: P2 = [cx + s * sx, shY], t = tgt ?? [22, 205], Hd: P2 = [S[0] + s * t[0], S[1] + t[1]], lenA = who === "rider" ? 122 : who === "lola" ? 106 : 108;
    const d = Math.hypot(Hd[0] - S[0], Hd[1] - S[1]), mx = 2 * lenA - 4; if (d > mx) { Hd[0] = S[0] + ((Hd[0] - S[0]) * mx) / d; Hd[1] = S[1] + ((Hd[1] - S[1]) * mx) / d; }
    const E = ik(S, Hd, lenA, t[1] < -20 ? s * 0.9 : -s * 0.9);
    return { S, E, Hd };
  };
  const AL = arm(-1, o.L), AR = arm(1, o.R);
  const drawArm = (A: typeof AL) => {
    const path = bend3(A.S, A.E, A.Hd), n = path.length;
    p.ol = 9; p.line(path, D.skin, 27);
    const k = Math.min(n, Math.ceil(n * (D.sleeveLen > 1 ? 0.9 : D.sleeveLen * 0.55)));
    p.line(path.slice(0, k), D.sleeve, who === "rider" ? 44 : who === "bea" ? 56 : 52);
    if (who === "rider") { const c = path[k - 1]; p.dot(c[0], c[1], 24, INK); p.dot(c[0], c[1], 17, shade(D.sleeve, 0.74)); }
    if (who === "lola") for (const i of [1, 3]) flower(p, path[i][0], path[i][1], 8, "#ffffff");
    if (who === "rider") { const m = Math.floor(n * 0.42); p.band([path[m], path[m + 1]], "#f3efe2", 40, 0); }
    p.dot(A.Hd[0], A.Hd[1], 29, INK); p.dot(A.Hd[0], A.Hd[1], 21, D.skin);
  };
  if (!o.frontL) drawArm(AL); if (!o.frontR) drawArm(AR);
  if (o.bag) { const b: P2[] = [[cx - 158, chin - 24], [cx + 158, chin - 24], [cx + 166, chin + 250], [cx - 166, chin + 250]]; solid(p, b, "#2f7f86", 11); p.poly([[cx - 158, chin - 24], [cx + 158, chin - 24], [cx + 160, chin + 20], [cx - 160, chin + 20]], "#3d9aa1", 8); }
  if (who === "bea") { // chin-length bob: behind the neck and shoulders, moving with the head
    const a = rad(lean), keep = p.rot; p.rot = [rad(lean + tilt), cx, chin, -(chin - hipY) * Math.sin(a), (chin - hipY) * Math.cos(a) - (chin - hipY)];
    const k = turn * 12, L: P2[] = [...qb([cx - 128 - k, hc + 70], [cx - 142 - k, hc - 128], [cx - k, hc - 126], 14), ...qb([cx - k, hc - 126], [cx + 142 - k, hc - 128], [cx + 128 - k, hc + 70], 14), [cx + 146 - k, hc + 104], [cx + 104 - k, hc + 98], [cx + 84 - k, hc + 110], [cx + 40 - k, hc + 84], [cx - 40 - k, hc + 84], [cx - 84 - k, hc + 110], [cx - 104 - k, hc + 98], [cx - 146 - k, hc + 104]];
    solid(p, L, "#33283a", 10); for (const s of [-1, 1]) for (const q of [112, 124]) p.stroke(qb([cx + s * q - k, hc - 20], [cx + s * (q + 4) - k, hc + 40], [cx + s * (q - 2) - k, hc + 84]), 4, "#5d4d66"); p.rot = keep;
  }
  p.line([[cx, chin + 46], [cx, chin - 30]], D.skin, 42);
  const bot = who === "lola" ? (sit ? hipY + 50 : SOLE - 92) : hipY + (who === "bea" ? 44 : 24), top = chin + 14;
  const hw = D.tw / 2, flare = who === "lola" ? 1.42 : who === "bea" ? 1.2 : 1.02;
  const T: P2[] = [
    ...qb([cx + 34, top], [cx + hw * 0.9, top + 4], [cx + hw, top + 62], 8), ...qb([cx + hw, top + 62], [cx + hw * 1.02, (top + bot) / 2], [cx + hw * flare, bot - 16], 10),
    ...qb([cx + hw * flare, bot - 16], [cx, bot + 20], [cx - hw * flare, bot - 16], 20),
    ...qb([cx - hw * flare, bot - 16], [cx - hw * 1.02, (top + bot) / 2], [cx - hw, top + 62], 10), ...qb([cx - hw, top + 62], [cx - hw * 0.9, top + 4], [cx - 34, top], 8),
  ];
  const col = who === "lolo" ? "#efe6cf" : who === "lola" ? "#6fa3bd" : who === "rider" ? "#e8862e" : "#df6f5c";
  p.gradFill(T, col, mul(col, SHC), LIGHT);
  p.clip(T, () => {
    if (who === "lola") {
      const cs = ["#ffffff", "#f6cfd6", "#f3e2a8"]; let row = 0;
      for (let y = top + 30; y < bot + 20; y += 46, row++) for (let j = 0; j < 7; j++) flower(p, cx - 200 + (row % 2) * 33 + j * 66, y + ((j * 7 + row * 5) % 11) - 5, 11, cs[(j + row * 2) % 3]);
      p.stroke([[cx - 200, bot - 22], [cx, bot - 4], [cx + 200, bot - 22]], 12, "#ffffff");
      for (const s of [-1, 1]) p.poly([[cx + s * 30, top - 12], [cx + s * 130, top - 10], [cx + s * 150, top + 150], [cx + s * 74, top + 168], [cx + s * 20, top + 66]], "#f0e2c6", 8); // knitted shawl
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.stroke([[cx + s * (40 + i * 20), top + 14 + i * 4], [cx + s * (52 + i * 22), top + 130 + i * 6]], 2.6, "#cdb98f");
      p.dot(cx, top + 62, 12, INK); p.dot(cx, top + 62, 8, "#c75d6b");
    } else if (who === "rider") {
      p.poly([[cx - 140, top + 96], [cx + 140, top + 96], [cx + 140, top + 126], [cx - 140, top + 126]], "#f3efe2", 5); p.stroke([[cx, top], [cx, bot + 20]], 6); p.stroke([[cx, top + 10], [cx, top + 60]], 3, "#f3efe2");
      for (const s of [-1, 1]) p.poly([[cx + s * 4, top - 8], [cx + s * 62, top - 8], [cx + s * 50, top + 42], [cx + s * 8, top + 34]], "#c96c1d", 7);
      if (o.bag) for (const s of [-1, 1]) p.band([[cx + s * 74, top - 10], [cx + s * 66, bot + 10]], "#2f7f86", 22, 6);
      if (o.wet) for (const [x, y] of [[-60, 150], [44, 170], [-30, 60], [76, 62], [20, 205]]) tear(p, cx + x, top + y, 6);
    } else {
      p.stroke(qb([cx - 38, top - 2], [cx, top + 42], [cx + 38, top - 2]), 11, "#f6e3c0");
      if (who === "bea") { const [x, y] = p.P(cx, top + 112); p.g.save(); p.g.translate(x, y); p.g.rotate(rad(lean)); p.g.textAlign = "center"; p.g.font = "46px 'Lilita One'"; p.g.fillStyle = "#fff4d8"; p.g.fillText("PUYAT", 0, 0); p.g.font = "26px 'Lilita One'"; p.g.fillText("CLUB", 0, 30); p.g.restore(); }
      else { p.stroke([[cx, top + 20], [cx, bot + 20]], 4, "#b9ab86"); for (const s of [-1, 1]) { p.stroke([[cx + s * 30, top + 30], [cx + s * 30, bot]], 7, "#d5c8a4"); p.poly([[cx, top + 20], [cx + s * 44, top - 14], [cx + s * 58, top + 26], [cx + s * 22, top + 48]], "#f8f1de", 7); } }
    }
  });
  p.inkRing(T, 10.5, THICK);
  // ---------------- head ----------------
  const c = Math.cos(rad(lean)), sn = Math.sin(rad(lean)), nx = cx - (chin - hipY) * sn, ny = hipY + (chin - hipY) * c;
  p.rot = [rad(lean + tilt), cx, chin, nx - cx, ny - chin];
  const hairC = who === "lola" || who === "lolo" ? "#d3ced1" : who === "bea" ? "#33283a" : "#2a2226";
  if (who === "lola") { const b = blobPts(cx - turn * 24, hc - D.b * 1.1, { a: 42, b: 34, nTop: 2, nBot: 2, egg: 0, asym: 0, rot: 0, noise: 0.03, seed: 4 }); solid(p, b, hairC, 10); p.arc(cx - turn * 24, hc - D.b * 1.12, 23, 17, 150, 400, 4, "#9d969c"); p.arc(cx - turn * 24, hc - D.b * 1.12, 11, 8, 0, 250, 4, "#9d969c"); }
  for (const s of [-1, 1]) if (s * turn > -0.6) { p.ell(cx + s * (D.a - 1) - turn * 8, hc + 10, 17, 24, D.skin, 8); p.arc(cx + s * (D.a + 1) - turn * 8, hc + 10, 7, 12, s > 0 ? -80 : 100, s > 0 ? 80 : 260, 3.5, mul(D.skin, [0.6, 0.5, 0.5])); if (who === "lola") { p.dot(cx + s * (D.a + 1) - turn * 8, hc + 36, 7.5, INK); p.dot(cx + s * (D.a + 1) - turn * 8, hc + 36, 4.8, "#f2c84b"); } }
  const hp = blobPts(cx, hc, H);
  p.shadedFill(hp, D.skin, mul(D.skin, SHK), LIGHT, D.a);
  p.clip(hp, () => { for (const s of [-1, 1]) { const g = p.g, [x, y] = p.P(cx + s * 31 * u + turn * 15 * u, hc + 17 * u), gr = g.createRadialGradient(x, y, 0, x, y, 15 * u); gr.addColorStop(0, "rgba(214,92,70,.34)"); gr.addColorStop(1, "rgba(214,92,70,0)"); g.fillStyle = gr; g.fillRect(x - 40 * u, y - 40 * u, 80 * u, 80 * u); } });
  p.inkRing(hp, 11, THICK);
  // hair cap: upper head contour + hairline
  const cap = (k: number, cut: number, line: P2[]) => {
    const n = hp.length, up: P2[] = []; for (let i = n / 2; i <= n; i++) { const q = hp[i % n]; if (q[1] < hc + cut) up.push([cx + (q[0] - cx) * k, hc + (q[1] - hc) * k]); }
    const pts = [...up, ...line]; p.shadedFill(pts, hairC, mul(hairC, [0.66, 0.66, 0.74]), LIGHT, D.a, 0.35); p.poly(pts, null, 9);
  };
  const t = turn * 12 * u;
  if (who === "lola") {
    cap(1.05, 2, [[cx + 97, hc - 8], ...qb([cx + 88, hc - 22], [cx + 72 + t, hc - 70], [cx + 20 + t, hc - 80], 8), ...qb([cx + 20 + t, hc - 80], [cx - 60 + t, hc - 76], [cx - 90, hc - 20], 8), [cx - 99, hc - 8]]);
    for (const [a, b, k] of [[[cx + 24 + t, hc - 84], [cx + 52, hc - 100], [cx + 92, hc - 48]], [[cx + 8 + t, hc - 86], [cx - 46, hc - 102], [cx - 90, hc - 50]], [[cx + 16 + t, hc - 92], [cx - 20, hc - 112], [cx - 62, hc - 84]]] as [P2, P2, P2][]) p.stroke(qb(a, b, k), 4.5, "#a29ba1");
  } else if (who === "bea") {
    cap(1.06, -2, [[cx + 102, hc - 8], [cx + 90, hc - 14], ...qb([cx + 90, hc - 20], [cx + 70 + t, hc - 62], [cx + 34 + t, hc - 82], 8), ...qb([cx + 34 + t, hc - 82], [cx - 30 + t, hc - 44], [cx - 92, hc - 22], 10), [cx - 102, hc - 8]]);
    p.stroke(qb([cx - 62, hc - 80], [cx - 30, hc - 102], [cx + 16, hc - 102]), 7, "#6a5a70"); p.stroke([[cx + 62 + t, hc - 62], [cx + 92 + t * 0.4, hc - 44]], 16); p.stroke([[cx + 62 + t, hc - 62], [cx + 92 + t * 0.4, hc - 44]], 8, "#f2b632");
  } else if (who === "lolo") {
    cap(1.05, -8, [[cx + 97, hc - 18], [cx + 84, hc - 40], ...qb([cx + 80, hc - 52], [cx + 50, hc - 92], [cx - 10, hc - 84], 8), ...qb([cx - 10, hc - 84], [cx - 70, hc - 78], [cx - 84, hc - 40], 8), [cx - 97, hc - 18]]);
  } else {
    // soft fringe; hangs lower when wet
    const w = o.wet ? 16 : 0; cap(1.07, -14, [[cx + 94, hc - 24], [cx + 84, hc - 52], [cx + 66 + t, hc - 44 + w], [cx + 46 + t, hc - 72], [cx + 22 + t, hc - 42 + w], [cx + 2 + t, hc - 74], [cx - 24 + t, hc - 44 + w], [cx - 44 + t, hc - 72], [cx - 66 + t, hc - 46 + w], [cx - 84, hc - 52], [cx - 94, hc - 24]]);
    if (o.wet) { tear(p, cx + 22 + t, hc - 12, 5); tear(p, cx - 66 + t, hc - 8, 4.5); }
  }
  drawFace(p, who, D.skin, cx, hc + (who === "rider" ? 2 : 10), u, turn, face);
  if (o.helmet) {
    const up = blobPts(cx, hc - 20, { a: D.a * 1.24, b: D.b * 1.2, nTop: 2.1, nBot: 2.2, egg: 0, asym: 0, rot: 0, noise: 0, seed: 1 }).filter((q) => q[1] < hc - 34);
    const sh = [...up].sort((a, b) => a[0] - b[0]); solid(p, [...sh, [cx + 122, hc - 28], ...qb([cx + 96, hc - 30], [cx + t, hc - 62], [cx - 96, hc - 30], 12), [cx - 122, hc - 28]], "#3a5a9b", 11);
    p.stroke(sh.slice(8, -8).map(([x, y]) => [cx + (x - cx) * 0.2 + 2, y + 6] as P2).slice(0, 2), 2, "#3a5a9b"); p.band(qb([cx - 104, hc - 48], [cx + t, hc - 84], [cx + 104, hc - 48]), "#f3efe2", 15, 5);
    for (const s of [-1, 1]) p.stroke(qb([cx + s * 104, hc - 24], [cx + s * 104, hc + 60], [cx + s * 34, chin + 6]), 9, "#23283a");
  }
  if (o.towel) { p.rot = lean ? [rad(lean), cx, hipY] : null; for (const s of [-1, 1]) p.band(qb([cx + s * 18, chin + 22], [cx + s * 74, chin + 26], [cx + s * 66, chin + 176]), "#fdf3e4", 44, 8); for (const s of [-1, 1]) p.stroke([[cx + s * 46, chin + 152], [cx + s * 86, chin + 150]], 7, "#d2574f"); }
  // ---------------- held things ----------------
  p.rot = lean ? [rad(lean), cx, hipY] : null;
  if (o.item === "phone") phoneSmall(p, AR.Hd[0], AR.Hd[1] - 30);
  if (o.item === "meal") { const a = o.frontL ? AL.Hd : AR.Hd, b = AR.Hd; meal(p, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 6, 1); }
  if (o.item === "pitcher") pitcher(p, AR.Hd[0], AR.Hd[1], o.itemRot ?? 0);
  if (o.item === "spoon") { const [x, y] = AR.Hd; p.stroke([[x + 8, y + 34], [x - 22, y - 62]], 13); p.stroke([[x + 8, y + 34], [x - 22, y - 62]], 6, "#dfe5ea"); p.rot = [rad(-17), x - 28, y - 82]; p.ell(x - 28, y - 82, 17, 25, "#dfe5ea", 6); }
  if (o.frontL) drawArm(AL); if (o.frontR) drawArm(AR);
  p.rot = null;
};

