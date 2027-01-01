// Our own cast: Mama (Aling Cora), Kuya (Jun), Mika and Bantay the dog. Flat ink drawings on a 1000 x 1200 canvas,
// soles at y = 1150, x = 500 is the body axis. Every pose is explicit (hand targets, lean, legs), so animation can key it.
import { Pen, INK, blobPts, headBlob, thickAngle, mul, mix, shade, Blob } from "../../templates/bridge/toon";
export type P2 = [number, number];
export const CW = 1000, CH = 1200, SOLE = 1150, SU = 0.0022; // metres per unit
const TAU = Math.PI * 2, rad = (d: number) => (d * Math.PI) / 180;
const SHK: [number, number, number] = [0.86, 0.76, 0.76], SHC: [number, number, number] = [0.68, 0.68, 0.78];
const LIGHT = rad(-125), THICK = thickAngle(LIGHT);
const WHITE = "#fffaf0";

export type Who = "mama" | "kuya" | "mika";
type Def = { skin: string; a: number; b: number; torso: number; legs: number; tw: number; seed: number; sleeve: string; sleeveLen: number; shape: Partial<Blob> };
const DEF: Record<Who, Def> = {
  mama: { skin: "#c98d5f", a: 112, b: 104, torso: 235, legs: 235, tw: 205, seed: 4, sleeve: "#8d5a9e", sleeveLen: 0.5, shape: { egg: 0.1, nTop: 2.0, nBot: 2.4, asym: 0, rot: 0 } },
  kuya: { skin: "#a9693f", a: 96, b: 120, torso: 255, legs: 330, tw: 196, seed: 2, sleeve: "#8f959c", sleeveLen: 2, shape: { egg: -0.02, nTop: 2.3, nBot: 2.9, asym: 0, rot: 0 } },
  mika: { skin: "#d39a68", a: 108, b: 106, torso: 215, legs: 275, tw: 178, seed: 5, sleeve: "#f2b632", sleeveLen: 0.85, shape: { egg: -0.17, nTop: 2.1, nBot: 2.0, asym: 0, rot: 0 } },
};
export type Mouth = "flat" | "smile" | "soft" | "frown" | "gasp" | "shout" | "laughcry" | "grit" | "wobble" | "talk";
export type Face = { look?: P2; lid?: number; squeeze?: boolean; wide?: number; brow?: [number, number]; mouth?: Mouth; tears?: number; sweat?: boolean; lower?: number; open?: number; dazed?: number };
export type Item = "plate" | "pan" | "sack" | "cement" | "phone" | null;
export type Pose = {
  face?: Face; turn?: number; lean?: number; tilt?: number; legs?: "stand" | "walk" | "sit" | "crouch";
  /** hand targets relative to each shoulder; x is outward-positive, y down */
  L?: P2; R?: P2; item?: Item; itemRot?: number; frontL?: boolean; frontR?: boolean; mask?: boolean; hood?: boolean; bump?: boolean;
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

const drawFace = (p: Pen, who: Who, skin: string, cx: number, cy: number, u: number, turn: number, f: Face, mask: boolean) => {
  const fx = cx + turn * 15 * u, dark = mul(skin, [0.62, 0.5, 0.5]);
  const look = f.look ?? [0, 0], lid = f.lid ?? 0.18, wide = f.wide ?? 1, [bi, bo] = f.brow ?? [0, 0];
  const ey = cy + (who === "mama" ? -1 : 0) * u, rx = (who === "mika" ? 11.5 : 10) * u * (0.92 + 0.08 * wide), ry = (who === "mika" ? 13.5 : 11.5) * u * wide;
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
      if (who === "mika") p.stroke([[ex + s * hw, ty], [ex + s * (hw + 5 * u), ty - 4 * u]], 3 * u);
    }
    // brows: inner / outer offsets
    const by = ey - ry - 7.5 * u, bc = who === "mama" ? "#5b4a4a" : INK, bw = (who === "kuya" ? 6.4 : 4.4) * u;
    const a: P2 = [ex - s * 10 * u, by + bi * u], b: P2 = [ex + s * 11 * u, by + 2 * u + bo * u];
    p.stroke(qb(a, [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 2.5 * u], b), bw, bc);
    if (who === "kuya" && s > 0 && !mask) p.stroke([[ex + 5 * u, by - 6 * u], [ex + 1.5 * u, by + 7 * u]], 2.6 * u, "#dba27c"); // brow scar
    if (who === "mama") {
      p.stroke(qb([ex - 7 * u, ey + ry + 4 * u], [ex, ey + ry + 7 * u], [ex + 7 * u, ey + ry + 4 * u]), 1.7 * u, dark);
      for (const k of [-1, 1]) p.stroke([[ex + s * (w + 3.5 * u), ey + k * 2 * u], [ex + s * (w + 8.5 * u), ey + k * 5 * u]], 1.7 * u, dark);
    }
    if (f.tears) {
      const ty = ey + ry;
      p.stroke(qb([ex + s * 3 * u, ty], [ex + s * 7 * u, ty + 10 * u], [ex + s * 6 * u, ty + (10 + 16 * f.tears) * u]), 5 * u, "#a9defa");
      tear(p, ex + s * 6 * u, ty + (14 + 18 * f.tears) * u, 4.6 * u);
    }
  }
  if (mask) return;
  // small rounded nose, one nostril wing each side
  const nx = fx + turn * 5 * u, ny = cy + 15.5 * u;
  p.stroke(qb([nx - 6.5 * u, ny - 1 * u], [nx, ny + 6.5 * u], [nx + 6.5 * u, ny - 1 * u]), 2.7 * u, mix(dark, INK, 0.45));
  const mx = fx + turn * 3 * u, my = cy + (who === "kuya" ? 34 : 29.5) * u, w = 3.4 * u, MO = "#5c1c26";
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
  if (who === "mama") for (const s of [-1, 1]) p.stroke(qb([mx + s * 17 * u, my - 9 * u], [mx + s * 21 * u, my - 2 * u], [mx + s * 18.5 * u, my + 4 * u]), 1.9 * u, dark);
  if (who === "kuya") for (let i = 0; i < 26; i++) { const t = i / 25, a = Math.PI * (0.12 + 0.76 * t), R = i % 2 ? 1 : 0.88; p.dot(cx + Math.cos(a) * 34 * u * R, cy + 22 * u + Math.sin(a) * 27 * u * R, 1 * u, mix(skin, INK, 0.5)); }
  if (f.sweat) { tear(p, cx + 38 * u, cy - 20 * u, 4.2 * u); tear(p, cx - 36 * u, cy + 4 * u, 3.4 * u); }
};

/** covered plate: food plate with a second plate turned over it; (x, y) = bottom centre */
export const plate = (p: Pen, x: number, y: number, s = 1) => {
  solid(p, [...qb([x - 92 * s, y - 20 * s], [x, y + 20 * s], [x + 92 * s, y - 20 * s]), ...qb([x + 92 * s, y - 20 * s], [x, y - 34 * s], [x - 92 * s, y - 20 * s])], "#f4f1e6", 7 * s);
  for (let i = -3; i <= 3; i++) p.dot(x + i * 22 * s, y - 15 * s - Math.abs(i) * 1.2 * s + 2, 5 * s, "#4f83c4");
  const dome: P2[] = [...qb([x - 74 * s, y - 27 * s], [x - 62 * s, y - 84 * s], [x - 22 * s, y - 86 * s]), [x + 22 * s, y - 86 * s], ...qb([x + 22 * s, y - 86 * s], [x + 62 * s, y - 84 * s], [x + 74 * s, y - 27 * s])];
  solid(p, dome, "#e6ecef", 7 * s);
  p.stroke(qb([x - 56 * s, y - 46 * s], [x - 48 * s, y - 72 * s], [x - 24 * s, y - 76 * s]), 5 * s, "#ffffff");
  p.stroke([[x - 68 * s, y - 38 * s], [x + 68 * s, y - 38 * s]], 6 * s, "#d2574f");
};
export const pan = (p: Pen, hx: number, hy: number, rot: number) => {
  const keep = p.rot; p.rot = [rad(rot), hx, hy];
  p.band([[hx, hy + 34], [hx, hy - 92]], "#7d4a2c", 20, 7, "round");
  p.ell(hx, hy - 182, 98, 94, "#4b4d57", 11); p.ell(hx, hy - 182, 78, 74, "#33343d", 5);
  p.arc(hx, hy - 182, 62, 58, 190, 262, 9, "#8a8f9d"); p.dot(hx, hy + 24, 4.5, INK);
  p.rot = keep;
};
export const sack = (p: Pen, x: number, y: number, cement = false) => {
  const b = blobPts(x, y, { a: 150, b: 176, nTop: 3.2, nBot: 3.4, egg: 0.05, asym: 0.03, rot: rad(-4), noise: 0.018, seed: 8 });
  for (const k of [-1, 1]) { const ear: P2[] = [[x + k * 84, y - 166], [x + k * 142, y - 204], [x + k * 128, y - 128]]; p.poly(ear, "#dccb9f", 8); }
  solid(p, b, cement ? "#b9b4a8" : "#efe2c0", 11);
  p.clip(b, () => {
    for (const k of [-1, 1]) p.stroke([[x + k * 116, y - 190], [x + k * 122, y + 190]], 11, "#4b8a5e");
    for (let i = 0; i < 9; i++) p.stroke([[x - 128, y - 150 + i * 38], [x + 128, y - 146 + i * 38]], 1.6, "#d8c79d");
    p.g.save(); p.g.fillStyle = "#2f6b45"; p.g.textAlign = "center"; p.g.font = `${cement ? 42 : 64}px Lilita One`; p.g.fillText(cement ? "SEMENTO" : "BIGAS", x, y - 18);
    p.g.font = "34px Lilita One"; p.g.fillStyle = "#b8452f"; p.g.fillText(cement ? "40 KILO" : "25 KILO", x, y + 28); p.g.restore();
  });
};

const phoneSmall = (p: Pen, x: number, y: number) => { p.poly([[x - 27, y - 52], [x + 27, y - 52], [x + 27, y + 52], [x - 27, y + 52]], "#2f3340", 8); p.poly([[x - 19, y - 42], [x + 19, y - 42], [x + 19, y + 38], [x - 19, y + 38]], "#8fd6e8", 0); };
export const person = (p: Pen, who: Who, o: Pose = {}) => {
  const D = { ...DEF[who] }; if (o.pale) D.skin = mix(D.skin, "#e9dccb", o.pale); const cr = o.cr ?? 1, step = o.step;
  const { face = {}, turn = 0, lean = 0, tilt = 0, legs = "stand", mask = false } = o, hood = o.hood ?? mask;
  const H: Blob = { ...headBlob(D.seed, D.a, 0), b: D.b, noise: 0.006, ...D.shape };
  const u = (2 * D.a) / 100 * (who === "kuya" ? 1.06 : 1), cx = 500, sit = legs === "sit" || legs === "crouch";
  const hipY = legs === "sit" ? SOLE - 62 : legs === "crouch" ? SOLE - 130 * cr - D.legs * (1 - cr) : SOLE - D.legs + (step === undefined ? 0 : 7 * Math.cos(step * 2 * TAU)), chin = hipY - D.torso, hc = chin - D.b * 0.8;
  const pants = who === "kuya" ? "#3f5878" : "#79b7c9";
  // ---------------- legs ----------------
  p.ol = 9; p.rot = null;
  for (const s of [-1, 1]) {
    const hx = cx + s * D.tw * 0.24, st = legs === "walk" && step === undefined ? s * 1 : 0, up = step === undefined ? 0 : Math.max(0, Math.sin((step + (s > 0 ? 0.5 : 0)) * TAU)) * 46;
    const foot: P2 = legs === "sit" ? [cx + s * 205, SOLE - 16] : legs === "crouch" ? [cx + s * (D.tw * 0.27 * (1 - cr) + 92 * cr), SOLE - 16] : [cx + s * (D.tw * 0.27) + (st ? 34 * s : 0), SOLE - 16 - (st > 0 ? 12 : 0) - up];
    const knee: P2 = legs === "sit" ? [cx + s * 150, SOLE - 205] : legs === "crouch" ? [cx + s * (60 + 90 * cr), (hipY + SOLE) / 2 - 120 * cr] : [(hx + foot[0]) / 2 + s * (6 + up * 0.3), (hipY + foot[1]) / 2];
    const pts = sit ? [[hx, hipY] as P2, knee, foot] : bend3([hx, hipY - 10], knee, foot);
    if (who === "mama") { p.line(pts, D.skin, 33); }
    else {
      p.line(pts.slice(-3), D.skin, 28);
      const e = pts[pts.length - 1], q = pts[pts.length - 2], l = Math.hypot(e[0] - q[0], e[1] - q[1]) || 1, cut = Math.min(l - 1, who === "kuya" ? 22 : 34);
      const pp: P2[] = [...pts.slice(0, -1), [e[0] - ((e[0] - q[0]) / l) * cut, e[1] - ((e[1] - q[1]) / l) * cut]];
      p.line(pp, pants, who === "kuya" ? 54 : 62);
      if (who === "mika") for (let i = 1; i < pp.length; i += 2) for (const k of [-15, 10]) p.dot(pp[i][0] + k + ((i * 7) % 9), pp[i][1] + k * 0.5, 5.5, "#ffffff");
      if (who === "kuya") { p.dot(knee[0] + 6, knee[1] + 8, 14, "#b9bdbd"); p.dot(knee[0] - 9, knee[1] + 30, 8, "#b9bdbd"); }
    }
    // footwear: boots for Kuya, tsinelas for the others
    if (who === "kuya") {
      const b: P2[] = [[foot[0] - 30, foot[1] - 36], [foot[0] + 26, foot[1] - 36], [foot[0] + 30 + s * 16, foot[1] + 2], [foot[0] + 30 + s * 16, foot[1] + 15], [foot[0] - 32 + s * 14, foot[1] + 15], [foot[0] - 32 + s * 10, foot[1]]];
      p.poly(b, "#8a6138", 9); p.stroke([[b[4][0] + 4, foot[1] + 9], [b[3][0] - 4, foot[1] + 9]], 8, "#4d3422");
    } else {
      p.ell(foot[0] + s * 8, foot[1] + 2, 36, 15, D.skin, 8);
      p.stroke([[foot[0] + s * 8 - 32, foot[1] + 14], [foot[0] + s * 8 + 32, foot[1] + 14]], 15); p.stroke([[foot[0] + s * 8 - 31, foot[1] + 12], [foot[0] + s * 8 + 31, foot[1] + 12]], 8, who === "mama" ? "#d2574f" : "#3f8f86");
      p.stroke([[foot[0] + s * 8 - 15, foot[1] - 6], [foot[0] + s * 8 + 3, foot[1] + 4], [foot[0] + s * 8 + 21, foot[1] - 6]], 7, who === "mama" ? "#d2574f" : "#3f8f86");
    }
  }
  // ---------------- torso ----------------
  p.rot = lean ? [rad(lean), cx, hipY] : null;
  const shY = chin + 52, sx = D.tw / 2 - 20;
  const arm = (s: number, tgt: P2 | undefined) => {
    const S: P2 = [cx + s * sx, shY], t = tgt ?? [22, 205], Hd: P2 = [S[0] + s * t[0], S[1] + t[1]], lenA = who === "kuya" ? 122 : who === "mama" ? 106 : 108;
    const d = Math.hypot(Hd[0] - S[0], Hd[1] - S[1]), mx = 2 * lenA - 4; if (d > mx) { Hd[0] = S[0] + ((Hd[0] - S[0]) * mx) / d; Hd[1] = S[1] + ((Hd[1] - S[1]) * mx) / d; }
    const E = ik(S, Hd, lenA, t[1] < -20 ? s * 0.9 : -s * 0.9);
    return { S, E, Hd };
  };
  const AL = arm(-1, o.L), AR = arm(1, o.R);
  const drawArm = (A: typeof AL) => {
    const path = bend3(A.S, A.E, A.Hd), n = path.length;
    p.ol = 9; p.line(path, D.skin, 27);
    const k = Math.min(n, Math.ceil(n * (D.sleeveLen > 1 ? 0.9 : D.sleeveLen * 0.55)));
    p.line(path.slice(0, k), D.sleeve, who === "kuya" ? 44 : who === "mika" ? 56 : 52);
    if (who === "kuya") { const c = path[k - 1]; p.dot(c[0], c[1], 24, INK); p.dot(c[0], c[1], 17, shade(D.sleeve, 0.74)); }
    if (who === "mama") for (const i of [1, 3]) flower(p, path[i][0], path[i][1], 8, "#f0a8bd");
    p.dot(A.Hd[0], A.Hd[1], 29, INK); p.dot(A.Hd[0], A.Hd[1], 21, D.skin);
  };
  if (!o.frontL) drawArm(AL); if (!o.frontR) drawArm(AR);
  if (who === "mika") { // ponytail behind the shoulder
    const px = cx - turn * 30 + 96, t = blobPts(px + 34, hc + 52, { a: 42, b: 118, nTop: 2, nBot: 1.6, egg: -0.1, asym: 0.1, rot: rad(-16), noise: 0.02, seed: 3 });
    solid(p, t, "#3a2530", 10);
  }
  if (who === "kuya" && !hood) { const h = blobPts(cx, chin + 24, { a: 116, b: 58, nTop: 2.1, nBot: 2.4, egg: 0, asym: 0, rot: 0, noise: 0.01, seed: 6 }); solid(p, h, "#777d85", 10); }
  p.line([[cx, chin + 46], [cx, chin - 30]], D.skin, 42);
  const bot = who === "mama" ? (sit ? hipY + 50 : SOLE - 92) : hipY + (who === "mika" ? 44 : 24), top = chin + 14;
  const hw = D.tw / 2, flare = who === "mama" ? 1.42 : who === "mika" ? 1.2 : 1.02;
  const T: P2[] = [
    ...qb([cx + 34, top], [cx + hw * 0.9, top + 4], [cx + hw, top + 62], 8), ...qb([cx + hw, top + 62], [cx + hw * 1.02, (top + bot) / 2], [cx + hw * flare, bot - 16], 10),
    ...qb([cx + hw * flare, bot - 16], [cx, bot + 20], [cx - hw * flare, bot - 16], 20),
    ...qb([cx - hw * flare, bot - 16], [cx - hw * 1.02, (top + bot) / 2], [cx - hw, top + 62], 10), ...qb([cx - hw, top + 62], [cx - hw * 0.9, top + 4], [cx - 34, top], 8),
  ];
  const col = who === "mama" ? "#8d5a9e" : who === "kuya" ? "#8f959c" : "#f2b632";
  p.gradFill(T, col, mul(col, SHC), LIGHT);
  p.clip(T, () => {
    if (who === "mama") {
      const cs = ["#f0a8bd", "#f6e3c0", "#9fd3c0"]; let row = 0;
      for (let y = top + 30; y < bot + 20; y += 46, row++) for (let j = 0; j < 7; j++) flower(p, cx - 200 + (row % 2) * 33 + j * 66, y + ((j * 7 + row * 5) % 11) - 5, 11, cs[(j + row * 2) % 3]);
      p.stroke([[cx - 200, bot - 22], [cx, bot - 4], [cx + 200, bot - 22]], 12, "#f6e3c0");
      p.stroke(qb([cx - 40, top - 4], [cx, top + 62], [cx + 40, top - 4]), 12, "#f6e3c0");
    } else if (who === "kuya") {
      const pk: P2[] = [[cx - 62, bot - 92], [cx + 62, bot - 92], [cx + 88, bot - 18], [cx - 88, bot - 18]]; p.poly(pk, "#838990", 6);
      for (const [x, y, r] of [[-60, 130, 17], [-42, 148, 10], [64, 96, 12], [30, 212, 15], [52, 226, 8]]) p.dot(cx + x, top + y, r, "#c9cccb");
      for (const s of [-1, 1]) { p.stroke([[cx + s * 20, top + 18], [cx + s * 25, top + 88]], 7, "#eceade"); p.dot(cx + s * 25, top + 92, 6, "#eceade"); }
    } else {
      p.stroke(qb([cx - 38, top - 2], [cx, top + 42], [cx + 38, top - 2]), 11, "#c98d1f");
      const y = top + 106; // a sleepy rooster print: quiet plant for the "Dubai" rooster line
      p.ell(cx, y + 8, 33, 27, "#fff3d6", 5); p.ell(cx + 27, y - 20, 16, 17, "#fff3d6", 5); p.poly([[cx + 41, y - 22], [cx + 57, y - 16], [cx + 41, y - 11]], "#e8792b", 4);
      for (const k of [-8, 2, 12]) p.dot(cx + 24 + k * 0.8, y - 39 + Math.abs(k - 2) * 0.35, 7.5, "#d2423b"); p.dot(cx + 31, y - 22, 3, INK);
      p.poly([[cx - 26, y + 2], [cx - 58, y - 30], [cx - 50, y + 4], [cx - 62, y + 18], [cx - 28, y + 18]], "#3f8f86", 5);
    }
  });
  p.inkRing(T, 10.5, THICK);
  // ---------------- head ----------------
  const c = Math.cos(rad(lean)), sn = Math.sin(rad(lean)), nx = cx - (chin - hipY) * sn, ny = hipY + (chin - hipY) * c;
  p.rot = [rad(lean + tilt), cx, chin, nx - cx, ny - chin];
  const hairC = who === "mama" ? "#6d6670" : who === "mika" ? "#3a2530" : "#2b2024";
  if (who === "mama") { const b = blobPts(cx - turn * 24, hc - D.b * 1.12, { a: 50, b: 42, nTop: 2, nBot: 2, egg: 0, asym: 0, rot: 0, noise: 0.03, seed: 4 }); solid(p, b, hairC, 10); p.arc(cx - turn * 24, hc - D.b * 1.12, 27, 21, 150, 400, 4, "#a9a3ab"); p.arc(cx - turn * 24, hc - D.b * 1.12, 13, 10, 0, 250, 4, "#a9a3ab"); }
  if (who === "mika") { const b = blobPts(cx - turn * 12, hc - 10, { ...H, a: D.a * 1.12, b: D.b * 1.1, seed: 9 }); solid(p, b, hairC, 10); }
  if (hood) { const b = blobPts(cx, hc - 2, { a: D.a * 1.26, b: D.b * 1.18, nTop: 1.8, nBot: 2.6, egg: 0.02, asym: 0, rot: 0, noise: 0.008, seed: 7 }); solid(p, b, "#8f959c", 11); const i = blobPts(cx + turn * 6, hc + 6, { a: D.a * 1.08, b: D.b * 1.05, nTop: 2, nBot: 2.6, egg: 0, asym: 0, rot: 0, noise: 0.008, seed: 7 }); p.poly(i, "#4b4f58", 5); }

  if (!hood) for (const s of [-1, 1]) if (s * turn > -0.6) { p.ell(cx + s * (D.a - 1) - turn * 8, hc + 10, 17, 24, D.skin, 8); p.arc(cx + s * (D.a + 1) - turn * 8, hc + 10, 7, 12, s > 0 ? -80 : 100, s > 0 ? 80 : 260, 3.5, mul(D.skin, [0.6, 0.5, 0.5])); if (who === "mama") { p.dot(cx + s * (D.a + 1) - turn * 8, hc + 36, 7.5, INK); p.dot(cx + s * (D.a + 1) - turn * 8, hc + 36, 4.8, "#f2c84b"); } }
  const hp = blobPts(cx, hc, H);
  p.shadedFill(hp, D.skin, mul(D.skin, SHK), LIGHT, D.a);
  p.clip(hp, () => { if (who !== "kuya") for (const s of [-1, 1]) { const g = p.g, [x, y] = p.P(cx + s * 31 * u + turn * 15 * u, hc + 17 * u), gr = g.createRadialGradient(x, y, 0, x, y, 15 * u); gr.addColorStop(0, "rgba(214,92,70,.34)"); gr.addColorStop(1, "rgba(214,92,70,0)"); g.fillStyle = gr; g.fillRect(x - 40 * u, y - 40 * u, 80 * u, 80 * u); } });
  p.inkRing(hp, 11, THICK);
  // hair cap: upper head contour + hairline
  const cap = (k: number, cut: number, line: P2[]) => {
    const n = hp.length, up: P2[] = []; for (let i = n / 2; i <= n; i++) { const q = hp[i % n]; if (q[1] < hc + cut) up.push([cx + (q[0] - cx) * k, hc + (q[1] - hc) * k]); }
    const pts = [...up, ...line]; p.shadedFill(pts, hairC, mul(hairC, [0.66, 0.66, 0.74]), LIGHT, D.a, 0.35); p.poly(pts, null, 9);
  };
  const t = turn * 12 * u;
  if (who === "mama") {
    cap(1.05, 2, [[cx + 97, hc - 8], ...qb([cx + 88, hc - 22], [cx + 72 + t, hc - 70], [cx + 20 + t, hc - 80], 8), ...qb([cx + 20 + t, hc - 80], [cx - 60 + t, hc - 76], [cx - 90, hc - 20], 8), [cx - 99, hc - 8]]);
    for (const [a, b, k] of [[[cx + 24 + t, hc - 84], [cx + 52, hc - 100], [cx + 92, hc - 48]], [[cx + 8 + t, hc - 86], [cx - 46, hc - 102], [cx - 90, hc - 50]], [[cx + 16 + t, hc - 92], [cx - 20, hc - 112], [cx - 62, hc - 84]]] as [P2, P2, P2][]) p.stroke(qb(a, b, k), 4.5, "#b9b3ba");
  } else if (who === "mika") {
    const b: P2[] = []; const xs = [98, 70, 52, 30, 12, -12, -30, -54, -72, -98], ys = [6, -34, -62, -38, -66, -40, -68, -36, -58, 6];
    xs.forEach((x, i) => b.push([cx + x + (Math.abs(x) < 90 ? t * 0.8 : 0), hc + ys[i]])); cap(1.06, 8, b);
    p.stroke(qb([cx - 58, hc - 84], [cx - 30, hc - 104], [cx + 12, hc - 104]), 7, "#6b4757");
  } else if (!hood) {
    const line: P2[] = [[cx + 92, hc - 30], [cx + 82, hc - 58], [cx + 58 + t, hc - 78], [cx + 34 + t, hc - 66], [cx + 8 + t, hc - 82], [cx - 22 + t, hc - 68], [cx - 50 + t, hc - 80], [cx - 80, hc - 56], [cx - 92, hc - 30]];
    cap(1.06, -18, line);
    for (const [x, y, dx] of [[-46, -112, -16], [-16, -126, -4], [20, -126, 14], [50, -110, 22]]) { p.poly([[cx + x - 18, hc + y + 16], [cx + x + dx, hc + y - 20], [cx + x + 20, hc + y + 16]], hairC, 0); p.stroke([[cx + x - 18, hc + y + 10], [cx + x + dx, hc + y - 20], [cx + x + 20, hc + y + 10]], 9); }
  }
  if (hood) p.clip(hp, () => { const f: P2[] = [[cx - 120, hc - 150], [cx + 120, hc - 150], [cx + 100, hc - 52], [cx + 62 + t, hc - 76], [cx + 40 + t, hc - 50], [cx + 6 + t, hc - 78], [cx - 20 + t, hc - 48], [cx - 52 + t, hc - 74], [cx - 100, hc - 46]]; p.poly(f, hairC, 9); });
  drawFace(p, who, D.skin, cx, hc + (who === "kuya" ? 2 : 10), u, turn, face, mask);
  if (mask) {
    const m: P2[] = [...qb([cx - D.a * 1.0, hc + 24], [cx + turn * 20, hc + 38], [cx + D.a * 1.0, hc + 24], 12), ...qb([cx + D.a * 1.0, hc + 24], [cx + D.a * 0.98, hc + D.b * 1.0], [cx + 8, hc + D.b * 1.24], 10), ...qb([cx + 8, hc + D.b * 1.24], [cx - D.a * 0.95, hc + D.b * 1.0], [cx - D.a * 1.0, hc + 24], 10)];
    solid(p, m, "#a53f3a", 10);
    p.clip(m, () => { for (let i = 0; i < 5; i++) for (let j = 0; j < 4; j++) p.dot(cx - 80 + i * 40 + (j % 2) * 20, hc + 52 + j * 26, 5, "#f0ddc0"); });
    p.stroke(qb([cx - 50, hc + 60], [cx, hc + 84], [cx + 40, hc + 62]), 5, "#6e2426");
  }
  if (o.bump) { const bx = cx + 34, by = hc - D.b * 1.06; p.ell(bx, by, 36, 32, "#d9795f", 9); p.arc(bx - 5, by - 3, 20, 17, 190, 270, 6, "#f5b79d");
    const k = p.rot; p.band([[bx - 22, by + 8], [bx + 24, by - 4]], "#f1d9b0", 15, 4, "round"); p.band([[bx - 6, by - 16], [bx + 8, by + 20]], "#f1d9b0", 15, 4, "round"); p.rot = k; }
  // ---------------- held things ----------------
  p.rot = lean ? [rad(lean), cx, hipY] : null;
  if (o.item === "sack" || o.item === "cement") sack(p, cx + 6, shY + 150, o.item === "cement");
  if (o.item === "phone") phoneSmall(p, AR.Hd[0], AR.Hd[1] - 30);
  if (o.item === "plate") { const a = o.frontL ? AL.Hd : AR.Hd, b = AR.Hd; plate(p, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 2, 0.98); }
  if (o.item === "pan") pan(p, AR.Hd[0], AR.Hd[1], o.itemRot ?? 0);
  if (o.frontL) drawArm(AL); if (o.frontR) drawArm(AR);
  p.rot = null;
};

/** Bantay, a brown aspin, sitting three-quarter front; same canvas, soles at 1150 */
export const dog = (p: Pen, o: { wag?: number; look?: P2; happy?: boolean } = {}) => {
  const C = "#c07c43", W = "#f3e2c4", x = 500, wag = o.wag ?? 0.4, look = o.look ?? [0, 0];
  p.rot = null; p.ol = 9;
  p.line(qb([x + 96, 1105], [x + 196, 1090], [x + 178 + wag * 50, 968]), C, 25);
  const body = blobPts(x, 1030, { a: 108, b: 122, nTop: 2, nBot: 2.6, egg: 0.16, asym: 0, rot: 0, noise: 0.01, seed: 3 }); solid(p, body, C, 10);
  p.clip(body, () => p.ell(x, 1040, 50, 92, W, 0));
  for (const s of [-1, 1]) { p.ell(x + s * 94, 1116, 44, 30, C, 9); p.line([[x + s * 36, 1060], [x + s * 38, 1126]], C, 34); p.ell(x + s * 41, 1134, 29, 16, W, 8); }
  for (const s of [-1, 1]) { const e: P2[] = s < 0 ? [[x - 46, 838], [x - 104, 748], [x - 120, 862]] : [[x + 46, 836], [x + 112, 770], [x + 150, 826], [x + 104, 872]]; p.poly(e, shade(C, 0.72), 9); }
  const hd = blobPts(x, 890, { a: 108, b: 92, nTop: 2.1, nBot: 2.2, egg: -0.06, asym: 0, rot: 0, noise: 0.008, seed: 5 }); p.shadedFill(hd, C, mul(C, SHK), LIGHT, 108);
  p.clip(hd, () => p.poly([[x - 18, 790], [x + 18, 790], [x + 26, 880], [x - 26, 880]], W, 0)); p.inkRing(hd, 10, THICK);
  p.ell(x, 932, 55, 39, W, 8); p.ell(x, 908, 21, 14, INK, 0); p.dot(x - 6, 904, 4, "#ffffff");
  for (const s of [-1, 1]) { p.ell(x + s * 45, 874, 16, 19, WHITE, 6); p.dot(x + s * 45 + look[0] * 6, 876 + look[1] * 6, 10.5); p.dot(x + s * 45 + look[0] * 6 - 4, 871 + look[1] * 6, 3.5, "#ffffff"); p.stroke(qb([x + s * 30, 843], [x + s * 46, 834], [x + s * 60, 846]), 7); }
  if (o.happy) { p.poly([...qb([x - 16, 944], [x, 952], [x + 16, 944]), ...qb([x + 17, 944], [x + 14, 992], [x, 992]), ...qb([x, 992], [x - 14, 992], [x - 17, 944])], "#e0717a", 6); }
  p.stroke([...qb([x - 30, 936], [x - 14, 952], [x, 938]), ...qb([x, 938], [x + 14, 952], [x + 30, 936])], 7);
  p.band([[x - 68, 972], [x, 992], [x + 68, 972]], "#3f8f86", 17, 5, "round"); p.ell(x, 1008, 14, 14, "#f2c84b", 6);
};
