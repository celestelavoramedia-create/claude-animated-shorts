// Sky, cartoon ocean (shoals, shore foam, ship wake, moon/sun glitter), camera-facing cards and the post chain.
import * as THREE from "three";
import { BlendFunction, Effect, EffectComposer, EffectPass, RenderPass, ToneMappingEffect, ToneMappingMode } from "postprocessing";
import { InkPass, NOINK } from "./ink";
import { LensBlur } from "./lensblur";
import { TONE, untone } from "./shade";
import { Pen } from "./toon";

type C3 = [number, number, number];
export type LightName = "day" | "golden" | "night" | "dawn";
type Preset = { el: number; lit: C3; shade: C3; lift: C3; card: C3; sky: string[]; fog: string; fogN: number; fogF: number; near: string; mid: string; far: string; shal: string; crest: string; foam: string; cloud: string; disc: string; glit: string; sat: number };
export const P: Record<LightName, Preset> = {
  day: { el: 50, lit: [1.62, 1.52, 1.32], shade: [0.36, 0.38, 0.52], lift: [0.03, 0.05, 0.1], card: [1.06, 1.04, 1.0], sky: ["#c4e2f4", "#8cc4f0", "#4d97e4", "#2b6fcd"], fog: "#b4d8f0", fogN: 60, fogF: 620, near: "#1fa3bf", mid: "#1786c4", far: "#3f9bd6", shal: "#62dccb", crest: "#8fe6ee", foam: "#ffffff", cloud: "#ffffff", disc: "#fff6d8", glit: "#e8fbff", sat: 1.02 },
  golden: { el: 13, lit: [1.75, 0.92, 0.42], shade: [0.26, 0.2, 0.4], lift: [0.05, 0.03, 0.11], card: [1.05, 0.82, 0.68], sky: ["#ffd27e", "#ff9f62", "#d9647a", "#5b4596"], fog: "#f7ab74", fogN: 60, fogF: 560, near: "#3c4f93", mid: "#6a5da0", far: "#e08f78", shal: "#5fa0a8", crest: "#ffb184", foam: "#ffe3c4", cloud: "#ffb98e", disc: "#fff0b4", glit: "#ffe08c", sat: 1.12 },
  night: { el: 42, lit: [0.4, 0.56, 1.02], shade: [0.13, 0.18, 0.44], lift: [0.018, 0.03, 0.1], card: [0.56, 0.66, 0.98], sky: ["#4a72c4", "#2c4d9e", "#182c70", "#0c153f"], fog: "#33559f", fogN: 50, fogF: 520, near: "#123a78", mid: "#17408a", far: "#2d549f", shal: "#2a6f9c", crest: "#4f86cf", foam: "#c6dcff", cloud: "#4666ac", disc: "#fdf6da", glit: "#dfe9ff", sat: 1.05 },
  dawn: { el: 24, lit: [1.7, 1.2, 0.82], shade: [0.34, 0.3, 0.52], lift: [0.05, 0.04, 0.1], card: [1.06, 0.95, 0.88], sky: ["#ffe2b0", "#ffc4a4", "#a9b8e8", "#5f8fdc"], fog: "#ffd9b8", fogN: 60, fogF: 560, near: "#3594b4", mid: "#5aa0c8", far: "#f0bfa6", shal: "#7fdccb", crest: "#ffe0c4", foam: "#fffaf0", cloud: "#ffe3cf", disc: "#fffbe0", glit: "#fff2c8", sat: 1.1 },
};
const lin = (h: string) => untone(h);

const MAXI = 44;
export class World {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(40, 9 / 16, 0.3, 3000);
  sun = new THREE.DirectionalLight("#fff", 1); sky: THREE.Mesh; sea: THREE.Mesh; u: Record<string, THREE.IUniform>; su: Record<string, THREE.IUniform>;
  sunDir = new THREE.Vector3(0, 1, 0); light: LightName = "day"; composer: EffectComposer; ink: InkPass; lens = new LensBlur({ maxCoC: 24, nearScale: 1.2 }); lensPass: EffectPass[]; grade: Grade;
  cards: THREE.Mesh[] = []; used = 0; cache = new Map<string, THREE.CanvasTexture>(); clouds: THREE.Mesh[] = [];
  constructor(public renderer: THREE.WebGLRenderer, w: number, h: number) {
    const s = this.scene; s.fog = new THREE.Fog("#fff", 50, 500);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.04; s.add(this.sun, this.sun.target);
    this.su = { c: { value: [0, 1, 2, 3].map(() => new THREE.Color()) }, sd: { value: this.sunDir }, disc: { value: new THREE.Color() }, stars: { value: 0 }, big: { value: 0.03 } };
    this.sky = new THREE.Mesh(new THREE.SphereGeometry(2000, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.su,
      vertexShader: "varying vec3 d; void main(){ d=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }",
      fragmentShader: `varying vec3 d; uniform vec3 c[4]; uniform vec3 sd; uniform vec3 disc; uniform float stars,big;
      float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
      void main(){ vec3 v=normalize(d); float e=degrees(asin(clamp(v.y,-1.,1.)));
        vec3 k=mix(c[0],c[1],smoothstep(0.,9.,e)); k=mix(k,c[2],smoothstep(7.,26.,e)); k=mix(k,c[3],smoothstep(22.,65.,e));
        float a=acos(clamp(dot(v,sd),-1.,1.)); k+=disc*(.45*exp(-a*9.)+.25*exp(-a*3.5))*big*12.; k=mix(k,disc*1.15,1.-smoothstep(big,big+.003,a));
        if(stars>0.){ vec2 q=vec2(atan(v.z,v.x)*40.,v.y*46.); vec2 i=floor(q),f=fract(q)-.5; float r=h(i); if(r>.86){ vec2 o=vec2(h(i+3.),h(i+7.))-.5; float b=smoothstep(.07+.05*h(i+9.),.02,length(f-o*.7)); k+=vec3(.8,.88,1.)*b*stars*smoothstep(3.,14.,e); } }
        gl_FragColor=vec4(k,1.); }` }));
    this.sky.layers.set(NOINK); this.sky.renderOrder = -10; this.sky.frustumCulled = false; s.add(this.sky);
    this.u = { t: { value: 0 }, cN: { value: new THREE.Color() }, cM: { value: new THREE.Color() }, cF: { value: new THREE.Color() }, cS: { value: new THREE.Color() }, cC: { value: new THREE.Color() }, cW: { value: new THREE.Color() }, cG: { value: new THREE.Color() },
      fogC: { value: new THREE.Color() }, fogR: { value: new THREE.Vector2() }, isl: { value: Array.from({ length: MAXI }, () => new THREE.Vector4()) }, nI: { value: 0 }, sd: { value: this.sunDir }, gl: { value: 0 },
      ship: { value: new THREE.Vector4(0, 0, 1, 0) }, wake: { value: new THREE.Vector3(0, 0, 1) }, shp: { value: 0 }, quayZ: { value: -9999 } };
    this.sea = new THREE.Mesh(new THREE.CircleGeometry(1900, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: this.u,
      vertexShader: "varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }",
      fragmentShader: `varying vec3 w; uniform float t,gl,shp,quayZ; uniform vec3 cN,cM,cF,cS,cC,cW,cG,fogC,sd,wake; uniform vec2 fogR; uniform vec4 isl[${MAXI}]; uniform int nI; uniform vec4 ship;
      float h(vec2 p){ p=fract(p*vec2(.1031,.1030)); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x); }
      float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
      float dash(vec2 p,float dens){ vec2 i=floor(p); float r=h(i); if(r>dens) return 0.; vec2 f=fract(p)-.5; f-=(vec2(h(i+11.),h(i+23.))-.5)*vec2(.3,.5);
        float life=.5+.5*sin(t*(.9+r*5.)+r*90.); f.y+=.55*f.x*f.x*(r*20.>9.?1.:-1.); float aa=fwidth(p.y)*.8+.004; float L=.16+.16*life; float th=.045*life*smoothstep(L,L*.3,abs(f.x));
        return (1.-smoothstep(th,th+aa,abs(f.y)))*step(abs(f.x),L)*clamp(1.4-fwidth(p.y)*2.2,0.,1.); }
      void main(){ vec2 p=w.xz; vec3 V=w-cameraPosition; float D=length(V);
        float big=n(p*.05+t*.05)+.5*n(p*.13-t*.09); vec3 c=mix(cN,cM,smoothstep(8.,70.,D)); c=mix(c,cF,smoothstep(70.,420.,D)); c=mix(c,c*.86,smoothstep(.78,.84,big)*.8*clamp(1.-D/500.,0.,1.));
        float foam=0.; float shal=0.; float wob=.5*n(p*.5+t*.35)+.25*sin(t*1.4);
        for(int i=0;i<${MAXI};i++){ if(i>=nI) break; vec4 I=isl[i]; vec2 q=p-I.xy; float r=length(q); if(r>I.z*1.7+14.) continue; float a=atan(q.y,q.x);
          float R=I.z*(1.+.12*sin(2.*a+I.w)+.08*sin(3.*a+2.*I.w)+.05*sin(5.*a+3.*I.w)); float k=r-R, m=min(1.,I.z/14.);
          shal=max(shal,1.-smoothstep(1.*m,8.*m,k+(wob*3.-1.)*m)); float e=(.28+.5*wob)*m; foam=max(foam,1.-smoothstep(e,e+.12+fwidth(k),k));
          float e2=(2.6+1.2*sin(t*1.1+I.w)+1.2*wob)*m; foam=max(foam,.75*(1.-smoothstep(.11*m,.11*m+.08+fwidth(k),abs(k-e2)))*step(.34,n(p*.35+I.w))); }
        c=mix(c,mix(c,cS,.62),smoothstep(.0,.25,shal)); c=mix(c,cS,smoothstep(.45,.62,shal)*.75);
        if(quayZ>-9000.){ float k=p.y-quayZ; foam=max(foam,1.-smoothstep(.2+.35*wob,.35+.35*wob,k)); }
        float gk=0.; if(gl>0.){ vec2 vh=normalize(V.xz), sh=normalize(sd.xz); gk=gl*pow(max(dot(vh,sh),0.),160.); gk+=gl*.35*pow(max(dot(vh,sh),0.),22.); gk*=.25+.75*smoothstep(12.,120.,D); }
        vec2 wp=p+vec2(t*.35,t*.12); float ds=mix(.13,.34,clamp(gk*1.6,0.,1.));
        float d1=dash(wp*.42,ds)*(1.-smoothstep(25.,70.,D)), d2=dash(wp*.15+5.,ds*1.1)*smoothstep(18.,50.,D)*(1.-smoothstep(140.,300.,D)), d3=dash(wp*vec2(.03,.05)+9.,ds*1.3)*smoothstep(110.,240.,D);
        float ds3=max(d1,max(d2,d3)); c=mix(c,cC,ds3*.75);
        if(gl>0.){ float g2=max(dash(wp*vec2(.5,1.1)+3.,.95)*(1.-smoothstep(40.,110.,D)),max(dash(wp*vec2(.14,.3)+3.,.95)*smoothstep(25.,70.,D),dash(wp*vec2(.04,.08)+1.,.95)*smoothstep(110.,240.,D))); c=mix(c,cG*1.1,clamp(gk*.32+g2*gk*2.6,0.,1.)); }
        if(shp>0.){ vec2 q=p-ship.xy; vec2 l=vec2(dot(q,ship.zw),dot(q,vec2(-ship.w,ship.z)))/shp; float bx=11.3-l.x, ay=abs(l.y);
          float hb=l.x>2.?2.6*max(0.,1.-pow((l.x-2.)/9.2,2.2)):2.6*(1.-.3*pow(max(0.,-6.-l.x)/5.,2.)); float k=max(ay-hb,abs(l.x)-11.3); foam=max(foam,1.-smoothstep(.12+.3*wob,.25+.3*wob+fwidth(k),k));
          if(wake.x>.01){ float Lw=wake.y; float nz=n(vec2(bx*.5-t*3.*wake.z,ay*1.6)), nz2=n(vec2(bx*1.3-t*5.*wake.z,l.y*2.3));
            float arm=.4+min(bx,2.8)*.62+max(bx-2.8,0.)*.2; float th=(.3+.022*bx)*(.45+nz)*wake.x; float A=(1.-smoothstep(th,th+.12+fwidth(ay),abs(ay-arm)))*step(0.,bx)*(1.-smoothstep(Lw*.55,Lw,bx+nz*8.));
            float cx=bx-21.; float W=(1.9+.055*cx)*wake.x; float ch=step(0.,cx)*(1.-smoothstep(W*.86,W,ay+nz2*.6))*step(cx/Lw*1.05-.12,nz2*.8+nz*.35)*step(cx,Lw);
            foam=max(foam,max(A,ch*.95)); c=mix(c,cS,.35*step(0.,bx)*(1.-smoothstep(arm*.9,arm,ay))*(1.-smoothstep(Lw*.3,Lw,bx))*wake.x); } }
        c=mix(c,cW,clamp(foam,0.,1.)); c=mix(c,fogC,smoothstep(fogR.x,fogR.y,D)*.9);
        gl_FragColor=vec4(c,1.); }` }));
    this.sea.layers.set(NOINK); s.add(this.sea);
    // clouds
    for (let i = 0; i < 9; i++) {
      const cv = document.createElement("canvas"); cv.width = 768; cv.height = 384; const g = cv.getContext("2d")!; let r = i * 13.7 + 2; const rnd = () => { r = (r * 16807.13 + 7.7) % 2147; return r / 2147; };
      const bl: number[][] = []; const nb = 6 + (i % 3); for (let k = 0; k < nb; k++) { const u = (k + 0.5) / nb; bl.push([110 + u * 550, 270 - Math.sin(u * 3.14) * 90 * (0.6 + rnd() * 0.7), 55 + Math.sin(u * 3.14) * 50 * (0.7 + rnd() * 0.5)]); }
      const all = (dx: number, dy: number, k: number, c: string) => { g.fillStyle = c; for (const [x, y, q] of bl) { g.beginPath(); g.arc(x + dx, y + dy, q * k, 0, 7); g.fill(); } g.beginPath(); g.roundRect(80 + dx, 250 + dy, 610, 62 * k, 30); g.fill(); };
      all(0, 0, 1, "#c9d3ea"); g.globalCompositeOperation = "source-atop"; all(-12, -20, 0.93, "#ffffff");
      const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 1), new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, fog: false })); m.layers.set(NOINK); m.renderOrder = -5; this.clouds.push(m); s.add(m);
    }
    this.composer = new EffectComposer(renderer, { multisampling: 4, frameBufferType: THREE.HalfFloatType });
    this.composer.addPass(new RenderPass(s, this.cam)); this.ink = new InkPass(s, this.cam); this.composer.addPass(this.ink);
    this.lensPass = [new EffectPass(this.cam, this.lens.pre), new EffectPass(this.cam, this.lens.main)]; for (const l of this.lensPass) this.composer.addPass(l);
    this.grade = new Grade(); this.composer.addPass(new EffectPass(this.cam, new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL }), this.grade)); this.composer.setSize(w, h);
  }
  isles(list: { x: number; z: number; R: number; s: number }[]) { this.u.nI.value = Math.min(MAXI, list.length); list.slice(0, MAXI).forEach((I, i) => (this.u.isl.value as THREE.Vector4[])[i].set(I.x, I.z, I.R, I.s)); }
  /** az = world azimuth of the sun/moon in degrees (0 = +x, 90 = +z); ctr = shadow centre; span = shadow half size */
  setLight(L: LightName, az: number, ctr: THREE.Vector3, span: number, el?: number) {
    const p = P[L], a = (az * Math.PI) / 180, e = ((el ?? p.el) * Math.PI) / 180; this.light = L;
    this.sunDir.set(Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e));
    this.sun.target.position.copy(ctr); this.sun.position.copy(ctr).addScaledVector(this.sunDir, 160);
    const c = this.sun.shadow.camera; c.left = c.bottom = -span; c.right = c.top = span; c.near = 10; c.far = 420; c.updateProjectionMatrix();
    TONE.uLitCol.value.set(...p.lit); TONE.uShadeCol.value.set(...p.shade); TONE.uShadeLift.value.set(...p.lift); TONE.uTerm.value = L === "golden" ? 0.08 : 0.16; TONE.uSat.value = p.sat;
    p.sky.forEach((h, i) => (this.su.c.value as THREE.Color[])[i].copy(lin(h))); (this.su.disc.value as THREE.Color).set(p.disc); this.su.stars.value = L === "night" ? 1 : 0; this.su.big.value = L === "night" ? 0.05 : L === "golden" ? 0.075 : 0.035;
    const f = this.scene.fog as THREE.Fog; f.color.copy(lin(p.fog)); f.near = p.fogN; f.far = p.fogF; const u = this.u;
    for (const [k, h] of [["cN", p.near], ["cM", p.mid], ["cF", p.far], ["cS", p.shal], ["cC", p.crest], ["cW", p.foam], ["cG", p.glit]] as const) (u[k].value as THREE.Color).copy(lin(h));
    (u.fogC.value as THREE.Color).copy(lin(p.sky[0])); (u.fogR.value as THREE.Vector2).set(p.fogN * 2, p.fogF * 1.5); u.gl.value = L === "night" ? 1 : L === "golden" ? 0.85 : L === "dawn" ? 0.5 : 0;
    for (const m of this.clouds) ((m.material as THREE.MeshBasicMaterial).color).copy(lin(p.cloud)).multiplyScalar(1.02);
    this.grade.night = L === "night" ? 1 : 0;
  }
  begin(t: number) {
    this.used = 0; this.u.t.value = t; this.cam.updateMatrixWorld(); const c = this.cam.position; this.sky.position.copy(c);
    this.clouds.forEach((m, i) => { const a = i * 0.72 + 0.2 + t * 0.0022, d = 1100, y = 120 + ((i * 97) % 260); m.position.set(c.x + Math.cos(a) * d, y + c.y * 0.6, c.z + Math.sin(a) * d); m.scale.setScalar(120 + ((i * 53) % 110)); m.lookAt(c.x, y + c.y * 0.6, c.z); });
  }
  tex(key: string, w: number, h: number, k: number, draw: (p: Pen) => void) {
    let t = this.cache.get(key); if (t) { this.cache.delete(key); this.cache.set(key, t); return t; }
    const cv = document.createElement("canvas"); cv.width = Math.round(w * k); cv.height = Math.round(h * k); const g = cv.getContext("2d")!; g.scale(k, k); draw(new Pen(g));
    t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.cache.set(key, t);
    if (this.cache.size > 90) { const [k0, t0] = this.cache.entries().next().value!; t0.dispose(); this.cache.delete(k0); }
    return t;
  }
  /** one billboard. x,y,z = bottom centre (or centre with mid); w,h metres; lit = multiply with the light's card tint */
  card(tx: THREE.Texture, x: number, y: number, z: number, w: number, h: number, o: { rot?: number; mid?: boolean; flat?: boolean; lit?: boolean; op?: number; depth?: boolean; yaw?: boolean; order?: number; foot?: number; tint?: number } = {}) {
    let m = this.cards[this.used]; if (!m) { m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.03 })); m.layers.set(NOINK); this.cards.push(m); this.scene.add(m); } this.used++;
    const mt = m.material as THREE.MeshBasicMaterial; if (mt.map !== tx) { const had = !!mt.map; mt.map = tx; if (!had) mt.needsUpdate = true; }
    const c = P[this.light].card, k = o.tint ?? 1; mt.color.setRGB(...(o.lit === false ? [k, k, k] : [c[0] * k, c[1] * k, c[2] * k]) as C3); mt.opacity = o.op ?? 1; mt.depthWrite = o.depth ?? true; mt.depthTest = true; m.visible = true; m.renderOrder = o.order ?? 1; m.scale.set(w, h, 1);
    if (o.flat) { m.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, o.rot ?? 0)); m.position.set(x, y, z); return m; }
    const cp = this.cam.position; m.rotation.set(0, Math.atan2(cp.x - x, cp.z - z), 0); const el = Math.atan2(cp.y - y, Math.hypot(cp.x - x, cp.z - z)); if (o.mid) { m.quaternion.copy(this.cam.quaternion); } else m.rotateX(-Math.max(-0.5, Math.min(0.6, el * 0.7)));
    if (o.rot) m.rotateZ(o.rot); const up = new THREE.Vector3(0, 1, 0).applyQuaternion(m.quaternion); m.position.set(x, y, z); if (!o.mid) m.position.addScaledVector(up, h * (0.5 - (o.foot ?? 0))); return m;
  }
  render(cInf: number, focus: THREE.Vector3 | null) {
    for (let i = this.used; i < this.cards.length; i++) this.cards[i].visible = false;
    const on = cInf > 0; for (const l of this.lensPass) l.enabled = on;
    if (on) { const f = new THREE.Vector3(); this.cam.getWorldDirection(f); this.lens.focus = Math.max(0.3, focus!.clone().sub(this.cam.position).dot(f)); this.lens.cInf = cInf; }
    this.composer.render();
  }
}
class Grade extends Effect {
  constructor() { super("G", `uniform float nt; void mainImage(const in vec4 c,const in vec2 uv,out vec4 o){ vec3 g=pow(max(c.rgb,0.),vec3(1./2.2)); float l=dot(g,vec3(.2126,.7152,.0722)); g=mix(vec3(l),g,1.05); g=mix(g,g*g*(3.-2.*g),.22); vec2 q=uv-.5; g*=1.-.2*smoothstep(.32,.85,length(q*vec2(.8,1.))); o=vec4(pow(clamp(g,0.,1.),vec3(2.2)),c.a); }`, { blendFunction: BlendFunction.NORMAL, uniforms: new Map([["nt", new THREE.Uniform(0)]]) }); }
  set night(v: number) { this.uniforms.get("nt")!.value = v; }
}
