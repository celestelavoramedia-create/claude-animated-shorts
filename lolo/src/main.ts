import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, BlendFunction, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, NOINK } from "../../templates/bridge/ink";
import { LensBlur } from "../../templates/bridge/lensblur";
import { GradeEffect, GRADE_DAY2, GradeParams } from "../../templates/bridge/grade";
import { Pen, INK } from "../../templates/bridge/toon";
import type { House } from "./house";
import { PRESETS, U, applyPreset, card } from "../../tindahan/src/light";
import { person, CW, CH, SOLE, SU, Who, Pose } from "./people";
import { SHOTS, Shot } from "./shots";
import { art, Art } from "./art";
import { SCENES, LN, T_END } from "./film";
import story from "./story.json";
import lilita from "@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2";
import b6 from "@fontsource/baloo-2/files/baloo-2-latin-600-normal.woff2";
import b8 from "@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2";

const NIGHT: GradeParams = { ky: [0, 0.1, 0.27, 0.55, 0.81, 0.94, 1], sat: [1.0, 1.06, 1.0], tintS: [0.012, 0.002], tintM: [0, 0], tintH: [0, 0], vig: [0.3, 0.3] };
const BULB: GradeParams = { ...NIGHT, ky: [0, 0.1, 0.275, 0.57, 0.82, 0.94, 1], tintS: [0.0, 0], vig: [0.26, 0.34] };
const canvasFor = (draw: (p: Pen) => void, K = 1.8) => { const c = document.createElement("canvas"); c.width = CW * K; c.height = CH * K; const g = c.getContext("2d")!; g.scale(K, K); draw(new Pen(g)); return c; };
let W: House, R: THREE.WebGLRenderer, comp: EffectComposer, cam: THREE.PerspectiveCamera, lens: LensBlur, grade: GradeEffect;
const blob = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!, q = g.createRadialGradient(64, 64, 8, 64, 64, 62); q.addColorStop(0, "rgba(28,16,34,.62)"); q.addColorStop(1, "rgba(28,16,34,0)"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); });

const init = async () => {
  for (const [n, u, w] of [["Lilita One", lilita, "400"], ["Baloo 2", b6, "600"], ["Baloo 2", b8, "800"]] as const) { const f = new FontFace(n, `url(${u})`, { weight: w }); await f.load(); document.fonts.add(f); }
  R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }); R.setPixelRatio(1); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; document.body.append(R.domElement);
  const { House: Set } = await import("./house"); // after the fonts: the set paints its textures when it is built
  W = new Set(); cam = new THREE.PerspectiveCamera(36, 9 / 16, 0.08, 1500); cam.layers.enable(NOINK); W.key.layers.enable(NOINK);
  comp = new EffectComposer(R, { multisampling: 4, frameBufferType: THREE.HalfFloatType }); comp.addPass(new RenderPass(W.scene, cam)); comp.addPass(new InkPass(W.scene, cam, { widthNear: 4.6, widthFar: 2.2, distNear: 3, distFar: 50 }));
  lens = new LensBlur({ maxCoC: 24, nearScale: 1.2 }); comp.addPass(new EffectPass(cam, lens.pre)); comp.addPass(new EffectPass(cam, lens.main)); grade = new GradeEffect(GRADE_DAY2, 1);
  comp.addPass(new EffectPass(cam, new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.7, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.65 }), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade));
};
export type Put = { /** glow: drawn at full brightness (lit screens) */ glow?: boolean; who: Who | "art"; art?: Art; flat?: boolean; fixed?: boolean; roll?: number; sq?: number; at: [number, number, number]; pose?: Pose; flip?: boolean; s?: number; blob?: number };
// one reusable canvas / mesh per cast slot; redrawn only when its drawing changes
type Slot = { c: HTMLCanvasElement; t: THREE.CanvasTexture; m: THREE.Mesh; b: THREE.Mesh; lit: THREE.Material; glow: THREE.Material; key: string };
const slots: Slot[] = []; let blobT: THREE.Texture; const KS = 1.3;
const slot = (i: number): Slot => {
  if (slots[i]) return slots[i];
  const c = document.createElement("canvas"); c.width = CW * KS; c.height = CH * KS; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; blobT ??= blob();
  const g = new THREE.PlaneGeometry(CW * SU, CH * SU); g.translate(0, (SOLE - CH / 2) * SU, 0); const lit = card(t), glow = new THREE.MeshBasicMaterial({ map: t, alphaTest: 0.5, side: THREE.DoubleSide }), m = new THREE.Mesh(g, lit); m.castShadow = m.receiveShadow = true; m.rotation.order = "YXZ";
  m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5, side: THREE.DoubleSide }); m.layers.set(NOINK);
  const b = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.5), new THREE.MeshBasicMaterial({ map: blobT, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); b.rotation.x = -Math.PI / 2; b.layers.set(NOINK); W.scene.add(m, b);
  return (slots[i] = { c, t, m, b, lit, glow, key: "" });
};
const place = (q: Put, i: number) => {
  const s = slot(i), key = JSON.stringify([q.who, q.pose, q.art]), { m, b } = s;
  if (key !== s.key) { const g = s.c.getContext("2d")!; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, s.c.width, s.c.height); g.setTransform(KS, 0, 0, KS, 0, 0); const p = new Pen(g); if (q.who === "art") art(p, q.art!); else person(p, q.who, q.pose); s.t.needsUpdate = true; s.key = key; }
  const k = q.s ?? 1; m.visible = true; m.material = q.glow ? s.glow : s.lit; m.scale.set(k * (q.flip ? -1 : 1), k * (q.sq ?? 1), k);
  m.position.set(...q.at); m.rotation.set(0, q.fixed ? 0 : Math.atan2(cam.position.x - q.at[0], cam.position.z - q.at[2]), ((q.roll ?? 0) * Math.PI) / 180);
  if (q.flat) { m.rotation.set(-Math.PI / 2, 0, 0); m.position.z += (SOLE - 630) * SU * k; }
  m.castShadow = !q.glow;
  const w = (q.blob ?? 1) * 0.95 * k; b.visible = q.who !== "art" && (q.blob ?? 1) > 0; b.scale.set(w, w, 1); b.position.set(q.at[0], q.at[1] + 0.006, q.at[2] + 0.02);
};
const draw = (s: Shot, w: number, h: number, n = 0) => {
  for (const c of slots) if (c) c.m.visible = c.b.visible = false;
  if (R.domElement.width !== w || R.domElement.height !== h) { R.setSize(w, h, false); comp.setSize(w, h, false); } U.uPx.value = h / 1920;
  cam.aspect = w / h; cam.fov = s.fov; cam.position.set(...s.pos); cam.up.set(Math.sin(((s.roll ?? 0) * Math.PI) / 180), Math.cos(((s.roll ?? 0) * Math.PI) / 180), 0); cam.lookAt(...s.look); if (s.shake) { cam.rotateX(Math.sin(n * 0.9) * 0.004 * s.shake); cam.rotateY(Math.sin(n * 0.7 + 1) * 0.004 * s.shake); } cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const P = PRESETS[s.light]; applyPreset(P, W.sky, W.scene); const d = new THREE.Vector3(...(s.dir ?? P.dir)).normalize(); W.key.target.position.set(s.room === "bedroom" ? 20 : 0, 1, 0.5); W.key.position.copy(d).multiplyScalar(34).add(W.key.target.position); W.key.target.updateMatrixWorld();
  U.uB0.value.set(...(s.b0?.at ?? [0, 0, 0])); U.uB0c.value.set(...(s.b0?.c ?? [0, 0, 0])); U.uB1.value.set(...(s.b1?.at ?? [0, 0, 0])); U.uB1c.value.set(...(s.b1?.c ?? [0, 0, 0])); U.uBr.value.set(s.b0?.r ?? 1, s.b1?.r ?? 1); U.cB.value = s.cB ?? 1;
  const bed = s.room === "bedroom"; (W.bulb.material as THREE.MeshBasicMaterial).color.setRGB(...((s.bulbOn ? [6, 4, 1.9] : [0.5, 0.48, 0.42]) as [number, number, number]));
  W.dining.visible = !bed; W.bedroom.visible = bed; W.door.rotation.y = s.door ?? 0; W.setRain(s.t ?? 0, bed ? 20 : 0); W.seats.visible = W.seat.visible = s.chairs ?? true; W.seat.position.set(0.1 * (s.seat ?? 0), 0, -0.24 * (s.seat ?? 0)); W.seat.rotation.y = 0; for (const o of W.smiles) { o.visible = !!s.smile; (o.material as THREE.Material).opacity = s.smile ?? 0; }
  s.cast.forEach(place);
  grade.set(P.grade === "day" ? GRADE_DAY2 : P.grade === "night" ? NIGHT : BULB);
  const f = new THREE.Vector3(...(s.focus ?? s.look)).sub(cam.position).dot(cam.getWorldDirection(new THREE.Vector3())); lens.focus = f; lens.cInf = s.blur ?? 0;
  comp.render(0);
};
const shot = async (name: string, w: number, h: number) => { draw(SHOTS[name], w, h); return R.domElement.toDataURL("image/png"); };
// ---------------- captions and frames ----------------
const FPS = story.fps, cl = (x: number) => Math.max(0, Math.min(1, x)), sm = (x: number) => { x = cl(x); return x * x * (3 - 2 * x); }; let out: HTMLCanvasElement;
const words = (g: CanvasRenderingContext2D, s: string, y: number, size: number, fill: string, a: number, max = 940) => {
  if (a <= 0) return; g.save(); g.globalAlpha = a; g.textAlign = "center"; g.textBaseline = "middle"; g.font = `${size}px 'Lilita One'`; const w = g.measureText(s).width; if (w > max) g.font = `${(size * max) / w}px 'Lilita One'`;
  g.lineJoin = "round"; g.shadowColor = "rgba(0,0,0,.45)"; g.shadowBlur = 18; g.shadowOffsetY = 6; g.lineWidth = size * 0.23; g.strokeStyle = "#1b1020"; g.strokeText(s, 540, y); g.shadowColor = "transparent"; g.fillStyle = fill; g.fillText(s, 540, y); g.restore();
};
const caption = (g: CanvasRenderingContext2D, t: number) => {
  const i = LN.findIndex((q, k) => q.caps.length && t >= q.s - 0.05 && t < Math.min(q.e + 0.4, (LN[k + 1]?.s ?? 999) - 0.05)); if (i < 0) return; const q = LN[i], l = story.lines[i] as { c: string[]; y?: number }; let k = 0; while (k < q.caps.length - 1 && t >= q.caps[k + 1]) k++;
  words(g, l.c[k], (l as { cy?: number[] }).cy?.[k] ?? 1420, 86, l.y ? "#ffd23f" : "#ffffff", cl((t - q.caps[k]) / 0.3 + 0.1) * cl((q.e + 0.4 - t) / 0.25));
};
const frame = (n: number, k = 1, q = 0.93) => {
  const t = n / FPS, w = Math.round(1080 * k), h = Math.round(1920 * k); if (!out) out = document.createElement("canvas"); if (out.width !== w) { out.width = w; out.height = h; } const g = out.getContext("2d")!;
  let i = 0; while (i < SCENES.length - 1 && t >= SCENES[i + 1].t0) i++; let from = i, to = i, mix = 1;
  for (const c of [i, i + 1]) { const s = SCENES[c]; if (!c || !s) continue; const half = s.fade ?? 0.35, x = (t - s.t0 + half) / (2 * half); if (x > 0 && x < 1) { from = c - 1; to = c; mix = sm(x); } }
  const paint = (c: number, a: number) => { draw({ t, ...SCENES[c].f(t) }, w, h, n); g.globalAlpha = a; g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(R.domElement, 0, 0); g.globalAlpha = 1; };
  paint(from, 1); if (to !== from) paint(to, mix); g.setTransform(k, 0, 0, k, 0, 0);
  const a = cl((3.1 - t) / 0.5); words(g, story.title[0], 300, 104, "#ffffff", a, 960); words(g, story.title[1], 425, 118, "#ffd23f", a * (t < 0.01 ? 1 : 1), 960);
  caption(g, t); const o = cl((t - (T_END - 1.5)) / 1.4); if (o > 0) { g.fillStyle = `rgba(12,6,16,${o})`; g.fillRect(0, 0, 1080, 1920); } return out.toDataURL("image/jpeg", q);
};
/** flat sheets on paper (no 3D) for character approval */
const sheet = (who: Who, title: string, sub: string, bg: string, poses: Pose[], names: string[], body: Pose[]) => {
  const c = document.createElement("canvas"); c.width = 1920; c.height = 1350; const g = c.getContext("2d")!; g.fillStyle = bg; g.fillRect(0, 0, 1920, 1350);
  g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(520, 1180, 470, 62, 0, 0, 7); g.fill();
  g.fillStyle = INK; g.font = "112px 'Lilita One'"; g.fillText(title, 70, 142); g.font = "600 42px 'Baloo 2'"; g.fillText(sub, 74, 202);
  body.forEach((b, i) => { const s = 1.0; g.drawImage(canvasFor((p) => person(p, who, b), 2), i * 440 - 200, 30, CW * s, CH * s); });
  poses.forEach((q, i) => { const x = 1030 + (i % 2) * 440, y = 250 + Math.floor(i / 2) * 530; g.save(); g.beginPath(); g.roundRect(x, y, 400, 440, 36); g.fillStyle = "rgba(255,255,255,.55)"; g.fill(); g.clip(); const im = canvasFor((p) => person(p, who, q), 2), hy = { lola: 640, rider: 510, bea: 590, lolo: 520 }[who], S = 1.12; g.drawImage(im, x + 200 - 500 * S, y + 225 - hy * S, CW * S, CH * S); g.restore(); g.fillStyle = INK; g.textAlign = "center"; g.font = "600 38px 'Baloo 2'"; g.fillText(names[i], x + 200, y + 484); g.textAlign = "left"; });
  return c.toDataURL("image/png");
};
Object.assign(window, { init, shot, sheet, names: Object.keys(SHOTS), frame, at: (t: number) => Math.round(t * FPS), info: { total: Math.round(T_END * FPS), fps: FPS, end: T_END, cuts: SCENES.map((c) => [c.id, c.t0]) } });
