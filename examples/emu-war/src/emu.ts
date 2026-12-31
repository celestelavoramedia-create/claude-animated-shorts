// Our own emu, drawn with the same Pen as the people. Design space 1000 x 1000, soles at y = 975, facing screen-right.
import { Pen, INK, blobPts, mul, mix, thickAngle } from "./toon";
type P2 = [number, number];
const D = Math.PI / 180;
export type EmuOpts = {
  phase?: number | null;               // run cycle 0..1, null = standing
  head?: "side" | "front";             // front = staring into the lens
  lid?: number;                        // 0 open .. 1 shut; ~.35 = deadpan
  mad?: boolean; hat?: number | null;  // hat: 0 = on the head, >0 = that many units above it
  neck?: number;                       // degrees of forward lean
  look?: number; tilt?: number; light?: number; seed?: number; open?: number;
};
const FEATHER = "#8d5f3b", FEATHER_D = "#4d2f33", NECK = "#6f9db5", BEAK = "#4a4152", LEG = "#8b7466";
const spikes = (pts: P2[], amp: number, from: number, to: number, seed: number): P2[] => {
  // shaggy lower/back edge: every second contour point pushed outward inside the [from, to] angle range
  let cx = 0, cy = 0; for (const [x, y] of pts) { cx += x / pts.length; cy += y / pts.length; }
  return pts.map(([x, y], i) => {
    const a = ((Math.atan2(y - cy, x - cx) / D) + 360) % 360;
    if (a < from || a > to || i % 2) return [x, y] as P2;
    const k = amp * (0.7 + 0.6 * Math.abs(Math.sin(i * 12.9 + seed))), l = Math.hypot(x - cx, y - cy);
    return [x + ((x - cx) / l) * k - k * 0.35, y + ((y - cy) / l) * k + k * 0.2] as P2;
  });
};
/** leg with the ankle bending BACKWARD like a real bird */
const joint = (h: P2, f: P2, l1: number, l2: number): P2 => {
  const dx = f[0] - h[0], dy = f[1] - h[1], d = Math.min(Math.hypot(dx, dy), l1 + l2 - 1);
  const a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), k = Math.atan2(dy, dx) + a;
  return [h[0] + l1 * Math.cos(k), h[1] + l1 * Math.sin(k)];
};
const slouch = (p: Pen, x: number, y: number, s: number) => {
  p.poly([[x - 62 * s, y], [x - 60 * s, y - 44 * s], [x - 42 * s, y - 74 * s], [x - 8 * s, y - 66 * s], [x + 18 * s, y - 76 * s], [x + 50 * s, y - 66 * s], [x + 62 * s, y - 38 * s], [x + 62 * s, y]], "#b5935a", 8);
  p.clip([[x - 62 * s, y], [x - 61 * s, y - 40 * s], [x + 62 * s, y - 40 * s], [x + 62 * s, y]], () => p.band([[x - 80 * s, y - 14 * s], [x + 80 * s, y - 14 * s]], "#6b2f2a", 20 * s, 4));
  p.poly([[x - 122 * s, y + 14 * s], [x - 62 * s, y - 8 * s], [x + 66 * s, y - 8 * s], [x + 94 * s, y - 56 * s], [x + 110 * s, y - 50 * s], [x + 92 * s, y + 8 * s], [x + 36 * s, y + 18 * s], [x - 60 * s, y + 20 * s]], "#94743f", 8);
};
export const drawEmu = (p: Pen, o: EmuOpts) => {
  const { phase = null, head = "side", lid = 0.35, mad = false, hat = null, neck = 0, look = 0, tilt = 0, light = -120 * D, seed = 1, open = 0 } = o;
  const run = phase !== null, ph = phase ?? 0, thick = thickAngle(light), tau = Math.PI * 2;
  const bob = run ? 20 * Math.cos(2 * tau * ph) : 0, hy = 560 + bob + (run ? 18 : 0);
  p.rot = null;
  // ---- legs ----
  const leg = (off: number, near: boolean) => {
    const h: P2 = [near ? 410 : 450, hy];
    let f: P2 = [near ? 415 : 490, 962], pitch = 0;
    if (run) {
      const c = (((ph + off) % 1) + 1) % 1, S = 430;
      if (c < 0.45) f = [440 + S / 2 - (S * c) / 0.45, 962];
      else { const s = (c - 0.45) / 0.55; f = [440 - S / 2 + S * (s - Math.sin(tau * s) / tau), 962 - 170 * Math.sin(Math.PI * s) ** 0.9]; pitch = 60 * D * Math.sin(Math.PI * s) * (1 - 1.4 * s); }
    }
    const j = joint(h, f, 205, 235), col = near ? LEG : mix(LEG, INK, 0.45), fe = near ? FEATHER : mix(FEATHER, INK, 0.4);
    const R = (x: number, y: number): P2 => [f[0] + x * Math.cos(pitch) - y * Math.sin(pitch), f[1] + x * Math.sin(pitch) + y * Math.cos(pitch)];
    for (const [tx, ty] of [[62, 6], [44, -8], [-26, 5]]) p.stroke([R(0, -4), R(tx, ty)], 27, INK);
    p.stroke([h, j, f], 38, INK); p.stroke([h, j, f], 22, col);
    for (const [tx, ty] of [[62, 6], [44, -8], [-26, 5]]) p.stroke([R(0, -4), R(tx, ty)], 13, col);
    p.dot(j[0], j[1], 15, col);
    // feathered drumstick
    const dx = j[0] - h[0], dy = j[1] - h[1], l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l;
    const at = (t: number, w: number): P2 => [h[0] + dx * t + nx * w, h[1] + dy * t + ny * w];
    p.poly([at(-0.2, 85), at(0.35, 72), at(0.5, 52), at(0.62, 50), at(0.72, 20), at(0.9, 6), at(0.72, -18), at(0.62, -46), at(0.45, -48), at(0.3, -68), at(-0.2, -80)], fe, 10);
  };
  leg(0.5, false);
  // ---- neck (behind the body) ----
  const n0: P2 = [575, 400 + bob], len = 330, a = (run ? 34 : 14) + neck;
  const H: P2 = [n0[0] + len * Math.sin(a * D) + 18, n0[1] - len * Math.cos(a * D) + (run ? 8 * Math.sin(2 * tau * ph) : 0)];
  const mid: P2 = [(n0[0] + H[0]) / 2 + 34, (n0[1] + H[1]) / 2 + 26];
  const L: P2[] = [], Rr: P2[] = [];
  for (let i = 0; i <= 16; i++) {
    const t = i / 16, s = 1 - t, c: P2 = [2 * mid[0] - (n0[0] + H[0]) / 2, 2 * mid[1] - (n0[1] + H[1]) / 2];
    const x = s * s * n0[0] + 2 * s * t * c[0] + t * t * H[0], y = s * s * n0[1] + 2 * s * t * c[1] + t * t * H[1];
    const dx = 2 * s * (c[0] - n0[0]) + 2 * t * (H[0] - c[0]), dy = 2 * s * (c[1] - n0[1]) + 2 * t * (H[1] - c[1]), l = Math.hypot(dx, dy) || 1;
    const w = 66 * (1 - t) ** 1.5 + 31;
    L.push([x + (dy / l) * w, y - (dx / l) * w]); Rr.push([x - (dy / l) * w, y + (dx / l) * w]);
  }
  const np = [...L, ...Rr.reverse()];
  p.gradFill(np, NECK, mul(NECK, [0.6, 0.62, 0.78]), light);
  p.clip(np, () => { // shaggy brown collar climbing the neck
    const col: P2[] = [[n0[0] - 160, n0[1] + 80], [n0[0] - 160, n0[1] - 70]];
    for (let i = 0; i <= 8; i++) col.push([n0[0] - 100 + i * 32, n0[1] - (i % 2 ? 150 : 95) + i * 9]);
    col.push([n0[0] + 220, n0[1] + 80]); p.poly(col, "#73492f", 8);
  });
  p.poly(np, null, 11);
  leg(0, true);
  // ---- body ----
  const base = blobPts(390, 440 + bob, { a: 262, b: 172, nTop: 2.1, nBot: 2.2, egg: 0, asym: 0.05, rot: (run ? -4 : -9) * D, noise: 0.01, seed }, 84);
  const bp = spikes(base, 34, 25, 235, seed);
  p.gradFill(bp, FEATHER, FEATHER_D, light, 0.15);
  p.clip(bp, () => {
    for (let r = 0; r < 4; r++) for (let i = 0; i < 9; i++) {
      const x = 130 + i * 62 + (r % 2) * 30, y = 335 + r * 68 + bob + 14 * Math.sin(i * 2.3 + r);
      p.stroke([[x + 26, y - 16], [x + 6, y + 6], [x - 22, y + 16]], 6, r < 1 ? "#b98554" : "#3f2730");
    }
  });
  p.poly(bp, null, 5); p.inkRing(bp, 14, thick);
  // ---- head ----
  p.rot = tilt ? [tilt * D, H[0], H[1] + 40] : null;
  const [x, y] = H;
  const tuft = (dx: number) => { for (let i = -3; i <= 3; i++) p.poly([[x + dx + i * 13 - 12, y - 42], [x + dx + i * 21 - 12, y - 88 - 12 * Math.cos(i * 1.4)], [x + dx + i * 13 + 12, y - 40]], "#2b1f2e", 5); };
  const eye = (ex: number, ey: number, r: number, side: number) => {
    p.ell(ex, ey, r, r, "#ffffff", 7);
    p.dot(ex + look * 7, ey + 2, r * 0.56, "#f08a24"); p.dot(ex + look * 8, ey + 2, r * 0.32);
    if (lid > 0) { const cut = ey - r + 2 * r * Math.min(1, lid); p.clip([[ex - r - 6, ey - r - 8], [ex + r + 6, ey - r - 8], [ex + r + 6, cut], [ex - r - 6, cut]], () => p.ell(ex, ey, r, r, "#4f7a93", 7)); p.stroke([[ex - r, cut], [ex + r, cut]], 7); }
    if (mad) p.stroke([[ex - side * r * 1.1, ey - r * 0.55], [ex + side * r * 1.15, ey - r * 1.35]], 13);
  };
  if (head === "side") {
    tuft(-10);
    const o2 = open * 26;
    p.poly([[x + 28, y + 8], [x + 132, y + 24 + o2], [x + 24, y + 42 + o2 * 0.4]], mix(BEAK, INK, 0.3), 9);
    p.poly([[x + 32, y - 28], [x + 92, y - 16], [x + 146, y + 20], [x + 30, y + 16]], BEAK, 9);
    p.dot(x + 84, y - 3, 5);
    const hp = blobPts(x, y, { a: 66, b: 56, nTop: 2, nBot: 2.2, egg: 0, asym: 0.05, rot: 0, noise: 0.01, seed }, 40);
    p.shadedFill(hp, NECK, mul(NECK, [0.7, 0.72, 0.85]), light, 66); p.inkRing(hp, 11, thick);
    eye(x + 20, y - 10, 27, -1);
    if (hat !== null) slouch(p, x - 2, y - 40 - hat, 0.95);
  } else {
    tuft(0);
    const hp = blobPts(x, y, { a: 72, b: 66, nTop: 2, nBot: 2.2, egg: -0.1, asym: 0, rot: 0, noise: 0.01, seed }, 40);
    p.shadedFill(hp, NECK, mul(NECK, [0.7, 0.72, 0.85]), light, 72); p.inkRing(hp, 11, thick);
    eye(x - 38, y - 12, 29, -1); eye(x + 38, y - 12, 29, 1);
    p.poly([[x - 27, y + 14], [x, y + 2], [x + 27, y + 14], [x + 13, y + 62], [x, y + 78], [x - 13, y + 62]], BEAK, 9);
    p.dot(x - 9, y + 26, 4); p.dot(x + 9, y + 26, 4);
    if (hat !== null) slouch(p, x, y - 44 - hat, 1.05);
  }
  p.rot = null;
};
