import * as THREE from "three";
import { EffectComposer, RenderPass, EffectPass, BloomEffect, BlendFunction, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, NOINK } from "../../templates/bridge/ink";
import { LensBlur } from "../../templates/bridge/lensblur";
import { GradeEffect, GRADE_DAY2, GradeParams } from "../../templates/bridge/grade";
import { Pen, INK } from "../../templates/bridge/toon";
import type { World } from "./world";
import { PRESETS, U, applyPreset, card } from "./light";
import { person, dog, CW, CH, SOLE, SU, Who, Pose, P2 } from "./people";
import { SHOTS } from "./shots";
import lilita from "@fontsource/lilita-one/files/lilita-one-latin-400-normal.woff2";
import b6 from "@fontsource/baloo-2/files/baloo-2-latin-600-normal.woff2";
import b8 from "@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2";

const NIGHT: GradeParams = { ky: [0, 0.1, 0.27, 0.55, 0.81, 0.94, 1], sat: [1.0, 1.06, 1.0], tintS: [0.012, 0.002], tintM: [0, 0], tintH: [0, 0], vig: [0.3, 0.3] };
const BULB: GradeParams = { ...NIGHT, ky: [0, 0.1, 0.275, 0.57, 0.82, 0.94, 1], tintS: [0.0, 0], vig: [0.26, 0.34] };
const canvasFor = (draw: (p: Pen) => void, K = 1.8) => { const c = document.createElement("canvas"); c.width = CW * K; c.height = CH * K; const g = c.getContext("2d")!; g.scale(K, K); draw(new Pen(g)); return c; };
let W: World, R: THREE.WebGLRenderer, comp: EffectComposer, cam: THREE.PerspectiveCamera, lens: LensBlur, grade: GradeEffect, cards: THREE.Object3D[] = [];
const blob = (() => { const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d")!, q = g.createRadialGradient(64, 64, 8, 64, 64, 62); q.addColorStop(0, "rgba(28,16,34,.62)"); q.addColorStop(1, "rgba(28,16,34,0)"); g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c); });

const init = async () => {
  for (const [n, u, w] of [["Lilita One", lilita, "400"], ["Baloo 2", b6, "600"], ["Baloo 2", b8, "800"]] as const) { const f = new FontFace(n, `url(${u})`, { weight: w }); await f.load(); document.fonts.add(f); }
  R = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }); R.setPixelRatio(1); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; document.body.append(R.domElement);
  const { World: Set } = await import("./world"); // after the fonts: the set paints its signs when the module loads
  W = new Set(); cam = new THREE.PerspectiveCamera(36, 9 / 16, 0.08, 1500); cam.layers.enable(NOINK); W.key.layers.enable(NOINK);
  comp = new EffectComposer(R, { multisampling: 4, frameBufferType: THREE.HalfFloatType }); comp.addPass(new RenderPass(W.scene, cam)); comp.addPass(new InkPass(W.scene, cam, { widthNear: 4.6, widthFar: 2.2, distNear: 3, distFar: 50 }));
  lens = new LensBlur({ maxCoC: 24, nearScale: 1.2 }); comp.addPass(new EffectPass(cam, lens.pre)); comp.addPass(new EffectPass(cam, lens.main)); grade = new GradeEffect(GRADE_DAY2, 1);
  comp.addPass(new EffectPass(cam, new BloomEffect({ blendFunction: BlendFunction.ADD, intensity: 0.7, luminanceThreshold: 1.0, luminanceSmoothing: 0.2, mipmapBlur: true, levels: 6, radius: 0.65 }), new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), grade));
};
export type Put = { who: Who | "dog"; at: [number, number, number]; pose?: Pose; flip?: boolean; s?: number; dog?: { wag?: number; look?: P2; happy?: boolean }; blob?: number };
const place = (q: Put) => {
  const t = new THREE.CanvasTexture(canvasFor((p) => (q.who === "dog" ? dog(p, q.dog) : person(p, q.who, q.pose)))); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  const k = SU * (q.s ?? 1) * (q.who === "dog" ? 0.72 : 1), g = new THREE.PlaneGeometry(CW * k, CH * k); g.translate(0, (SOLE - CH / 2) * k, 0);
  const m = new THREE.Mesh(g, card(t)); m.position.set(...q.at); m.rotation.y = Math.atan2(cam.position.x - q.at[0], cam.position.z - q.at[2]); if (q.flip) m.scale.x = -1;
  m.receiveShadow = true; m.castShadow = true; m.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5, side: THREE.DoubleSide }); m.layers.set(NOINK); W.scene.add(m); cards.push(m);
  const w = (q.blob ?? 1) * 0.95 * (q.s ?? 1), b = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.5), new THREE.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })); b.rotation.x = -Math.PI / 2; b.position.set(q.at[0], q.at[1] + 0.006, q.at[2] + 0.02); b.layers.set(NOINK); W.scene.add(b); cards.push(b);
};
const shot = async (name: string, w: number, h: number) => {
  const s = SHOTS[name]; for (const c of cards) W.scene.remove(c); cards = [];
  R.setSize(w, h, false); comp.setSize(w, h, false); U.uPx.value = h / 1920;
  cam.aspect = w / h; cam.fov = s.fov; cam.position.set(...s.pos); cam.up.set(Math.sin(((s.roll ?? 0) * Math.PI) / 180), Math.cos(((s.roll ?? 0) * Math.PI) / 180), 0); cam.lookAt(...s.look); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
  const P = PRESETS[s.light]; applyPreset(P, W.sky, W.scene); const d = new THREE.Vector3(...(s.dir ?? P.dir)).normalize(); W.key.target.position.set(0, 1, 1); W.key.position.copy(d).multiplyScalar(34).add(W.key.target.position); W.key.target.updateMatrixWorld();
  U.uB0.value.set(...(s.b0?.at ?? [0, 0, 0])); U.uB0c.value.set(...(s.b0?.c ?? [0, 0, 0])); U.uB1.value.set(...(s.b1?.at ?? [0, 0, 0])); U.uB1c.value.set(...(s.b1?.c ?? [0, 0, 0])); U.uBr.value.set(s.b0?.r ?? 1, s.b1?.r ?? 1); U.cB.value = s.cB ?? 1;
  (W.bulb.material as THREE.MeshBasicMaterial).color.setRGB(...((s.bulbOn ? [6, 4, 1.9] : [0.5, 0.48, 0.42]) as [number, number, number]));
  W.bulb.visible = s.bulbOn || (s.front ?? true); W.front.visible = s.front ?? true; W.apron.visible = !W.front.visible; W.across.visible = s.light !== "day"; W.counter.visible = s.counter ?? false; W.crates.visible = s.crates ?? false; W.mess.visible = s.mess ?? false; W.candle.visible = s.candle ?? false; W.door.rotation.y = s.door ?? 0;
  W.store.traverse((o) => { if (o.userData.top) { o.castShadow = s.roofShadow ?? true; } });
  for (const q of s.cast) place(q);
  grade.set(P.grade === "day" ? GRADE_DAY2 : P.grade === "night" ? NIGHT : BULB);
  const f = new THREE.Vector3(...(s.focus ?? s.look)).sub(cam.position).dot(cam.getWorldDirection(new THREE.Vector3())); lens.focus = f; lens.cInf = s.blur ?? 0;
  comp.render(0); return R.domElement.toDataURL("image/png");
};
/** flat sheets on paper (no 3D) for character approval */
const sheet = (who: Who, title: string, sub: string, bg: string, poses: Pose[], names: string[], body: Pose[]) => {
  const c = document.createElement("canvas"); c.width = 1920; c.height = 1350; const g = c.getContext("2d")!; g.fillStyle = bg; g.fillRect(0, 0, 1920, 1350);
  g.fillStyle = "rgba(255,255,255,.35)"; g.beginPath(); g.ellipse(520, 1180, 470, 62, 0, 0, 7); g.fill();
  g.fillStyle = INK; g.font = "112px 'Lilita One'"; g.fillText(title, 70, 142); g.font = "600 42px 'Baloo 2'"; g.fillText(sub, 74, 202);
  body.forEach((b, i) => { const s = 1.0; g.drawImage(canvasFor((p) => person(p, who, b), 2), i * 440 - 200, 30, CW * s, CH * s); });
  poses.forEach((q, i) => { const x = 1030 + (i % 2) * 440, y = 250 + Math.floor(i / 2) * 530; g.save(); g.beginPath(); g.roundRect(x, y, 400, 440, 36); g.fillStyle = "rgba(255,255,255,.55)"; g.fill(); g.clip(); const im = canvasFor((p) => person(p, who, q), 2), hy = { mama: 614, kuya: 500, mika: 590 }[who], S = 1.12; g.drawImage(im, x + 200 - 500 * S, y + 225 - hy * S, CW * S, CH * S); g.restore(); g.fillStyle = INK; g.textAlign = "center"; g.font = "600 38px 'Baloo 2'"; g.fillText(names[i], x + 200, y + 484); g.textAlign = "left"; });
  return c.toDataURL("image/png");
};
Object.assign(window, { init, shot, sheet, names: Object.keys(SHOTS) });
