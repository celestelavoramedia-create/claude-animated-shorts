// Shared engine: renderer, cards (billboards), lights, camera keys, post. A film calls run({ dur, story, sets, heroes }).
import * as THREE from "three";

export type V3 = [number, number, number];
export type Key = [number, V3, V3, number, number?]; // time, pos, look, fov, roll(deg)
export const cl = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
export const ss = (a: number, b: number, t: number) => { const x = cl((t - a) / (b - a)); return x * x * x * (x * (6 * x - 15) + 10); };
export const lin = (a: number, b: number, t: number) => cl((t - a) / (b - a));
export const mixN = (a: number, b: number, k: number) => a + (b - a) * k;
export const pop = (t0: number, t: number, d = .32) => { const x = (t - t0) / d; return x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2); };
export const hash = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

const Q = new URLSearchParams(location.search), W = +(Q.get("w") || 1080), H = Math.round((W * 16) / 9);
const canvas = document.createElement("canvas"); document.body.style.margin = "0"; document.body.appendChild(canvas);
const R = new THREE.WebGLRenderer({ canvas, antialias: false, preserveDrawingBuffer: true }); R.setPixelRatio(1); R.setSize(W, H); R.autoClear = false;
R.outputColorSpace = THREE.LinearSRGBColorSpace; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
export const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 9 / 16, .1, 300);
export const amb = new THREE.HemisphereLight(0xffffff, 0x8878a8, 1), sun = new THREE.DirectionalLight(0xffffff, 1), spot = new THREE.SpotLight(0xffe9b0, 0, 40, .22, .25, 0);
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0008; sun.shadow.normalBias = .03; const sc = sun.shadow.camera; sc.left = -9; sc.right = 9; sc.top = 9; sc.bottom = -9; sc.far = 40;
scene.add(amb, sun, sun.target, spot, spot.target);
lineMats[0].linewidth = (4.6 * W) / 1080; lineMats[1].linewidth = (3 * W) / 1080; lineMats.forEach((m) => m.resolution.set(W, H));


import { Pen, INK } from "../spotlight/src/toon";
import { drawChar, Look, Pose } from "../spotlight/src/cast";
import { beam, aim, pool, blob, glow, lineMats } from "../spotlight/src/world";
export const FPS = 30;
// ------------ immediate-mode cards, beams, pools
export const UN = 2.5 / 1000; // world metres per design unit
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
export const show = (o: THREE.Object3D) => { o.visible = true; used.push(o); return o; };
const blobs: THREE.Mesh[] = [], beams: THREE.Mesh[] = [], pools: THREE.Mesh[] = [], glows: THREE.Sprite[] = []; let nb = 0, nB = 0, nP = 0, nG = 0;
let T = 0, FACECAM = new THREE.Vector3();
export const face = (m: THREE.Object3D) => { m.rotation.set(0, Math.atan2(FACECAM.x - m.position.x, FACECAM.z - m.position.z), 0); };
/** place a character with soles at p; tint = light on the card */
export const ch = (id: string, o: Look, q: Pose, p: V3, tint = "#ffffff", s = 1, size = 1, shadow = true, tex = id) => {
  const n = [...id].reduce((a, c) => a + c.charCodeAt(0), 0), per = 1.7 + (n % 7) * .23, bl = (T + n * .37) % per; // blinks, 4 frames
  if (q.lid === undefined && !q.back && tex === id) q = { ...q, lid: bl < .034 || (bl > .1 && bl < .134) ? .5 : bl <= .1 ? 1 : 0 };
  const k = cardOf(id, 600, 1000, s); redraw(k, JSON.stringify([o.seed, o.top, o.print, q]), (g) => drawChar(g, o, q));
  const br = 1 + .008 * Math.sin(T * 3.1 + n); k.m.position.set(p[0], p[1] + (975 - 500) * UN * size * br, p[2]); k.m.scale.set(size, size * br, 1); face(k.m);
  (k.m.material as THREE.MeshBasicMaterial).color.set(tint); show(k.m);
  if (shadow) { const b = blobs[nb] || (blobs[nb] = blob(), scene.add(blobs[nb]), blobs[nb]); nb++; b.position.set(p[0], p[1] + .012, p[2] + .03); b.scale.setScalar(size); show(b); }
  return k.m;
};
export const card = (id: string, w: number, h: number, key: string, fn: (g: CanvasRenderingContext2D) => void, p: V3, size = 1, s = 1, rot = 0) => { const k = cardOf(id, w, h, s); redraw(k, key, fn); k.m.position.set(...p); k.m.scale.set(size, size, 1); k.m.renderOrder = 8; face(k.m); k.m.rotateZ(rot); show(k.m); return k.m; };
export const lightBeam = (a: V3, b: V3, r0: number, r1: number, k: number, col = "#fff0b8") => { const key = `${r0}|${r1}`; const m = beams[nB] || (beams[nB] = beam(1, 1), scene.add(beams[nB]), beams[nB]); nB++; if (m.userData.k !== key) { m.geometry.dispose(); const g = new THREE.CylinderGeometry(r0, r1, 1, 40, 1, true); g.translate(0, -.5, 0); m.geometry = g; m.userData.k = key; } const u = (m.material as THREE.ShaderMaterial).uniforms; u.c.value.set(col); u.k.value = k; aim(m, new THREE.Vector3(...a), new THREE.Vector3(...b)); show(m); };
export const lightPool = (p: V3, r: number, k: number, col = "#ffe9a8") => { const m = pools[nP] || (pools[nP] = pool(1), scene.add(pools[nP]), pools[nP]); nP++; m.position.set(p[0], p[1] + .015, p[2]); m.scale.setScalar(r); const M = m.material as THREE.MeshBasicMaterial; M.opacity = k; M.color.set(col); show(m); };
export const lightGlow = (p: V3, r: number, k: number, col: string) => { const m = glows[nG] || (glows[nG] = glow(1, "#fff"), scene.add(glows[nG]), glows[nG]); nG++; m.position.set(...p); m.scale.setScalar(2 * r); m.material.opacity = k; m.material.color.set(col); show(m); };

export const setCam = (t: number, k: Key[]) => {
  let i = 0; while (i < k.length - 1 && t >= k[i + 1][0]) i++;
  const a = k[i], b = k[Math.min(i + 1, k.length - 1)], u = i === k.length - 1 ? 0 : ss(a[0], b[0], t), L = (x: V3, y: V3) => x.map((v, j) => mixN(v, y[j], u)) as V3;
  cam.position.set(...L(a[1], b[1])); cam.fov = mixN(a[3], b[3], u); cam.up.set(0, 1, 0); cam.lookAt(new THREE.Vector3(...L(a[2], b[2]))); cam.rotateZ((mixN(a[4] || 0, b[4] || 0, u) * Math.PI) / 180);
};
export const creep = (t: number, a: number, k = .02) => { cam.fov *= 1 - k * (t - a); };
/** impact shake: flips every frame, gone after 7 frames */
export const kick = (t: number, t0: number, a = .02) => { const f = Math.round((t - t0) * FPS); if (f >= 0 && f < 7) { const k = a * (1 - f / 7) * (f % 2 ? -1 : 1); cam.position.y += k; cam.rotateZ(k * .6); } };
export const post = { dof: 0, focus: 3, vig: .22, sat: 1.1, flash: 0, red: 0, bloom: .5 };
export const light = (sky: string, gnd: string, a: number, s = 0, sp: V3 = [4, 9, 6], tg: V3 = [0, 0, 0], col = "#fff1d6") => { amb.color.set(sky); amb.groundColor.set(gnd); amb.intensity = a; sun.intensity = s; sun.color.set(col); sun.position.set(tg[0] + sp[0], tg[1] + sp[1], tg[2] + sp[2]); sun.target.position.set(...tg); sun.castShadow = s > 0; };
export const bg = (c: string) => { scene.background = new THREE.Color(c); };
export const spotOn = (p: V3, t: V3, k: number, ang = .16) => { spot.position.set(...p); spot.target.position.set(...t); spot.intensity = k; spot.angle = ang; };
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

export const run = (o: { dur: number; story: (t: number) => void; sets: THREE.Object3D[]; heroes: string[] }) => {
  const D = { ...post, dof: 0, focus: 0 };
  (window as any).FRAMES = Math.round(o.dur * FPS);
  (window as any).renderFrame = (f: number) => {
    T = f / FPS; used.forEach((x) => (x.visible = false)); used.length = 0; cards.forEach((c) => { c.m.visible = false; });
    for (let k = 0; k < 2; k++) { // twice: cards face this frame's camera on the second pass
      o.sets.forEach((g) => (g.visible = false)); nb = nB = nP = nG = 0; spot.intensity = 0; Object.assign(post, D); o.story(T); FACECAM.copy(cam.position);
    }
    if (!post.focus) { const F = new THREE.Vector3(); cam.getWorldDirection(F); const h = o.heroes.map((i) => cards.get(i)).filter((c) => c && c.m.visible) as Card[]; post.focus = h.length ? Math.min(...h.map((c) => c.m.position.clone().sub(cam.position).dot(F))) : 3; }
    cam.updateProjectionMatrix(); R.setRenderTarget(rt); R.clear(); R.render(scene, cam);
    pass(brt, q1); for (let i = 0; i < 2; i++) { const s = 1 + i * 1.5; blr.uniforms.a.value = q1.texture; blr.uniforms.d.value.set((4 * s) / 1080, 0); pass(blr, q2); blr.uniforms.a.value = q2.texture; blr.uniforms.d.value.set(0, (4 * s) / 1920); pass(blr, q1); }
    const u = fin.uniforms; u.dof.value = (post.dof * W) / 1080; for (const k of ["focus", "vig", "sat", "flash", "red", "bloom"] as const) u[k].value = post[k]; pass(fin, null); return true;
  };
  (window as any).grab = (q = .95) => canvas.toDataURL("image/jpeg", q).split(",")[1]; (window as any).ready = true;
};
