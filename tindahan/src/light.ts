// Lighting for the sari-sari store: one shadowed key (sun / moon / ceiling bulb) plus two unshadowed warm bulbs.
// World materials are two-tone; character cards get the same light with a fake cylinder normal.
import * as THREE from "three";
import { LFB, untone } from "../../templates/bridge/shade";
type C3 = [number, number, number];
const v3 = () => ({ value: new THREE.Vector3() });
export const U = { uLit: v3(), uShade: v3(), uLift: v3(), uB0: v3(), uB0c: v3(), uB1: v3(), uB1c: v3(), uBr: { value: new THREE.Vector2(3, 3) },
  cAmb: v3(), cKey: v3(), cRim: v3(), cB: { value: 1 }, uPx: { value: 1 } };
export type Preset = { dir: C3; lit: C3; shade: C3; lift: C3; cAmb: C3; cKey: C3; cRim: C3; sky: [string, string, string, string]; fog: string; fogR: [number, number]; grade: "day" | "night" | "bulb" };
export const PRESETS: Record<"day" | "night" | "bulb" | "golden", Preset> = {
  golden: { dir: [-0.9, 0.42, 0.55], lit: [1.6, 0.95, 0.5], shade: [0.36, 0.25, 0.33], lift: [0.03, 0.02, 0.05], cAmb: [0.68, 0.52, 0.52], cKey: [0.5, 0.32, 0.14], cRim: [0.7, 0.35, 0.1], sky: ["#ffd18a", "#f9a977", "#dc8088", "#8c6a9c"], fog: "#f2b183", fogR: [14, 90], grade: "day" },
  day: { dir: [-0.6, 0.62, 1.0], lit: [1.5, 1.4, 1.2], shade: [0.42, 0.39, 0.45], lift: [0.04, 0.045, 0.08], cAmb: [0.74, 0.72, 0.78], cKey: [0.34, 0.3, 0.2], cRim: [0, 0, 0],
    sky: ["#f7e3bd", "#bfe0e2", "#79bcd8", "#3f93c4"], fog: "#dfe3d0", fogR: [22, 190], grade: "day" },
  night: { dir: [0.5, 0.75, 0.9], lit: [0.54, 0.72, 1.1], shade: [0.165, 0.2, 0.36], lift: [0.006, 0.01, 0.025], cAmb: [0.42, 0.47, 0.66], cKey: [0.3, 0.38, 0.52], cRim: [0.35, 0.55, 0.9],
    sky: ["#35568a", "#27457a", "#182f5e", "#0e1d42"], fog: "#2b4876", fogR: [14, 110], grade: "night" },
  bulb: { dir: [-0.15, 1, 0.35], lit: [1.02, 0.72, 0.42], shade: [0.27, 0.185, 0.17], lift: [0.015, 0.012, 0.022], cAmb: [0.66, 0.57, 0.52], cKey: [0.38, 0.3, 0.19], cRim: [0, 0, 0],
    sky: ["#35568a", "#27457a", "#182f5e", "#0e1d42"], fog: "#2b4876", fogR: [14, 110], grade: "bulb" },
};
const BULB = /* glsl */ `
vec3 bulbs(vec3 pv, vec3 n, float wrap){ vec3 o=vec3(0.0);
  vec3 l=(viewMatrix*vec4(uB0,1.0)).xyz-pv; float d=length(l); o+=uB0c*pow(max(0.0,1.0-d/uBr.x),1.6)*clamp((dot(n,l/d)+wrap)/(1.0+wrap),0.0,1.0);
  l=(viewMatrix*vec4(uB1,1.0)).xyz-pv; d=length(l); o+=uB1c*pow(max(0.0,1.0-d/uBr.y),1.6)*clamp((dot(n,l/d)+wrap)/(1.0+wrap),0.0,1.0); return o; }`;
const DECL = "#include <common>\nuniform vec3 uLit,uShade,uLift,uB0,uB0c,uB1,uB1c,cAmb,cKey,cRim; uniform vec2 uBr; uniform float cB,uPx;" + BULB;
export const toon = (o: THREE.MeshLambertMaterialParameters) => {
  const m = new THREE.MeshLambertMaterial(o);
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", DECL).replace("#include <lights_fragment_begin>", "float sunVis=1.0;\n" + LFB)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ float ndl=max(dot(geometryNormal,directionalLights[0].direction),0.0); float k=sunVis*smoothstep(0.0,0.2,ndl);
  vec3 up=(viewMatrix*vec4(0.,1.,0.,0.)).xyz; float sk=mix(0.8,1.0,0.5+0.5*dot(geometryNormal,up));
  reflectedLight.directDiffuse=diffuseColor.rgb*(mix(uShade,uLit*mix(1.0,ndl,0.35),k)*sk+bulbs(-vViewPosition,geometryNormal,0.35))+uLift; reflectedLight.indirectDiffuse=vec3(0.0); }
#endif`);
  };
  m.customProgramCacheKey = () => "sari1";
  return m;
};
export const card = (map: THREE.Texture) => {
  const m = new THREE.MeshLambertMaterial({ map, alphaTest: 0.5, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", DECL).replace("#include <lights_fragment_begin>", "float sunVis=1.0;\n" + LFB)
      .replace("vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;", `
vec3 outgoingLight=diffuseColor.rgb;
#if NUM_DIR_LIGHTS > 0
{ float x=clamp((vMapUv.x-0.5)/0.13,-1.0,1.0)*sign(dFdx(vMapUv.x)+1e-7); vec3 n=normalize(vec3(x*0.75,0.12,1.0)); vec3 L=directionalLights[0].direction;
  float k=mix(0.35,1.0,sunVis)*smoothstep(-0.55,0.75,dot(n,L));
  outgoingLight*=cAmb+cKey*k+cB*bulbs(-vViewPosition,n,0.6);
  vec2 d2=L.xy/max(length(L.xy),1e-3); vec2 du=3.2*uPx*(d2.x*dFdx(vMapUv)+d2.y*dFdy(vMapUv)); vec2 inn=-normalize(du+1e-9)*vec2(0.014,0.012);
  float edge=(1.0-step(0.5,texture2D(map,vMapUv+du*1.0-inn*0.9).a))*step(0.5,texture2D(map,vMapUv+inn).a);
  outgoingLight+=cRim*edge*step(0.05,dot(diffuseColor.rgb,vec3(1.0)))*diffuseColor.rgb*1.2; }
#endif`);
  };
  m.customProgramCacheKey = () => "sariCard1";
  return m;
};
export const skyMat = () => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, c: { value: new THREE.Color() }, d: { value: new THREE.Color() } },
  vertexShader: "varying vec3 p; void main(){ p=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
  fragmentShader: "varying vec3 p; uniform vec3 a,b,c,d; void main(){ float e=degrees(asin(normalize(p).y)); vec3 k=mix(a,b,smoothstep(0.,7.,e)); k=mix(k,c,smoothstep(7.,18.,e)); k=mix(k,d,smoothstep(18.,45.,e)); gl_FragColor=vec4(k,1.0); }" });
export const applyPreset = (p: Preset, sky: THREE.ShaderMaterial, scene: THREE.Scene) => {
  U.uLit.value.set(...p.lit); U.uShade.value.set(...p.shade); U.uLift.value.set(...p.lift); U.cAmb.value.set(...p.cAmb); U.cKey.value.set(...p.cKey); U.cRim.value.set(...p.cRim);
  (["a", "b", "c", "d"] as const).forEach((k, i) => untone(p.sky[i], sky.uniforms[k].value));
  scene.fog = new THREE.Fog(untone(p.fog), p.fogR[0], p.fogR[1]);
};
