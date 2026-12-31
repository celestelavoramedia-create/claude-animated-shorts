// Sets for "Better Company": lab, three booths, gallery, restaurant, home, hill. Cinema and street come from the spotlight short.
import * as THREE from "three";
import { box, cyl, inked, lam, paint } from "../../spotlight/src/world";
import { INK, Pen, mul } from "../../spotlight/src/toon";
const flat = (w: number, h: number, m: THREE.Material, x: number, y: number, z: number, rx = 0, ry = 0) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); q.position.set(x, y, z); q.rotation.set(rx, ry, 0); q.receiveShadow = true; return q; };
const wallT = (top: string, bot: string, split: number) => paint(1024, 512, (g, r) => { const q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, mul(top, [.8, .78, .88])); q.addColorStop(.4, top); q.addColorStop(1, top); g.fillStyle = q; g.fillRect(0, 0, 1024, 512); g.globalAlpha = .06; for (let i = 0; i < 50; i++) { g.fillStyle = r() > .5 ? "#fff" : "#402050"; g.beginPath(); g.ellipse(r() * 1024, r() * 512, 30 + r() * 90, 10 + r() * 26, r() * 3, 0, 7); g.fill(); } g.globalAlpha = 1; const y = 512 * (1 - split); g.fillStyle = bot; g.fillRect(0, y, 1024, 512); g.fillStyle = INK; g.fillRect(0, y - 4, 1024, 7); g.fillStyle = mul(bot, [.7, .68, .75]); g.fillRect(0, 486, 1024, 26); });
const boards = (c: string, rep: [number, number]) => paint(512, 512, (g, r) => { for (let i = 0; i < 6; i++) for (let j = -1; j < 2; j++) { const k = .88 + .2 * r(), x = i * 85.3, y = j * 300 + (i * 137) % 300; g.fillStyle = mul(c, [k, k, k]); g.fillRect(x, y, 86, 300); g.strokeStyle = mul(c, [.4, .36, .42]); g.lineWidth = 5; g.strokeRect(x, y, 86, 300); } }, rep);
const checks = (a: string, b: string, n: number) => paint(256, 256, (g) => { for (let i = 0; i < 4; i++) { g.fillStyle = (i + (i >> 1)) % 2 ? a : b; g.fillRect((i % 2) * 128, (i >> 1) * 128, 128, 128); g.strokeStyle = "rgba(40,20,50,.4)"; g.lineWidth = 3; g.strokeRect((i % 2) * 128, (i >> 1) * 128, 128, 128); } }, [n, n]);

/** the shock button: grey housing, warning stripes, red dome, cable */
export const button = () => {
  const g = new THREE.Group(), top = new THREE.Group();
  const st = paint(512, 64, (c) => { c.fillStyle = "#ffd23f"; c.fillRect(0, 0, 512, 64); c.fillStyle = "#241726"; for (let i = 0; i < 12; i++) { c.beginPath(); c.moveTo(i * 44, 64); c.lineTo(i * 44 + 22, 64); c.lineTo(i * 44 + 48, 0); c.lineTo(i * 44 + 26, 0); c.fill(); } });
  g.add(inked(new THREE.CylinderGeometry(.2, .24, .1, 32), lam(st), 0, .05, 0, false, 50));
  g.add(cyl(.155, .155, .03, "#8d949c", 0, .115, 0, 28));
  const dome = inked(new THREE.SphereGeometry(.14, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), lam("#ff2f2f"), 0, .0, 0, false, 80); dome.scale.y = .85; top.add(dome); top.position.y = .125; g.add(top);
  return { g, top };
};
export const lab = () => {
  const g = new THREE.Group(), main = new THREE.Group(), booths = new THREE.Group();
  g.add(flat(9, 8, lam(checks("#cfd8d6", "#b9c7c7", 9)), 0, 0, 1, -Math.PI / 2), flat(9, 3.6, lam(wallT("#c7dcd6", "#7fa8a6", .3)), 0, 1.8, -2.4), flat(9, 8, lam("#eef0ea"), 0, 3.6, 1, Math.PI / 2));
  for (const s of [-1, 1]) g.add(flat(8, 3.6, lam(wallT("#b9d0cb", "#7fa8a6", .3)), s * 2.9, 1.8, 1, 0, -s * Math.PI / 2));
  // observation window
  const win = new THREE.Group(); win.add(box(1.9, 1.0, .1, "#4b5a66", 0, 0, 0), flat(1.72, .82, lam("#1d2a44", true), 0, 0, .06)); win.position.set(0, 2.35, -2.35); main.add(win);
  main.add(box(1.5, .07, .8, "#e6e0d2", 0, .82, .2)); for (const a of [-.68, .68]) for (const b of [-.12, .52]) main.add(box(.06, .8, .06, "#6b7680", a, .4, b, true));
  main.add(box(.62, .06, .5, "#d8894a", 0, .5, -.62), box(.62, .6, .06, "#d8894a", 0, .92, -.9));
  const lamp = new THREE.Group(); lamp.add(cyl(.012, .012, .9, "#39405c", 0, .5, 0), cyl(.08, .34, .24, "#39405c", 0, 0, 0)); lamp.position.set(0, 2.95, .1); main.add(lamp);
  // three booths
  for (const x of [-1.05, -.35, .35, 1.05]) booths.add(box(.05, 2.1, 1.5, "#eef0ea", x, 1.05, 0)); booths.add(box(2.15, .1, 1.5, "#4b5a66", 0, 2.14, 0), box(2.1, 2.1, .05, "#a9c4c0", 0, 1.05, -.75));
  const bb = [-.7, 0, .7].map((x) => { booths.add(box(.62, .06, .42, "#e6e0d2", x, .82, .42), box(.6, .5, .04, "#c9c2b2", x, .55, .6)); const b = button(); b.g.scale.setScalar(.62); b.g.position.set(x, .85, .42); booths.add(b.g); return b; });
  g.add(main, booths); return { g, main, booths, bb };
};
// ---- original paintings
type P2 = [number, number];
const art: ((p: Pen, g: CanvasRenderingContext2D) => void)[] = [
  (p, g) => { g.fillStyle = "#3f6b5f"; g.fillRect(0, 0, 400, 500); p.poly([[90, 500], [120, 360], [280, 360], [310, 500]], "#7b2f45"); for (let i = 0; i < 13; i++) { const a = i * Math.PI / 6; p.ell(200 + 84 * Math.cos(a), 356 + 26 * Math.sin(a), 24, 20, "#fffaf0", 6); } p.poly([[112, 170], [106, 80], [170, 130]], "#e8953a"); p.poly([[288, 170], [294, 80], [230, 130]], "#e8953a"); p.ell(200, 230, 104, 96, "#e8953a"); p.ell(200, 268, 48, 36, "#fff3dc", 0); for (const s of [-1, 1]) { p.ell(200 + s * 42, 214, 22, 14, "#d9f07a", 6); p.dot(200 + s * 42, 214, 8); for (const j of [-8, 6]) p.stroke([[200 + s * 50, 266 + j], [200 + s * 118, 256 + j * 3]], 4); } p.poly([[188, 248], [212, 248], [200, 262]], "#d8607a", 5); p.arc(188, 268, 13, 10, 0, 170, 6); p.arc(212, 268, 13, 10, 10, 180, 6); },
  (p, g) => { g.fillStyle = "#24408a"; g.fillRect(0, 0, 400, 500); for (let i = 0; i < 6; i++) p.arc(130 + i * 34, 150 + (i % 3) * 56, 60 + i * 8, 44 + i * 5, i * 40, i * 40 + 250, 12, ["#6fa8e8", "#a9d0f5", "#4f7fd0"][i % 3]); p.ell(310, 90, 40, 40, "#ffd23f"); p.poly([[0, 500], [0, 400], [120, 340], [240, 410], [400, 350], [400, 500]], "#1f6b5a"); },
  (p, g) => { g.fillStyle = "#f6efdf"; g.fillRect(0, 0, 400, 500); p.poly([[50, 70], [220, 40], [180, 250]], "#e2453c"); p.ell(270, 300, 90, 90, "#3b86c9"); p.poly([[60, 330], [190, 300], [210, 450], [80, 470]], "#ffd23f"); p.stroke([[30, 480], [370, 60]], 12); },
  (p, g) => { g.fillStyle = "#e9a13b"; g.fillRect(0, 0, 400, 500); p.poly([[0, 380], [400, 380], [400, 500], [0, 500]], "#8a4b2e"); p.ell(200, 270, 110, 112, "#d8353f"); p.stroke([[200, 165], [214, 110]], 14); p.ell(250, 122, 40, 18, "#58a05a"); for (const s of [-1, 1]) { p.ell(200 + s * 38, 255, 18, 24, "#fff", 6); p.dot(200 + s * 34, 264, 9); p.ell(200 + s * 44, 312, 9, 16, "#8fd6ff", 5); } p.arc(200, 338, 30, 18, 200, 340, 8); },
];
const painting = (i: number, w: number) => { const h = w * 1.25, g = new THREE.Group(), t = paint(400, 500, (c) => { const p = new Pen(c); p.ol = 8; art[i](p, c); }); g.add(box(w + .22, h + .22, .1, "#d9a441", 0, 0, 0), box(w + .06, h + .06, .06, "#8a5a24", 0, 0, .04), flat(w, h, lam(t, true), 0, 0, .085)); return g; };
export const gallery = () => {
  const g = new THREE.Group(); const wt = lam(wallT("#8fa7c9", "#5d6f98", .16));
  g.add(flat(8, 18, lam(boards("#c98a50", [4, 9])), 0, 0, -4, -Math.PI / 2), flat(8, 18, lam("#f4eee0"), 0, 4.4, -4, Math.PI / 2), flat(8, 4.4, wt, 0, 2.2, -9)); for (const s of [-1, 1]) g.add(flat(18, 4.4, wt, s * 2.7, 2.2, -4, 0, -s * Math.PI / 2));
  const big = painting(0, 1.9); big.position.set(0, 2.25, -8.92); g.add(big);
  [[1, -6.5, -1], [2, -4, -1], [3, -1.5, -1], [3, -6.5, 1], [1, -4, 1], [2, -1.5, 1]].forEach(([i, z, s]) => { const p = painting(i, 1.15); p.position.set(s * 2.63, 1.95, z); p.rotation.y = -s * Math.PI / 2; g.add(p); });
  for (const x of [-.9, .9]) { g.add(cyl(.05, .07, .8, "#d9a441", x, .4, -7.6), inked(new THREE.SphereGeometry(.08, 14, 10), lam("#d9a441"), x, .85, -7.6, false, 80)); } const rope = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(new THREE.Vector3(-.9, .78, -7.6), new THREE.Vector3(0, .42, -7.6), new THREE.Vector3(.9, .78, -7.6)), 20, .035, 8), lam("#a3203a")); g.add(rope);
  return { g };
};
export const restaurant = () => {
  const g = new THREE.Group(), chair = new THREE.Group();
  g.add(flat(10, 8, lam(boards("#8a5636", [5, 4])), 0, 0, 0, -Math.PI / 2), flat(10, 4, lam(wallT("#a8434f", "#5e2a3c", .3)), 0, 2, -2.6));
  const w = new THREE.Group(); w.add(box(1.5, 1.7, .1, "#5a3524", 0, 0, 0), flat(1.3, 1.5, lam(paint(256, 300, (c, r) => { const q = c.createLinearGradient(0, 0, 0, 300); q.addColorStop(0, "#1c2458"); q.addColorStop(1, "#6a4a90"); c.fillStyle = q; c.fillRect(0, 0, 256, 300); for (let i = 0; i < 24; i++) { c.fillStyle = "#ffe9a0"; c.fillRect(r() * 250, r() * 130, 4, 4); } for (let i = 0; i < 6; i++) { c.fillStyle = "#141838"; c.fillRect(i * 44, 150 + (i * 53) % 60, 42, 200); c.fillStyle = "#ffd76a"; for (let k = 0; k < 6; k++) if (r() > .4) c.fillRect(i * 44 + 7 + (k % 2) * 16, 175 + (i * 53) % 60 + (k >> 1) * 26, 9, 13); } }), true), 0, 0, .06), box(.05, 1.5, .04, "#5a3524", 0, 0, .08, true), box(1.3, .05, .04, "#5a3524", 0, 0, .08, true)); w.position.set(-.55, 2.35, -2.52); g.add(w);
  g.add(cyl(.62, .62, .05, "#fff6e4", 0, .82, .35, 36), cyl(.63, .74, .34, "#d8353f", 0, .64, .35, 36), cyl(.06, .06, .5, "#5a3524", 0, .3, .35), cyl(.3, .34, .05, "#5a3524", 0, .03, .35));
  g.add(box(.56, .06, .46, "#5a3524", 0, .5, -.5), box(.56, .75, .06, "#5a3524", 0, .95, -.75));
  chair.add(box(.5, .06, .46, "#d9a05c", 0, .5, 0), box(.5, .1, .05, "#d9a05c", 0, 1.12, -.21), box(.5, .1, .05, "#d9a05c", 0, .88, -.21)); for (const a of [-.22, .22]) { chair.add(box(.05, 1.2, .05, "#b5743c", a, .6, -.21, true), box(.05, .5, .05, "#b5743c", a, .25, .2, true)); }
  return { g, chair };
};
export const home = () => {
  const g = new THREE.Group(); g.add(flat(9, 6, lam(boards("#6d5a78", [5, 3])), 0, 0, 0, -Math.PI / 2), flat(9, 4, lam(wallT("#5f6aa8", "#454e88", .3)), 0, 2, -1.6));
  const w = new THREE.Group(); w.add(box(1.3, 1.3, .1, "#e6e0ea", 0, 0, 0), flat(1.1, 1.1, lam(paint(256, 256, (c, r) => { c.fillStyle = "#141c50"; c.fillRect(0, 0, 256, 256); c.fillStyle = "#fff6d0"; c.beginPath(); c.arc(170, 80, 34, 0, 7); c.fill(); for (let i = 0; i < 30; i++) c.fillRect(r() * 250, r() * 250, 3, 3); }), true), 0, 0, .06), box(.05, 1.1, .04, "#e6e0ea", 0, 0, .08, true), box(1.1, .05, .04, "#e6e0ea", 0, 0, .08, true)); w.position.set(.35, 2.35, -1.52); g.add(w);
  g.add(box(1.9, .5, .8, "#c45b86", 0, .28, -.35), box(1.9, .8, .3, "#b04a76", 0, .8, -.85), box(.3, .75, .9, "#b04a76", -1.05, .4, -.35), box(.3, .75, .9, "#b04a76", 1.05, .4, -.35)); return { g };
};
export const hill = () => {
  const g = new THREE.Group(); const ground = inked(new THREE.SphereGeometry(16, 64, 40), lam("#7fae4a"), 0, -16, 0, false, 80); g.add(ground);
  for (const [x, z, r, c] of [[-14, -34, 13, "#7a78b4"], [13, -38, 15, "#8a7fc0"], [0, -52, 20, "#a48ac4"]] as [number, number, number, string][]) g.add(inked(new THREE.SphereGeometry(r, 40, 24), lam(c, true), x, -11, z, false, 80));
  const t = new THREE.Group(); t.add(cyl(.13, .22, 2.2, "#7a4a2f", 0, 1, 0)); for (const [a, b, c, r] of [[0, 2.9, 0, 1.05], [-.8, 2.4, .1, .75], [.8, 2.45, 0, .8], [.2, 3.6, 0, .7]]) t.add(inked(new THREE.IcosahedronGeometry(r, 3), lam("#d9763a"), a, b, c, false, 60)); t.position.set(1.15, -.08, -1.1); g.add(t);
  const sky = new THREE.Mesh(new THREE.SphereGeometry(150, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, vertexShader: "varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}", fragmentShader: "varying vec3 p;void main(){float t=clamp(normalize(p).y*1.6+.12,0.,1.);vec3 a=vec3(1.,.62,.28),b=vec3(.85,.30,.36),c=vec3(.16,.13,.42);gl_FragColor=vec4(t<.4?mix(a,b,t/.4):mix(b,c,(t-.4)/.6),1.);}" })); g.add(sky);
  return { g };
};
