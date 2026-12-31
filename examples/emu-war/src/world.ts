// The outback as one three.js scene, posed per frame from story.ts. Each shot owns a set (group); sky, ground, light and
// distant scenery are shared. Characters are flat lit cards on the NOINK layer; props are real 3D with ink lines.
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { LIGHTS, LOOK } from "./lights";
import { TONE, CHAR, twoTone, untone } from "./shade";
import { NOINK } from "./ink";
import { cardShade, blobMaterial, CARD_K } from "./cardshade";
import { cloudHD, ctex, rep, rng } from "./paint";
import { Pen, Outfit, bodyFront, bodySide, fxStars, fxPuff, fxContact, Expr } from "./toon";
import { drawEmu, EmuOpts } from "./emu";
import { FPS, SHOTS, T, V3, camAt, shotAt, clamp01, easeOut, back, hh, runX, Shot } from "./story";

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const SU = 0.00216, SUE = 0.0021;
/** jagged star (500 canvas): outer / inner / core layers, no disc */
const star = (p: Pen, seed: number, n: number, R: number, cols: string[], ol: number) => cols.forEach((c, l) => {
  const pts: [number, number][] = [], k = [1, 0.66, 0.36][l];
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + seed, rr = R * k * (i % 2 ? 0.42 : 0.72 + 0.28 * hh(i, seed)); pts.push([250 + rr * Math.cos(a), 250 + rr * Math.sin(a)]); }
  p.poly(pts, c, l ? 0 : ol);
});
/** radiating action lines around a reveal */
const rays = (p: Pen, t: number) => { for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, e = 1 - (1 - t) ** 3, r0 = 105 + 105 * e, r1 = 190 + 55 * e, w = 0.045 * (1 - t); if (r1 <= r0) continue; p.poly([[250 + r0 * Math.cos(a), 250 + r0 * Math.sin(a)], [250 + r1 * Math.cos(a - w), 250 + r1 * Math.sin(a - w)], [250 + r1 * Math.cos(a + w), 250 + r1 * Math.sin(a + w)]], "#fff6cf", 3); } };
const DUST = new THREE.Color(0.8, 0.5, 0.27);
const q = (v: number, n = 60) => Math.round(v * n) / n;

// ---------------- cards ----------------
const blank = (() => { const c = document.createElement("canvas"); c.width = c.height = 2; return new THREE.CanvasTexture(c); })();
const texOf = (w: number, h: number) => { const cv = document.createElement("canvas"); cv.width = w; cv.height = h; const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
const paintOn = (t: THREE.CanvasTexture, k: number, draw: (p: Pen) => void) => {
  const cv = t.image as HTMLCanvasElement, g = cv.getContext("2d")!;
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(k, 0, 0, k, 0, 0); draw(new Pen(g)); t.needsUpdate = true;
};
const litMat = (map: THREE.Texture) => { const m = cardShade(new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide })); m.alphaToCoverage = false; return m; };
const pxScale = (m: THREE.Object3D) => { m.onBeforeRender = (r) => { const rt = r.getRenderTarget(); CARD_K.uPx.value = (rt ? rt.height : r.domElement.height) / 1920; }; };
const contact = ctex("contact", 128, 128, (g) => fxContact(new Pen(g), "#9c8a93"));
const blobGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);

/** a character: one canvas redrawn only when its drawing key changes, plus a contact shadow */
class Card {
  mesh: THREE.Mesh; tex: THREE.CanvasTexture; blob: THREE.Mesh; key = "";
  constructor(parent: THREE.Object3D, public w: number, public h: number, public k: number, su: number, blobW: number, private top = 0) {
    this.tex = texOf(w * k, h * k);
    const g = new THREE.PlaneGeometry(w * su, h * su); g.translate(0, (975 + top - h / 2) * su, 0); // top = headroom above the design space
    this.mesh = new THREE.Mesh(g, litMat(this.tex)); this.mesh.layers.set(NOINK); this.mesh.receiveShadow = true; this.mesh.renderOrder = 1; pxScale(this.mesh);
    this.blob = new THREE.Mesh(blobGeo, blobMaterial(contact)); this.blob.layers.set(NOINK); this.blob.renderOrder = 0.5; this.blob.scale.set(blobW, 1, blobW * 0.38);
    parent.add(this.mesh, this.blob);
  }
  put(cam: THREE.Camera, x: number, y: number, z: number, mirror: boolean, key: string, draw: (p: Pen) => void, scale = 1, sy = 1, roll = 0) {
    if (key !== this.key) { paintOn(this.tex, this.k, (p) => { p.g.translate(0, this.top); draw(p); }); this.key = key; }
    const m = this.mesh; m.position.set(x, y, z); m.rotation.order = "YXZ";
    m.rotation.set(0, Math.atan2(cam.position.x - x, cam.position.z - z), roll); m.scale.set(mirror ? -scale : scale, scale * sy, scale);
    this.blob.position.set(x, 0.02, z);
  }
}
const KHAKI: Outfit = { jacket: "#b98f4c", pants: "#8b6a3a", boots: "#4a2f22", hat: "slouch", belt: "#6b4326", buttons: "#e8c45a", skin: "#ffd9b3" };
const OFF: Outfit = { ...KHAKI, jacket: "#a67c3e", moustache: "#4a2418", build: "stout", belt: null, sash: "#6b4326" };
const SOL2: Outfit = { ...KHAKI, skin: "#efbf94", moustache: "#33231c" };
const LIGHT2D = -135 * (Math.PI / 180);

const lidAt = (f: number, seed: number) => { const p = 46 + Math.round(20 * hh(seed)), k = (f + Math.round(40 * hh(seed, 2))) % p; return k < 4 ? [0.6, 1, 1, 0.6][k] : 0; };

// ---------------- painted ground ----------------
const dirt = () => ctex("outbackDirt", 2048, 2048, (g, r) => {
  g.fillStyle = "#d58a4c"; g.fillRect(0, 0, 2048, 2048);
  const wrap = (x: number, y: number, R: number, fn: () => void) => { for (const ox of [-2048, 0, 2048]) for (const oy of [-2048, 0, 2048]) { if (x + ox + R < 0 || x + ox - R > 2048 || y + oy + R < 0 || y + oy - R > 2048) continue; g.save(); g.translate(x + ox, y + oy); fn(); g.restore(); } };
  for (let i = 0; i < 120; i++) { const x = r() * 2048, y = r() * 2048, a = 60 + r() * 190, c = ["rgba(236,166,96,.34)", "rgba(184,98,56,.30)", "rgba(224,150,84,.4)", "rgba(168,92,66,.22)"][i % 4], ro = r() * 3; wrap(x, y, a, () => { g.fillStyle = c; g.beginPath(); g.ellipse(0, 0, a, a * 0.5, ro, 0, 7); g.fill(); }); }
  for (let i = 0; i < 70; i++) { // dry cracks, inked
    const x = r() * 2048, y = r() * 2048, pts: number[][] = [[0, 0]]; let an = r() * 7;
    for (let k = 0; k < 5; k++) { an += (r() - 0.5) * 1.4; const [a, b] = pts[k]; pts.push([a + Math.cos(an) * 34, b + Math.sin(an) * 34]); }
    wrap(x, y, 200, () => { g.strokeStyle = "rgba(92,44,40,.55)"; g.lineWidth = 5; g.lineCap = "round"; g.lineJoin = "round"; g.beginPath(); pts.forEach(([a, b], k) => (k ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); });
  }
  for (let i = 0; i < 260; i++) { const x = r() * 2048, y = r() * 2048, a = 5 + r() * 15; wrap(x, y, 30, () => { g.fillStyle = "rgba(92,44,40,.6)"; g.beginPath(); g.ellipse(2, 5, a + 3, a * 0.7 + 3, 0, 0, 7); g.fill(); g.fillStyle = i % 3 ? "#e8aa6c" : "#b9683f"; g.beginPath(); g.ellipse(0, 0, a, a * 0.68, 0, 0, 7); g.fill(); }); }
});
const iron = () => ctex("corrugated", 512, 512, (g) => {
  for (let i = 0; i < 16; i++) { const l = g.createLinearGradient(i * 32, 0, i * 32 + 32, 0); l.addColorStop(0, "#8b9aa3"); l.addColorStop(0.5, "#d3dcdc"); l.addColorStop(1, "#7a8790"); g.fillStyle = l; g.fillRect(i * 32, 0, 32, 512); }
  for (let i = 0; i < 26; i++) { g.fillStyle = "rgba(176,84,44,.45)"; g.fillRect((i * 97) % 512, (i * 53) % 400, 14, 40 + ((i * 37) % 90)); }
  g.fillStyle = "rgba(40,30,40,.7)"; for (const y of [0, 170, 340]) g.fillRect(0, y, 512, 6);
});
const wood = (key: string, col: string) => ctex("wood" + key, 512, 512, (g, r) => {
  g.fillStyle = col; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 90; i++) { g.strokeStyle = i % 2 ? "rgba(60,30,20,.25)" : "rgba(255,225,170,.2)"; g.lineWidth = 2 + r() * 4; const y = r() * 512; g.beginPath(); g.moveTo(r() * 300, y); g.lineTo(200 + r() * 312, y + 6); g.stroke(); }
  g.fillStyle = "rgba(40,22,22,.85)"; for (let i = 0; i < 5; i++) g.fillRect(0, i * 128 - 4, 512, 8);
});

const mats = new Map<string, THREE.MeshLambertMaterial>();
const lam = (c: string | THREE.Texture, key = "") => {
  const id = typeof c === "string" ? c : key; let m = mats.get(id);
  if (!m) { m = twoTone(new THREE.MeshLambertMaterial(typeof c === "string" ? { color: c } : { map: c })); mats.set(id, m); }
  return m;
};
const add = (g: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) => {
  const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; g.add(o); return o;
};
const box = (x: number, y: number, z: number) => new THREE.BoxGeometry(x, y, z);
const cyl = (a: number, b: number, h: number, n = 16) => new THREE.CylinderGeometry(a, b, h, n);
const bar = (g: THREE.Object3D, a: V3, b: V3, r: number, m: THREE.Material) => {
  const A = V(...a), B = V(...b), o = add(g, cyl(r, r, A.distanceTo(B), 8), m); o.position.copy(A).add(B).multiplyScalar(0.5); o.quaternion.setFromUnitVectors(V(0, 1, 0), B.sub(A).normalize()); return o;
};

// ---------------- props ----------------
const gumTree = (seed: number, s = 1) => {
  const g = new THREE.Group(), r = rng(seed * 77 + 5), bark = lam("#e2cfb8"), leaf = [lam("#8a9a45"), lam("#6f8a3f"), lam("#a3a84f")];
  bar(g, [0, 0, 0], [0.25, 2.6, 0], 0.17, bark); bar(g, [0.2, 2.2, 0], [1.3, 4.1, 0.2], 0.1, bark); bar(g, [0.22, 2.4, 0], [-0.9, 4.4, -0.2], 0.1, bark);
  for (const [x, y, z, a] of [[1.4, 4.4, 0.2, 1.25], [-1.0, 4.8, -0.2, 1.35], [0.2, 5.5, 0, 1.3], [0.5, 4.3, 0.8, 0.8]]) {
    const o0 = new THREE.IcosahedronGeometry(a, 4); o0.deleteAttribute("uv"); o0.deleteAttribute("normal"); const o = mergeVertices(o0, 1e-3), p = o.attributes.position; // lumpy canopy
    for (let i = 0; i < p.count; i++) { const v = V(p.getX(i), p.getY(i), p.getZ(i)), k = 1 + 0.11 * Math.sin((v.x / a) * 6 + seed) * Math.cos((v.z / a) * 5 + (v.y / a) * 5); p.setXYZ(i, v.x * k, v.y * k * 0.62, v.z * k); }
    o.computeVertexNormals(); add(g, o, leaf[Math.floor(r() * 3)], x, y, z);
  }
  g.scale.setScalar(s); g.rotation.y = r() * 6; return g;
};
const windpump = () => {
  const g = new THREE.Group(), st = lam("#8e979c"), red = lam("#c8452f"), wh = lam("#e9e4d6");
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) bar(g, [a * 1.1, 0, b * 1.1], [a * 0.16, 8, b * 0.16], 0.07, st);
  for (const h of [2, 4, 6]) { const k = 1.1 - (0.94 * h) / 8; for (const [a, b, c, d] of [[-1, 1, 1, 1], [1, 1, 1, -1], [1, -1, -1, -1], [-1, -1, -1, 1]]) bar(g, [a * k, h, b * k], [c * k, h, d * k], 0.045, st); }
  const w = new THREE.Group(); w.position.set(0, 8.3, 0.5); w.name = "wheel"; g.add(w);
  for (let i = 0; i < 12; i++) { const h = new THREE.Group(); h.rotation.z = (i / 12) * Math.PI * 2; w.add(h); add(h, box(0.42, 1.15, 0.05), i % 3 ? wh : red, 0, 1.25, 0, 0, 0.5); }
  add(w, new THREE.TorusGeometry(1.15, 0.04, 6, 32), st); add(w, cyl(0.2, 0.2, 0.3), red, 0, 0, 0, Math.PI / 2);
  add(g, box(0.06, 0.9, 1.5), red, 0, 8.3, -1.5); bar(g, [0, 8.3, 0.4], [0, 8.3, -1], 0.05, st);
  add(g, cyl(1.7, 1.7, 1.8, 24), lam(rep(iron(), 4, 1), "tank"), 3.4, 0.9, 0.5); add(g, cyl(1.78, 1.78, 0.1, 24), st, 3.4, 1.85, 0.5);
  return g;
};
const shed = () => {
  const g = new THREE.Group(), w = lam(wood("shed", "#a8683f"), "shedwood"), r = lam(rep(iron(), 2, 1), "shedroof"), dk = lam("#3a2730");
  add(g, box(6, 2.8, 4.5), w, 0, 1.4, 0); add(g, box(3.6, 0.12, 5.2), r, -1.65, 3.35, 0, 0, 0, 0.36); add(g, box(3.6, 0.12, 5.2), r, 1.65, 3.35, 0, 0, 0, -0.36);
  add(g, box(1.3, 2.1, 0.1), dk, 0.6, 1.05, 2.27); add(g, box(1, 0.9, 0.1), dk, -1.7, 1.6, 2.27);
  return g;
};
const lewis = () => { // muzzle toward +x, pivot = ground under the tripod
  const g = new THREE.Group(), G = new THREE.Group(), st = lam("#56616b"), dk = lam("#343a44"), wd = lam("#a5602f");
  add(G, cyl(0.085, 0.085, 0.95), st, 0.55, 0, 0, 0, 0, Math.PI / 2); add(G, cyl(0.045, 0.045, 0.28), dk, 1.12, 0, 0, 0, 0, Math.PI / 2); add(G, cyl(0.075, 0.05, 0.12), dk, 1.28, 0, 0, 0, 0, Math.PI / 2);
  for (let i = 0; i < 4; i++) add(G, cyl(0.1, 0.1, 0.05), dk, 0.25 + i * 0.2, 0, 0, 0, 0, Math.PI / 2);
  add(G, box(0.5, 0.17, 0.14), dk, -0.1, -0.01, 0); add(G, cyl(0.26, 0.26, 0.11, 24), st, 0.02, 0.16, 0); add(G, cyl(0.07, 0.07, 0.14), dk, 0.02, 0.2, 0);
  add(G, box(0.42, 0.13, 0.09), wd, -0.52, -0.04, 0, 0, 0, 0.12); add(G, box(0.09, 0.22, 0.08), wd, -0.26, -0.17, 0, 0, 0, -0.3);
  G.position.y = 1.02; G.name = "gun"; g.add(G);
  bar(g, [0.1, 0.94, 0], [0.62, 0, 0.12], 0.035, dk); bar(g, [0.1, 0.94, 0], [-0.25, 0, 0.42], 0.035, dk); bar(g, [0.1, 0.94, 0], [-0.25, 0, -0.42], 0.035, dk);
  return g;
};
const truck = () => { // faces +x
  const g = new THREE.Group(), b = lam("#73803e"), d = lam("#39323c"), w = lam(wood("bed", "#b07a45"), "bedwood"), c = lam("#d9d2bd");
  add(g, box(4.4, 0.18, 1.3), d, 0, 0.75, 0); add(g, box(1.2, 0.8, 1.2), b, 1.65, 1.2, 0); add(g, box(1.1, 1.1, 1.6), b, 0.55, 1.4, 0); add(g, box(1.35, 0.1, 1.8), c, 0.55, 2.35, 0);
  for (const z of [-0.75, 0.75]) { bar(g, [0.05, 1.9, z], [0.05, 2.35, z], 0.05, b); bar(g, [1.05, 1.9, z], [1.05, 2.35, z], 0.05, b); }
  add(g, box(2.3, 0.14, 1.8), w, -1.25, 0.95, 0); add(g, box(2.3, 0.4, 0.08), w, -1.25, 1.2, 0.88); add(g, box(2.3, 0.4, 0.08), w, -1.25, 1.2, -0.88); add(g, box(0.08, 0.75, 1), d, 2.28, 1.2, 0);
  for (const x of [1.6, -1.4]) for (const z of [-0.8, 0.8]) { add(g, cyl(0.5, 0.5, 0.2, 20), d, x, 0.5, z, Math.PI / 2); add(g, cyl(0.26, 0.26, 0.24, 14), c, x, 0.5, z, Math.PI / 2); }
  for (const z of [-0.45, 0.45]) add(g, new THREE.SphereGeometry(0.17, 14, 10), c, 2.28, 1.45, z);
  return g;
};
const bags = (n: number, rows: number) => {
  const g = new THREE.Group(), m = [lam("#d9bd84"), lam("#c9a96f")], geo = new THREE.SphereGeometry(0.3, 14, 10); geo.scale(1.15, 0.55, 0.8);
  for (let y = 0; y < rows; y++) for (let i = 0; i < n - y; i++) add(g, geo, m[(i + y) % 2], (i - (n - y - 1) / 2) * 0.6, 0.15 + y * 0.27, 0, 0, hh(i, y) * 0.3 - 0.15, 0);
  return g;
};
const crate = (s = 0.6) => { const g = new THREE.Group(), w = lam(wood("crate", "#c08a4c"), "crate"), d = lam("#7a4d2c"); add(g, box(s * 1.4, s, s), w, 0, s / 2, 0); for (const x of [-0.62, 0.62]) add(g, box(s * 0.12, s * 1.03, s * 1.05), d, x * s, s / 2, 0); return g; };
const whiteFlag = (p: Pen, x: number, y0: number, y1: number, wob: number) => {
  p.band([[x, y0], [x, y1]], "#8a5a34", 12, 5, "round");
  const a: [number, number][] = [], b: [number, number][] = [];
  for (let i = 0; i <= 10; i++) { const w = 13 * Math.sin(i * 0.75 - wob) * (i / 10); a.push([x + i * 19, y1 + 8 + w]); b.push([x + i * 19, y1 + 135 + w]); }
  p.poly([...a, ...b.reverse()], "#fbf7ee", 9);
};

// ---------------- world ----------------
type Horde = { m: THREE.InstancedMesh; tex: THREE.CanvasTexture; at: { x: number; z: number; s: number; mir: boolean; d: number }[]; key: string };
export class World {
  root = new THREE.Group();
  private sets: THREE.Group[] = []; private cards: Record<string, Card> = {}; private hordes: Horde[] = [];
  private skyMat: THREE.ShaderMaterial; private sky: THREE.Mesh; private clouds: THREE.Mesh[] = []; private cloudMaps: Record<"day" | "golden", THREE.CanvasTexture[]>;
  private sun = new THREE.DirectionalLight("#fff", 2.5); private hemi = new THREE.HemisphereLight("#fff", "#aaa", 0.5); private fog = new THREE.Fog("#fff", 20, 300);
  private disc: THREE.Sprite; private wheels: THREE.Object3D[] = []; private guns: THREE.Group[] = []; private shells: THREE.InstancedMesh; private fx: THREE.Mesh[] = []; private fxTex: THREE.CanvasTexture[] = [];
  private tracers: THREE.InstancedMesh; private truckG!: THREE.Group; private hordeBlob!: THREE.InstancedMesh; private o3 = new THREE.Object3D();

  constructor() {
    const R = this.root;
    this.skyMat = new THREE.ShaderMaterial({
      uniforms: { c0: { value: new THREE.Color() }, c1: { value: new THREE.Color() }, c2: { value: new THREE.Color() }, c3: { value: new THREE.Color() }, c4: { value: new THREE.Color() }, e: { value: new THREE.Vector4() } },
      vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 c0, c1, c2, c3, c4; uniform vec4 e; varying vec3 vP; void main(){ float el = asin(clamp(normalize(vP).y, -1.0, 1.0));
        vec3 c = mix(c0, c1, smoothstep(0.0, e.x, el)); c = mix(c, c2, smoothstep(e.x, e.y, el)); c = mix(c, c3, smoothstep(e.y, e.z, el)); c = mix(c, c4, smoothstep(e.z, e.w, el)); gl_FragColor = vec4(c, 1.0); }`,
      side: THREE.BackSide, depthWrite: false, fog: false });
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(1100, 48, 24), this.skyMat); this.sky.renderOrder = -1; this.sky.frustumCulled = false; this.sky.layers.set(NOINK);
    const dt = ctex("sunDisc", 128, 128, (g) => { const gr = g.createRadialGradient(64, 64, 58, 64, 64, 64); gr.addColorStop(0, "#fff"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 128, 128); });
    this.disc = new THREE.Sprite(new THREE.SpriteMaterial({ map: dt, color: new THREE.Color(6, 4.4, 2.4), fog: false, depthWrite: false })); this.disc.renderOrder = -0.5; this.disc.layers.set(NOINK);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048);
    R.add(this.sky, this.disc, this.hemi, this.sun, this.sun.target);
    this.cloudMaps = { day: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.day.cloud)), golden: [0, 1, 2, 3].map((k) => cloudHD(k, LOOK.golden.cloud)) };
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + 0.12, d = 620 + (i % 3) * 60, w = 150 + (i % 4) * 45;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.cloudMaps.day[i % 4], color: new THREE.Color(1.1, 1.1, 1.1), transparent: true, depthWrite: false, fog: false }));
      m.position.set(Math.cos(a) * d, 95 + ((i * 7) % 5) * 42, Math.sin(a) * d); m.scale.set(w, w / 2, 1); m.layers.set(NOINK); this.clouds.push(m); R.add(m);
    }
    const gr = add(R, new THREE.PlaneGeometry(1400, 1400), lam(rep(dirt(), 175, 175), "dirt"), 0, 0, 0, -Math.PI / 2); gr.castShadow = false;
    // far red mesas, kept out of every close set
    const mesa = [lam("#c0633f"), lam("#b05a48"), lam("#cc7a4a")];
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2 + 0.2, d = 230 + hh(i) * 110, w = 26 + 34 * hh(i, 1), h = 5 + 11 * hh(i, 2); add(R, new THREE.CylinderGeometry(w * 0.72, w, h, 9), mesa[i % 3], Math.cos(a) * d + 20, h / 2 - 0.5, Math.sin(a) * d, 0, i); }
    for (let i = 0; i < 5; i++) { const s = new THREE.Group(); this.sets.push(s); R.add(s); }

    // grass tufts: instanced drawn cards, one mesh per set
    const tuft = texOf(256, 192);
    paintOn(tuft, 1, (p) => { for (let i = 0; i < 13; i++) { const x = 60 + i * 11, a = (i - 6) * 0.17, l = 95 + 55 * hh(i, 4); p.poly([[x - 7, 186], [x + Math.sin(a) * l, 186 - Math.cos(a) * l], [x + 7, 186]], ["#d9b64e", "#b9963c", "#e8cd6a"][i % 3], 5); } });
    const tg = new THREE.PlaneGeometry(1, 0.75); tg.translate(0, 0.36, 0);
    const tufts = (s: THREE.Group, n: number, x0: number, x1: number, z0: number, z1: number, seed: number, clear: (x: number, z: number) => boolean) => {
      const m = new THREE.InstancedMesh(tg, litMat(tuft), n); m.layers.set(NOINK); m.frustumCulled = false; m.receiveShadow = true; let k = 0;
      for (let i = 0; i < n; i++) { const x = x0 + (x1 - x0) * hh(i, seed), z = z0 + (z1 - z0) * hh(i, seed + 1); if (clear(x, z)) continue; this.o3.position.set(x, 0, z); this.o3.rotation.set(0, 0, 0); this.o3.scale.setScalar(0.4 + 0.6 * hh(i, seed + 2)); this.o3.updateMatrix(); m.setMatrixAt(k++, this.o3.matrix); }
      m.count = k; s.add(m);
    };
    const put = (s: THREE.Group, o: THREE.Object3D, x: number, z: number, ry = 0) => { o.position.set(x, 0, z); if (ry) o.rotation.y = ry; s.add(o); return o; };
    const fence = (s: THREE.Group, x0: number, x1: number, z: number) => { const w = lam("#8d6a4e"), i0 = lam("#5b5660"); for (let x = x0; x <= x1; x += 2.6) add(s, box(0.14, 1.25, 0.14), w, x, 0.62, z, 0, 0, hh(x) * 0.12 - 0.06); for (const y of [0.45, 0.8, 1.12]) bar(s, [x0, y, z], [x1, y, z], 0.014, i0); };
    const rock = (s: THREE.Group, x: number, z: number, r: number) => { const o = add(s, new THREE.DodecahedronGeometry(r, 0), lam("#b8694a"), x, r * 0.35, z, hh(x), hh(z) * 3); o.scale.y = 0.65; };
    const [s1, s2, s3, s4, s5] = this.sets;
    // 1: nose to beak
    { const w = put(s1, windpump(), -3.6, -17, 0.35); this.wheels.push(w.getObjectByName("wheel")!); put(s1, gumTree(3, 1.1), 5.2, -20); put(s1, gumTree(5, 0.9), 9.5, -30); put(s1, gumTree(8), -13, -34); fence(s1, -16, 18, -9); rock(s1, 2.6, -5, 0.5); tufts(s1, 260, -14, 14, -30, -1.6, 11, () => false); }
    // 2: horde
    { put(s2, gumTree(4, 1.2), -11, -26); put(s2, gumTree(9, 1.3), 12, -34); put(s2, gumTree(2, 1.4), -20, -62); tufts(s2, 160, -10, 10, -26, 1, 21, (x, z) => Math.abs(x) < 0.7 && z > -1.2); }
    // 3: two guns
    { put(s3, bags(5, 2), 0.95, 0.62); put(s3, bags(5, 2), 0.35, -1.55); put(s3, crate(0.62), -1.25, 0.95, 0.25); put(s3, crate(0.55), -1.3, -3.1, -0.3); const c = put(s3, crate(0.5), -1.28, 0.92, -0.2); c.position.y = 0.62; put(s3, shed(), -4.6, -13, 0.4); put(s3, gumTree(6, 1.2), 5, -19); put(s3, gumTree(12, 1.1), -11, -26); fence(s3, -14, 16, -8.5); tufts(s3, 200, -12, 12, -26, -3.6, 31, () => false);
      for (const [x, z] of [[0.25, 0], [-0.35, -2.1]]) { const g = lewis(); g.position.set(x, 0, z); g.scale.setScalar(1.18); this.guns.push(g); s3.add(g); } }
    // 4: the chase
    { for (let i = 0; i < 12; i++) put(s4, gumTree(20 + i, 0.9 + 0.5 * hh(i, 8)), -8 + i * 5.4 + 2 * hh(i, 9), -15 - 16 * hh(i, 10)); fence(s4, -20, 60, -9.5); for (let i = 0; i < 16; i++) rock(s4, -8 + i * 3.7, -2.6 - 4 * hh(i, 3), 0.25 + 0.3 * hh(i, 5)); tufts(s4, 520, -14, 52, -22, -1.3, 41, () => false); this.truckG = truck(); s4.add(this.truckG); }
    // 5: aftermath
    { const g = lewis(); g.position.set(-1.35, 0.32, -0.9); g.rotation.set(0.5, 0.6, -1.0); s5.add(g); put(s5, bags(4, 2), 1.75, -0.8, -0.15); put(s5, bags(3, 1), -1.7, -0.5, 0.3); put(s5, crate(0.55), 1.55, 0.35, 0.5).rotation.z = 0.35; const w = put(s5, windpump(), 6, -26, -0.3); this.wheels.push(w.getObjectByName("wheel")!); put(s5, gumTree(7, 1.2), -7, -24); put(s5, gumTree(15, 1.2), 13, -38); tufts(s5, 200, -12, 12, -26, -2, 51, () => false); }

    // characters
    const man = (s: THREE.Group, n: string, k = 1.6) => (this.cards[n] = new Card(s, 600, 1000, k, SU, 1.05));
    const emu = (s: THREE.Group, n: string, k = 1.7) => (this.cards[n] = new Card(s, 1000, 1200, k, SUE, 1.7, 200));
    man(s1, "off1", 2.2); man(s1, "sol1a"); man(s1, "sol1b"); emu(s1, "emu1", 2.6);
    man(s2, "off2", 2.4);
    man(s3, "g1", 1.8); man(s3, "g2"); man(s3, "off3");
    emu(s4, "r1", 2.0); emu(s4, "r2"); emu(s4, "r3"); man(s4, "tg", 1);
    this.cards.off5 = new Card(s5, 900, 1000, 1.9, SU, 1.05); man(s5, "sit5a"); man(s5, "sit5b"); emu(s5, "emu5", 2.0);

    // hordes: shot 2 (pop up in waves to the horizon) and shot 5 (golden crowd)
    const eg = new THREE.PlaneGeometry(1000 * SUE, 1200 * SUE); eg.translate(0, 575 * SUE, 0);
    for (let v = 0; v < 6; v++) {
      const at: Horde["at"] = [];
      for (let i = v; i < 2600; i += 6) {
        const d = 3.2 + 150 * (i / 2600) ** 1.25, x = (hh(i, 61) - 0.5) * (3.5 + d * 0.92), z = -d + hh(i, 62) * 1.4;
        if (d < 6 && Math.abs(x) < 0.55) continue;
        at.push({ x, z, s: 0.86 + 0.28 * hh(i, 63), mir: hh(i, 64) < 0.5, d });
      }
      const tex = texOf(768, 922), m = new THREE.InstancedMesh(eg, litMat(tex), at.length); m.layers.set(NOINK); m.frustumCulled = false; m.renderOrder = 1; pxScale(m); s2.add(m); this.hordes.push({ m, tex, at, key: "" });
    }
    this.hordeBlob = new THREE.InstancedMesh(blobGeo, blobMaterial(contact), 600); this.hordeBlob.layers.set(NOINK); this.hordeBlob.frustumCulled = false; this.hordeBlob.renderOrder = 0.5; s2.add(this.hordeBlob);
    for (let v = 0; v < 3; v++) {
      const at: Horde["at"] = [];
      for (let i = v; i < 210; i += 3) { const d = 4.2 + i * 0.16; at.push({ x: (hh(i, 71) - 0.5) * (4 + d * 1.0), z: -d, s: 0.85 + 0.25 * hh(i, 73), mir: hh(i, 74) < 0.5, d }); }
      const tex = texOf(768, 922), m = new THREE.InstancedMesh(eg, litMat(tex), at.length); m.layers.set(NOINK); m.frustumCulled = false; m.renderOrder = 1; s5.add(m); this.hordes.push({ m, tex, at, key: "" });
    }
    // brass, tracers, effect cards
    const brass = lam("#f0b637"); this.shells = new THREE.InstancedMesh(cyl(0.022, 0.026, 0.13, 8), brass, 260); this.shells.frustumCulled = false; this.shells.castShadow = true; s3.add(this.shells);
    this.tracers = new THREE.InstancedMesh(box(1.5, 0.028, 0.028), new THREE.MeshBasicMaterial({ color: new THREE.Color(3.2, 2.2, 0.7), fog: false }), 40); this.tracers.frustumCulled = false; this.tracers.layers.set(NOINK); R.add(this.tracers);
    for (let i = 0; i < 22; i++) { const t = texOf(500, 500), m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.02, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false })); m.layers.set(NOINK); m.renderOrder = 3; m.visible = false; this.fx.push(m); this.fxTex.push(t); R.add(m); }
  }

  private fxN = 0;
  private card(x: number, y: number, z: number, s: number, cam: THREE.Camera, k: number, draw: (p: Pen) => void, bright: number | THREE.Color = 1, aspect = 1) {
    const i = this.fxN++; if (i >= this.fx.length) return; const m = this.fx[i]; paintOn(this.fxTex[i], k, draw);
    m.visible = true; m.position.set(x, y, z); m.scale.set(s, s * aspect, 1); m.quaternion.copy(cam.quaternion); (m.material as THREE.MeshBasicMaterial).color.copy(typeof bright === "number" ? new THREE.Color(bright, bright, bright) : bright);
  }
  private man(n: string, cam: THREE.Camera, o: Outfit, side: boolean, x: number, y: number, z: number, mirror: boolean, a: { expr: Expr; mode?: "stand" | "sit" | "push"; pose?: number; facing?: 0 | 1 | -1; tilt?: number; headTilt?: number; lid?: number; seed?: number; look?: number; phase?: number }, over?: (p: Pen) => void, ok = "", scale = 1, sy = 1, roll = 0) {
    const key = JSON.stringify([side, a, ok, mirror], (_k, v) => (typeof v === "number" ? q(v) : v)), ln = mirror ? Math.PI - LIGHT2D : LIGHT2D;
    this.cards[n].put(cam, x, y, z, mirror, key, (p) => {
      if (side) bodySide(p, o, { mode: a.mode === "push" ? "push" : "stand", pose: a.pose ?? 0, expr: a.expr, blink: a.lid ?? 0, light: ln, seed: a.seed ?? 1 });
      else bodyFront(p, o, { mode: a.mode === "sit" ? "sit" : "stand", expr: a.expr, blink: a.lid ?? 0, facing: a.facing ?? 0, tilt: a.tilt ?? 0, headTilt: a.headTilt ?? 0, look: a.look ?? 0, light: ln, seed: a.seed ?? 1 });
      over?.(p);
    }, scale, sy, roll);
  }
  private emu(n: string, cam: THREE.Camera, x: number, z: number, mirror: boolean, o: EmuOpts, scale = 1, sy = 1, y = 0) {
    const key = JSON.stringify([o, mirror], (_k, v) => (typeof v === "number" ? q(v, 40) : v));
    this.cards[n].put(cam, x, y, z, mirror, key, (p) => drawEmu(p, { ...o, light: mirror ? Math.PI - LIGHT2D : LIGHT2D }), scale, sy);
  }
  private shotSun(s: Shot) {
    const c = camAt(s.a), L = LIGHTS[s.light]; let x = c.look[0] - c.pos[0], z = c.look[2] - c.pos[2]; const n = Math.hypot(x, z); x /= n; z /= n;
    const az = ((s.az ?? L.az) * Math.PI) / 180, el = ((s.el ?? L.el) * Math.PI) / 180;
    return V((x * Math.cos(az) - z * Math.sin(az)) * Math.cos(el), Math.sin(el), (z * Math.cos(az) + x * Math.sin(az)) * Math.cos(el)).normalize();
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const s = shotAt(f), L = LIGHTS[s.light], K = LOOK[s.light], c = camAt(f), t = f / FPS;
    cam.position.set(...c.pos); cam.up.set(0, 1, 0); cam.lookAt(...c.look); cam.rotateZ(c.roll); cam.fov = c.fov; cam.near = 0.2; cam.far = 1500; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); cam.layers.enable(NOINK);
    // light rig
    const focus = V(...c.look), d = this.shotSun(s), Rr = s.light === "golden" ? 26 : s.id === 2 ? 24 : 13;
    focus.x = Math.round(focus.x * 2) / 2; focus.y = 0; focus.z = Math.round(focus.z); if (s.id === 2) focus.z = -14;
    this.hemi.intensity = L.hemiI; this.sun.color.set(L.sunCol); this.sun.intensity = L.sunI; this.sun.position.copy(focus).addScaledVector(d, 120); this.sun.target.position.copy(focus);
    const sc = this.sun.shadow.camera; sc.left = sc.bottom = -Rr; sc.right = sc.top = Rr; sc.near = 10; sc.far = 260; sc.updateProjectionMatrix(); this.sun.shadow.bias = L.bias; this.sun.shadow.normalBias = L.normalBias * (Rr / 12);
    TONE.uLitCol.value.set(...L.lit); TONE.uShadeCol.value.set(...L.shade); TONE.uShadeLift.value.set(...L.lift); TONE.uLambert.value = L.lambert; TONE.uSideK.value = L.sideK; TONE.uTerm.value = L.term; TONE.uBounce.value.set(...K.bounce); TONE.uSat.value = K.sat;
    CHAR.uCharTint.value.set(...L.charTint); CHAR.uCharShade.value = L.charShade; CHAR.uGrad.value = L.charGrad; CHAR.uBodyGrad.value = L.bodyGrad; CHAR.uSideTint.value.set(...L.sideTint);
    const su = this.skyMat.uniforms; K.sky.c.forEach((h, i) => untone(h, su["c" + i].value)); const e = K.sky.e.map((g) => (g * Math.PI) / 180); su.e.value.set(e[1], e[2], e[3], e[4]); this.sky.position.copy(cam.position);
    untone(s.light === "day" ? "#d9cfd0" : L.fog, this.fog.color); this.fog.near = 60; this.fog.far = 640; scene.fog = this.fog; scene.background = null;
    this.disc.visible = s.light === "golden"; this.disc.position.copy(cam.position).addScaledVector(d, 900); this.disc.scale.setScalar(95);
    this.clouds.forEach((m, i) => { m.lookAt(cam.position.x, m.position.y, cam.position.z); (m.material as THREE.MeshBasicMaterial).map = this.cloudMaps[s.light][i % 4]; });
    this.sets.forEach((g, i) => (g.visible = i === s.id - 1)); this.wheels.forEach((w) => (w.rotation.z = -t * 1.6));
    this.fxN = 0; for (const m of this.fx) m.visible = false; this.tracers.count = 0;
    [this.shot1, this.shot2, this.shot3, this.shot4, this.shot5][s.id - 1].call(this, f, cam);
    return focus;
  }

  private shot1(f: number, cam: THREE.Camera) {
    const turn = f >= T.birds, sn = 0.5 + 0.5 * Math.sin(f * 0.16), lean = 5 * easeOut((f - 60) / 14);
    this.man("off1", cam, OFF, true, -0.36, 0, 0.05, false, { expr: turn ? "shock" : f > 60 ? "pained" : "stern", lid: f > 57 && f < 61 ? 1 : lidAt(f, 4), seed: 2 }, undefined, "", 1, 1 + 0.006 * sn, 0);
    this.man("sol1a", cam, KHAKI, true, -1.25, 0, -1.7, false, { expr: "nervous", lid: lidAt(f, 7), seed: 4 }, undefined, "", 1, 1 + 0.008 * sn);
    this.man("sol1b", cam, SOL2, true, -0.35, 0, -2.9, false, { expr: "nervous", lid: lidAt(f, 9), seed: 6 }, undefined, "", 1, 1 - 0.008 * sn);
    this.emu("emu1", cam, 0.74, 0, true, { head: turn ? "front" : "side", lid: turn ? (f < T.birds + 2 ? 1 : 0.38) : Math.max(0.35, lidAt(f, 12)), mad: !turn, neck: turn ? -4 : -10 + lean + 1.5 * sn, tilt: turn ? 9 * easeOut((f - 95) / 6) : 0, seed: 1 }, 1.04, turn ? 1 + 0.07 * (1 - easeOut((f - T.birds) / 7)) : 1);
    if (turn && f < T.birds + 12) this.card(0.4, 1.85, -0.25, 1.65, cam, 1, (p) => rays(p, (f - T.birds) / 12));
  }
  private horde(from: number, to: number, f: number, front: boolean, pop: number | null, seedBob: boolean) {
    let nb = 0;
    for (let v = from; v < to; v++) {
      const h = this.hordes[v], lid = Math.max(0.35, f % 31 < 3 && v % 3 === 0 ? 1 : 0), key = `${lid}${front}`;
      if (h.key !== key) { paintOn(h.tex, 0.768, (p) => { p.g.translate(0, 200); drawEmu(p, { head: front || v % 3 ? "front" : "side", lid, neck: (v % 3) * 6 - 8, tilt: (v % 3) * 7 - 7, seed: v + 1, light: LIGHT2D }); }); h.tex.generateMipmaps = true; h.key = key; }
      h.at.forEach((a, i) => {
        const g = pop === null ? 1 : back((f - pop - Math.min(26, a.d * 0.36) - 3 * hh(i, v)) / 9), y = seedBob ? 0.05 * Math.abs(Math.sin(f * 0.22 + i)) : 0;
        this.o3.position.set(a.x, y, a.z); this.o3.rotation.set(0, 0, 0); this.o3.scale.set((a.mir ? -1 : 1) * a.s * (g > 0 ? 1 : 0.001), Math.max(0.001, a.s * g), 1); this.o3.updateMatrix(); h.m.setMatrixAt(i, this.o3.matrix);
        if (pop !== null && nb < 600 && a.d < 45 && g > 0.05) { this.o3.position.set(a.x, 0.02, a.z); this.o3.scale.set(1.5 * a.s, 1, 0.6); this.o3.updateMatrix(); this.hordeBlob.setMatrixAt(nb++, this.o3.matrix); }
      });
      h.m.instanceMatrix.needsUpdate = true;
    }
    if (pop !== null) { this.hordeBlob.count = nb; this.hordeBlob.instanceMatrix.needsUpdate = true; }
  }
  private shot2(f: number, cam: THREE.Camera) {
    this.horde(0, 6, f, true, T.pop, false);
    const seen = f > 119;
    this.man("off2", cam, OFF, false, 0, 0, 0, false, { expr: seen ? "shock" : "stern", lid: f > 116 && f <= 119 ? 1 : 0, facing: 0, look: f > 112 && f < 119 ? 1 : 0, headTilt: seen ? -4 : 0, seed: 2 }, undefined, "", 1, seen ? 1 + 0.08 * (1 - easeOut((f - 119) / 8)) : 1);
  }
  private shot3(f: number, cam: THREE.Camera) {
    const fire = f >= T.fire, rec = fire ? (f % 2 ? 0.07 : 0) : 0;
    [T.gun1, T.gun2].forEach((at, i) => { // guns slam down on their words
      const u = clamp01((f - at + 6) / 6), g = this.guns[i]; g.visible = f >= at - 6; g.position.y = 3.2 * (1 - u) ** 1 * (1 - u) + (f > at ? 0.05 * Math.abs(Math.sin((f - at) * 1.1)) * Math.exp(-(f - at) / 4) : 0);
      g.scale.set(1.18, 1.18 * (f >= at && f < at + 4 ? [0.8, 0.9, 1.08, 1.03][f - at] : 1), 1.18); g.getObjectByName("gun")!.position.x = fire && (f + i) % 2 ? -0.06 : 0;
      const k = f - at; if (k >= 0 && k < 14) for (const sx of [-1, 1]) this.card(g.position.x + sx * (0.4 + k * 0.03), 0.22, g.position.z + 0.35, 0.8 + k * 0.05, cam, 1.67, (p) => fxPuff(p, k / 14), DUST);
    });
    this.man("g1", cam, KHAKI, true, -0.78 - rec, 0, 0.02, false, { expr: fire ? "laugh" : "stern", mode: "push", pose: f > T.gun1 ? 0.45 : 0.1, lid: fire ? 0 : lidAt(f, 3), seed: 4 });
    this.man("g2", cam, SOL2, true, -1.4 - (fire && !(f % 2) ? 0.06 : 0), 0, -2.08, false, { expr: fire ? "grin" : "stern", mode: "push", pose: f > T.gun2 ? 0.45 : 0.1, lid: fire ? 0 : lidAt(f, 5), seed: 6 });
    this.man("off3", cam, OFF, false, -1.7, 0, -4.2, false, { expr: fire ? "grin" : f > 176 ? "smile" : "stern", facing: 1, lid: lidAt(f, 6), tilt: 2 * Math.sin(f * 0.1), seed: 2 });
    if (fire) {
      const z = [0, -2.1], gx = [0.25, -0.35]; let n = 0;
      for (const i of [0, 1]) {
        if ((f + i) % 3 < 2) this.card(gx[i] + 1.18 * 1.45 + 0.12, 1.2, z[i], 0.95 + 0.4 * hh(f, i), cam, 1, (p) => star(p, hh(f, i) * 6, 9, 235, ["#ff8a1f", "#ffd84a", "#fffbe6"], 9), 1.25);
        for (let b = 0; b < 4; b++) { const x = gx[i] + 2 + (((f - T.fire) * 1.9 + b * 4.7 + i * 2) % 19); this.o3.position.set(x, 1.2 + 0.04 * (hh(b + f) - 0.5), z[i]); this.o3.rotation.set(0, 0, 0); this.o3.scale.setScalar(1); this.o3.updateMatrix(); this.tracers.setMatrixAt(n++, this.o3.matrix); }
      }
      this.tracers.count = n; this.tracers.instanceMatrix.needsUpdate = true;
    }
    // brass: closed-form ballistics, landing in a growing pile
    let n = 0; const o = this.o3;
    for (let i = 0; i < 260; i++) {
      const k = (f - T.fire - i * 0.27) / FPS; if (k < 0) break; const g = i % 2, vx = -0.3 + 1.3 * hh(i, 1), vy = 2.2 + 2.0 * hh(i, 2), vz = 0.7 + 1.3 * hh(i, 3), y0 = 1.25;
      const tl = (vy + Math.sqrt(vy * vy + 19.6 * (y0 - 0.04))) / 9.8, u = Math.min(k, tl);
      o.position.set((g ? -0.35 : 0.25) + vx * u, Math.max(0.03, y0 + vy * u - 4.9 * u * u), (g ? -2.1 : 0) + vz * u); o.rotation.set(k < tl ? k * 17 + i : Math.PI / 2, i, k < tl ? k * 13 : hh(i) * 6); o.scale.setScalar(1.25); o.updateMatrix(); this.shells.setMatrixAt(n++, o.matrix);
    }
    this.shells.count = n; this.shells.instanceMatrix.needsUpdate = true;
  }
  private shot4(f: number, cam: THREE.Camera) {
    const x = runX(f), k = f - 263, ph = (f / FPS) * 3.3;
    this.emu("r1", cam, x, 0, false, { phase: ph % 1, lid: 0.38, head: "side", neck: 0, seed: 1 }, 1.06);
    this.emu("r2", cam, x - 1.25 + 0.012 * k, -1.7, false, { phase: (ph + 0.37) % 1, lid: Math.max(0.35, lidAt(f, 3)), head: "side", neck: 5, seed: 3 });
    this.emu("r3", cam, x + 1.35 + 0.01 * k, -2.9, false, { phase: (ph + 0.7) % 1, lid: 0.35, head: "side", neck: -6, seed: 5 });
    // the truck loses ground the whole time
    const tx = x - 0.6 - k * 0.085, b = 0.09 * Math.abs(Math.sin(f * 0.55)); this.truckG.position.set(tx, b, -5.6); this.truckG.rotation.z = 0.035 * Math.sin(f * 0.55);
    this.man("tg", cam, OFF, true, tx - 0.9, 1.0 + b * 1.6, -5.5, false, { expr: "laugh", mode: "push", pose: 0.4, seed: 2 }, undefined, "", 0.95); this.cards.tg.blob.visible = false;
    // dust from the feet + bullets that miss
    for (let i = 0; i < 9; i++) { const life = 13, born = Math.floor((f - i * 1.5) / 1) , age = i * 1.5; if (born < 255) continue; this.card(runX(f - age) - 0.45, 0.2 + age * 0.018, 0.12 - (i % 3) * 0.1, 0.45 + age * 0.06, cam, 1.67, (p) => fxPuff(p, Math.min(0.98, age / life)), DUST); }
    let n = 0; for (let i = 0; i < 9; i++) { this.o3.position.set(x - 6 + ((k * 0.9 + i * 2.9) % 13), 0.7 + 1.75 * hh(i, 5), i % 2 ? -0.8 : -2.2); this.o3.rotation.set(0, 0, 0); this.o3.scale.set(0.8, 1, 1); this.o3.updateMatrix(); this.tracers.setMatrixAt(n++, this.o3.matrix); }
    this.tracers.count = n; this.tracers.instanceMatrix.needsUpdate = true;
  }
  private shot5(f: number, cam: THREE.Camera) {
    const land = f - T.hat - 3, on = f >= T.hat, sn = Math.sin(f * 0.14);
    this.horde(6, 9, f, on, null, true);
    const hat = f < T.hat ? null : land < 0 ? 40 * -land + 10 : 0;
    this.emu("emu5", cam, 0.55, -0.35, true, { head: on ? "front" : "side", lid: f > 366 && f < 370 ? 1 : 0.38, neck: -8 + sn, hat, tilt: on ? 7 * easeOut((f - 353) / 7) : 0, seed: 1 }, 1.1, land >= 0 && land < 5 ? [0.92, 0.95, 1.02, 1.015, 1][land] : 1);
    this.man("off5", cam, { ...OFF, hat: null }, false, -0.72, 0, 0.1, false, { expr: "dazed", mode: "stand", tilt: 2.5 * sn, seed: 2 }, undefined, String(q(f * 0.2, 4)));
    this.cards.off5.key = ""; // flag waves every frame
    this.cards.off5.put(cam, -0.72, 0, 0.1, false, "w" + f, (p) => { const g = p.g; g.save(); g.translate(150, 0); bodyFront(p, { ...OFF, hat: null }, { mode: "stand", expr: "dazed", tilt: 2.5 * sn, wave: 0.4 + 0.5 * Math.sin(f * 0.35), light: LIGHT2D, seed: 2 }); const wx = 452 + 11 * Math.sin(f * 0.35); whiteFlag(p, wx, 560, 130, f * 0.4); p.dot(wx, 470, 14); g.restore(); });
    this.man("sit5a", cam, KHAKI, false, -1.35, 0, 0.55, false, { expr: "dazed", mode: "sit", tilt: -4 + 2 * sn, seed: 4 });
    this.man("sit5b", cam, SOL2, false, 1.35, 0, 0.6, false, { expr: "shock", mode: "sit", facing: -1, tilt: 3 - sn, seed: 6 });
    this.card(-0.72, 2.02, 0.2, 0.95, cam, 1.19, (p) => { p.g.translate(0, 100); fxStars(p, (f % 40) / 40); });
    if (land >= 0 && land < 14) this.card(0.32, 1.95, -0.6, 2.6, cam, 1, (p) => rays(p, land / 14));
  }
}
