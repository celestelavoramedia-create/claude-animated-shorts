// "Nobody Is Looking at Your T-Shirt": story, cameras, per-frame posing and post. window.renderFrame(f) draws frame f.
import * as THREE from "three";
import { Pen, INK, blobPts } from "./toon";
import { drawChar, extra, tee, HERO, HERO_PLAIN, DOC, GUY, Look, Pose } from "./cast";
import { school, theatre, street, beam, aim, pool, blob, glow, lineMats, DESKS, paint, box, cyl, inked, lam } from "./world";

import WARP from "../audio/warp.json"; // [time the scenes were built on, time in the current narration]
export const FPS = 30, DUR = WARP[WARP.length - 1][1], FRAMES = Math.round(DUR * FPS);
type V3 = [number, number, number];
type Key = [number, V3, V3, number, number?]; // time, pos, look, fov, roll(deg)
const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const ss = (a: number, b: number, t: number) => { const x = cl((t - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); };
const lin = (a: number, b: number, t: number) => cl((t - a) / (b - a));
const mixN = (a: number, b: number, k: number) => a + (b - a) * k;
const pop = (t0: number, t: number, d = .32) => { const x = (t - t0) / d; return x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2); };
const hash = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

const Q = new URLSearchParams(location.search), W = +(Q.get("w") || 1080), H = Math.round((W * 16) / 9);
const canvas = document.createElement("canvas"); document.body.style.margin = "0"; document.body.appendChild(canvas);
const R = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H); R.autoClear = false;
R.outputColorSpace = THREE.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 9 / 16, .1, 300);
const amb = new THREE.HemisphereLight(0xffffff, 0x8878a8, 1), sun = new THREE.DirectionalLight(0xffffff, 1), spot = new THREE.SpotLight(0xffe9b0, 0, 40, .22, .25, 0);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0008; sun.shadow.normalBias = .03; const sc = sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.far = 40;
scene.add(amb, sun, sun.target, spot, spot.target);
lineMats[0].linewidth = (4.6 * W) / 1080; lineMats[1].linewidth = (3 * W) / 1080; lineMats.forEach((m) => m.resolution.set(W, H));

/** narration time -> story time (piecewise linear between beats) */
const storyTime = (t: number) => { let i = 1; while (i < WARP.length - 1 && t >= WARP[i][1]) i++; const [a0, b0] = WARP[i - 1], [a1, b1] = WARP[i]; return a0 + ((a1 - a0) * (t - b0)) / (b1 - b0); };

// ------------ sets
const SCH = school(), TH = theatre(), ST = street(), VOID = new THREE.Group();
scene.add(SCH.g, TH.g, ST.g, VOID);
const vf = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), new THREE.MeshBasicMaterial({ color: "#0d1038" })); vf.rotation.x = -Math.PI / 2; vf.position.y = -.02; VOID.add(vf);
// hall clock
const clock = new THREE.Group(); { const f = inked(new THREE.CylinderGeometry(.36, .36, .08, 36), lam("#d8553f"), 0, 0, 0, false, 60); f.rotation.x = Math.PI / 2; const face = new THREE.Mesh(new THREE.CircleGeometry(.3, 40), new THREE.MeshBasicMaterial({ map: paint(256, 256, (g) => { g.fillStyle = "#fffbea"; g.fillRect(0, 0, 256, 256); g.strokeStyle = INK; g.lineCap = "round"; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, k = i % 3 ? 100 : 88; g.lineWidth = i % 3 ? 6 : 11; g.beginPath(); g.moveTo(128 + k * Math.sin(a), 128 - k * Math.cos(a)); g.lineTo(128 + 112 * Math.sin(a), 128 - 112 * Math.cos(a)); g.stroke(); } }) })); face.position.z = .045; clock.add(f, face); }
const hand = (l: number, w: number) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(w, l), new THREE.MeshBasicMaterial({ color: INK })); m.position.y = l / 2 - .02; g.add(m); clock.add(g); return g; };
const hH = hand(.17, .035), hM = hand(.25, .024); hH.position.z = .05; hM.position.z = .055; clock.position.set(-3.6, 2.78, .12); SCH.hall.add(clock);
// stage props: blank book on a lectern, lonely microphone
const PROPS = new THREE.Group(); TH.g.add(PROPS);
const lect = new THREE.Group(); lect.add(cyl(.07, .1, 1.05, "#8a4b2e", 0, .52, 0), box(.5, .08, .5, "#8a4b2e", 0, .04, 0)); { const b = new THREE.Group(); b.add(box(.96, .05, .64, "#2f6f8f", 0, 0, 0)); for (const s of [-1, 1]) { const p = box(.44, .07, .58, "#fffaf0", s * .225, .05, 0); p.rotation.z = s * .07; b.add(p); } b.rotation.x = .72; b.position.y = 1.12; lect.add(b); } lect.position.set(-1.0, 1, -1.6);
const mic = new THREE.Group(); mic.add(cyl(.28, .32, .06, "#33404a", 0, .03, 0), cyl(.022, .022, 1.5, "#c9d0da", 0, .78, 0), cyl(.05, .035, .22, "#33404a", 0, 1.6, 0), inked(new THREE.SphereGeometry(.095, 18, 14), lam("#eceff5"), 0, 1.76, 0, false, 80)); mic.position.set(1.0, 1, -1.6); PROPS.add(lect, mic);

// ------------ immediate-mode cards, beams, pools
const UN = 2.5 / 1000; // world metres per design unit
type Card = { m: THREE.Mesh; c: HTMLCanvasElement; g: CanvasRenderingContext2D; t: THREE.CanvasTexture; key: string; s: number };
const cards = new Map<string, Card>(), used: THREE.Object3D[] = [];
const cardOf = (id: string, w: number, h: number, s: number) => {
  let k = cards.get(id);
  if (k && k.s !== s) { scene.remove(k.m); k.t.dispose(); k = undefined; }
  if (!k) {
    const c = document.createElement("canvas"); c.width = Math.round(w * s); c.height = Math.round(h * s); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const geo = new THREE.PlaneGeometry(w * UN, h * UN), m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .02, premultipliedAlpha: false, side: THREE.DoubleSide })); m.renderOrder = 5;
    k = { m, c, g: c.getContext("2d")!, t, key: "", s }; cards.set(id, k); m.visible = false; scene.add(m);
  } return k;
};
const redraw = (k: Card, key: string, fn: (g: CanvasRenderingContext2D) => void) => { if (k.key === key) return; k.key = key; k.g.setTransform(k.s, 0, 0, k.s, 0, 0); k.g.clearRect(0, 0, 9999, 9999); fn(k.g); k.t.needsUpdate = true; };
const show = (o: THREE.Object3D) => { o.visible = true; used.push(o); return o; };
const blobs: THREE.Mesh[] = [], beams: THREE.Mesh[] = [], pools: THREE.Mesh[] = [], glows: THREE.Sprite[] = []; let nb = 0, nB = 0, nP = 0, nG = 0;
let T = 0, FACECAM = new THREE.Vector3();
const face = (m: THREE.Object3D) => { m.rotation.set(0, Math.atan2(FACECAM.x - m.position.x, FACECAM.z - m.position.z), 0); };
/** place a character with soles at p; tint = light on the card */
const ch = (id: string, o: Look, q: Pose, p: V3, tint = "#ffffff", s = 1, size = 1, shadow = true, tex = id) => {
  const n = [...id].reduce((a, c) => a + c.charCodeAt(0), 0), per = 1.7 + (n % 7) * .23, bl = (T + n * .37) % per; // blinks, 4 frames
  if (q.lid === undefined && !q.back && tex === id) q = { ...q, lid: bl < .034 || (bl > .1 && bl < .134) ? .5 : bl <= .1 ? 1 : 0 };
  const k = cardOf(id, 600, 1000, s); redraw(k, JSON.stringify([o.seed, o.top, o.print, q]), (g) => drawChar(g, o, q));
  const br = 1 + .008 * Math.sin(T * 3.1 + n); k.m.position.set(p[0], p[1] + (975 - 500) * UN * size * br, p[2]); k.m.scale.set(size, size * br, 1); face(k.m);
  (k.m.material as THREE.MeshBasicMaterial).color.set(tint); show(k.m);
  if (shadow) { const b = blobs[nb] || (blobs[nb] = blob(), scene.add(blobs[nb]), blobs[nb]); nb++; b.position.set(p[0], p[1] + .012, p[2] + .03); b.scale.setScalar(size); show(b); }
  return k.m;
};
const card = (id: string, w: number, h: number, key: string, fn: (g: CanvasRenderingContext2D) => void, p: V3, size = 1, s = 1, rot = 0) => { const k = cardOf(id, w, h, s); redraw(k, key, fn); k.m.position.set(...p); k.m.scale.set(size, size, 1); k.m.renderOrder = 8; face(k.m); k.m.rotateZ(rot); show(k.m); return k.m; };
const lightBeam = (a: V3, b: V3, r0: number, r1: number, k: number, col = "#fff0b8") => { const key = `${r0}|${r1}`; const m = beams[nB] || (beams[nB] = beam(1, 1), scene.add(beams[nB]), beams[nB]); nB++; if (m.userData.k !== key) { m.geometry.dispose(); const g = new THREE.CylinderGeometry(r0, r1, 1, 40, 1, true); g.translate(0, -.5, 0); m.geometry = g; m.userData.k = key; } const u = (m.material as THREE.ShaderMaterial).uniforms; u.c.value.set(col); u.k.value = k; aim(m, new THREE.Vector3(...a), new THREE.Vector3(...b)); show(m); };
const lightPool = (p: V3, r: number, k: number, col = "#ffe9a8") => { const m = pools[nP] || (pools[nP] = pool(1), scene.add(pools[nP]), pools[nP]); nP++; m.position.set(p[0], p[1] + .015, p[2]); m.scale.setScalar(r); const M = m.material as THREE.MeshBasicMaterial; M.opacity = k; M.color.set(col); show(m); };
const lightGlow = (p: V3, r: number, k: number, col: string) => { const m = glows[nG] || (glows[nG] = glow(1, "#fff"), scene.add(glows[nG]), glows[nG]); nG++; m.position.set(...p); m.scale.setScalar(2 * r); m.material.opacity = k; m.material.color.set(col); show(m); };

// staring eyes in the dark house (hook)
const eyesG = new THREE.Group(); TH.g.add(eyesG);
{ const t = paint(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.fillStyle = "#07040d"; g.beginPath(); g.ellipse(128, 118, 92, 86, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(128, 290, 126, 100, 0, 0, 7); g.fill(); for (const x of [94, 162]) { g.fillStyle = "#fffbe0"; g.beginPath(); g.arc(x, 112, 27, 0, 7); g.fill(); g.fillStyle = "#07040d"; g.beginPath(); g.arc(x + (128 - x) * .1, 114, 9, 0, 7); g.fill(); } });
  const m = new THREE.MeshBasicMaterial({ map: t, transparent: true, alphaTest: .3, side: THREE.DoubleSide });
  TH.pos.forEach(([x, y, z], i) => { const q = new THREE.Mesh(new THREE.PlaneGeometry(.8, .8), m); q.position.set(x, y + 1.32 + .05 * hash(i), z - .1); q.rotation.set(0, Math.PI, 0); q.scale.x = -1; q.userData.i = i; eyesG.add(q); }); }
// the crowd that turns out to be in the same position
const CROWD: { p: V3; r: number; i: number }[] = [];
for (let ring = 1; ring <= 9; ring++) { const n = 5 + ring * 5, rr = ring * 2.35; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 + ring * .7 + .25 * hash(ring * 31 + i), r = rr + .5 * (hash(ring * 7 + i * 3) - .5), x = r * Math.cos(a), z = r * Math.sin(a) - 1; if (z > 8.5 || (z > 5 && Math.abs(x) < 1.3) || (z > -1 && z < 5 && Math.abs(x) < .8)) continue; CROWD.push({ p: [x, 0, z], r, i: CROWD.length }); } }

// ------------ drawings
const bubble = (g: CanvasRenderingContext2D, inner: (p: Pen) => void) => { const p = new Pen(g); p.ol = 10; const c: [number, number][] = []; for (let i = 0; i < 90; i++) { const a = (i / 90) * Math.PI * 2, k = 1 + .07 * Math.abs(Math.sin(a * 5)); c.push([300 + 262 * k * Math.cos(a), 215 + 180 * k * Math.sin(a)]); } p.poly(c, "#fffdf6"); p.ell(150, 440, 34, 27, "#fffdf6"); p.ell(108, 498, 20, 16, "#fffdf6"); inner(p); };
const heads = (p: Pen, n: number) => { for (let i = 0; i < 10; i++) { const x = 116 + (i % 5) * 92, y = 150 + Math.floor(i / 5) * 128, on = [0, 6, 2, 8, 4].indexOf(i), o = on >= 0 && on < n; p.ell(x, y, 38, 36, o ? "#ff5b4a" : "#cfc9d8", 7); for (const s of [-1, 1]) if (o) { p.ell(x + s * 14, y, 11, 12, "#fff", 4); p.dot(x + s * 14, y, 5); } else p.stroke([[x + s * 14 - 7, y], [x + s * 14 + 7, y]], 5); } };
const spaghetti = (p: Pen, t: number) => { const j = Math.floor(t * 8) % 3; for (const s of [-1, 0, 1]) p.stroke([0, 1, 2, 3, 4, 5].map((i) => [300 + s * 70 + 12 * Math.sin(i * 1.4 + j), 150 - i * 15] as [number, number]), 7, "#b9b2c6"); p.ell(300, 235, 140, 62, "#f6cf5a"); for (let i = 0; i < 12; i++) p.arc(215 + (i % 6) * 34, 215 + (i > 5 ? 26 : 0), 24, 18, 180, 380, 6, "#c98f22"); p.ell(300, 196, 52, 26, "#d8402f", 8); p.ell(274, 180, 24, 22, "#8a4b2e", 7); p.ell(322, 178, 25, 23, "#8a4b2e", 7); p.poly([[140, 245], [460, 245], [400, 345], [200, 345]], "#3b86c9"); };
const brain = (g: CanvasRenderingContext2D, on: boolean) => { const p = new Pen(g); p.ol = 11; // our brain, operating the lamp
  p.stroke([[170, 320], [120, 420], [205, 455]], 14); p.stroke([[430, 320], [470, 420], [385, 455]], 14);
  const c: [number, number][] = []; for (let i = 0; i < 120; i++) { const a = (i / 120) * Math.PI * 2, k = 1 + .075 * Math.abs(Math.sin(a * 6)); c.push([300 + 190 * k * Math.cos(a), 205 + 145 * k * Math.sin(a)]); }
  p.shadedFill(c, "#ff9db0", "#c9617f", -2.1, 190); p.poly(c, null);
  p.stroke([[300, 62], [306, 95], [296, 125]], 8, "#b04a6c"); for (const [x, y, s] of [[190, 130, 1], [240, 95, 1], [370, 95, -1], [415, 140, -1], [150, 215, 1], [450, 220, -1], [225, 325, 1], [380, 322, -1]]) p.arc(x, y, 34, 24, s > 0 ? 150 : 210, s > 0 ? 350 : 390, 8, "#b04a6c");
  for (const s of [-1, 1]) { p.ell(300 + s * 52, 210, 28, 31, "#fff", 7); p.dot(300 + s * 46, 222, 11); } p.stroke([[212, 168], [276, 178]], 11); p.stroke([[388, 168], [324, 178]], 11);
  p.ell(300, 262, 44, 30, "#5a1e28", 7, 0, 180); p.poly([[262, 263], [338, 263], [334, 274], [266, 274]], "#fff", 0);
  p.poly([[215, 400], [385, 400], [420, 520], [180, 520]], "#39405c"); p.poly([[240, 372], [360, 372], [360, 402], [240, 402]], "#4c5578"); p.ell(300, 522, 120, 26, on ? "#fff7cf" : "#7a7690"); };
const star = (g: CanvasRenderingContext2D) => { const p = new Pen(g); p.ol = 16; const s: [number, number][] = []; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 130 : 275; s.push([300 + r * Math.cos(a), 300 + r * Math.sin(a)]); } p.shadedFill(s, "#ffd23f", "#e8902a", -2.1, 270); p.poly(s, null); };
const puff = (g: CanvasRenderingContext2D) => { const p = new Pen(g); p.ol = 7; p.ell(60, 66, 40, 38, "#d9d2de"); p.ell(92, 56, 32, 30, "#d9d2de"); p.ell(76, 66, 40, 32, "#d9d2de", 0); };

// ------------ poses
const X = (dx: number) => 300 + dx;
const shy: Pose = { L: [[X(-150), 700], [X(-60), 790]], R: [[X(150), 700], [X(60), 790]] };
const proud: Pose = { L: [[X(-190), 640], [X(-112), 730]], R: [[X(190), 640], [X(112), 730]] };
const wide: Pose = { L: [[X(-190), 560], [X(-255), 430]], R: [[X(190), 560], [X(255), 430]] };
const shade_: Pose = { L: [[X(-160), 700], [X(-118), 780]], R: [[X(195), 520], [X(92), 368]] };
const clip: Pose = { R: [[X(130), 690], [X(62), 640]], item: "clip" };
const classPose = (i: number): Pose => ([{ expr: "whistle" }, { item: "sandwich", expr: "smile_closed", L: [[X(-120), 640], [X(-60), 560]], R: [[X(120), 640], [X(60), 560]] }, { item: "book", expr: "neutral", look: -1 }, { asleep: true, L: [[X(-120), 640], [X(-40), 600]], R: [[X(120), 640], [X(40), 600]] }, { expr: "smile", R: [[X(150), 600], [X(96), 470]] }, { expr: "neutral", facing: 1, look: 1 }, { expr: "stern", item: "book" }, { expr: "neutral", facing: -1, look: -1 }, { expr: "grin", facing: -1 }, { asleep: true }] as Pose[])[i];

const setCam = (t: number, k: Key[]) => {
  let i = 0; while (i < k.length - 1 && t >= k[i + 1][0]) i++;
  const a = k[i], b = k[Math.min(i + 1, k.length - 1)], u = i === k.length - 1 ? 0 : ss(a[0], b[0], t), L = (x: V3, y: V3) => x.map((v, j) => mixN(v, y[j], u)) as V3;
  cam.position.set(...L(a[1], b[1])); cam.fov = mixN(a[3], b[3], u); cam.up.set(0, 1, 0); cam.lookAt(new THREE.Vector3(...L(a[2], b[2]))); cam.rotateZ((mixN(a[4] || 0, b[4] || 0, u) * Math.PI) / 180);
};
const creep = (t: number, a: number, k = .02) => { cam.fov *= 1 - k * (t - a); };
/** impact shake: flips every frame, gone after 7 frames */
const kick = (t: number, t0: number, a = .02) => { const f = Math.round((t - t0) * FPS); if (f >= 0 && f < 7) { const k = a * (1 - f / 7) * (f % 2 ? -1 : 1); cam.position.y += k; cam.rotateZ(k * .6); } };
let post = { dof: 0, focus: 3, vig: .25, sat: 1.06, flash: 0, red: 0, bloom: .55 };
const light = (sky: string, gnd: string, a: number, s = 0, sp: V3 = [4, 9, 6], tg: V3 = [0, 0, 0], col = "#fff1d6") => { amb.color.set(sky); amb.groundColor.set(gnd); amb.intensity = a; sun.intensity = s; sun.color.set(col); sun.position.set(tg[0] + sp[0], tg[1] + sp[1], tg[2] + sp[2]); sun.target.position.set(...tg); sun.castShadow = s > 0; };
const bg = (c: string) => { scene.background = new THREE.Color(c); };
const spotOn = (p: V3, t: V3, k: number, ang = .16) => { spot.position.set(...p); spot.target.position.set(...t); spot.intensity = k; spot.angle = ang; };
const hallLight = () => light("#fff6e2", "#a58fb0", 2.3, 1.5, [2, 7, 6], [0, 0, 2]);

// ------------ story
const story = (t: number) => {
  const V = (g: THREE.Group) => show(g);
  if (t < 1.42) { // HOOK A: the shirt fills the frame, snap back to the sweating wearer
    V(TH.g); PROPS.visible = false; eyesG.visible = false; bg("#08040f"); light("#5a4a90", "#241238", .55); spotOn([0, 9, 3], [0, 1, -2], 7, .13);
    setCam(t, [[0, [.05, 1.88, -.72], [0, 1.82, -2], 36, -5], [.42, [.04, 1.87, -.8], [0, 1.82, -2], 34, -4], [.92, [0, 2.2, 2.9], [0, 2.02, -2], 34, 2], [1.42, [0, 2.2, 2.55], [0, 2.04, -2], 34, 3]]);
    ch("hero", HERO, { ...shy, expr: t < .85 ? "nervous" : "shock", sweat: true, look: Math.sin(t * 14) > 0 ? 1 : -1 }, [0, 1, -2], "#fff4da", 1.9);
    lightBeam([0, 9, 1.5], [0, 1, -2], .12, 1.05, .2); lightPool([0, 1, -2], 1.1, .5); post.vig = .55; post.dof = 5;
  } else if (t < 4.5) { // HOOK B: a wall of eyes; lights on; every seat is empty
    const on = t >= 2.88; V(TH.g); PROPS.visible = false; eyesG.visible = !on; bg("#08040f");
    eyesG.children.forEach((e) => { const i = e.userData.i, b = (t * 1.0 + hash(i) * 3) % 3; e.visible = !(b < .07); });
    if (on) light("#fff0dc", "#c07a90", 2.5, 1.2, [3, 12, -6], [0, 0, 7]); else { light("#4a4a9a", "#1a1030", .5); }
    spotOn([0, 9, 3], [0, 1, -2], on ? 1.5 : 7, .13);
    setCam(t, [[1.40, [.15, 2.75, -6.6 + 1.5], [0, 2.35, 4], 47, -3], [2.88, [.1, 2.7, -4.6], [0, 2.3, 4], 47, -1], [4.5, [.0, 3.0, -4.95], [0, 2.3, 4], 47, 0]]); kick(t, 2.88, .05);
    ch("heroB", HERO, on ? { back: true, L: [[X(-150), 660], [X(-150), 770]], R: [[X(170), 560], [X(80), 330]] } : { ...shy, back: true }, [0, 1, -2], on ? "#ffffff" : "#b9b4e6", 1.2);
    if (!on) lightBeam([0, 9, 1.5], [0, 1, -2], .12, 1.05, .1); lightPool([0, 1, -2], 1.1, on ? .12 : .5);
    post.vig = on ? .22 : .5; if (on) post.flash = [.75, .4, .15][Math.round((t - 2.88) * FPS)] || 0; if (t > 4.36) post.flash = lin(4.36, 4.5, t) * .75;
  } else if (t < 10.0) { // hallway: the psychologist hands over the shirt
    V(SCH.g); SCH.cls.visible = false; SCH.hall.visible = true; doors(0); bg("#efe6d2"); hallLight();
    setCam(t, [[4.5, [1.5, 1.75, 4.8], [0, 1.45, .8], 50, 3], [6.6, [.25, 1.35, 4.75], [0, 1.22, 1.3], 39, 0], [7.9, [.15, 1.35, 4.6], [0, 1.18, 1.3], 38, 0], [8.95, [.22, 1.12, 3.0], [.33, .93, 1.5], 36, -3], [10, [.24, 1.05, 2.68], [.34, .86, 1.5], 35, -4]]);
    if (t < 4.62) post.flash = .9 * (1 - lin(4.5, 4.62, t));
    const g = pop(7.3, t, .4), give = t > 7.3;
    ch("hero", HERO_PLAIN, { expr: t < 7.5 ? "smile" : t < 8.4 ? "neutral" : "nervous", facing: 1, look: 1 }, [-.40, 0, 1.3], "#ffffff", 1.6);
    ch("doc", DOC, give ? { expr: "grin", facing: -1, look: -1, item: "shirt", L: [[X(-130), mixN(700, 640, g)], [X(-92), mixN(760, 560, g)]], R: [[X(130), mixN(700, 640, g)], [X(92), mixN(760, 560, g)]] } : { ...clip, expr: "smile", facing: -1, look: -1 }, [.36, 0, 1.4], "#ffffff", 2.2);
    if (t > 8.9) for (let i = 0; i < 4; i++) { const u = ((t - 8.9) * 1.4 + i / 4) % 1, a = i * 1.7 + .5; card("gl" + i, 600, 600, "s", star, [.36 + .36 * Math.cos(a), .84 + .36 * Math.sin(a), 1.6], .001 + .07 * Math.sin(u * Math.PI), .3, u * 2); }
    post.dof = 7 * ss(7.9, 8.9, t) + 3;
  } else if (t < 10.7) { // his face
    V(SCH.g); SCH.cls.visible = false; SCH.hall.visible = true; doors(0); bg("#efe6d2"); hallLight();
    setCam(t, [[10, [-.3, 1.4, 3.0], [-.4, 1.36, 1.3], 36, 3], [10.7, [-.34, 1.4, 2.7], [-.4, 1.37, 1.3], 34, 4]]); ch("hero", HERO_PLAIN, { expr: "neutral", facing: 1, look: 0, lid: t > 10.3 && t < 10.42 ? 1 : 0 }, [-.4, 0, 1.3], "#ffffff", 2.0); post.dof = 11;
  } else if (t < 13.12) { // into the room
    V(SCH.g); SCH.cls.visible = SCH.hall.visible = true; const o = ss(11.85, 12.3, t); doors(o); bg("#efe6d2"); hallLight();
    const z = mixN(1.55, -.6, ss(11.9, 13.2, t)), wk = t > 11.9 ? (t - 11.9) * 1.9 : undefined;
    setCam(t, [[10.7, [.55, 1.5, 4.7], [.05, 1.25, 0], 42, 3], [11.9, [.3, 1.55, 4.3], [0, 1.3, 0], 41, 1], [13.12, [.12, 1.72, 1.45], [0, 1.3, -3.5], 48, 0]]);
    ch("heroB", HERO, { back: true, ...(wk === undefined ? shy : { walk: wk }) }, [0, 0, z], "#ffffff", 1.4);
    if (t < 12.6) ch("doc", DOC, { ...clip, expr: "smile", facing: -1, look: -1, L: [[X(-150), 600], [X(-250), 590]] }, [.62, 0, 1.75], "#ffffff", 1.4);
    if (o > .02) { lightGlow([0, 1.4, -.5], 1.4, .16 * o * (1 - ss(12.4, 13, t)), "#fff3c4"); room(t, (i) => ({ expr: t > 12.75 ? "shock" : "neutral", look: 0 })); }
  } else if (t < 14.42) { // how it feels: every face, staring
    V(SCH.g); SCH.hall.visible = false; SCH.cls.visible = true; doors(1); bg("#2a1030"); light("#ffb0a8", "#5a2a70", 1.5, .6, [0, 6, 6], [0, 0, -4], "#ff9a80");
    setCam(t, [[13.12, [0, 2.3, -.35], [0, 1.15, -4.6], 58, 0], [14.42, [0, 2.0, -1.15], [0, 1.13, -4.8], 50, 5]]);
    room(t, () => ({ expr: "shock", look: 0, lid: 0 }), "#ffd2cc", 1 + .06 * ss(13.6, 14.4, t)); post.red = .35 * ss(13.12, 14, t); post.vig = .6;
  } else if (t < 16.12) { // burning a hole in the shirt
    V(SCH.g); SCH.hall.visible = false; SCH.cls.visible = true; doors(0); bg("#2a1030"); light("#d08aa8", "#4a2468", 1.25, .3, [0, 6, -6], [0, 0, -1], "#ff9a80");
    setCam(t, [[14.42, [.12, 1.75, -4.75], [0, 1.08, -1], 42, -4], [15.3, [0, 1.6, -4.45], [0, 1.02, -1], 38, 0], [16.12, [0, 1.5, -4.2], [0, 1.0, -1], 34, 2]]); kick(t, 14.5, .025);
    ch("hero", HERO, { ...shy, expr: "pained", sweat: true, tilt: .025 * Math.sin(t * 40) }, [0, 0, -1], "#ffe0d8", 1.8);
    [[-.5, -2.75], [.52, -2.6]].forEach(([x, z], i) => ch("cb" + i, extra(i ? 1 : 4), { back: true }, [x, -.55, z], "#a87a9c", 1.0, 1, false));
    const k = .75 + .25 * Math.sin(t * 50); [[-.58, -2.7], [-.42, -2.7], [.44, -2.55], [.6, -2.55], [-1.3, -4.6], [1.3, -4.6], [-.5, -5], [.62, -5.2]].forEach(([x, z], i) => lightBeam([x, i > 3 ? 1.5 : .9, z], [(hash(i) - .5) * .12, .84 + (hash(i + 9) - .5) * .12, -.98], .012, .03, 1.0 * k, "#ff3a22"));
    lightGlow([0, .84, -1.06], .16 + .1 * ss(14.4, 16, t) + .03 * k, .55, "#ff7a2a");
    for (let i = 0; i < 6; i++) { const u = (t * .9 + i / 6) % 1; if (t - 14.42 < u * .6) continue; const m = card("puff" + i, 150, 130, "p", puff, [(i % 2 ? 1 : -1) * (.26 + .12 * hash(i) + .1 * u) + .06 * Math.sin(u * 5 + i), .95 + u * .95, -1.1], .35 + u * .8, 1, u); (m.material as THREE.MeshBasicMaterial).opacity = .85 * (1 - u); }
    post.red = .28; post.vig = .6; post.dof = 6; post.focus = 0;
  } else if (t < 19.66) { // pulled back out; the question
    V(SCH.g); SCH.cls.visible = t < 18; SCH.hall.visible = true; const y = pop(17.0, t, .45); doors(1 - ss(17.5, 17.9, t)); bg("#6e8f86"); hallLight();
    setCam(t, [[16.12, [.2, 1.55, 4.75], [.05, 1.25, 1], 42, -2], [17.7, [.05, 1.4, 4.7], [0, 1.2, 1.4], 38, 0], [18.25, [.05, 1.4, 4.6], [0, 1.2, 1.4], 38, 0], [18.8, [.1, 1.46, 3.35], [.32, 1.36, 1.4], 36, -3], [19.66, [.12, 1.46, 3.15], [.32, 1.37, 1.4], 35, -4]]); kick(t, 17.1, .02);
    if (t > 16.7) ch("hero", HERO, { expr: t < 17.5 ? "shock" : "nervous", facing: 1, look: 1, ...(t > 17.6 ? shy : { R: [[X(180), 600], [X(260), 560]] }), tilt: .5 * Math.sin(Math.min(1, y) * Math.PI) * (t < 17.45 ? 1 : 0) }, [mixN(0, -.4, y), .0, mixN(-.7, 1.35, y)], "#ffffff", 1.6);
    ch("doc", DOC, { ...clip, expr: t > 18.25 ? "smile" : "neutral", facing: -1, look: -1, ...(t < 17.6 ? { L: [[X(-150), 620], [X(-250), mixN(540, 600, y)]] } : {}), tilt: t > 18.25 ? -.07 * ss(18.25, 18.6, t) : 0 }, [.4, 0, 1.45], "#ffffff", 1.9); post.dof = 3 + 7 * ss(18.25, 18.8, t);
  } else if (t < 21.0) { // about half
    V(SCH.g); SCH.cls.visible = false; SCH.hall.visible = true; doors(0); bg("#6e8f86"); hallLight(); setCam(t, [[19.66, [-.3, 1.6, 4.0], [-.32, 1.62, 1.35], 40, 2], [21, [-.3, 1.62, 3.85], [-.32, 1.67, 1.35], 40, 3]]);
    ch("hero", HERO, { expr: "nervous", facing: 1, R: [[X(190), 600], [X(215), 480]], L: [[X(-150), 700], [X(-60), 790]] }, [-.42, 0, 1.35], "#ffffff", 1.8);
    const n = Math.min(5, Math.floor((t - 19.8) / .09)), k = pop(19.68, t); card("bub", 600, 520, "h" + n, (g) => bubble(g, (p) => heads(p, n)), [-.24, 2.2, 1.4], .56 * Math.max(.01, k), 1.5); post.dof = 8;
  } else if (t < 26.22) { // what really happened in the room
    V(SCH.g); SCH.hall.visible = false; SCH.cls.visible = true; doors(1); bg("#bfe0ee"); light("#f4fbff", "#c9a58a", 2.2, 1.7, [5, 6, 2], [0, 0, -5]);
    const q = t >= 24.62;
    if (t >= 23.1 && !q) setCam(t, [[23.1, [-.5, 1.75, -3.05], [-.86, 1.25, -5.0], 44, 3], [24.62, [-.35, 1.65, -3.15], [-.84, 1.22, -5.0], 40, 1]]);
    else if (q) setCam(t, [[24.6, [0, 3.0, -.3], [0, .95, -5.0], 62, 0], [25.5, [0, 2.75, -.7], [0, 1.0, -5.2], 56, 0], [26.22, [0, 2.7, -.8], [0, 1.0, -5.2], 55, 0]]);
    else setCam(t, [[21, [.25, 2.7, -.2], [0, 1.0, -4.6], 60, -2], [23.1, [-.1, 2.6, -.4], [0, 1.0, -4.8], 57, 0]]);
    if (t < 23.1) ch("docB", DOC, { back: true, R: [[X(170), 600], [X(180), 470]] }, [-.42, 0, -1.55], "#e6e2f0", 1.2);
    const up = pop(24.75, t, .3); room(t, (i) => (q && (i === 4 || i === 8) ? { expr: "smile", R: [[X(130), mixN(640, 470, up)], [X(118), mixN(700, 268, up)]] } : t >= 23.1 && !q && i === 1 ? { ...classPose(1), expr: t % .5 < .25 ? "smile_closed" : "relief" } : classPose(i)), "#ffffff", 1, t >= 23.1 && !q ? [0, 1, 2, 6] : []);
    if (q) for (const i of [4, 8]) { const [x, z] = DESKS[i]; lightBeam([x, 3.6, z], [x, .1, z], .1, .55, .4 * up, "#ffe07a"); lightGlow([x, 1.2, z - .1], .5, .12 * up, "#ffd86a"); }
    if (t >= 23.1 && !q) { const [x, z] = DESKS[3]; for (let i = 0; i < 3; i++) { const u = (t * .6 + i / 3) % 1; card("z" + i, 100, 100, "z", (g) => { const p = new Pen(g); p.line([[25, 25], [75, 25], [25, 75], [75, 75]], "#fff", 10); }, [x + .16 + u * .2, 1.42 + u * .5, z + .1], .5 + u * .5, 1.5, .2 * Math.sin(u * 6)); } post.dof = 5; }
  } else if (t < 31.62) { // your brain runs the lamp
    V(VOID); bg("#0a0c30"); light("#7f88ff", "#302060", 1); const on = t >= 27.58, s = pop(29.2, t, .35), sway = .12 * Math.sin(t * 2);
    setCam(t, [[26.22, [.3, 2.6, 5.4], [-.3, 2.75, 0], 42, 3], [27.2, [.2, 2.3, 6.6], [0, 1.95, 0], 42, 0], [28.5, [0, 1.9, 6.3], [0, 1.8, 0], 40, 0], [29.2, [0, 1.5, 5.4], [0, 1.45, 0], 38, 0], [31.62, [0, 1.35, 4.4], [0, 1.3, 0], 37, 0]]); kick(t, 27.58, .04);
    const star_ = t >= 29.15; ch("hero", HERO, star_ ? { ...wide, expr: "grin" } : on ? { ...shade_, expr: t < 28.1 ? "shock" : "nervous" } : { expr: "neutral", look: 1, facing: 0 }, [0, 0, 0], on ? "#fff6dc" : "#5a60b0", 1.9);
    card("brain", 600, 560, "b" + on, (g) => brain(g, on), [-.42 + sway * .3, 3.25 + .05 * Math.sin(t * 3), -.2], 1.0, 1.5, .28);
    if (on) { lightBeam([-.22 + sway * .3, 2.72, -.15], [0, .02, 0], .24, .95, .3); lightPool([0, 0, 0], 1.0, .75); lightGlow([-.24 + sway * .3, 2.7, -.1], .5, .7, "#fff0b0"); }
    if (star_) { card("star", 600, 600, "s", star, [0, 1.45, -.5], 1.25 * Math.max(.01, s), 1.5, .1 * Math.sin(t * 2.4)); for (let i = 0; i < 16; i++) { const u = (t * .7 + hash(i)) % 1, a = i * 2.4; card("sp" + i, 600, 600, "s", star, [(.5 + u * 1.0) * Math.cos(a), 1.45 + (.5 + u * 1.2) * Math.sin(a), .1], .1 * Math.sin(u * Math.PI) + .001, .2, u * 4); } }
    post.vig = .4;
  } else if (t < 35.3) { // the reveal: everyone has one
    V(VOID); bg("#0a0c30"); light("#7f88ff", "#302060", 1);
    setCam(t, [[31.62, [0, 1.6, 5.2], [0, 1.25, 0], 38, 0], [32.55, [0, 1.8, 6.0], [0, 1.2, 0], 40, 0], [34.6, [0, 11.5, 17.5], [0, .2, -3.4], 44, 0], [35.3, [0, 12.2, 18.4], [0, .2, -3.4], 44, 0]]);
    ch("hero", HERO, { ...(t > 33 ? {} : wide), expr: t > 32.7 ? "shock" : "grin", look: t > 32.7 ? (t % .8 > .4 ? 1 : -1) : 0 }, [0, 0, 0], "#fff6dc", 1.9); lightBeam([0, 7, 0], [0, .02, 0], .1, .9, .28); lightPool([0, 0, 0], .95, .75);
    CROWD.forEach((c) => crowd(c, t, 32.62 + c.r * .085 + .12 * hash(c.i)));
    post.vig = .35;
  } else if (t < 38.6) { // inside the light you only see yourself
    V(VOID); bg("#0a0c30"); const off = t >= 37.3 ? 1 : 0; setCam(t, [[35.3, [.25, 1.45, 5.0], [0, 1.3, 0], 40, -3], [38.6, [0, 1.42, 3.2], [0, 1.32, 0], 38, 2]]);
    const say = t >= 37.85; ch("hero", HERO, { ...shade_, expr: say ? "neutral" : "pained", look: say ? 0 : t % 1.2 > .6 ? 1 : -1, facing: say ? 0 : t % 1.2 > .6 ? 1 : -1 }, [0, 0, 0], "#fffae8", 2); lightBeam([0, 6, 0], [0, .02, 0], .1, .85, .36, "#fff6d8"); lightPool([0, 0, 0], .9, .9);
    const nb_: [number, number][] = [[-1.25, -2.2], [1.3, -2.6], [-2.4, -5], [-.8, -6], [2.6, -5.5]]; nb_.forEach(([x, z], i) => { const a = t < 36.65 + i * .13; if (!a) return; ch("n" + i, extra(i + 2), { ...shade_, expr: "pained", facing: i % 2 ? 1 : -1 }, [x, 0, z], "#fff0cc", .8); lightBeam([x, 6, z], [x, .02, z], .1, .8, .2); lightPool([x, 0, z], .85, .7); }); void off; post.vig = .5; post.dof = 4;
  } else if (t < 45.02) { // the book nobody wrote, the song nobody sang, the audience that never came
    V(TH.g); PROPS.visible = true; eyesG.visible = false; const b = t >= 39.35, m = t >= 40.78, h = t >= 42.35; bg("#0c0618");
    if (h) light("#8f8ad8", "#4a2a60", mixN(1.1, 2.2, ss(43.2, 44.2, t)), .9, [2, 12, -6], [0, 0, 7], "#b8b4ff"); else light("#6a5ab0", "#301848", .8);
    if (h) spotOn([1, 8, -6], [1, 2.6, -1.6], 6, .12); else spotOn(m ? [1, 9, 3] : [-1, 9, 3], m ? [1, 2.5, -1.6] : [-1, 1.9, -1.6], b ? 5.5 : 1.5, .13);
    if (!h) setCam(t, [[38.6, [-1.2, 2.9, 1.9], [-1, 1.95, -1.6], 40, 3], [40.55, [-1.0, 2.75, 1.0], [-1, 1.95, -1.6], 38, 0], [41.15, [.9, 2.35, 1.1], [1, 2.2, -1.6], 38, 0], [42.35, [1.1, 2.3, .7], [1, 2.25, -1.6], 37, -3]]);
    else setCam(t, [[42.35, [.75, 2.9, -4.7], [.55, 2.45, 2], 42, 3], [43.9, [.45, 3.1, -4.3], [0, 2.0, 7], 44, 0], [45.02, [.4, 3.1, -4.0], [0, 2.0, 7], 43, 0]]);
    if (b && !h) { lightBeam([-1, 9, .5], [-1, 1, -1.6], .1, .75, .1); lightPool([-1, 1, -1.6], .8, .45); } if (m && !h) { lightBeam([1, 9, .5], [1, 1, -1.6], .1, .75, .1); lightPool([1, 1, -1.6], .8, .45); }
    for (let i = 0; i < 14; i++) { const u = (t * .09 + hash(i)) % 1, x = m ? 1 : -1; lightGlow([x + (hash(i + 5) - .5) * 1.1, 1.2 + u * 2.6, -1.6 + (hash(i + 8) - .5)], .018, .8 * Math.sin(u * Math.PI), "#fff3c4"); }
    post.vig = .5; post.dof = h ? 0 : 6;
  } else if (t < 49.9) { // 2:00 judgment, 2:15 dinner
    V(SCH.g); SCH.cls.visible = false; SCH.hall.visible = true; doors(0); bg("#efe6d2"); hallLight(); sun.position.set(-1, 7, 8); const w = ss(47.42, 48.15, t), eat = t >= 48.25, mins = 15 * w + 60 * 0; hM.rotation.z = -(mins / 60) * Math.PI * 2; hH.rotation.z = -((2 + mins / 60) / 12) * Math.PI * 2;
    setCam(t, [[45.02, [-3.3, 1.75, 4.75], [-3.3, 1.75, 1], 43, 2], [47.3, [-3.3, 1.8, 4.6], [-3.3, 1.8, 1], 41, 1], [48.2, [-3.35, 1.95, 4.3], [-3.3, 1.92, 1], 40, -1], [49.9, [-3.3, 1.85, 4.2], [-3.27, 1.85, 1], 38, -2]]);
    ch("judge", { ...extra(9), top: "#3b86c9", style: "bob", hair: "#a33b2e", glasses: false }, eat ? { expr: "lick", look: 1, facing: 1, L: [[X(-130), 700], [X(-40), 690]], R: [[X(130), 700], [X(40), 700]] } : { expr: "stern", look: 1, facing: 1, L: [[X(-130), 640], [X(60), 660]], R: [[X(130), 640], [X(-60), 655]] }, [-3.62, 0, 1.3], "#ffffff", 1.8);
    const k = eat ? pop(48.25, t) : pop(45.7, t) * (1 - ss(47.9, 48.2, t)); if (k > .01) card("bub", 600, 520, eat ? "sp" + Math.floor(t * 8) % 3 : "judge", (g) => bubble(g, (p) => { if (eat) spaghetti(p, t); else { tee(p, 300, 85, 320, 92, "#e23d86", true, 8); p.stroke([[190, 95], [410, 315]], 26, "#d8301f"); p.stroke([[410, 95], [190, 315]], 26, "#d8301f"); } }), [-3.03, 2.2, 1.3], .6 * k, 1.5); post.dof = 3;
  } else if (t < 51.5) { // wear it
    V(ST.g); bg("#9fd0f0"); dayLight(); const z = mixN(.3, 2.2, lin(49.9, 51.5, t));
    setCam(t, [[49.9, [-.35, .9, z0(t) + 2.7], [0, 1.2, 0], 48, -4], [51.5, [.25, 1.0, z0(t) + 3.0], [0, 1.2, 0], 46, 3]]); cam.lookAt(0, 1.22, z); cam.rotateZ(.05 * (1 - lin(49.9, 51.5, t)));
    ch("hero", HERO, { ...wide, expr: "grin", walk: (t - 49.9) * 1.9 }, [0, 0, z], "#fffdf4", 1.9); passer(0, -1.6 + (t - 50) * .7, -.5, t); passer(1, 1.9 - (t - 50) * .6, -.9, t, true); post.dof = 6;
  } else { // the one guy who noticed
    V(ST.g); bg("#9fd0f0"); dayLight(); const o = pop(54.72, t, .3), hx = mixN(.05, -1.7, lin(51.5, 53.2, t));
    setCam(t, [[51.5, [.7, 1.4, 4.9], [.45, 1.25, .4], 42, 2], [52.3, [.75, 1.42, 4.6], [.7, 1.28, .4], 40, 0], [53.0, [1.0, 1.45, 2.65], [1.05, 1.38, .4], 38, -4], [54.3, [1.05, 1.42, 2.5], [1.05, 1.36, .4], 37, -4], [54.85, [1.05, 1.15, 3.5], [1.05, 1.08, .4], 38, 0], [56.2, [1.05, 1.12, 3.2], [1.05, 1.06, .4], 37, 0]]); kick(t, 54.75, .025);
    if (t < 53.3) ch("heroS", HERO, { ...proud, expr: "smile_closed", facing: -1, walk: (t - 51.5) * 1.9, side: false }, [hx, 0, 1.5], "#fffdf4", 1.6);
    const op = Math.max(0, o); ch("guy", GUY, t < 53.5 ? { expr: t < 52.3 ? "neutral" : "shock", facing: -1, look: -1, L: [[X(-110), 660], [X(-20), 640]], R: [[X(110), 660], [X(20), 650]] } : t < 54.72 ? { expr: "nervous", look: t % .7 > .35 ? 1 : -1, sweat: true, L: [[X(-110), 660], [X(-20), 620]], R: [[X(110), 660], [X(20), 630]] } : { expr: "nervous", open: +op.toFixed(2), sweat: true, look: t > 55.3 ? 0 : -1, L: [[X(-150), 600], [X(-60 - 130 * op), 600]], R: [[X(150), 600], [X(60 + 130 * op), 600]] }, [1.05, 0, .4], "#fffdf4", 2.1);
    if (t > 54.72) for (let i = 0; i < 5; i++) { const u = cl((t - 54.75 - i * .08) / .7); if (u > 0 && u < 1) card("gl" + i, 600, 600, "s", star, [1.05 + (.35 + .3 * u) * Math.cos(i * 1.26 + .3), .95 + (.45 + .3 * u) * Math.sin(i * 1.26 + .3), .6], .001 + .13 * Math.sin(u * Math.PI), .3, u * 3); }
    post.dof = 4 + 5 * ss(52.4, 53, t);
  }
};
const z0 = (t: number) => mixN(.3, 2.2, lin(49.9, 51.5, t));
const dayLight = () => light("#eaf4ff", "#9a8fc0", 1.9, 2.4, [6, 9, 7], [0, 0, 0], "#fff0cc");
const doors = (o: number) => SCH.doors.forEach((d, i) => { d.visible = true; d.rotation.y = (i ? -1 : 1) * o * 1.75 * -1 * -1; });
const room = (t: number, pose: (i: number) => Pose, tint = "#ffffff", size = 1, skip: number[] = []) => DESKS.forEach(([x, z], i) => { if (!skip.includes(i)) ch("c" + i, extra(i), pose(i), [x, -.28, z], tint, 1.0, size, false); });
const passer = (i: number, x: number, z: number, t: number, flip = false) => { const m = ch("p" + i, extra(i ? 11 : 4), { side: true, walk: t * 1.5 + i * .4, expr: "neutral" }, [x, 0, z], "#fffdf4", 1); if (flip) m.scale.x *= -1; };
const crowdTex = (v: number) => { const k = cardOf("ct" + v, 600, 1000, .5); redraw(k, "c", (g) => drawChar(g, extra(v), v % 3 === 0 ? { ...shy, expr: "nervous" } : v % 3 === 1 ? { ...shade_, expr: "pained" } : { ...shy, expr: "shock" })); return k; };
const crowdM: THREE.Mesh[] = [];
const crowd = (c: { p: V3; i: number }, t: number, t0: number) => { if (t < t0) return; const k = crowdTex(c.i % 20); const m = crowdM[c.i] || (crowdM[c.i] = new THREE.Mesh(k.m.geometry, k.m.material), crowdM[c.i].renderOrder = 5, scene.add(crowdM[c.i]), crowdM[c.i]); m.position.set(c.p[0], 475 * UN, c.p[2]); face(m); show(m); const f = t - t0 < .1 ? 1.5 : 1; lightBeam([c.p[0], 6, c.p[2]], [c.p[0], .02, c.p[2]], .1, .8, .085 * f); lightPool(c.p, .85, .5 * f); };

// ------------ post: MSAA scene -> quarter-res bloom -> depth of field + grade
const rt = new THREE.WebGLRenderTarget(W, H, { samples: 4, type: THREE.HalfFloatType, depthTexture: new THREE.DepthTexture(W, H) });
const q1 = new THREE.WebGLRenderTarget(W >> 2, H >> 2, { type: THREE.HalfFloatType }), q2 = q1.clone();
const fs = (f: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ vertexShader: "varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}", fragmentShader: f, uniforms: u, depthTest: false, depthWrite: false });
const brt = fs("uniform sampler2D a;varying vec2 v;void main(){vec3 c=texture2D(a,v).rgb;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(min(c,vec3(3.))*smoothstep(.95,1.5,l),1.);}", { a: { value: rt.texture } });
const blr = fs("uniform sampler2D a;uniform vec2 d;varying vec2 v;void main(){vec3 c=vec3(0.);float s=0.;for(int i=-10;i<=10;i++){float w=exp(-float(i*i)/40.);c+=texture2D(a,v+d*float(i)).rgb*w;s+=w;}gl_FragColor=vec4(c/s,1.);}", { a: { value: null }, d: { value: new THREE.Vector2() } });
const fin = fs(`uniform sampler2D a,b,z;uniform vec2 px;uniform float dof,focus,vig,sat,flash,red,bloom;varying vec2 v;
float dep(vec2 u){float d=texture2D(z,u).x;return .1*300./(300.-d*299.9);}
float coc(vec2 u){float d=dep(u);return clamp(abs(1.-focus/d)*1.5-.18,0.,1.)*dof;}
void main(){vec3 c=texture2D(a,v).rgb;
 if(dof>.01){float r0=coc(v);vec3 s=c;float w=1.;for(int i=1;i<30;i++){float r=sqrt(float(i)/30.)*dof,t=float(i)*2.39996;vec2 o=vec2(cos(t),sin(t))*r*px;float k=coc(v+o);k=dep(v+o)>dep(v)+.05?min(k,r0):k;float q=smoothstep(r-1.,r+1.,k);s+=min(texture2D(a,v+o).rgb,vec3(2.))*q;w+=q;}c=s/w;}
 c+=texture2D(b,v).rgb*bloom;
 float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=max(c,0.);c=mix(c,vec3(l*1.25+.02,l*.28,l*.22),red);
 vec3 hi=max(c-.8,0.);c=min(c,vec3(.8))+hi/(1.+hi*3.);
 vec2 q=(v-.5)*vec2(.85,1.);c*=1.-vig*smoothstep(.28,.72,length(q));
 c=mix(c,vec3(1.),flash);
 c=mix(12.92*c,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c,1.);}`,
  { a: { value: rt.texture }, b: { value: q1.texture }, z: { value: rt.depthTexture }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, dof: { value: 0 }, focus: { value: 3 }, vig: { value: 0 }, sat: { value: 1 }, flash: { value: 0 }, red: { value: 0 }, bloom: { value: .5 } });
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); quad.frustumCulled = false; const qs = new THREE.Scene(); qs.add(quad); const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const pass = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget | null) => { quad.material = m; R.setRenderTarget(to); R.render(qs, qc); };

const HERO_IDS = ["hero", "heroB", "guy", "doc", "judge"];
(window as any).FRAMES = FRAMES;
(window as any).renderFrame = (f: number) => {
  T = storyTime(f / FPS); used.forEach((o) => (o.visible = false)); used.length = 0; [SCH.g, TH.g, ST.g, VOID].forEach((g) => (g.visible = false)); cards.forEach((c) => { c.m.visible = false; }); nb = nB = nP = nG = 0; spot.intensity = 0;
  post = { dof: 0, focus: 0, vig: .22, sat: 1.1, flash: 0, red: 0, bloom: .5 };
  story(T); FACECAM.copy(cam.position); story(T); // second pass: cards face this frame's camera
  // focus on the leading character of the shot
  if (!post.focus) { const h = HERO_IDS.map((i) => cards.get(i)).filter((c) => c && c.m.visible) as Card[]; const F = new THREE.Vector3(); cam.getWorldDirection(F); let best = 3; if (h.length) best = Math.min(...h.map((c) => c.m.position.clone().sub(cam.position).dot(F))); else if (TH.g.visible) best = cam.position.z + 1.6; post.focus = best; }
  cam.updateProjectionMatrix();
  R.setRenderTarget(rt); R.clear(); R.render(scene, cam);
  pass(brt, q1); for (let i = 0; i < 2; i++) { const s = 1 + i * 1.5; blr.uniforms.a.value = q1.texture; blr.uniforms.d.value.set((4 * s) / W * W / 1080, 0); pass(blr, q2); blr.uniforms.a.value = q2.texture; blr.uniforms.d.value.set(0, (4 * s) / 1920); pass(blr, q1); }
  const u = fin.uniforms; u.dof.value = (post.dof * W) / 1080; u.focus.value = post.focus; u.vig.value = post.vig; u.sat.value = post.sat; u.flash.value = post.flash; u.red.value = post.red; u.bloom.value = post.bloom; pass(fin, null);
  return true;
};
(window as any).grab = (q = .95) => canvas.toDataURL("image/jpeg", q).split(",")[1];
(window as any).ready = true;
