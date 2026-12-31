// Procedural models for the island-ship short: everything is merged, vertex-coloured geometry (few draw calls).
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { twoTone } from "./shade";

export type G = THREE.BufferGeometry;
export const rng = (s: number) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const C = new THREE.Color();
/** bake a colour (optionally jittered per face) into a geometry; returns non-indexed geometry with position/normal/color */
export const paint = (g: G, col: string | ((x: number, y: number, z: number) => string), flat = false, soft = false): G => {
  let o = g.index ? g.toNonIndexed() : g;
  if (flat) { o.deleteAttribute("normal"); o.computeVertexNormals(); }
  const p = o.attributes.position, a = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i += 3) {
    const x = (p.getX(i) + p.getX(i + 1) + p.getX(i + 2)) / 3, y = (p.getY(i) + p.getY(i + 1) + p.getY(i + 2)) / 3, z = (p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2)) / 3;
    C.set(typeof col === "string" ? col : col(x, y, z));
    for (let k = 0; k < 3; k++) { a[(i + k) * 3] = C.r; a[(i + k) * 3 + 1] = C.g; a[(i + k) * 3 + 2] = C.b; }
  }
  if (soft && typeof col !== "string") for (let i = 0; i < p.count; i++) { C.set(col(p.getX(i), p.getY(i), p.getZ(i))); a[i * 3] = C.r; a[i * 3 + 1] = C.g; a[i * 3 + 2] = C.b; }
  for (const k of Object.keys(o.attributes)) if (!["position", "normal"].includes(k)) o.deleteAttribute(k);
  o.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return o;
};
export const T = (g: G, x = 0, y = 0, z = 0, ry = 0, s: number | [number, number, number] = 1, rx = 0, rz = 0): G => {
  const S = typeof s === "number" ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s);
  return g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), S));
};
export const box = (w: number, h: number, d: number, col: string, x = 0, y = 0, z = 0, ry = 0) => T(paint(new THREE.BoxGeometry(w, h, d), col), x, y, z, ry);
export const cyl = (r0: number, r1: number, h: number, col: string, x = 0, y = 0, z = 0, n = 14, rx = 0, rz = 0) => T(paint(new THREE.CylinderGeometry(r1, r0, h, n), col), x, y, z, 0, 1, rx, rz);
export const merge = (gs: G[]): G => mergeGeometries(gs, false)!;

let vm: THREE.MeshLambertMaterial;
export const vmat = () => (vm ??= twoTone(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })));
export const mesh = (g: G, shadow = true) => { const m = new THREE.Mesh(g, vmat()); m.castShadow = shadow; m.receiveShadow = true; return m; };

// ---------------- plants ----------------
const GREENS = ["#4c9148", "#64a44c", "#3f7f4c", "#83ad50", "#549a62"];
const blob = (r: number, seed: number, col: string, hi: string): G => {
  const g = new THREE.IcosahedronGeometry(r, 3), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).normalize();
    const k = 1 + 0.13 * Math.sin(v.x * 5 + seed) * Math.sin(v.y * 6 + seed * 2) + 0.09 * Math.sin(v.z * 9 + seed * 3 + v.y * 4);
    v.multiplyScalar(r * k); p.setXYZ(i, v.x, v.y * 0.85, v.z);
  }
  g.computeVertexNormals();
  // icosahedron geometry is unindexed: smooth the normals toward radial
  const n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).normalize(); n.setXYZ(i, v.x, v.y, v.z); }
  return paint(g, (x, y, z) => (Math.sin(x * 4 / r + seed) + Math.sin(z * 5 / r + seed * 2) + y * 2.2 / r > 1.1 ? hi : col), false, true);
};
export const bush = (seed: number, s = 1): G => {
  const r = rng(seed * 77 + 5), gs: G[] = [], c = GREENS[seed % 5], h = GREENS[(seed + 1) % 5];
  for (let i = 0; i < 4; i++) { const a = i * 1.7 + r(), d = i ? 0.55 : 0; gs.push(T(blob(0.75 - 0.1 * i + 0.1 * r(), seed + i, c, h), Math.cos(a) * d, 0.42 + (i ? 0 : 0.35), Math.sin(a) * d)); }
  return T(merge(gs), 0, 0, 0, 0, s);
};
export const palm = (seed: number, h = 5): G => {
  const r = rng(seed * 131 + 9), gs: G[] = [], lean = 0.5 + r() * 0.9, dir = r() * 6.28, N = 7;
  const at = (u: number) => new THREE.Vector3(Math.cos(dir) * lean * u * u, h * u, Math.sin(dir) * lean * u * u);
  for (let i = 0; i < N; i++) {
    const a = at(i / N), b = at((i + 1) / N), g = new THREE.CylinderGeometry(0.17 - 0.012 * i, 0.215 - 0.012 * i, a.distanceTo(b) * 1.04, 9);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    g.applyMatrix4(new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(0.5), q, new THREE.Vector3(1, 1, 1)));
    gs.push(paint(g, i % 2 ? "#a8794c" : "#96683f"));
  }
  const top = at(1), nF = 9;
  for (let k = 0; k < nF; k++) {
    const a = (k / nF) * 6.283 + r() * 0.35, L = 2.3 + r() * 0.7, up = 0.55 + r() * 0.5, S = 7, pos: number[] = [];
    const P = (u: number) => new THREE.Vector3(Math.cos(a) * L * u, up * Math.sin(u * 2.1) * 1.1 - 1.7 * u * u, Math.sin(a) * L * u).add(top);
    const side = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    for (let i = 0; i < S; i++) {
      const u0 = i / S, u1 = (i + 1) / S, w = (u: number) => 0.52 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.12)) + 0.02;
      const c0 = P(u0), c1 = P(u1);
      for (const sd of [-1, 1]) {
        const e0 = c0.clone().addScaledVector(side, sd * w(u0)); e0.y -= 0.22 * w(u0) * 2;
        const e1 = c1.clone().addScaledVector(side, sd * w(u1) * 0.72); e1.y -= 0.25 * w(u1) * 2;
        pos.push(c0.x, c0.y, c0.z, e0.x, e0.y, e0.z, e1.x, e1.y, e1.z, c0.x, c0.y, c0.z, e1.x, e1.y, e1.z, c1.x, c1.y, c1.z);
      }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
    const n = g.attributes.normal; for (let i = 0; i < n.count; i++) if (n.getY(i) < 0) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
    gs.push(paint(g, k % 3 === 0 ? "#7fb04c" : k % 3 === 1 ? "#57984a" : "#458648"));
  }
  for (let k = 0; k < 3; k++) gs.push(T(paint(new THREE.SphereGeometry(0.17, 8, 6), "#7a4e2c"), top.x + 0.2 * Math.cos(k * 2.1), top.y - 0.16, top.z + 0.2 * Math.sin(k * 2.1)));
  return merge(gs);
};
export const rock = (seed: number, s = 1): G => {
  const g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.22 * Math.sin(x * 7 + seed) * Math.cos(z * 6 + seed * 1.7 + y * 3);
    p.setXYZ(i, x * k * s, y * k * s * 0.72, z * k * s);
  }
  return paint(g, (_x, y) => (y > 0.25 * s ? "#b3aa9c" : y > -0.1 * s ? "#94897f" : "#7b716c"), true);
};

// ---------------- islands ----------------
export const islR = (a: number, R: number, s: number) => R * (1 + 0.12 * Math.sin(2 * a + s) + 0.08 * Math.sin(3 * a + 2 * s) + 0.05 * Math.sin(5 * a + 3 * s));
export type Isle = { x: number; z: number; R: number; s: number; h: number; dens?: number; palms?: number; clear?: (x: number, z: number) => boolean };
const prof = (u: number, h: number) => (u > 0.8 ? 0.55 * (1 - u) / 0.2 : 0.55 + h * Math.pow(Math.max(0, 1 - u / 0.8), 1.15)); // u = 1 at the shoreline
export const isleY = (I: Isle, x: number, z: number) => {
  const a = Math.atan2(z - I.z, x - I.x), u = Math.hypot(x - I.x, z - I.z) / islR(a, I.R, I.s);
  return u > 1 ? -(u - 1) * 150 : prof(u, I.h) + (u < 0.8 ? 0.05 * I.h * Math.sin(a * 5 + I.s) * (0.8 - u) : 0);
};
export const island = (I: Isle): G => {
  const gs: G[] = [], N = 120, U = [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.58, 0.65, 0.7, 0.73, 0.75, 0.77, 0.79, 0.81, 0.85, 0.89, 0.92, 0.94, 0.96, 1.0, 1.02], pos: number[] = [], idx: number[] = [];
  for (const u of U) for (let i = 0; i < N; i++) {
    const a = (i / N) * 6.28319, r = islR(a, I.R, I.s) * u;
    pos.push(I.x + Math.cos(a) * r, isleY(I, I.x + Math.cos(a) * r, I.z + Math.sin(a) * r), I.z + Math.sin(a) * r);
  }
  for (let j = 0; j < U.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + ((i + 1) % N), c = a + N, d = b + N; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const n = g.attributes.normal; for (let i = 0; i < N; i++) n.setXYZ(i, 0, 1, 0);
  gs.push(paint(g, (x, y, z) => {
    const a = Math.atan2(z - I.z, x - I.x), u = Math.hypot(x - I.x, z - I.z) / islR(a, I.R, I.s) + 0.03 * Math.sin(a * 13 + I.s);
    return u > 0.93 ? "#dcc391" : u > 0.76 ? "#f0dca6" : Math.sin(x * 1.3) + Math.sin(z * 1.7 + x) > 0.5 ? "#74a854" : "#669a4e";
  }, false, true));
  const r = rng(Math.floor(I.s * 997) + 3), A = I.R * I.R, k = I.dens ?? 1, ok = I.clear ?? (() => true);
  const spot = (u0: number, u1: number) => { const a = r() * 6.283, u = Math.sqrt(u0 * u0 + (u1 * u1 - u0 * u0) * r()), q = islR(a, I.R, I.s) * u; return [I.x + Math.cos(a) * q, I.z + Math.sin(a) * q] as const; };
  const nb = Math.min(110, Math.round(A * 0.16 * k)), np = Math.min(46, I.palms ?? Math.round(A * 0.05 * k + 2)), nr = Math.min(16, Math.round(I.R * 0.6));
  for (let i = 0; i < nb; i++) { const [x, z] = spot(0, 0.76), s = 0.9 + r() * 1.1; if (ok(x, z)) gs.push(T(bush(Math.floor(r() * 50), s), x, isleY(I, x, z) - 0.15, z, r() * 6)); else r(); }
  for (let i = 0; i < np; i++) { const [x, z] = spot(0.1, 0.84), h = 4 + r() * 3.4; if (ok(x, z)) gs.push(T(palm(Math.floor(r() * 90), h), x, isleY(I, x, z) - 0.2, z)); }
  for (let i = 0; i < nr; i++) { const [x, z] = spot(0.86, 1.03), s = 0.35 + r() * 0.8; if (ok(x, z)) gs.push(T(rock(i + 3, s), x, isleY(I, x, z), z, r() * 6)); }
  return merge(gs);
};

// ---------------- ship (length 22, bow +x, waterline y = 0) ----------------
export const deckH = (x: number) => 2.15 + 0.5 * Math.pow(Math.max(0, x / 11), 2) + 0.25 * Math.pow(Math.max(0, -x / 11), 2) + (x > 4.4 ? 0.75 : 0);
const beam = (x: number) => (x > 2 ? 2.95 * Math.max(0, 1 - Math.pow((x - 2) / 9.2, 2.2)) : x < -6 ? 2.95 * (1 - 0.3 * Math.pow((-6 - x) / 5, 2)) : 2.95);
export const COVER_N = 74;

export class Ship {
  root = new THREE.Group();
  hullTex: THREE.CanvasTexture; hullCv = document.createElement("canvas");
  grey: THREE.Mesh; camo: THREE.Mesh; extras: THREE.Group = new THREE.Group();
  cover: { m: THREE.Mesh; t: number; s: number }[] = [];
  plants = new THREE.Group();
  gun = new THREE.Group();
  private last = -1;
  constructor() {
    this.hullCv.width = 1024; this.hullCv.height = 256;
    this.hullTex = new THREE.CanvasTexture(this.hullCv); this.hullTex.colorSpace = THREE.SRGBColorSpace; this.hullTex.anisotropy = 8;
    // hull sides (uv: u along the length, v up) with the forecastle step
    const xs: number[] = []; for (let i = 0; i <= 44; i++) xs.push(-11 + i * 0.5);
    xs.push(4.401); xs.sort((a, b) => a - b); xs[xs.length - 1] = 11.2;
    const pos: number[] = [], uv: number[] = [], idx: number[] = [], L = [[-1.6, 0.5], [-0.05, 0.86], [0.25, 0.9], [1.2, 0.96], [9, 1.0]];
    for (const sd of [-1, 1]) for (const x of xs) for (const [y, k] of L) {
      const h = deckH(Math.min(x, 11)) + 0.28, yy = y === 9 ? h : y, rake = x > 7 ? (yy / 3) * 0.55 * ((x - 7) / 4) : 0;
      pos.push(x + rake, yy, sd * beam(x) * k); uv.push((x + 11) / 22.2, Math.max(0, (yy + 0.3) / 4.2));
    }
    const M = L.length, NX = xs.length;
    for (let s = 0; s < 2; s++) for (let i = 0; i < NX - 1; i++) for (let j = 0; j < M - 1; j++) {
      const a = (s * NX + i) * M + j, b = a + 1, c = a + M, d = c + 1; s ? idx.push(a, c, b, b, c, d) : idx.push(a, b, c, b, d, c);
    }
    for (let j = 0; j < M - 1; j++) { const a = j, b = NX * M + j; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const hg = new THREE.BufferGeometry(); hg.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); hg.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); hg.setIndex(idx); hg.computeVertexNormals();
    const hull = new THREE.Mesh(hg, twoTone(new THREE.MeshLambertMaterial({ map: this.hullTex, side: THREE.DoubleSide })));
    hull.castShadow = hull.receiveShadow = true; this.root.add(hull);
    // deck
    const dp: number[] = [];
    for (let i = 0; i < NX - 1; i++) { const a = xs[i], b = xs[i + 1], ya = deckH(b > 4.41 ? Math.max(a, 4.401) : a), yb = deckH(b > 4.41 ? b : Math.min(b, 4.4)), za = beam(a) * 0.98, zb = beam(b) * 0.98; dp.push(a, ya, -za, a, ya, za, b, yb, zb, a, ya, -za, b, yb, zb, b, yb, -zb); }
    dp.push(4.4, 2.1, -2.7, 4.4, 2.1, 2.7, 4.4, 3.1, 2.7, 4.4, 2.1, -2.7, 4.4, 3.1, 2.7, 4.4, 3.1, -2.7);
    const dg = new THREE.BufferGeometry(); dg.setAttribute("position", new THREE.Float32BufferAttribute(dp, 3)); dg.computeVertexNormals();
    { const n = dg.attributes.normal; for (let i = 0; i < n.count - 6; i++) n.setXYZ(i, 0, 1, 0); }
    this.root.add(mesh(paint(dg, (x) => (x > 4.39 && x < 4.41 ? "#87919b" : Math.floor(x * 2) % 2 ? "#b58a5c" : "#a87d51"))));
    const planks: G[] = []; for (let z = -2.4; z <= 2.4; z += 0.6) planks.push(box(13.6, 0.012, 0.035, "#6d4d32", -3, 2.17, z));
    this.root.add(mesh(merge(planks), false));
    const sup = (a: string, b: string, c: string, w: string) => {
      const g: G[] = [
        box(7.6, 2.1, 3.5, a, -0.4, 3.2, 0), box(7.9, 0.14, 3.8, c, -0.4, 4.3, 0), box(3.2, 1.75, 3.1, b, 1.7, 5.2, 0), box(3.6, 0.14, 3.6, c, 1.7, 6.14, 0),
        box(0.05, 0.6, 2.6, w, 3.32, 5.45, 0), ...[0.7, 1.7, 2.7].flatMap((x) => [box(0.62, 0.6, 0.05, w, x, 5.45, 1.57), box(0.62, 0.6, 0.05, w, x, 5.45, -1.57)]),
        ...[-3.2, -1.7, 1.6].flatMap((x) => [cyl(0.27, 0.27, 0.06, w, x, 3.55, 1.77, 16, Math.PI / 2), cyl(0.27, 0.27, 0.06, w, x, 3.55, -1.77, 16, Math.PI / 2)]),
        box(0.85, 1.55, 0.06, c, 0, 2.95, 1.77), box(0.85, 1.55, 0.06, c, 0, 2.95, -1.77), box(0.06, 1.5, 0.85, c, -4.23, 2.95, 0.6),
        cyl(0.78, 0.7, 2.6, b, -2.2, 5.5, 0, 18, 0, 0.1), cyl(0.76, 0.76, 0.45, "#2b2d33", -2.32, 6.55, 0, 18, 0, 0.1),
        cyl(0.1, 0.07, 5.2, c, 0.1, 8.0, 0, 8), box(0.09, 0.09, 2.6, c, 0.1, 9.2, 0), cyl(0.36, 0.36, 0.5, a, 0.1, 8.1, 0, 12),
        cyl(0.05, 0.05, 2.2, c, -10.6, 3.6, 0, 6),
        cyl(0.28, 0.2, 0.75, b, 5.2, 3.6, 1.5, 10), cyl(0.28, 0.2, 0.75, b, 5.2, 3.6, -1.5, 10),
      ];
      return merge(g);
    };
    this.grey = mesh(sup("#a3adb7", "#adb7c0", "#87919b", "#2c3a4c")); this.camo = mesh(sup("#7f9068", "#8d9a6c", "#6a6f4c", "#2c3a30"));
    this.root.add(this.grey, this.camo);
    // rails
    const rl: G[] = [];
    for (const sd of [-1, 1]) {
      for (let x = -10; x <= 4; x += 2) rl.push(cyl(0.04, 0.04, 0.85, "#cfd5da", x, deckH(x) + 0.55, sd * beam(x) * 0.95, 6));
      for (let x = -10; x < 4; x += 2) { const y0 = deckH(x) + 0.95, y1 = deckH(x + 2) + 0.95, z0 = sd * beam(x) * 0.95, z1 = sd * beam(x + 2) * 0.95; rl.push(T(paint(new THREE.BoxGeometry(Math.hypot(2, z1 - z0), 0.06, 0.06), "#cfd5da"), x + 1, (y0 + y1) / 2, (z0 + z1) / 2, -Math.atan2(z1 - z0, 2), 1, 0, Math.atan2(y1 - y0, 2))); }
    }
    // flag (red-white-blue) + anchor
    rl.push(box(1.5, 0.32, 0.04, "#c8323a", -11.4, 4.5, 0), box(1.5, 0.32, 0.04, "#f4f1ea", -11.4, 4.18, 0), box(1.5, 0.32, 0.04, "#2a4d9b", -11.4, 3.86, 0));
    this.extras.add(mesh(merge(rl))); this.root.add(this.extras);
    // the one real gun
    this.gun.add(mesh(merge([cyl(0.62, 0.5, 0.7, "#87919b", 0, 0.35, 0, 16), box(0.9, 0.7, 0.7, "#98a2ac", 0, 0.95, 0), box(0.1, 1.15, 1.7, "#a9b3bc", 0.5, 1.1, 0),
      cyl(0.13, 0.1, 2.5, "#6f7984", 1.6, 1.15, 0, 12, 0, -Math.PI / 2), cyl(0.15, 0.15, 0.25, "#4c545e", 2.8, 1.15, 0, 12, 0, -Math.PI / 2)])));
    this.gun.position.set(6.9, deckH(6.9), 0); this.root.add(this.gun);
    // the jungle: thresholds t in 0..1, mostly bow -> stern so the cover visibly spreads
    const r = rng(42);
    const add = (g: G, x: number, y: number, z: number, t: number) => { const m = mesh(g); m.position.set(x, y, z); m.rotation.y = r() * 6; this.plants.add(m); this.cover.push({ m, t, s: 1 }); };
    for (let i = 0; i < COVER_N; i++) {
      const x = 10 - (i / COVER_N) * 20.4, t = Math.min(0.97, 0.04 + 0.86 * ((10 - x) / 20.4) + 0.09 * r()), k = i % 5;
      const onRoof = x < 3.2 && x > -4, bridge = x > 0.1 && x < 3.3;
      if (k === 0) add(palm(i, 3.4 + r() * 2), x, onRoof ? (bridge ? 6.0 : 4.2) : deckH(x) - 0.1, (r() - 0.5) * 2.4, t);
      else if (k === 1) add(bush(i, 1.15 + r() * 0.45), x, onRoof ? (bridge ? 5.9 : 4.0) : deckH(x) - 0.2, (r() - 0.5) * 2.2, t);
      else { const sd = i % 2 ? 1 : -1; add(bush(i, 1.0 + r() * 0.5), x, deckH(x) - 0.35 + (onRoof ? (k === 2 ? 1.3 : 0) : 0), sd * Math.max(0.2, beam(x) - 0.35), t); }
    }
    add(palm(5, 6), -2.2, 5.6, 0, 0.7); add(bush(8, 1.5), -2.3, 5.8, 0, 0.66); add(palm(11, 5.5), 1.4, 6.0, 0.3, 0.5); add(bush(3, 1.5), 1.5, 5.9, 0, 0.45);
    for (const x of [-9.6, -7, -4.2, -1.5, 1.2, 4, 6.6, 8.8, 10.5]) for (const sd of [-1, 1]) add(bush(Math.round(x * 3 + 60), 1.25), x + 0.6 * sd, 1.15, sd * (beam(x) - 0.05), Math.min(0.96, 0.1 + 0.86 * ((10 - x) / 20.4)));
    this.root.add(this.plants);
  }
  /** paint 0 = navy grey, 1 = camouflage (wipes from the bow); cover 0..1 = how much of the jungle is on board */
  set(cover: number, paintK: number, flag = true, hide: (x: number, y: number, z: number, i: number) => boolean = () => false) {
    for (const [i, c] of this.cover.entries()) {
      const u = Math.max(0, Math.min(1, (cover * 1.12 - c.t) / 0.1)), s = u <= 0 ? 0 : 1 + 2.2 * Math.pow(u - 1, 3) + 1.2 * Math.pow(u - 1, 2);
      c.m.visible = s > 0.01 && !hide(c.m.position.x, c.m.position.y, c.m.position.z, i); c.m.scale.setScalar(Math.max(0.01, s));
    }
    this.extras.visible = flag; this.grey.visible = paintK < 0.5; this.camo.visible = paintK >= 0.5;
    const q = Math.round(paintK * 128); if (q === this.last) return; this.last = q;
    const g = this.hullCv.getContext("2d")!, W = 1024, H = 256;
    const base = (camo: boolean) => {
      g.fillStyle = camo ? "#7f9068" : "#a3adb7"; g.fillRect(0, 0, W, H);
      if (camo) { const r = rng(9); for (let i = 0; i < 60; i++) { g.fillStyle = ["#5d7a4a", "#a3965f", "#6b5e42", "#93a874"][i % 4]; g.beginPath(); g.ellipse(r() * W, r() * H, 30 + r() * 55, 14 + r() * 26, r() * 3, 0, 7); g.fill(); } }
      g.fillStyle = "#7d3f3a"; g.fillRect(0, H - 34, W, 34); g.fillStyle = "#2b2d33"; g.fillRect(0, H - 40, W, 8);
      g.strokeStyle = "rgba(30,34,44,.28)"; g.lineWidth = 2; for (let x = 60; x < W; x += 96) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H - 40); g.stroke(); } g.beginPath(); g.moveTo(0, 118); g.lineTo(W, 118); g.stroke();
      g.fillStyle = "#26303f"; for (let x = 200; x < 700; x += 84) { g.beginPath(); g.arc(x, 96, 8, 0, 7); g.fill(); }
      if (!camo) { g.fillStyle = "#f4f6f8"; g.font = "900 76px Arial, sans-serif"; g.fillText("A", 850, 110); g.save(); g.translate(170, 0); g.restore(); }
    };
    base(false);
    if (paintK > 0) { // wavy brush front, bow -> stern
      g.save(); g.beginPath(); const x = W * (1 - paintK) - (paintK >= 1 ? 40 : 0); g.moveTo(W, 0);
      for (let y = 0; y <= H; y += 8) g.lineTo(x + 14 * Math.sin(y * 0.09) + 9 * Math.sin(y * 0.23), y); g.lineTo(W, H); g.clip(); base(true); g.restore();
    }
    this.hullTex.needsUpdate = true;
  }
}

// ---------------- planes, boats, places ----------------
export const bomber = (): G => {
  const gr = "#5c7048", gd = "#4c5f3d", be = "#b9bfae", red = "#c9302c", gs: G[] = [];
  const wing = (span: number, c0: number, c1: number, t: number, x: number, y: number, dy: number, col: string) => {
    const pos: number[] = []; const q = (a: number[], b: number[], c: number[], d: number[]) => pos.push(...a, ...b, ...c, ...a, ...c, ...d);
    for (const s of [-1, 1]) { const A = [x + c0 / 2, y, 0], B = [x - c0 / 2, y, 0], D = [x + c1 / 2 - 0.3, y + dy, s * span / 2], E = [x - c1 / 2 - 0.3, y + dy, s * span / 2], u = (p: number[], k: number) => [p[0], p[1] + k * t, p[2]];
      q(u(A, 1), u(B, 1), u(E, 0.4), u(D, 0.4)); q(u(A, -1), u(B, -1), u(E, -0.4), u(D, -0.4)); q(u(A, 1), u(D, 0.4), u(D, -0.4), u(A, -1)); q(u(B, 1), u(E, 0.4), u(E, -0.4), u(B, -1)); q(u(D, 0.4), u(E, 0.4), u(E, -0.4), u(D, -0.4)); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return paint(g, col);
  };
  gs.push(T(paint(new THREE.CapsuleGeometry(0.85, 8.6, 6, 14), (_x, _y, z) => (z < -0.1 ? be : gr)), 0, 0, 0, 0, 1, -Math.PI / 2 + Math.PI / 2, 0).applyMatrix4(new THREE.Matrix4().makeRotationZ(-Math.PI / 2)).applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.PI / 2)));
  gs.push(wing(15, 2.9, 1.5, 0.2, 0.6, -0.1, 0.55, gr), wing(5.6, 1.5, 0.9, 0.1, -4.6, 0.35, 0.1, gd));
  gs.push(box(1.7, 1.9, 0.16, gd, -4.7, 1.35, 0), T(paint(new THREE.SphereGeometry(0.62, 12, 8), "#9fc4d8"), 2.6, 0.62, 0, 0, [1.7, 0.8, 0.8]), T(paint(new THREE.SphereGeometry(0.72, 12, 8), "#9fc4d8"), 4.75, -0.05, 0));
  for (const s of [-1, 1]) {
    gs.push(cyl(0.62, 0.55, 2.4, gd, 1.6, -0.1, s * 2.7, 14, 0, -Math.PI / 2), cyl(0.2, 0.05, 0.4, "#3b3f3a", 2.95, -0.1, s * 2.7, 8, 0, -Math.PI / 2));
    for (const y of [0.52, 0.02]) gs.push(cyl(0.72, 0.72, 0.03, red, 0.4, y + (y > 0.3 ? 0.03 : 0.02), s * 5.4, 20));
    gs.push(cyl(0.5, 0.5, 0.03, red, -2.3, 0.1, s * 0.86, 18, Math.PI / 2));
  }
  return merge(gs);
};
export const canoe = (): G => {
  const g = new THREE.SphereGeometry(1, 18, 10, 0, 6.2832, Math.PI / 2, Math.PI / 2);
  return merge([T(paint(g, "#a5693c"), 0, 0.45, 0, 0, [2.2, 0.75, 0.55]), box(0.3, 0.06, 1.0, "#7d4c2a", -0.4, 0.4, 0), box(0.3, 0.06, 0.9, "#7d4c2a", 0.8, 0.4, 0)]);
};
/** quay with either Australian sheds or Dutch canal houses; edge along z = 0, land toward -z */
export const quay = (kind: "sheds" | "dutch"): G => {
  const gs: G[] = [], st = kind === "sheds" ? "#b9a88c" : "#a9a5a0", top = kind === "sheds" ? "#d8c6a2" : "#c3b8a8";
  gs.push(box(120, 5, 40, st, 0, -1.0, -20), box(120, 0.25, 1.2, kind === "sheds" ? "#8f7a5c" : "#8a8580", 0, 1.6, -0.6), box(120, 0.02, 38, top, 0, 1.51, -20));
  for (let x = -57; x < 58; x += 6) gs.push(cyl(0.17, 0.22, 0.45, "#3a3d47", x, 1.85, -0.7, 12));
  if (kind === "dutch") for (let x = -58; x < 58; x += 1.5) gs.push(box(0.04, 0.02, 30, "#a2968a", x, 1.525, -16));
  const r = rng(kind === "dutch" ? 5 : 8);
  if (kind === "sheds") {
    const cols = ["#c96f4a", "#7fa3b0", "#d6b065", "#8fae7c"];
    for (let i = 0; i < 7; i++) {
      const x = -42 + i * 14, w = 12, h = 5.5 + r() * 1.5, c = cols[i % 4];
      gs.push(box(w, h, 10, c, x, 1.5 + h / 2, -20)); for (let k = -5; k <= 5; k++) gs.push(box(0.06, h, 0.06, "#5a4a42", x + k * 1.1, 1.5 + h / 2, -14.98));
      const s = new THREE.Shape(); s.moveTo(-w / 2 - 0.5, 0); s.lineTo(0, 2.4); s.lineTo(w / 2 + 0.5, 0); gs.push(T(paint(new THREE.ExtrudeGeometry(s, { depth: 11, bevelEnabled: false }), "#8d9aa1"), x, 1.5 + h, -25.5));
      gs.push(box(4, 3.6, 0.1, "#6b4a35", x, 3.3, -14.94), box(0.1, 3.6, 0.14, "#3f2c20", x, 3.3, -14.9));
    }
    for (const x of [-19, 17]) { gs.push(box(0.7, 11, 0.7, "#d8a13a", x, 7, -5), box(0.7, 11, 0.7, "#d8a13a", x + 4, 7, -5), box(9, 0.8, 1, "#d8a13a", x + 1, 12.5, -5), box(0.6, 0.6, 12, "#d8a13a", x + 2, 13.2, -1), cyl(0.05, 0.05, 6, "#30343c", x + 2, 10, 4, 6)); }
    for (let i = 0; i < 14; i++) { const x = -26 + i * 4 + r() * 1.5, s = 0.9 + r() * 0.6; gs.push(box(s, s, s, i % 2 ? "#b07c4a" : "#9a6a3e", x, 1.5 + s / 2, -9 - r() * 3, r())); }
  } else {
    const cols = ["#a8523f", "#c88a5a", "#7c3f38", "#d9c49a", "#8a5a48", "#b5705a"];
    let x = -44;
    for (let i = 0; i < 17; i++) {
      const w = 4.4 + r() * 1.4, h = 7 + r() * 3, c = cols[i % 6]; x += w / 2;
      gs.push(box(w, h, 8, c, x, 1.5 + h / 2, -20)); for (let k = 0; k < 4; k++) gs.push(box(w * (0.86 - k * 0.22), 0.75, 0.6, c, x, 1.5 + h + 0.37 + k * 0.75, -16.3), box(w * (0.86 - k * 0.22) + 0.12, 0.12, 0.7, "#efe6d6", x, 1.5 + h + 0.78 + k * 0.75, -16.3));
      const s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(0, 2.8); s.lineTo(w / 2, 0); gs.push(T(paint(new THREE.ExtrudeGeometry(s, { depth: 7.3, bevelEnabled: false }), "#5b4a52"), x, 1.5 + h, -24));
      for (let f = 0; f < 3; f++) for (const s2 of [-1, 1]) { const wy = 1.5 + 1.9 + f * 2.4; if (wy > h) continue; gs.push(box(1.15, 1.5, 0.1, "#f3ede0", x + s2 * w * 0.24, wy, -15.97), box(0.9, 1.25, 0.12, "#33485e", x + s2 * w * 0.24, wy, -15.94), box(0.07, 1.25, 0.16, "#f3ede0", x + s2 * w * 0.24, wy, -15.92)); }
      x += w / 2;
    }
  }
  return merge(gs);
};
/** a sunk destroyer's stern (part of a bigger warship, bow down) */
export const wreck = (): G => {
  const gs: G[] = [], s = new THREE.Shape(); s.moveTo(-2.4, 0); s.quadraticCurveTo(-2.6, 2.6, -2.2, 3.2); s.lineTo(2.2, 3.2); s.quadraticCurveTo(2.6, 2.6, 2.4, 0); s.quadraticCurveTo(0, -1.6, -2.4, 0);
  gs.push(T(paint(new THREE.ExtrudeGeometry(s, { depth: 17, bevelEnabled: false }), (_x, y) => (y < 0.5 ? "#8c3b36" : "#8c97a3")), 0, 0, 0));
  gs.push(cyl(1.0, 0.9, 1.0, "#76818d", 0, 3.7, 4, 16), box(1.9, 1.2, 2.2, "#98a2ac", 0, 4.7, 4), cyl(0.16, 0.12, 3.2, "#5d6772", 0.4, 4.8, 1.6, 10, Math.PI / 2), cyl(0.16, 0.12, 3.2, "#5d6772", -0.4, 4.8, 1.6, 10, Math.PI / 2));
  for (const x of [-1.3, 1.3]) { gs.push(cyl(0.16, 0.16, 3, "#5d6772", x, -0.7, 0.4, 8, Math.PI / 2)); for (let k = 0; k < 3; k++) gs.push(T(paint(new THREE.BoxGeometry(0.4, 2.1, 0.08), "#d0a13c"), x, -0.7, -1.1, 0, 1, 0, k * 1.047)); }
  gs.push(box(0.2, 1.8, 1.4, "#7a3531", 0, -0.9, -0.7), cyl(0.05, 0.05, 2.4, "#c9d0d6", 0, 4.3, 0.4, 6));
  return merge(gs);
};

/** far-away grey warship for the horizon (length ~30, bow +x) */
export const cruiser = (): G => {
  const s = new THREE.Shape(); s.moveTo(-15, 0); s.lineTo(-15.5, 3); s.lineTo(8, 3); s.lineTo(17, 4.2); s.lineTo(13.5, 0); const a = "#6c7683", b = "#7d8793", c = "#59626e";
  const g: G[] = [T(paint(new THREE.ExtrudeGeometry(s, { depth: 4, bevelEnabled: false }), a), 0, 0, -2), box(11, 2.2, 3, b, -1, 4.1, 0), box(4, 4.4, 2.6, b, 3, 6.6, 0), box(2.4, 2.2, 2.2, a, 3, 9.6, 0), cyl(0.2, 0.12, 5, c, 2.6, 12.6, 0, 8), box(0.2, 0.2, 3.4, c, 2.6, 13.4, 0)];
  for (const x of [-1.2, -4.6]) g.push(cyl(1.05, 0.9, 4, a, x, 7, 0, 14, 0, 0.12)); for (const [x, y, d] of [[9, 4.3, 1], [-8.6, 4.0, -1], [-12, 3.8, -1]]) g.push(box(2.4, 1.1, 2, c, x, y, 0), cyl(0.17, 0.14, 3.4, c, x + d * 2.4, y + 0.4, 0.4, 8, 0, -Math.PI / 2 + d * 0.16), cyl(0.17, 0.14, 3.4, c, x + d * 2.4, y + 0.4, -0.4, 8, 0, -Math.PI / 2 + d * 0.16));
  return merge(g);
};
