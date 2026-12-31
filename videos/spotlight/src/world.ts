// Sets for the spotlight short: hallway + classroom (one building), theatre, void, street.
import * as THREE from "three";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { mul, INK } from "./toon";

export const inkMat = new LineMaterial({ color: 0x0b080d, linewidth: 5, worldUnits: false });
const thinMat = new LineMaterial({ color: 0x0b080d, linewidth: 3, worldUnits: false });
export const lineMats = [inkMat, thinMat];
const matCache = new Map<string, THREE.Material>();
export const lam = (c: string | THREE.Texture, unlit = false) => {
  const k = (typeof c === "string" ? c : c.uuid) + unlit;
  if (!matCache.has(k)) {
    const o = { ...(typeof c === "string" ? { color: c } : { map: c }), polygonOffset: true, polygonOffsetFactor: 1.5, polygonOffsetUnits: 2, side: THREE.DoubleSide };
    matCache.set(k, unlit ? new THREE.MeshBasicMaterial(o) : new THREE.MeshLambertMaterial(o));
  }
  return matCache.get(k)!;
};
/** mesh + ink edges */
export const inked = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, thin = false, angle = 32) => {
  const g = new THREE.Group(), mesh = new THREE.Mesh(geo, m); mesh.castShadow = mesh.receiveShadow = true;
  g.add(mesh);
  const e = new LineSegmentsGeometry().fromEdgesGeometry(new THREE.EdgesGeometry(geo, angle)), l = new LineSegments2(e, thin ? thinMat : inkMat);
  g.add(l); g.position.set(x, y, z); return g;
};
export const box = (w: number, h: number, d: number, c: string | THREE.Texture, x = 0, y = 0, z = 0, thin = false) => inked(new THREE.BoxGeometry(w, h, d), lam(c), x, y, z, thin);
export const cyl = (r0: number, r1: number, h: number, c: string, x = 0, y = 0, z = 0, n = 20) => inked(new THREE.CylinderGeometry(r0, r1, h, n), lam(c), x, y, z, false, 40);
/** painted canvas texture */
export const paint = (w: number, h: number, fn: (g: CanvasRenderingContext2D, r: () => number) => void, rep?: [number, number]) => {
  const c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d")!;
  let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  fn(g, r); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t;
};
const planks = (base: string, rep: [number, number]) => paint(512, 512, (g, r) => {
  for (let i = 0; i < 6; i++) for (let j = -1; j < 2; j++) {
    const x = i * 85.3, y = j * 300 + (i * 137) % 300, k = .88 + .2 * r();
    g.fillStyle = mul(base, [k, k, k]); g.fillRect(x, y, 86, 300);
    g.strokeStyle = mul(base, [.72, .68, .7]); g.lineWidth = 2; for (let q = 0; q < 4; q++) { const X = x + 12 + r() * 62; g.beginPath(); g.moveTo(X, y + 20); g.quadraticCurveTo(X + 8 * r(), y + 150, X, y + 280); g.stroke(); }
    g.strokeStyle = mul(base, [.36, .32, .38]); g.lineWidth = 5; g.strokeRect(x, y, 86, 300);
  }
}, rep);
const wall = (top: string, bot: string, split = .36) => paint(1024, 512, (g, r) => {
  const gr = g.createLinearGradient(0, 0, 0, 512); gr.addColorStop(0, mul(top, [.80, .78, .88])); gr.addColorStop(.35, top); gr.addColorStop(1, mul(top, [.92, .9, .95])); g.fillStyle = gr; g.fillRect(0, 0, 1024, 512);
  g.globalAlpha = .07; for (let i = 0; i < 60; i++) { g.fillStyle = r() > .5 ? "#fff" : "#402050"; g.beginPath(); g.ellipse(r() * 1024, r() * 512, 30 + r() * 90, 10 + r() * 26, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1;
  const y = 512 * (1 - split); g.fillStyle = bot; g.fillRect(0, y, 1024, 512); g.fillStyle = mul(bot, [.75, .72, .8]); g.fillRect(0, 490, 1024, 22);
  g.fillStyle = INK; g.fillRect(0, y - 3, 1024, 6); g.fillStyle = mul(bot, [1.2, 1.2, 1.15]); g.fillRect(0, y + 4, 1024, 10); g.fillStyle = INK; g.fillRect(0, y + 14, 1024, 3);
});
const tiles = (a: string, b: string, rep: [number, number]) => paint(256, 256, (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = (i + (i >> 1)) % 2 ? a : b; g.fillRect((i % 2) * 128, (i >> 1) * 128, 128, 128); } g.strokeStyle = "rgba(40,20,50,.45)"; g.lineWidth = 3; g.strokeRect(0, 0, 128, 128); g.strokeRect(128, 128, 128, 128); }, rep);
const plane = (w: number, h: number, t: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), t); m.position.set(x, y, z); m.rotation.set(rx, ry, 0); m.receiveShadow = true; return m; };

/** additive light beam from a to b (apex radius r0 -> r1), and floor pool */
export const beam = (r0: number, r1: number, col = "#fff2c0") => {
  const g = new THREE.CylinderGeometry(r0, r1, 1, 40, 1, true); g.translate(0, -.5, 0);
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color(col) }, k: { value: .35 } },
    vertexShader: "varying vec2 u;varying float e;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);e=abs(dot(n,normalize(-p.xyz)));gl_Position=projectionMatrix*p;}",
    fragmentShader: "uniform vec3 c;uniform float k;varying vec2 u;varying float e;void main(){gl_FragColor=vec4(c,k*pow(e,1.3)*(.25+.75*u.y));}" });
  const M = new THREE.Mesh(g, m); M.renderOrder = 4; return M;
};
export const aim = (b: THREE.Mesh, a: THREE.Vector3, t: THREE.Vector3) => { b.position.copy(a); const d = t.clone().sub(a), l = d.length(); b.scale.set(1, l, 1); b.quaternion.setFromUnitVectors(new THREE.Vector3(0, -1, 0), d.normalize()); };
const radial = (stops: [number, string][]) => paint(256, 256, (g) => { const r = g.createRadialGradient(128, 128, 0, 128, 128, 128); stops.forEach(([a, c]) => r.addColorStop(a, c)); g.fillStyle = r; g.fillRect(0, 0, 256, 256); });
let poolT: THREE.Texture, blobT: THREE.Texture, glowT: THREE.Texture;
export const pool = (r: number, col = "#fff0b8", k = .6) => { poolT ||= radial([[0, "rgba(255,255,255,1)"], [.8, "rgba(255,255,255,.85)"], [.93, "rgba(255,255,255,.35)"], [1, "rgba(255,255,255,0)"]]); const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 2 * r), new THREE.MeshBasicMaterial({ map: poolT, color: col, transparent: true, opacity: k, blending: THREE.AdditiveBlending, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return m; };
export const blob = (r = .42) => { blobT ||= radial([[0, "rgba(20,8,35,.62)"], [.55, "rgba(20,8,35,.45)"], [1, "rgba(20,8,35,0)"]]); const m = new THREE.Mesh(new THREE.PlaneGeometry(2 * r, 1.1 * r), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.renderOrder = 3; return m; };
export const glow = (r: number, col: string, k = 1) => { glowT ||= radial([[0, "rgba(255,255,255,1)"], [.25, "rgba(255,255,255,.55)"], [1, "rgba(255,255,255,0)"]]); const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: col, transparent: true, opacity: k, blending: THREE.AdditiveBlending, depthWrite: false })); s.scale.setScalar(2 * r); s.renderOrder = 21; return s; };

// ---------------- school: hallway z 0..4.6, classroom z 0..-10, door opening at x = 0 ----------------
export const DESKS: [number, number][] = [[-.9, -3.5], [0, -3.7], [.9, -3.5], [-.95, -5.0], [0, -5.2], [.95, -5.0], [-1.0, -6.5], [0, -6.7], [1.0, -6.5], [0, -8.2]];
export const school = () => {
  const g = new THREE.Group(), hall = new THREE.Group(), cls = new THREE.Group();
  const H = 3.6, hw = wall("#f0c877", "#2f8f8c", .38), cw = wall("#9fd0c0", "#d8894a", .3);
  hall.add(plane(22, 5, lam(tiles("#e9dcc0", "#c9785a", [11, 2.5])), 0, 0, 2.5, -Math.PI / 2));
  hall.add(plane(22, 5, lam("#efe6d2"), 0, H, 2.5, Math.PI / 2));
  for (const s of [-1, 1]) hall.add(plane(10, H, lam(hw), s * 5.85, H / 2, .02));
  hall.add(plane(1.7, H - 2.5, lam("#f0c877"), 0, 2.5 + (H - 2.5) / 2, .02), plane(22, H, lam(hw), 0, H / 2, 5, 0, Math.PI));
  hall.add(box(.14, 2.56, .2, "#8a4b2e", -.86, 1.28, .03), box(.14, 2.56, .2, "#8a4b2e", .86, 1.28, .03), box(1.86, .14, .2, "#8a4b2e", 0, 2.55, .03));
  const L = ["#d8553f", "#3b86c9", "#d8553f", "#d8553f", "#3b86c9", "#d8553f"];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { const x = s * (1.75 + i * .62); const k = box(.6, 2.1, .4, L[i], x, 1.12, .24); k.add(box(.36, .03, .01, "#2b1830", 0, .74, .205, true), box(.36, .03, .01, "#2b1830", 0, .64, .205, true), box(.05, .2, .05, "#e8d9a0", .2, 0, .215, true)); hall.add(k); }
  const lamps: THREE.Object3D[] = []; for (const x of [-5, 0, 5]) { const l = inked(new THREE.BoxGeometry(1.8, .1, .4), lam("#fffbe6", true), x, H - .06, 2.5); hall.add(l); lamps.push(l); }
  // door leaves
  const doorT = paint(256, 512, (c) => { c.fillStyle = "#b5683a"; c.fillRect(0, 0, 256, 512); c.strokeStyle = "#5e2f20"; c.lineWidth = 6; c.strokeRect(36, 290, 184, 180); c.fillStyle = "#bfe6ee"; c.fillRect(46, 50, 164, 190); c.fillStyle = "rgba(255,255,255,.6)"; c.beginPath(); c.moveTo(70, 240); c.lineTo(130, 50); c.lineTo(165, 50); c.lineTo(105, 240); c.fill(); c.strokeStyle = INK; c.lineWidth = 8; c.strokeRect(46, 50, 164, 190); });
  const doors = [-1, 1].map((s) => { const p = new THREE.Group(), d = inked(new THREE.BoxGeometry(.8, 2.46, .06), lam(doorT), -s * .4, 1.24, 0); p.position.set(s * .8, 0, 0); p.add(d); d.add(cyl(.045, .045, .1, "#e8c45a", -s * .28, -.1, .07)); g.add(p); return p; });
  // classroom
  cls.add(plane(11, 10.4, lam(planks("#c98a50", [4, 4])), 0, 0, -5.1, -Math.PI / 2), plane(11, 10.4, lam("#f4eee0"), 0, H, -5.1, Math.PI / 2));
  cls.add(plane(11, H, lam(cw), 0, H / 2, -10), plane(10, H, lam(cw), -5.2, H / 2, -5, 0, Math.PI / 2), plane(10, H, lam(cw), 5.2, H / 2, -5, 0, -Math.PI / 2));
  for (const s of [-1, 1]) cls.add(plane(4.6, H, lam(cw), s * 3.15, H / 2, -.06, 0, Math.PI)); cls.add(plane(1.7, H - 2.5, lam("#9fd0c0"), 0, 2.5 + (H - 2.5) / 2, -.06, 0, Math.PI));
  const bb = paint(1024, 384, (c, r) => { c.fillStyle = "#2f5b4a"; c.fillRect(0, 0, 1024, 384); c.globalAlpha = .1; c.fillStyle = "#fff"; for (let i = 0; i < 30; i++) { c.beginPath(); c.ellipse(r() * 1024, r() * 384, 80, 24, r(), 0, 7); c.fill(); } c.globalAlpha = .9; c.strokeStyle = "#f3f0e2"; c.lineWidth = 6; c.lineCap = "round"; c.beginPath(); c.moveTo(80, 320); c.lineTo(80, 70); c.moveTo(80, 320); c.lineTo(400, 320); c.stroke(); c.beginPath(); c.moveTo(95, 300); c.bezierCurveTo(200, 300, 200, 90, 250, 90); c.bezierCurveTo(300, 90, 300, 300, 390, 300); c.stroke(); for (let i = 0; i < 5; i++) { c.beginPath(); c.moveTo(500, 90 + i * 48); for (let x = 0; x < 360 - i * 40; x += 20) c.lineTo(500 + x, 90 + i * 48 + (r() - .5) * 18); c.stroke(); } });
  cls.add(box(5.4, 2.0, .08, "#8a4b2e", 0, 2.05, -9.95), plane(5.1, 1.75, lam(bb), 0, 2.05, -9.89));
  for (const z of [-3.2, -6.6]) { const w = new THREE.Group(); w.add(box(.08, 1.8, 2.1, "#f1e6cf", 0, 0, 0)); const sky = paint(128, 128, (c) => { const q = c.createLinearGradient(0, 0, 0, 128); q.addColorStop(0, "#4f9be0"); q.addColorStop(1, "#cfeaf6"); c.fillStyle = q; c.fillRect(0, 0, 128, 128); c.fillStyle = "#fff"; for (const [x, y, r] of [[40, 60, 14], [58, 52, 18], [78, 62, 13], [58, 64, 16]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); } c.fillStyle = "#58a05a"; c.beginPath(); c.arc(30, 140, 36, 0, 7); c.arc(90, 145, 44, 0, 7); c.fill(); }); w.add(plane(1.85, 1.55, lam(sky, true), -.05, 0, 0, 0, -Math.PI / 2), box(.1, 1.6, .06, "#f1e6cf", -.02, 0, 0, true), box(.1, .06, 1.9, "#f1e6cf", -.02, 0, 0, true)); w.position.set(5.14, 2.0, z); cls.add(w); const w2 = w.clone(); w2.position.x = -5.14; w2.rotation.y = Math.PI; cls.add(w2); }
  const wood = planks("#d9a05c", [1, .5]);
  for (const [x, z] of DESKS) { const d = new THREE.Group(); d.add(box(.8, .07, .5, wood, 0, .84, 0), box(.72, .42, .04, "#b5743c", 0, .60, .2)); for (const a of [-.36, .36]) for (const b of [-.2, .2]) d.add(box(.05, .82, .05, "#4a5560", a, .41, b, true)); d.position.set(x, 0, z + .42); cls.add(d); }
  g.add(hall, cls);
  return { g, hall, cls, doors };
};

// ---------------- theatre: stage z -4..0 (y = 1), house z 0..18 (audience looks toward -z) ----------------
export const theatre = () => {
  const g = new THREE.Group(), seats = new THREE.Group();
  g.add(box(13, 1, 6, planks("#b06a3c", [6, 3]), 0, .5, -3));
  const curt = paint(1024, 512, (c) => { for (let i = 0; i < 16; i++) { const q = c.createLinearGradient(i * 64, 0, i * 64 + 64, 0); q.addColorStop(0, "#5a0f24"); q.addColorStop(.4, "#d1293f"); q.addColorStop(.6, "#b51f38"); q.addColorStop(1, "#4d0c22"); c.fillStyle = q; c.fillRect(i * 64, 0, 64, 512); } });
  g.add(plane(14, 8, lam(curt), 0, 5, -5.6));
  for (const s of [-1, 1]) { const t = curt.clone(); t.repeat.set(.18, 1); t.wrapS = THREE.RepeatWrapping; g.add(plane(2.6, 8, lam(t), s * 5.6, 5, -.3), box(.7, 9, .7, "#d9a441", s * 6.9, 4.5, .1)); }
  g.add(box(14.6, 1.6, .7, "#d9a441", 0, 8.4, .1), plane(13, 1.4, lam(curt), 0, 7.2, 0));
  g.add(plane(24, 26, lam("#5b2338"), 0, -.02, 12.5, -Math.PI / 2));
  const ww = wall("#b8475a", "#5b2338", .3);
  g.add(plane(24, 11, lam(ww), 0, 4.5, 21, 0, Math.PI), plane(24, 11, lam(ww), -9, 4.5, 10, 0, Math.PI / 2), plane(24, 11, lam(ww), 9, 4.5, 10, 0, -Math.PI / 2), plane(24, 26, lam("#7a2f45"), 0, 9.6, 10, Math.PI / 2));
  const sb = new THREE.BoxGeometry(.72, .78, .14), ss = new THREE.BoxGeometry(.66, .14, .5);
  const pos: [number, number, number][] = [];
  for (let r = 0; r < 9; r++) for (let i = -8; i <= 8; i++) { if (Math.abs(i) === 3) continue; const x = i * .86, y = r * .34, z = 2.6 + r * 1.35; pos.push([x, y, z]); const a = inked(sb, lam("#d8353f"), x, y + .86, z + .3), b = inked(ss, lam("#b92336"), x, y + .5, z); seats.add(a, b); }
  for (let r = 1; r < 9; r++) seats.add(box(15.6, .34 * r, 1.35, "#6b2b42", 0, .17 * r - .01, 2.6 + r * 1.35));
  g.add(seats);
  // chandelier
  const ch = new THREE.Group(); ch.add(cyl(.9, .5, .18, "#e8c45a", 0, 0, 0)); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; const b = inked(new THREE.SphereGeometry(.13, 10, 8), lam("#fff3c4", true), Math.cos(a) * .85, .2, Math.sin(a) * .85, true, 80); ch.add(b); } ch.position.set(0, 7.4, 9); g.add(ch);
  return { g, seats, pos };
};

export const street = () => {
  const g = new THREE.Group();
  g.add(plane(80, 5, lam(tiles("#e6d3b0", "#d8c096", [40, 2.5])), 0, 0, .5, -Math.PI / 2), plane(80, 30, lam("#76b356"), 0, -.02, -15, -Math.PI / 2), plane(80, 14, lam("#8a8794"), 0, -.12, 10, -Math.PI / 2), box(80, .16, .3, "#efe9da", 0, -.04, 3.1));
  const cs = ["#d8694a", "#f0c877", "#6fb0a8", "#e6e0d2", "#c45b86", "#e8a32e", "#7f9fd0"];
  for (let i = 0; i < 13; i++) { const h = 4.2 + (i * 37 % 5) * .7, x = (i - 6) * 4.1, b = new THREE.Group(), c = cs[i % 7];
    b.add(box(3.9, h, 3, wall(c, mul(c, [.72, .68, .76]), .14), 0, h / 2, 0)); const roof = inked(new THREE.CylinderGeometry(.02, 2.95, 1.6, 4, 1).rotateY(Math.PI / 4), lam("#7a4a4f"), 0, h + .8, 0); roof.scale.set(1, 1, .8); b.add(roof);
    for (const wx of [-1.1, 1.1]) for (const wy of [1.6, 3.4]) { if (wy + .6 > h) continue; b.add(box(.95, 1.1, .1, "#f6efdf", wx, wy, 1.5), box(.75, .9, .12, "#7cc4dc", wx, wy, 1.51, true), box(1.05, .1, .24, "#f6efdf", wx, wy - .58, 1.56, true)); }
    b.add(box(.86, 1.9, .12, ["#2f6f8f", "#a33b2e", "#3f7f4c"][i % 3], 0, .95, 1.5), box(1.2, .14, .5, "#d9cdb6", 0, .07, 1.7)); b.position.set(x, 0, -5.4); g.add(b); }
  for (const x of [-9.5, -4.4, 3.8, 9.2]) { const t = new THREE.Group(); t.add(cyl(.12, .18, 1.9, "#7a4a2f", 0, .95, 0)); for (const [a, b, c, r] of [[0, 2.6, 0, .95], [-.6, 2.2, .1, .65], [.65, 2.25, 0, .7]]) t.add(inked(new THREE.IcosahedronGeometry(r, 2), lam("#4f9a4a"), a, b, c, false, 60)); t.position.set(x, 0, -2.6); g.add(t); }
  for (const x of [-6.8, 0.9, 7]) { const l = new THREE.Group(); l.add(cyl(.05, .08, 3, "#33404a", 0, 1.5, 0), box(.3, .42, .3, "#ffe9a0", 0, 3.2, 0), box(.4, .08, .4, "#33404a", 0, 3.45, 0)); l.position.set(x, 0, -1.7); g.add(l); }
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: "varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 p;void main(){float t=clamp(normalize(p).y*1.9,0.,1.);gl_FragColor=vec4(mix(vec3(.62,.83,.96),vec3(.05,.24,.72),pow(t,.8)),1.);}" }));
  g.add(sky);
  const cl = paint(512, 256, (c) => { c.lineWidth = 9; for (const pass of [0, 1]) for (const [x, y, r] of [[120, 160, 50], [190, 120, 70], [280, 105, 80], [360, 140, 60], [410, 170, 40], [250, 170, 60]]) { c.beginPath(); c.arc(x, y, r, 0, 7); if (pass) { c.fillStyle = "#fff"; c.fill(); } else { c.strokeStyle = "#3c5f94"; c.stroke(); } } });
  for (const [x, y, z, s] of [[-26, 26, -60, 22], [18, 32, -60, 26], [2, 19, -70, 18], [44, 22, -60, 20], [-50, 18, -60, 20]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(s, s / 2), new THREE.MeshBasicMaterial({ map: cl, transparent: true })); q.position.set(x, y, z); g.add(q); }
  return { g };
};
