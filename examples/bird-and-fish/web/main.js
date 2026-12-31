import * as THREE from './three.module.js';
import {bird,fish,sprite,note,rng,clamp,lerp,INK} from './draw.js';
import {makeStory} from './story.js';
const W=1080,H=1920,FOV=45,SH=.13,CUT=.9,TAN=Math.tan(FOV*Math.PI/360);
const words=await(await fetch('/build/words.json')).json(),ST=makeStory(words);
await Promise.all(['900 90px "Inter Display"'].map(f=>document.fonts.load(f)));
const out=document.getElementById('c');out.width=W;out.height=H;const X=out.getContext('2d');
const r=new THREE.WebGLRenderer({antialias:false,preserveDrawingBuffer:true});r.setSize(W,H,false);r.outputColorSpace=THREE.LinearSRGBColorSpace;r.autoClear=true;
const cam=new THREE.PerspectiveCamera(FOV,W/H,.05,500),scene=new THREE.Scene();cam.projectionMatrix.elements[9]=-SH;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
const U={uT:{value:0},uCam:{value:new THREE.Vector3()},uSun:{value:0},uNight:{value:0},uSat:{value:1},uGloom:{value:0},uSunP:{value:new THREE.Vector2()},uB:{value:new THREE.Matrix3()}};
const COMMON=`precision highp float;uniform float uT,uSun,uNight,uSat,uGloom;uniform vec3 uCam;uniform vec2 uSunP;
float h1(float n){return fract(sin(n)*43758.5453);}float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y);}
float wave(float x){return .085*sin(x*1.7+uT*1.9)+.05*sin(x*3.9-uT*2.6)+.022*sin(x*8.3+uT*3.7);}
vec3 dn(vec3 d,vec3 s,vec3 n){return mix(mix(d,s,uSun),n,uNight);}
vec3 skyc(float y){y=clamp(y,0.,1.);vec3 hz=dn(vec3(.78,.91,.98),vec3(1.,.76,.44),vec3(.30,.36,.62)),md=dn(vec3(.45,.72,.95),vec3(.96,.47,.45),vec3(.16,.19,.44)),tp=dn(vec3(.20,.47,.85),vec3(.36,.27,.58),vec3(.07,.08,.26));
 return y<.16?mix(hz,md,smoothstep(0.,.16,y)):mix(md,tp,smoothstep(.16,.62,y));}
vec3 seac(float y){float k=clamp(-y/11.,0.,1.);vec3 a=dn(vec3(.20,.74,.80),vec3(.42,.52,.70),vec3(.12,.28,.50)),b=dn(vec3(.07,.42,.66),vec3(.20,.27,.56),vec3(.06,.14,.36)),c=dn(vec3(.03,.17,.40),vec3(.09,.12,.34),vec3(.03,.06,.2));return k<.45?mix(a,b,k/.45):mix(b,c,(k-.45)/.55);}
vec3 fin(vec3 c){c*=1.-.22*uGloom;float l=dot(c,vec3(.3,.59,.11));return mix(vec3(l)*vec3(.95,.98,1.06),c,uSat);}
`;
const env=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:U,depthTest:false,depthWrite:false,vertexShader:'varying vec2 v;void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:COMMON+`varying vec2 v;uniform mat3 uB;
float caus(vec2 p){float a=abs(vn(p+uT*.35)-.5),b=abs(vn(p*1.3-uT*.3+7.)-.5);return smoothstep(.16,.0,a+b*.8);}
void main(){vec3 rl=vec3(v.x*${(TAN*W/H).toFixed(5)},(v.y-${SH})*${TAN.toFixed(5)},-1.);vec3 rd=normalize(uB*rl);float tc=(uCam.z-${CUT})/max(-rd.z,.05);vec3 pc=uCam+rd*tc;float hh=wave(pc.x),d=pc.y-hh;float px=tc*${(2*TAN/H).toFixed(6)};vec3 col;
 if(d>0.){ // ---- air
  float y=rd.y+.0;
  if(y>=0.){col=skyc(y*1.15);vec2 q=vec2(rd.x,rd.y)/max(-rd.z,.1)-uSunP;float r=length(q);vec3 sc=mix(vec3(1.,.97,.84),vec3(1.,.90,.62),uSun);
   col=mix(col,sc,(.55*exp(-r*7.)+.25*exp(-r*2.5))*(1.-uNight));col=mix(col,sc,smoothstep(.062,.0608,r)*(1.-uNight));
   if(uNight>.2){vec2 g=rd.xy*26.;vec2 id=floor(g);float s=h2(id);if(s>.86){float a=length(fract(g)-.5);col+=smoothstep(.1,.02,a)*uNight*.8;}}
  }else{float t=-uCam.y/min(rd.y,-1e-4);vec3 p=uCam+rd*t;float dist=length(p-uCam);float k=clamp(dist/70.,0.,1.);
   vec3 nr=dn(vec3(.12,.56,.76),vec3(.50,.33,.55),vec3(.08,.17,.4)),fr=mix(skyc(0.),dn(vec3(.30,.66,.88),vec3(.93,.50,.42),vec3(.2,.27,.52)),.7);col=mix(nr,fr,sqrt(k));
   float n=vn(vec2(p.x*.9+sin(p.z*.7+uT)*.4,p.z*2.4+uT*1.1));float f=exp(-dist*.035);col=mix(col,col*1.22+.05,smoothstep(.62,.68,n)*f);col=mix(col,col*.78,smoothstep(.33,.27,n)*f);
   float sx=abs(p.x-uCam.x-uSunP.x*dist)/(dist*.06+1.2);float g=vn(vec2(p.x*1.2,p.z*1.6+uT*1.6));col=mix(col,vec3(1.,.93,.72),smoothstep(.45+.4*sx,.5+.4*sx,g)*(.35+.6*uSun)*(1.-uNight));}
 }else{ // ---- water section
  float yy=pc.y;col=seac(yy+rd.y*3.);
  if(rd.y>0.&&uCam.y<0.){float t=-uCam.y/rd.y;vec3 p=uCam+rd*t;float f=exp(-t*.055);col=mix(col,dn(vec3(.62,.95,.95),vec3(1.,.72,.55),vec3(.3,.45,.7)),f*(.25+.75*caus(p.xz*vec2(.55,.4))));}
  if(rd.y<0.){float t=(-12.-uCam.y)/rd.y;if(t>0.){vec3 p=uCam+rd*t;float f=exp(-t*.045);vec3 s=mix(vec3(.86,.78,.58),vec3(.55,.5,.62),uSun*.6);s*=.62+.12*step(.55,vn(p.xz*vec2(.6,1.6)))+.45*caus(p.xz*.7);col=mix(col,s*mix(vec3(1.),vec3(.45,.8,.95),.6),f);}}
  float a=(pc.x-uCam.x*.35)+pc.y*.42;float ry=pow(vn(vec2(a*1.1+uT*.12,uT*.18)),2.)+.5*pow(vn(vec2(a*2.7-uT*.1,3.+uT*.2)),3.);col+=dn(vec3(.55,.85,.8),vec3(1.,.55,.4),vec3(.2,.3,.5))*ry*.34*exp(yy*.13)*(1.-.6*uGloom);
  col=mix(col,dn(vec3(.6,.95,.95),vec3(1.,.72,.62),vec3(.35,.5,.75)),.45*exp(d*2.2));
 }
 float l=abs(d)/max(px,1e-4);float th=clamp(.035/px,4.,16.);col=mix(col,vec3(1.,.99,.95),smoothstep(th+1.,th-1.,l));float l2=abs(d+(th+3.)*px)/px;col=mix(col,vec3(.14,.09,.15),smoothstep(4.,2.6,l2)*.85);
 gl_FragColor=vec4(fin(col),1.);}`}));
env.frustumCulled=false;env.renderOrder=-999;scene.add(env);
const VS=`varying vec2 u;varying vec3 wp;uniform float uSway,uT;void main(){u=uv;vec3 p=position;vec4 w=modelMatrix*vec4(p,1.);w.x+=uSway*uv.y*uv.y*sin(uT*1.1+w.y*.5+modelMatrix[3].x*2.);wp=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`;
const FS=COMMON+`varying vec2 u;varying vec3 wp;uniform sampler2D map;uniform float uA,uFar,uWave;void main(){vec4 c=texture2D(map,u);if(c.a<.004)discard;vec3 rd=wp-uCam;float dist=length(rd);
 float under;if(wp.z<${CUT}){float t=(${CUT}-uCam.z)/rd.z;vec3 pc=uCam+rd*t;under=step(pc.y,wave(pc.x));}else under=step(wp.y,wave(wp.x));
 float a=1.;vec3 rgb=c.rgb/c.a;
 if(under>.5){if(wp.y>.45)a=.12;if(dist>22.)a=0.;float f=1.-exp(-max(0.,dist-6.)*.05);rgb*=mix(vec3(1.),dn(vec3(.80,.97,1.02),vec3(.93,.84,.98),vec3(.55,.65,.9)),.8);rgb=mix(rgb,seac(wp.y),clamp(f+clamp(-wp.y-3.,0.,9.)*.018,0.,.93));}
 else{if(wp.y<0.&&wp.z<-1.){a=.0;}rgb*=dn(vec3(1.),vec3(1.03,.88,.84),vec3(.55,.58,.85));float f=uFar*(1.-exp(-dist*.012));rgb=mix(rgb,skyc(.03),f);}
 rgb=fin(rgb);float al=c.a*a*uA;gl_FragColor=vec4(rgb*al,al);}`;
function mk(cv,z,h,sway=0,far=1){const tx=new THREE.CanvasTexture(cv);tx.colorSpace=THREE.NoColorSpace;tx.premultiplyAlpha=true;tx.generateMipmaps=true;tx.minFilter=THREE.LinearMipmapLinearFilter;tx.anisotropy=2;
 const m=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.ShaderMaterial({uniforms:{...U,map:{value:tx},uA:{value:1},uSway:{value:sway},uFar:{value:far}},vertexShader:VS,fragmentShader:FS,transparent:true,depthTest:false,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,blendEquation:THREE.AddEquation}));
 m.scale.set(h*cv.width/cv.height,h,1);m.position.z=z;m.renderOrder=z;scene.add(m);m.tex=tx;m.frustumCulled=false;return m}
const R=rng(42),clouds=[];
for(let i=0;i<15;i++){const z=-26-R()*50,m=mk(sprite('cloud',i+1),z,3.4+R()*5);m.position.set((R()-.5)*(60),5+R()*24+(-z)*.12,z);m.bx=m.position.x;clouds.push(m)}
for(const[x,z,h]of[[-13,-62,9],[17,-70,7]]){const m=mk(sprite('island',1),z,h);m.position.set(x,h/2-.3,z);m.follow=1;m.bx=x;clouds.push(m)}
const bed=(k,s,x,z,h,sw)=>{const m=mk(sprite(k,s),z,h,sw);m.position.x=x;m.position.y=-12+h/2-.2};
for(let i=0;i<16;i++){const s=i%2?1:-1,z=-1.5-R()*12;bed('kelp',i,s*(1.9+R()*4.5+(-z)*.22),z,4+R()*4.5,.35)}
for(let i=0;i<15;i++){const s=i%2?1:-1,z=.4-R()*9;bed('coral',i,s*(1.2+R()*3.6+(-z)*.2),z,1.3+R()*1.8,.05)}
for(let i=0;i<7;i++){const s=i%2?1:-1,z=-1-R()*10;bed('rock',i,s*(2.4+R()*4),z,1.6+R()*2.2,0)}
const school=[];for(let i=0;i<34;i++){const g=i%3,z=-3-g*4-R()*2,m=mk(sprite('tiny',g),z,.3+R()*.14);m.o=[R()*6,R()*2.2,g,R()*6];school.push(m)}
const flock=[];for(let i=0;i<9;i++){const m=mk(sprite('gull',1),-14-(i%3),.5);m.o=[(i-4)*.95,Math.abs(i-4)*.5,R()*6];flock.push(m)}
const rock=mk(sprite('flatrock',1),-.35,3,0,0);rock.position.set(.95,-2.92,-.35);rock.scale.y=11;
const CS=1400,US=3.5; // character canvas px, world size of the 1000-unit box
const actor=(z)=>{const cv=document.createElement('canvas');cv.width=cv.height=CS;const m=mk(cv,z,US,0,0);m.tex.generateMipmaps=false;m.tex.minFilter=THREE.LinearFilter;m.cx=cv.getContext('2d');return m};
const B=actor(.1),F=actor(.2);
const blink=(t,o)=>{const k=(t+o)%2.7;return k<.13?1:0};
function pose(m,p,draw,t,o){m.visible=!!p;if(!p)return;const c=m.cx;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,CS,CS);c.setTransform(CS/1000,0,0,CS/1000,CS/2,CS/2);
 const q={...p};if(!q.happy&&blink(t,o))q.lid=1;draw(c,q,t);m.tex.needsUpdate=true;const s=US*(p.s||1);m.scale.set(p.flip?-s:s,s,1);m.position.x=p.x;m.position.y=p.y;m.rotation.z=p.flip?-p.rot:p.rot}
// caption chunks: at most 3 words / 17 characters, broken at punctuation
const chunks=[];{let c=[];const flush=()=>{if(c.length)chunks.push(c);c=[]};for(const w of words.words){if(c.length&&(c[0].line!=w.line||c.length>=3||(c.map(a=>a.w).join(' ')+' '+w.w).length>17))flush();c.push(w);if(/[.,?!]$/.test(w.w))flush()}flush()}
chunks[0][0]={...chunks[0][0],s:0};
function captions(t){let i=-1;for(let k=0;k<chunks.length;k++)if(t>=chunks[k][0].s-.03)i=k;if(i<0)return;const c=chunks[i],end=Math.min(c.at(-1).e+.35,chunks[i+1]?.[0].s-.03||1e9);if(t>end)return;
 const age=t-c[0].s+.03,p=age<.16?1+.13*Math.sin(Math.PI*Math.min(1,age/.16))-.12*(1-age/.16):1;let fs=100;X.font=`900 ${fs}px "Inter Display"`;const tx=c.map(w=>w.w.replace(/\.\.\.$|[.,]$/,'').toUpperCase());const gap=26;let ws=tx.map(s=>X.measureText(s).width),tot=ws.reduce((a,b)=>a+b)+gap*(tx.length-1);if(tot>900){const k=900/tot;fs*=k;X.font=`900 ${fs}px "Inter Display"`;ws=ws.map(w=>w*k);tot=900}
 X.save();X.translate(W/2,1480);X.scale(p,p);X.textBaseline='middle';X.lineJoin='round';let x=-tot/2;tx.forEach((s,k)=>{const on=t>=c[k].s-.03&&(k==c.length-1||t<c[k+1].s-.03);X.lineWidth=26;X.strokeStyle='#1a1020';X.strokeText(s,x,7);X.strokeText(s,x,0);x+=ws[k]+gap});x=-tot/2;tx.forEach((s,k)=>{const on=t>=c[k].s-.03&&(k==c.length-1||t<c[k+1].s-.03);X.fillStyle=on?'#ffd83d':'#fff';X.fillText(s,x,0);x+=ws[k]+gap});X.restore()}
const V=new THREE.Vector3();const proj=(x,y,z=.5)=>{V.set(x,y,z).project(cam);return[(V.x+1)*W/2,(1-V.y)*H/2,H/(2*TAN*(cam.position.z-z))]};
const wave=(x,t)=>.085*Math.sin(x*1.7+t*1.9)+.05*Math.sin(x*3.9-t*2.6)+.022*Math.sin(x*8.3+t*3.7);
const bub=(x,y,z,rr,a=1)=>{const[px,py,s]=proj(x,y,z);const q=rr*s;if(py<-50||py>H+50)return;X.globalAlpha=a;X.beginPath();X.arc(px,py,q,0,7);X.fillStyle='rgba(215,250,255,.32)';X.fill();X.lineWidth=Math.max(2,q*.16);X.strokeStyle='rgba(245,255,255,.95)';X.stroke();X.beginPath();X.arc(px-q*.35,py-q*.35,q*.22,0,7);X.fillStyle='#fff';X.fill();X.globalAlpha=1};
const star=(x,y,s,a,col)=>{X.save();X.translate(x,y);X.globalAlpha=a;X.beginPath();for(let i=0;i<8;i++){const q=i%2?s*.28:s,g=i*Math.PI/4;X.lineTo(Math.cos(g)*q,Math.sin(g)*q)}X.closePath();X.lineWidth=5;X.strokeStyle=INK;X.stroke();X.fillStyle=col;X.fill();X.restore()};
function fx(t,s){
 // ambient motes & bubbles under water
 const q=rng(5);for(let i=0;i<34;i++){const x=(q()-.5)*9,z=-3+q()*4.5,v=.35+q()*.5,rr=.025+q()*.05;const y=-12+((q()*12+t*v)%12);if(y<-.25&&z<cam.position.z-1.5)bub(x+cam.position.x*.7+.12*Math.sin(t*2+i),y,z,rr,.75)}
 // breath bubbles from a submerged bird
 if(s.bird&&s.bird.y<-.6){for(let i=0;i<16;i++){const k=((t*1.1+i/16)%1),b=rng(i+Math.floor(t*1.1+i/16)*31);const y=s.bird.y+.35+k*3.2;if(y<-.15&&t-s.t0>k*.3)bub(s.bird.x+.65+(b()-.5)*.8+.12*Math.sin(t*5+i),y,.6,(.04+.09*b())*(.4+k),1-k*k)}}
 if(s.name=='hook'&&t<1.5){const b=rng(9);for(let i=0;i<70;i++){const k=b(),y=lerp(-.2,s.bird.y+.4,k)+t*.35;if(y<-.1&&y>s.bird.y-.3)bub((b()-.5)*(1.6)+.1*Math.sin(t*6+i),y,.7,.05+.13*b(),clamp(1.9-t))}}
 for(const e of ST.splash){const u=t-e.t;if(u<0||u>1.3||e.t<s.t0-.01)continue;const b=rng(Math.round(e.t*100)+3);for(let i=0;i<e.n;i++){const vx=(b()-.5)*e.v*.75,vy=e.v*(.35+.65*b()),rr=.035+.09*b(),x=e.x+vx*u,y=vy*u-6.5*u*u;if(y<wave(x,t)-.05)continue;const[px,py,k]=proj(x,y);X.beginPath();X.ellipse(px,py,rr*k,rr*k*1.25,0,0,7);X.lineWidth=6;X.strokeStyle=INK;X.stroke();X.fillStyle=i%3?'#e9fbff':'#9fe4f2';X.fill()}
  for(let j=0;j<3;j++){const rr=(u*2.4-j*.35);if(rr<=0)continue;const[px,py,k]=proj(e.x,0);X.globalAlpha=clamp(1-u/1.3)*.8;X.lineWidth=7;X.strokeStyle='#fff';X.beginPath();X.ellipse(px,py,rr*k,rr*k*.13,0,Math.PI,Math.PI*2);X.stroke();X.globalAlpha=1}}
 if(s.spark){const u=t-s.spark;if(u>0&&u<1.2){const[px,py]=proj((s.bird.x+s.fish.x)/2,0);const b=rng(3);for(let i=0;i<16;i++){const a=i/16*6.283+b()*.3,d=(170+260*b())*(1-Math.exp(-u*4.5));star(px+Math.cos(a)*d,py+Math.sin(a)*d,(16+24*b())*(1-u/1.2),1,i%2?'#ffe27a':'#fff')}}}
 if(s.wake){const[px,py,k]=proj(s.bird.x+.1,0);X.lineWidth=7;X.strokeStyle='#fff';for(let i=1;i<8;i++){const x=s.bird.x-.1-i*.42-(t*1.5%.42),[a,b,k]=proj(x,wave(x,t)+.05);X.globalAlpha=s.wake*(1-i/8);X.beginPath();X.ellipse(a,b,.2*k*(1+i*.1),.035*k,0,0,7);X.stroke()}X.globalAlpha=1}
 if(s.notes){const cols=['#ffd257','#ff8a3d','#f2455c','#8a5cf0','#6fe0d0'];for(let i=0;i<8;i++){const u=t-s.notes-i*.2;if(u<0||u>2)continue;const[px,py,k]=proj(s.bird.x+.8+u*.55+.18*Math.sin(u*5+i),s.bird.y+.4+u*1.35);note(X,px,py,1.8*(1-u*.2),cols[i%5],clamp(u*6)*clamp((2-u)*1.4))}}
 if(s.drain)for(const[t0,a,b]of s.drain){for(const[o,col,sg]of[[s.bird,a,-1],[s.fish,b,1]]){const q=rng(Math.round(t0*50)+sg);for(let i=0;i<20;i++){const u=t-t0-q()*.4,ox=(q()-.5)*1.3,oy=(q()-.5)*.9,rr=.04+.08*q(),sp=.7+q();if(u<0||u>1.5)continue;const[px,py,k]=proj(o.x+ox+sg*u*.35,o.y+oy+(sg<0?u*sp*1.1:-u*sp*1.1));X.globalAlpha=clamp((1.5-u)*1.5);X.beginPath();X.arc(px,py,rr*k*(1-u*.4),0,7);X.fillStyle=col;X.lineWidth=5;X.strokeStyle=INK;X.stroke();X.fill();X.globalAlpha=1}}}
 if(s.burst){const u=t-s.burst;if(u>0&&u<1.5)for(const[o,cs]of[[s.bird,['#ffc93c','#ff8a3d','#f2455c']],[s.fish,['#ff5f8f','#8a5cf0','#ffd257']]]){const[px,py]=proj(o.x,o.y),b=rng(8);X.globalAlpha=clamp(1-u/.7)*.8;X.lineWidth=26*(1-u/1.5);X.strokeStyle='#fff';X.beginPath();X.arc(px,py,520*(1-Math.exp(-u*4)),0,7);X.stroke();for(let i=0;i<26;i++){const a=b()*6.283,d=(200+330*b())*(1-Math.exp(-u*3.5));X.globalAlpha=1;const g=(10+17*b())*clamp(1.4-u);X.beginPath();X.arc(px+Math.cos(a)*d,py+Math.sin(a)*d+u*u*60,g,0,7);X.lineWidth=5;X.strokeStyle=INK;X.stroke();X.fillStyle=cs[i%3];X.fill()}}X.globalAlpha=1}
}
const small=document.createElement('canvas');small.width=W/8;small.height=H/8;const sx=small.getContext('2d');
const vg=X.createRadialGradient(W/2,H/2,H*.33,W/2,H/2,H*.66);vg.addColorStop(0,'rgba(20,10,40,0)');vg.addColorStop(1,'rgba(20,10,40,.38)');
function scene1(t){const s=ST.at(t),e={sunset:0,night:0,sat:1,gloom:0,...s.env};U.uT.value=t+3;U.uSun.value=e.sunset;U.uNight.value=e.night;U.uSat.value=e.sat;U.uGloom.value=e.gloom;U.uSunP.value.set(lerp(.10,0,e.sunset),e.sunY??lerp(.34,.055,e.sunset));
 const c=s.cam;cam.position.set(c.x,c.y,c.z);cam.rotation.set(c.pitch||0,0,c.roll||0);cam.updateMatrixWorld();U.uCam.value.copy(cam.position);U.uB.value.setFromMatrix4(cam.matrixWorld);
 for(const m of clouds)m.position.x=m.bx+(m.follow?c.x*.9:c.x*.85+t*.25);
 for(const m of school){const[a,b,g,o]=m.o;const dir=g%2?-1:1;m.position.x=dir*(((t*.55+a*1.0+g*4)%16)-8)+c.x*.6;m.position.y=-3.4-g*2.4+b*.7+.12*Math.sin(t*2+o);m.scale.x=Math.abs(m.scale.x)*dir}
 for(const m of flock){m.position.x=m.o[0]*.62+Math.sin(t*.3)*.8;m.position.y=12.4-m.o[1]*.9+.1*Math.sin(t*3+m.o[2]);m.scale.y=.5*(.75+.35*Math.sin(t*7+m.o[2]));m.visible=s.name=='need'}
 rock.visible=!!s.rock;pose(B,s.bird,bird,t,.6);pose(F,s.fish,fish,t,1.7);r.render(scene,cam);return s}
window.draw=(t)=>{const s=scene1(t);X.globalAlpha=1;X.globalCompositeOperation='source-over';X.drawImage(r.domElement,0,0);fx(t,s);
 // short dissolve into the big time changes
 // bloom + vignette
 sx.filter='brightness(.92) contrast(1.9) blur(5px)';sx.drawImage(out,0,0,W/8,H/8);X.globalCompositeOperation='screen';X.globalAlpha=.2;X.drawImage(small,0,0,W,H);X.globalCompositeOperation='source-over';X.globalAlpha=1;X.fillStyle=vg;X.fillRect(0,0,W,H);
 for(const n of['meet','letgo',ST.short?'sunset':'q']){const u=t-ST.cut[n];if(Math.abs(u)<.2){X.globalAlpha=(1-Math.abs(u)/.2)*(n=='meet'?.95:.7);X.fillStyle=n=='letgo'?'#241726':'#fff6e0';X.fillRect(0,0,W,H);X.globalAlpha=1}}
 captions(t);const cr=clamp((t-Math.max(ST.D-2.1,words.words.at(-1).e+.3))*2.5);if(cr>0){X.globalAlpha=cr;X.textAlign='center';X.lineJoin='round';X.lineWidth=10;X.strokeStyle='#1a1020';X.fillStyle='#fff';X.font='700 40px "Inter Display"';X.strokeText('Inspired by a piece by seizei',W/2,1470);X.fillText('Inspired by a piece by seizei',W/2,1470);X.textAlign='left';X.globalAlpha=1}};
window.info={D:ST.D,cut:ST.cut,splash:ST.splash};window.ready=true;
window.grab=async(i,fps)=>{window.draw(i/fps);const b=await new Promise(z=>out.toBlob(z,'image/jpeg',.95));await fetch('/frame/'+i,{method:'POST',body:b})};
