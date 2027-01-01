// The set: Aling Cora's sari-sari store on a small barangay street. Metres; store front faces +z, ground y = 0, store floor y = F.
import * as THREE from "three";
import { toon, skyMat } from "./light";
import { F } from "./dims";
import { NOINK } from "../../templates/bridge/ink";
const rng = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
const tx = (w: number, h: number, draw: (g: CanvasRenderingContext2D, r: () => number) => void, seed = 7) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; draw(c.getContext("2d")!, rng(seed * 7919));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
};
const pick = <T,>(r: () => number, a: T[]) => a[Math.floor(r() * a.length) % a.length];
const mc = new Map<string, THREE.Material>();
const flat = (c: string) => { if (!mc.has(c)) mc.set(c, toon({ color: c })); return mc.get(c)!; };
const blotch = (g: CanvasRenderingContext2D, r: () => number, w: number, h: number, n: number, cols: string[], rx = 60) => { for (let i = 0; i < n; i++) { g.fillStyle = pick(r, cols); g.beginPath(); g.ellipse(r() * w, r() * h, rx * (0.3 + r()), rx * 0.5 * (0.3 + r()), r() * 3, 0, 7); g.fill(); } };

// ---------- painted textures ----------
const plaster = (base: string, chip: string, seed: number) => tx(1024, 512, (g, r) => {
  g.fillStyle = base; g.fillRect(0, 0, 1024, 512); blotch(g, r, 1024, 512, 50, ["rgba(255,255,255,.07)", "rgba(20,30,40,.06)"], 110);
  g.fillStyle = "rgba(60,45,40,.20)"; for (let i = 0; i < 60; i++) { const x = r() * 1024; g.fillRect(x, 512 - 40 - r() * 70, 4 + r() * 30, 120); }
  for (let i = 0; i < 9; i++) { const x = r() * 1024, y = 300 + r() * 210, s = 14 + r() * 34; g.beginPath(); for (let k = 0; k < 9; k++) { const a = (k / 9) * 6.28, q = s * (0.6 + r() * 0.6); g[k ? "lineTo" : "moveTo"](x + Math.cos(a) * q * 1.4, y + Math.sin(a) * q); } g.closePath(); g.fillStyle = chip; g.fill(); g.strokeStyle = "rgba(40,25,30,.55)"; g.lineWidth = 2.5; g.stroke(); }
}, seed);
const boards = (cols: string[], seed: number, n = 8, vert = true) => tx(512, 512, (g, r) => {
  const w = 512 / n; for (let i = 0; i < n; i++) { g.save(); if (!vert) { g.translate(0, 512); g.rotate(-Math.PI / 2); } g.fillStyle = pick(r, cols); g.fillRect(i * w, 0, w, 512);
    g.strokeStyle = "rgba(60,30,20,.22)"; g.lineWidth = 2; for (let k = 0; k < 4; k++) { const x = i * w + 6 + r() * (w - 12); g.beginPath(); g.moveTo(x, 0); g.bezierCurveTo(x + 6, 170, x - 6, 340, x, 512); g.stroke(); }
    g.fillStyle = "rgba(35,18,22,.8)"; g.fillRect(i * w, 0, 3.5, 512); g.restore(); }
}, seed);
const gi = (base: string, seed: number) => tx(1024, 512, (g, r) => { // galvanised iron sheets with rust runs
  g.fillStyle = base; g.fillRect(0, 0, 1024, 512); for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.1})`; g.fillRect(i * 256, 0, 256, 512); g.fillStyle = "rgba(30,20,25,.55)"; g.fillRect(i * 256, 0, 4, 512); }
  for (let i = 0; i < 46; i++) { const x = r() * 1024, y = r() * 430, l = 40 + r() * 170, q = g.createLinearGradient(0, y, 0, y + l); q.addColorStop(0, "rgba(150,74,38,.75)"); q.addColorStop(1, "rgba(150,74,38,0)"); g.fillStyle = q; g.fillRect(x, y, 8 + r() * 34, l); }
}, seed);
const ground = tx(1024, 1024, (g, r) => { g.fillStyle = "#b99d78"; g.fillRect(0, 0, 1024, 1024); blotch(g, r, 1024, 1024, 130, ["rgba(235,214,170,.22)", "rgba(120,88,62,.16)", "rgba(108,135,70,.14)"], 90); for (let i = 0; i < 240; i++) { g.fillStyle = pick(r, ["#8f7558", "#d8c19a", "#7f674f"]); g.beginPath(); g.ellipse(r() * 1024, r() * 1024, 2 + r() * 5, 2 + r() * 3, 0, 0, 7); g.fill(); } }); ground.repeat.set(9, 9);
const road = tx(1024, 512, (g, r) => { g.fillStyle = "#a9a59a"; g.fillRect(0, 0, 1024, 512); blotch(g, r, 1024, 512, 70, ["rgba(255,255,255,.08)", "rgba(50,45,55,.09)"], 120); g.strokeStyle = "rgba(50,40,45,.6)"; g.lineWidth = 4; g.strokeRect(0, 0, 1024, 512); for (let i = 0; i < 4; i++) { let x = r() * 1024, y = r() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += (r() - 0.3) * 60; y += (r() - 0.5) * 60; g.lineTo(x, y); } g.lineWidth = 2.5; g.stroke(); } }); road.repeat.set(12, 1);
const sign = tx(2048, 512, (g, r) => {
  g.fillStyle = "#f6cf4f"; g.fillRect(0, 0, 2048, 512); blotch(g, r, 2048, 512, 40, ["rgba(255,255,255,.12)", "rgba(150,90,30,.09)"], 130);
  g.strokeStyle = "#1f6f78"; g.lineWidth = 26; g.strokeRect(24, 24, 2000, 464);
  g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#1f6f78"; g.font = "600 116px 'Baloo 2'"; g.fillText("TINDAHAN NI", 1024, 134);
  g.font = "232px 'Lilita One'"; g.lineWidth = 20; g.lineJoin = "round"; g.strokeStyle = "#5b1f2a"; g.strokeText("ALING CORA", 1024, 318); g.fillStyle = "#d9493c"; g.fillText("ALING CORA", 1024, 312);
  for (const x of [205, 1843]) { g.beginPath(); g.arc(x, 256, 108, 0, 7); g.fillStyle = "#d9493c"; g.fill(); g.lineWidth = 9; g.strokeStyle = "#fff4d8"; g.stroke(); g.fillStyle = "#fff4d8"; g.font = "54px 'Lilita One'"; g.fillText("TROPI", x, 234); g.fillText("KOLA", x, 290); }
});
const note = (lines: string[], bg: string, fg: string, w = 512, h = 384, size = 84) => tx(w, h, (g, r) => { g.fillStyle = bg; g.fillRect(0, 0, w, h); blotch(g, r, w, h, 10, ["rgba(0,0,0,.05)"], 70); g.strokeStyle = "rgba(40,25,30,.85)"; g.lineWidth = 10; g.strokeRect(5, 5, w - 10, h - 10); g.fillStyle = fg; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `800 ${size}px 'Baloo 2'`; lines.forEach((l, i) => g.fillText(l, w / 2, (h * (i + 0.5)) / lines.length * 0.86 + h * 0.09)); });
const BR = ["SABON", "NOODLES", "KAPE", "GATAS", "SUKA", "TOYO", "ASUKAL", "ASIN", "TUYO", "SARDINAS", "BISKWIT", "KENDI"], COL = ["#d9493c", "#f2b632", "#3f8f86", "#3f6fae", "#e8792b", "#6a9b47", "#b45a8c", "#f1e4c3"];
const labels = Array.from({ length: 24 }, (_, i) => tx(256, 256, (g) => { const c = COL[i % 8], d = COL[(i * 3 + 5) % 8]; g.fillStyle = c; g.fillRect(0, 0, 256, 256); g.fillStyle = d === c ? "#fff4d8" : d; if (i % 3 === 0) g.fillRect(0, 150, 256, 60); else if (i % 3 === 1) { g.beginPath(); g.arc(128, 190, 54, 0, 7); g.fill(); } else { g.beginPath(); g.moveTo(0, 256); g.lineTo(256, 150); g.lineTo(256, 256); g.fill(); } g.fillStyle = "#fffaf0"; g.fillRect(14, 52, 228, 74); g.fillStyle = "#3a2530"; g.textAlign = "center"; g.textBaseline = "middle"; const t = BR[i % 12]; g.font = `${t.length > 6 ? 46 : 62}px 'Lilita One'`; g.fillText(t, 128, 92); }, i + 1)).map((map) => toon({ map }));

export class World {
  scene = new THREE.Scene(); sky = skyMat(); key = new THREE.DirectionalLight("#ffffff", 1); front = new THREE.Group(); store = new THREE.Group(); town = new THREE.Group(); counter = new THREE.Group(); crates = new THREE.Group(); mess = new THREE.Group(); across = new THREE.Group(); apron = new THREE.Group(); lock = new THREE.Group(); site = new THREE.Group();
  door = new THREE.Group(); bulb!: THREE.Mesh; candle = new THREE.Group(); glow: THREE.Mesh[] = [];
  private g: THREE.Object3D = this.scene; private r = rng(4242);
  add(geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number, ry = 0, rx = 0, rz = 0) { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; this.g.add(o); return o; }
  /** box by x range, y range, z range */
  bx(a: number, b: number, c: number, d: number, e: number, f: number, m: THREE.Material | string) { return this.add(new THREE.BoxGeometry(b - a, d - c, f - e), typeof m === "string" ? flat(m) : m, (a + b) / 2, (c + d) / 2, (e + f) / 2); }
  cyl(x: number, y: number, z: number, r0: number, r1: number, h: number, m: THREE.Material | string, n = 18) { return this.add(new THREE.CylinderGeometry(r1, r0, h, n), typeof m === "string" ? flat(m) : m, x, y + h / 2, z); }
  roof(w: number, d: number, m: THREE.Material, wave = 0.17) { const n = Math.round(w / wave) * 8, g = new THREE.PlaneGeometry(w, d, n, 1); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.032 * Math.sin((p.getX(i) / wave) * Math.PI * 2)); g.computeVertexNormals(); (m as THREE.MeshLambertMaterial).side = THREE.DoubleSide; return [g, m] as const; }
  bottle(x: number, y: number, z: number, c: string, s = 1, cap = "#d9493c") {
    const g = new THREE.LatheGeometry([[0, 0], [0.034, 0], [0.036, 0.1], [0.033, 0.14], [0.015, 0.19], [0.014, 0.235]].map(([a, b]) => new THREE.Vector2(a * s, b * s)), 14); this.add(g, flat(c), x, y, z); this.cyl(x, y + 0.235 * s, z, 0.018 * s, 0.018 * s, 0.02 * s, cap, 10); this.cyl(x, y + 0.045 * s, z, 0.0375 * s, 0.0375 * s, 0.055 * s, "#fff4d8", 14);
  }
  crate(x: number, y: number, z: number, ry: number, c: string, tag: THREE.Material) {
    const keep = this.g, q = new THREE.Group(); q.position.set(x, y, z); q.rotation.y = ry; keep.add(q); this.g = q; const W = 0.25, D = 0.18, H = 0.26;
    this.bx(-W, W, 0, 0.03, -D, D, c); for (const [a, b] of [[0.03, 0.1], [0.17, H]]) { this.bx(-W, W, a, b, D - 0.025, D, c); this.bx(-W, W, a, b, -D, -D + 0.025, c); this.bx(-W, -W + 0.025, a, b, -D, D, c); this.bx(W - 0.025, W, a, b, -D, D, c); }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.bx(sx > 0 ? W - 0.05 : -W, sx > 0 ? W : -W + 0.05, 0, H, sz > 0 ? D - 0.05 : -D, sz > 0 ? D : -D + 0.05, c);
    this.bx(-0.13, 0.13, 0.06, 0.2, D - 0.02, D + 0.008, tag);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) this.bottle(-0.18 + i * 0.09, 0.03, -0.105 + j * 0.105, (i + j) % 5 ? "#5b2b1f" : "#c9742e", 1.25); this.g = keep;
  }
  goods(x0: number, x1: number, y: number, z: number, maxH: number) {
    const r = this.r; let x = x0; while (x < x1 - 0.06) {
      const k = r(), lab = labels[Math.floor(r() * 24)]; let w = 0.1;
      if (k < 0.34) { const n = 2 + Math.floor(r() * 2), lv = maxH > 0.3 ? 2 : 1; w = n * 0.105; if (x + w > x1) break; for (let i = 0; i < n; i++) for (let l = 0; l < lv; l++) this.cyl(x + 0.052 + i * 0.105, y + l * 0.125, z, 0.048, 0.048, 0.12, lab); }
      else if (k < 0.68) { w = 0.15 + r() * 0.07; if (x + w > x1) break; const h = Math.min(maxH - 0.05, 0.18 + r() * 0.12); this.bx(x, x + w, y, y + h, z - 0.06, z + 0.06, lab); }
      else if (k < 0.86) { const c = pick(r, ["#5b2b1f", "#c9742e", "#3f8f86", "#e9d9a8"]); w = 0.3; if (x + w > x1) break; for (let i = 0; i < 3; i++) this.bottle(x + 0.05 + i * 0.1, y, z, c, 1.15, pick(r, COL)); }
      else { w = 0.2; if (x + w > x1) break; const c = pick(r, ["#e9a13b", "#e37d8b", "#a7cf8a"]); this.cyl(x + 0.1, y, z, 0.085, 0.085, 0.19, c, 20); this.cyl(x + 0.1, y + 0.19, z, 0.07, 0.07, 0.035, "#d9493c", 20); }
      x += w + 0.018;
    }
  }
  strip(x: number, y: number, z: number, n: number, i: number) { for (let k = 0; k < n; k++) { const o = this.bx(x - 0.055, x + 0.055, y - (k + 1) * 0.13 + 0.012, y - k * 0.13, z - 0.006, z + 0.006, labels[(i * 5) % 24]); o.rotation.y = (this.r() - 0.5) * 0.25; } }
  leafTree(x: number, z: number, h: number, kind: "coco" | "banana") {
    const r = this.r; if (kind === "coco") { const pts = [0, 1, 2, 3, 4].map((i) => new THREE.Vector3(x + Math.sin(i * 0.5) * 0.35, (h * i) / 4, z)); this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 20, 0.13, 9), flat("#8d6b4c"), 0, 0, 0); }
    else for (let i = 0; i < 2; i++) this.cyl(x + i * 0.3, 0, z + i * 0.1, 0.12, 0.08, h * 0.75, "#9bab5a", 10);
    const top = kind === "coco" ? new THREE.Vector3(x + Math.sin(2) * 0.35, h, z) : new THREE.Vector3(x, h * 0.72, z), n = kind === "coco" ? 13 : 9;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 6.28 + r() * 0.3, L = kind === "coco" ? 2.1 + r() * 0.5 : 1.5 + r() * 0.4, up = kind === "coco" ? 0.55 + r() * 0.5 : 1.1 + r() * 0.5, W = kind === "coco" ? 0.26 : 0.27, pos: number[] = [], idx: number[] = [], S = 12;
      for (let k = 0; k <= S; k++) { const t = k / S, q = L * t, yy = up * Math.sin(t * 2.0) - t * t * (kind === "coco" ? 1.5 : 0.7), w = W * Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.06)) * (kind === "coco" && k % 2 ? 0.62 : 1); for (const s of [-1, 0, 1]) pos.push(top.x + Math.cos(a) * q - Math.sin(a) * w * s, top.y + yy - Math.abs(s) * w * 0.45, top.z + Math.sin(a) * q + Math.cos(a) * w * s); }
      for (let k = 0; k < S; k++) for (const o of [0, 1]) { const b = k * 3 + o; idx.push(b, b + 3, b + 1, b + 1, b + 3, b + 4); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); const key = "leaf" + (i % 3); if (!mc.has(key)) mc.set(key, toon({ color: ["#5d9a45", "#74ad4d", "#4b8748"][i % 3], side: THREE.DoubleSide })); this.add(g, mc.get(key)!, 0, 0, 0);
    }
    if (kind === "coco") for (let i = 0; i < 4; i++) this.add(new THREE.SphereGeometry(0.14, 12, 10), flat("#7c8f3c"), top.x + Math.cos(i * 1.6) * 0.2, top.y - 0.12, top.z + Math.sin(i * 1.6) * 0.2);
  }
  house(x: number, z: number, w: number, h: number, wall: string, roofC: string, seed: number) {
    const m = toon({ map: plaster(wall, "#b9aa95", seed) }); this.bx(x - w / 2, x + w / 2, 0, h, z - 2, z + 2, m);
    const [g, mm] = this.roof(w + 0.8, 2.9, toon({ map: gi(roofC, seed) })); for (const s of [-1, 1]) this.add(g, mm, x, h + 0.42, z + s * 1.3, 0, -Math.PI / 2 + s * 0.42);
    this.add(new THREE.CylinderGeometry(1.45, 1.45, w, 3, 1), m, x, h - 0.35, z, 0, 0, Math.PI / 2).scale.set(0.8, 1, 1.5);
    for (const k of [-0.27, 0.27]) { const a = x + k * w; this.bx(a - 0.5, a + 0.5, 1.15, 2.15, z + 2, z + 2.06, "#6d4a35"); for (let i = 0; i < 6; i++) { const q = this.bx(a - 0.43, a + 0.43, 1.22 + i * 0.15, 1.25 + i * 0.15, z + 2.02, z + 2.16, "#cfe0dc"); q.rotation.x = 0.5; } }
  }
  constructor() {
    const S = this.scene; S.add(this.key, this.key.target, this.store, this.town); this.store.add(this.front, this.counter, this.crates, this.mess, this.apron); this.town.add(this.across); this.key.castShadow = true; this.key.shadow.mapSize.set(4096, 4096); this.key.shadow.bias = -0.0004; this.key.shadow.normalBias = 0.02; this.key.shadow.radius = 2;
    const sc = this.key.shadow.camera; sc.left = -13; sc.right = 13; sc.top = 13; sc.bottom = -13; sc.near = 1; sc.far = 70;
    const sk = new THREE.Mesh(new THREE.SphereGeometry(600, 32, 24), this.sky); sk.layers.set(NOINK); sk.renderOrder = -5; S.add(sk);
    // ---------------- street and neighbours ----------------
    this.g = this.town;
    this.add(new THREE.PlaneGeometry(160, 160), toon({ map: ground }), 0, 0, 0, 0, -Math.PI / 2); const rd = this.bx(-70, 70, -0.1, 0.035, 5.1, 9.4, toon({ map: road })); rd.castShadow = false;
    this.house(-6.6, -2.6, 5.2, 3.1, "#d9b08a", "#8d979b", 3); this.house(6.9, -3.4, 5.4, 3.5, "#9fbf9a", "#a8735a", 5); this.house(-13.5, -6, 6, 3.2, "#c7cfc0", "#b58a68", 6); this.house(14, -5.5, 6, 3.3, "#e3c98f", "#7f9aa0", 8); this.house(1, -11, 8, 4.3, "#c99f93", "#8d979b", 9);
    this.leafTree(-3.9, -4.4, 6.9, "coco"); this.leafTree(4.1, -6.2, 8.2, "coco"); this.leafTree(-9.5, -9, 7.6, "coco"); this.leafTree(3.35, -1.2, 2.5, "banana"); this.leafTree(-3.4, -1.9, 2.2, "banana"); this.leafTree(10, -9, 7, "coco");
    for (const x of [-4.1, 9.5]) { this.cyl(x, 0, 4.4, 0.11, 0.08, 7.2, "#7d6a5b", 10); this.bx(x - 0.8, x + 0.8, 6.5, 6.6, 4.35, 4.45, "#6b584b"); for (const k of [-0.65, 0, 0.65]) this.cyl(x + k, 6.6, 4.4, 0.04, 0.04, 0.12, "#e6ecef", 8); }
    for (const k of [-0.65, 0, 0.65]) for (const [a, b] of [[-4.1, 9.5], [-30, -4.1]]) this.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(a + k, 6.7, 4.4), new THREE.Vector3((a + b) / 2 + k, 6.15, 4.4), new THREE.Vector3(b + k, 6.7, 4.4)]), 24, 0.012, 5), flat("#2c2530"), 0, 0, 0);
    this.add(new THREE.SphereGeometry(1, 28, 16), flat("#7fa58a"), -45, -14, -95).scale.set(55, 30, 20); this.add(new THREE.SphereGeometry(1, 28, 16), flat("#8fb3a0"), 40, -14, -120).scale.set(70, 38, 20);
    for (let i = 0; i < 26; i++) { const x = -30 + i * 2.4 + this.r(), z = -12 - this.r() * 6; this.add(new THREE.SphereGeometry(1.1 + this.r() * 1.2, 12, 9), flat(pick(this.r, ["#6a9b47", "#568a45", "#7aa850"])), x, 0.8 + this.r(), z); }
    // opposite side of the street (seen from inside)
    this.g = this.across; for (const [x, c, q] of [[-4, "#d7b98a", "#8d979b"], [3.6, "#8fb0ae", "#a8735a"], [11, "#d9a78a", "#8d979b"]] as const) { this.bx(x - 3, x + 3, 0, 3, 13, 17, c); const [g, m] = this.roof(7, 2.9, toon({ map: gi(q, 4) })); this.add(g, m, x, 3.5, 13.9, 0, -Math.PI / 2 - 0.42); for (const k of [-1.3, 1.3]) { const o = this.bx(x + k - 0.45, x + k + 0.45, 1.1, 2, 12.96, 13, "#5f4638"); o.userData.win = 1; } }
    // ---------------- construction site (its own little set) ----------------
    S.add(this.site); this.g = this.site; this.bx(-60, 60, -0.2, 0, -70, 30, "#b08a62"); const blk = tx(512, 512, (g, r) => { g.fillStyle = "#6f6a68"; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) { g.fillStyle = pick(r, ["#a8a39b", "#b3ada3", "#9d988f"]); g.fillRect(x * 128 + (y % 2) * 64 + 3, y * 64 + 3, 122, 58); } }); const bm = toon({ map: blk });
    this.bx(-4.5, -0.9, 0, 2.3, -3.2, -3, bm); this.bx(-0.9, 1.2, 0, 1.3, -3.2, -3, bm); this.bx(1.2, 5, 0, 2.9, -3.2, -3, bm); for (const x of [-3, -0.9, 1.2, 3.4]) { this.bx(x - 0.15, x + 0.15, 0, 3.4, -3.0, -2.7, "#c3bdb1"); for (const k of [-0.08, 0.08]) this.cyl(x + k, 3.4, -2.85, 0.014, 0.014, 0.8, "#8a4b30", 6); }
    for (const x of [-2.4, -0.2, 2.0]) for (const z of [-2.2, -1.5]) this.cyl(x, 0, z, 0.045, 0.045, 4.6, "#b98a50", 8); for (const y of [1.9, 3.5]) { this.bx(-2.6, 2.2, y, y + 0.06, -2.25, -1.45, "#a8703f"); this.bx(-2.6, 2.2, y - 0.1, y - 0.04, -1.5, -1.43, "#b98a50"); }
    this.add(new THREE.ConeGeometry(1.25, 1.0, 22), flat("#d9b77c"), 2.7, 0.5, -0.9); for (let i = 0; i < 5; i++) { const o = this.bx(-2.5 + (i % 2) * 0.1, -1.6 + (i % 2) * 0.1, i * 0.17, i * 0.17 + 0.16, -1.1, -0.6, "#b9b4a8"); o.rotation.y = (i % 3) * 0.07; } this.leafTree(-5, -9, 7, "coco"); this.leafTree(4.6, -11, 8, "coco");
    // ---------------- the store shell ----------------
    this.g = this.store; const teal = toon({ map: plaster("#58a79c", "#c9bda6", 2) }), cream = toon({ map: boards(["#ecd9b0", "#e5cfa2", "#f0dfba"], 3) }), wood = toon({ map: boards(["#a8703f", "#9a6337", "#b57c49"], 4, 4, false) }), inner = toon({ map: boards(["#d2a875", "#c89c68", "#d9b283"], 5, 9) });
    const X = 2.2, Z = 1.8, T = 0.1, H = F + 2.72;
    const fl = tx(512, 512, (g, r) => { g.fillStyle = "#b8846a"; g.fillRect(0, 0, 512, 512); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = (i + j) % 2 ? "#c9735a" : "#ead9b8"; g.fillRect(i * 128 + 2, j * 128 + 2, 124, 124); g.fillStyle = `rgba(60,35,30,${r() * 0.12})`; g.fillRect(i * 128, j * 128, 128, 128); } }); fl.repeat.set(3, 2.6);
    this.bx(-X - 0.15, X + 0.15, 0, F - 0.005, -Z - 0.15, Z + 0.55, "#b9b0a2"); const fp = this.add(new THREE.PlaneGeometry(2 * X, 2 * Z), toon({ map: fl }), 0, F, 0, 0, -Math.PI / 2); fp.castShadow = false;
    { const t = fl.clone(); t.repeat.set(3, 2.6 * 3 / 3.6); t.needsUpdate = true; this.g = this.apron; this.add(new THREE.PlaneGeometry(2 * X, 3), toon({ map: t }), 0, F, Z + 1.5, 0, -Math.PI / 2).castShadow = false; this.g = this.store; }
    for (const s of [-1, 1]) { const a = s * X; this.bx(Math.min(a, a + s * T), Math.max(a, a + s * T), 0, 1.15, -Z, Z, teal); this.bx(Math.min(a, a + s * T), Math.max(a, a + s * T), 1.15, H, -Z, Z, cream); this.bx(s > 0 ? X - 0.02 : -X, s > 0 ? X : -X + 0.02, F, H, -Z, Z, inner); }
    // back wall with the curtained way into the house
    this.bx(-X, 0.98, F, H, -Z - T, -Z, inner); this.bx(1.88, X, F, H, -Z - T, -Z, inner); this.bx(0.98, 1.88, 2.2, H, -Z - T, -Z, inner); for (const x of [0.93, 1.86]) this.bx(x, x + 0.07, F, 2.24, -Z - 0.02, -Z + 0.05, wood); this.bx(0.93, 1.93, 2.2, 2.28, -Z - 0.02, -Z + 0.05, wood);
    { const g = new THREE.PlaneGeometry(0.9, 2.0, 60, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, 0.045 * Math.sin(p.getX(i) * 42)); g.computeVertexNormals(); const t = tx(256, 512, (q) => { q.fillStyle = "#5f86b5"; q.fillRect(0, 0, 256, 512); for (let i = 0; i < 5; i++) for (let j = 0; j < 9; j++) { q.fillStyle = (i + j) % 2 ? "#f3e2c4" : "#f0a8bd"; q.beginPath(); q.arc(26 + i * 51, 30 + j * 57, 11, 0, 7); q.fill(); } }); this.add(g, toon({ map: t, side: THREE.DoubleSide }), 1.43, 1.2, -Z - 0.03); }
    // shelves
    for (const y of [0.5, 0.94, 1.38, 1.82]) { this.bx(-2.15, 0.8, y + F - 0.035, y + F, -Z, -Z + 0.34, wood); this.goods(-2.08, 0.74, y + F, -Z + 0.2, 0.38); } for (const x of [-2.17, -0.7, 0.78]) this.bx(x, x + 0.045, F, 2.05, -Z, -Z + 0.34, wood);
    this.goods(-2.0, 0.6, F + 0.005, -Z + 0.2, 0.42); this.bx(-2.15, 0.8, 2.22, 2.26, -Z, -Z + 0.3, wood); this.goods(-2.05, 0.7, 2.26, -Z + 0.16, 0.36);
    for (const y of [0.9, 1.45, 2.0]) { this.bx(-X, -X + 0.3, y + F - 0.035, y + F, -1.3, 0.9, wood); } { const k = this.g, q = new THREE.Group(); q.position.set(-X + 0.16, 0, 0); q.rotation.y = Math.PI / 2; k.add(q); this.g = q; for (const y of [0.9, 1.45, 2.0]) this.goods(-0.85, 1.25, y + F, 0, 0.42); this.g = k; }
    this.bx(0.02, 0.5, 1.5, 1.86, -Z + 0.3, -Z + 0.31, toon({ map: note(["LISTAHAN", "NG UTANG"], "#f1e4c3", "#a53f3a", 512, 384, 92) })); // the list hangs off the shelf
    // ceiling bulb, candle
    this.cyl(0.1, 2.32, 0.1, 0.009, 0.009, H - 2.32, "#2c2530", 6); this.cyl(0.1, 2.3, 0.1, 0.035, 0.028, 0.08, "#3a3540", 12); this.bulb = this.add(new THREE.SphereGeometry(0.062, 18, 14), new THREE.MeshBasicMaterial({ color: "#fff" }), 0.1, 2.245, 0.1); this.bulb.castShadow = false;
    // roof and awning
    { const [g, m] = this.roof(5.3, 3.1, toon({ map: gi("#9aa5a6", 2) })); this.add(g, m, 0, H + 0.34, 1.32, 0, -Math.PI / 2 + 0.3).userData.top = 1; this.add(g, m, 0, H + 0.34, -1.5, 0, -Math.PI / 2 - 0.3).userData.top = 1; }
    for (const s of [-1, 1]) { const o = this.add(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(s * (X + 0.05), H - 0.02, -Z), new THREE.Vector3(s * (X + 0.05), H - 0.02, Z), new THREE.Vector3(s * (X + 0.05), H + 0.7, 0)]), flat("#e5cfa2"), 0, 0, 0); (o.material as THREE.Material).side = THREE.DoubleSide; o.geometry.computeVertexNormals(); }
    for (const x of [-2.3, 2.3]) { this.cyl(x, 0, 2.62, 0.05, 0.05, 2.6, "#8a5f3d", 10); } this.bx(-2.5, 2.5, 2.56, 2.66, 2.57, 2.67, "#8a5f3d");
    // ---------------- front wall: counter window + door ----------------
    this.g = this.front; const a0 = -1.6, a1 = 0.72, y0 = 1.08, y1 = 2.18, d0 = 1.08, d1 = 1.9, dt = 2.16;
    for (const [m, lo, hi] of [[teal, 0, y0]] as const) { this.bx(-X, d0, lo, hi, Z, Z + T, m); this.bx(d1, X, lo, hi, Z, Z + T, m); }
    this.bx(-X, a0, y0, H, Z, Z + T, cream); this.bx(a1, d0, y0, H, Z, Z + T, cream); this.bx(d1, X, y0, H, Z, Z + T, cream); this.bx(a0, a1, y1, H, Z, Z + T, cream); this.bx(d0, d1, dt, H, Z, Z + T, cream);
    this.bx(a0 - 0.1, a1 + 0.1, y0 - 0.05, y0 + 0.01, Z - 0.25, Z + 0.38, wood); for (const x of [a0 - 0.07, a1]) this.bx(x, x + 0.07, y0, y1, Z - 0.02, Z + T + 0.03, wood); this.bx(a0 - 0.07, a1 + 0.07, y1, y1 + 0.07, Z - 0.02, Z + T + 0.03, wood);
    for (const x of [d0 - 0.07, d1]) this.bx(x, x + 0.07, F, dt + 0.07, Z - 0.02, Z + T + 0.03, wood); this.bx(d0, d1, dt, dt + 0.07, Z - 0.02, Z + T + 0.03, wood);
    for (let i = 0; i < 9; i++) this.strip(a0 + 0.14 + i * 0.255, y1 - 0.02, Z + 0.06, [3, 2, 4, 2, 3, 2, 4, 3, 2][i], i + 1);
    for (const [x, c, l] of [[-1.38, "#e9a13b", "#d9493c"], [-1.13, "#e37d8b", "#3f6fae"], [0.5, "#a7cf8a", "#d9493c"]] as const) { this.cyl(x, y0 + 0.01, Z + 0.17, 0.1, 0.1, 0.23, c, 22); this.cyl(x, y0 + 0.24, Z + 0.17, 0.083, 0.083, 0.045, l, 22); }
    this.add(new THREE.BoxGeometry(4.5, 0.98, 0.06), [flat("#8a5f3d"), flat("#8a5f3d"), flat("#8a5f3d"), flat("#8a5f3d"), toon({ map: sign }), flat("#8a5f3d")] as unknown as THREE.Material, 0, 3.06, 2.86, 0, -0.06);
    for (const x of [-1.7, 1.7]) this.bx(x - 0.04, x + 0.04, 2.5, 3.4, 2.74, 2.8, "#8a5f3d");
    this.bx(-1.3, -0.62, 0.53, 1.02, Z + T, Z + T + 0.012, toon({ map: note(["BAWAL UTANG", "NGAYON.", "BUKAS, PWEDE."], "#fff4d8", "#a53f3a", 640, 480, 88) })).rotation.z = 0.03; this.bx(0.1, 0.52, 0.42, 0.84, Z + T, Z + T + 0.012, toon({ map: note(["MAY", "YELO"], "#a9d8e6", "#1f4f78", 384, 384, 128) })).rotation.z = -0.05;
    this.door.position.set(d1, 0, Z + 0.05); this.front.add(this.door); this.g = this.door; const dw = d1 - d0; this.bx(-dw, 0, F, dt, -0.03, 0.03, toon({ map: boards(["#7f9fb0", "#7394a6", "#8cabba"], 6, 5) })); for (const y of [0.5, 1.15, 1.8]) this.bx(-dw + 0.05, -0.05, y, y + 0.1, 0.03, 0.055, "#64828f");
    this.bx(-dw + 0.02, -dw + 0.18, 1.14, 1.19, 0.03, 0.05, "#8b9097"); this.lock.position.set(-dw + 0.1, 1.165, 0.078); this.door.add(this.lock); this.g = this.lock;
    this.add(new THREE.TorusGeometry(0.03, 0.009, 10, 22), flat("#a7adb5"), 0, -0.02, 0); this.bx(-0.045, 0.045, -0.115, -0.03, -0.018, 0.022, "#e0ae42"); this.cyl(0, -0.085, 0.022, 0.011, 0.011, 0.004, "#3a2530", 12).rotation.x = Math.PI / 2; this.bx(-0.004, 0.004, -0.1, -0.08, 0.02, 0.0255, "#3a2530");
    // ---------------- outside dressing ----------------
    this.g = this.front; this.bx(-2.1, -0.75, 0.44, 0.5, 2.28, 2.6, wood); for (const x of [-2, -0.9]) this.bx(x, x + 0.07, 0, 0.44, 2.33, 2.55, "#8a5f3d");
    const tag = toon({ map: note(["KOLA"], "#fff4d8", "#a53f3a", 384, 192, 130) }); this.crate(2.55, 0, 2.15, -0.15, "#d9493c", tag); this.crate(2.58, 0.262, 2.13, -0.05, "#f2b632", tag); this.crate(2.55, 0.524, 2.16, -0.22, "#d9493c", tag);
    for (const [x, c, q] of [[-2.55, "#d9493c", "#6a9b47"], [-2.95, "#3f6fae", "#568a45"], [-3.3, "#f2b632", "#7aa850"]] as const) { this.cyl(x, 0, 2.15, 0.12, 0.15, 0.27, c, 16); for (let i = 0; i < 7; i++) { const o = this.add(new THREE.SphereGeometry(0.11, 8, 6), flat(q), x + Math.cos(i) * 0.12, 0.4 + (i % 3) * 0.1, 2.15 + Math.sin(i) * 0.1); o.scale.set(0.7, 1.7, 0.4); o.rotation.set(i, i * 2, Math.cos(i) * 0.7); } }
    // ---------------- inside dressing, switched per shot ----------------
    this.g = this.counter; this.bx(-1.15, 0.75, 0.9, 0.95, -0.08, 0.62, wood); for (const x of [-1.1, 0.64]) for (const z of [-0.03, 0.5]) this.bx(x, x + 0.07, F, 0.9, z, z + 0.07, "#8a5f3d"); this.bx(-1.1, 0.7, F, 0.9, 0.53, 0.56, toon({ map: boards(["#58a79c", "#4f9a90", "#63b0a5"], 8, 7) }));
    this.counter.add(this.candle); this.candle.position.set(-0.09, 0, 0.1); this.g = this.candle; this.cyl(0.55, 0.95, 0.32, 0.075, 0.085, 0.02, "#e6ecef", 18); this.cyl(0.55, 0.97, 0.32, 0.028, 0.026, 0.17, "#f4ead2", 12); { const o = this.add(new THREE.SphereGeometry(0.02, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(7, 3.6, 1.0) }), 0.55, 1.175, 0.32); o.scale.y = 1.9; o.castShadow = false; }
    this.g = this.crates; this.crate(-0.86, F, 0.95, 0.08, "#d9493c", tag); this.crate(-0.84, F + 0.262, 0.95, -0.05, "#f2b632", tag); this.crate(0.02, F, 0.98, -0.1, "#3f8f86", tag); this.crate(0.62, F, 0.93, 0.12, "#d9493c", tag); this.crate(0.64, F + 0.262, 0.94, 0.02, "#d9493c", tag);
    this.g = this.mess; for (let i = 0; i < 15; i++) { const o = this.add(new THREE.BoxGeometry(0.16, 0.21, 0.05), labels[(i * 7) % 24], -1.1 + this.r() * 2.6, F + 0.05 + this.r() * 0.02, 0.75 + this.r() * 0.9, this.r() * 6, -1.2 + this.r() * 0.3, this.r() * 0.6); o.scale.setScalar(0.9 + this.r() * 0.35); }
  }
}
