// Shot list. Times come from words.json, so re-voicing re-times the film.
import {clamp,lerp} from './draw.js';
export const ss=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)};
export const ramp=(t,a,b)=>ss((t-a)/(b-a));
export const key=(t,ks)=>{if(t<=ks[0][0])return ks[0][1];for(let i=1;i<ks.length;i++)if(t<ks[i][0])return lerp(ks[i-1][1],ks[i][1],ss((t-ks[i-1][0])/(ks[i][0]-ks[i-1][0])));return ks.at(-1)[1]};
const S=Math.sin,osc=(t,f,p=0)=>S(t*f*6.283+p);
export function makeStory(W){
  const L=Object.fromEntries(W.lines.map(l=>[l.id,l]));
  const short=!L.sunset,off=short?2.3:0;
  const w=(id,n)=>{const a=W.words.filter(x=>x.line==id);return a.length?a[Math.min(n,a.length-1)].s:-99};      // start time of nth word of a line
  const D=W.duration,lead={hook:9,why:.12,meet:.2,look:.1,lower:.12,breath:.1,leap:.1,fine1:.1,fine2:.12,fine3:.1,fade:.15,wrong:.1,need:.1,letgo:.2,why2:.1,q:.25,maybe:.05,sunset:.15};
  // a line that is not in this cut gets the time of the next shot and is never shown
  const cut={},ids=Object.keys(lead),has=k=>k=='sunset'||!!L[k];let nx=D;
  for(const k of [...ids].reverse()){if(has(k))nx=Math.max(0,(L[k]||L.end).s-(k=='sunset'&&short?.3:lead[k]));cut[k]=nx}
  const names=ids.filter(has);
  const splash=[],drip=[];
  const lp=[cut.leap+.25,cut.leap+2.2];
  const skim=cut.sunset+2.6;
  splash.push({t:0,x:0,y:0,n:46,v:7});if(!short)splash.push({t:cut.breath+.15,x:-.9,y:0,n:36,v:6},{t:lp[0],x:-1.6,y:0,n:36,v:6},{t:lp[1],x:1.25,y:0,n:40,v:6});splash.push({t:w('letgo',4)+.2,x:0,y:0,n:6,v:1.5});
  const shots={
   hook(t){const y=key(t,[[-.25,.6],[.7,-3.4],[2.9,-5.4]]);const on=w('hook',4);
     return{cam:{x:.1,y:y+.15+key(t,[[0,1],[.8,0]]),z:key(t,[[0,8.6],[.9,5.6],[on-.05,5.2],[on+.35,3.9],[2.9,3.6]]),roll:key(t,[[0,-.12],[1,.05],[on+.3,-.03]])},
      bird:{x:0,y,rot:key(t,[[0,-1.25],[.8,-.55],[on,-.2],[on+.4,-.32]]),puff:1,blue:key(t,[[.6,0],[2.4,.35]]),wing:.5*osc(t,2.2),mouth:t<on?'wobble':'flat',brow:t<on?-1:.9,gx:t<on?.1*osc(t,3):.55,gy:t<on?-.45:.7,pupil:t<on?.75:1},env:{}}},
   why(t){const k=ramp(t,cut.why,cut.why+1.7);return{cam:{x:lerp(.1,.1,k),y:lerp(-5.2,-7.3,k),z:lerp(4.6,8.6,k)-(t-cut.why)*.12,roll:.03*(1-k)},
      bird:{x:-.45,y:-5.4-.35*(t-cut.why)*.8,rot:-.62,puff:1,blue:.35,wing:.5*osc(t,2),mouth:'smile',gx:.5,gy:.8,brow:0},
      fish:{x:.55,y:-8.9+.22*(t-cut.why)+.08*osc(t,.7),rot:.55,flip:1,mouth:t>cut.why+1.9?'smile':'gasp',gx:.55,gy:-.8,wing:.4*osc(t,1.6)},env:{}}},
   meet(t){const u=t-cut.meet;return{cam:{x:0,y:key(u,[[0,1.9],[3.7,.5]]),z:key(u,[[0,16],[3.7,10]])},
      bird:{x:key(u,[[0,-4.2],[3.4,-.75]]),y:key(u,[[0,3.6],[3.4,1.25]])+.1*osc(t,1.8),rot:key(u,[[0,-.35],[2.2,-.25],[3.3,-.1]]),wing:osc(t,2.2),gx:.5,gy:u>1.8?.7:.1,mouth:'smile'},
      fish:{x:key(u,[[0,3.6],[3.4,.75]]),y:key(u,[[0,-3.6],[3.4,-1.2]]),rot:key(u,[[0,.35],[3.4,.2]]),flip:1,gx:.5,gy:u>1.8?-.7:0,mouth:'smile'},env:{sunset:1}}},
   look(t){const u=t-cut.look,hit=w('look',2)-cut.look;return{cam:{x:0,y:.02,z:key(u,[[0,8.6],[.35,7.4],[2,6.7]])+(u>hit?-.25*Math.exp(-(u-hit)*3)*1:0),roll:.02},
      bird:{x:-.28,y:1.02+.05*osc(t,1.6),rot:-.42,wing:.8*osc(t,2.4),gx:.45,gy:.75,mouth:u>hit?'smile':'flat',pupil:key(u,[[hit-.2,1],[hit+.15,1.35]]),puff:key(u,[[hit,0],[hit+.4,1]])},
      fish:{x:.3,y:-1.0+.04*osc(t,.8),rot:.4,flip:1,gx:.45,gy:-.75,mouth:u>hit?'smile':'flat',pupil:key(u,[[hit-.2,1],[hit+.15,1.35]]),puff:key(u,[[hit,0],[hit+.4,1]])},env:{sunset:1},spark:cut.look+hit}},
   lower(t){const u=t-cut.lower,T=L.lower.e-cut.lower+.3,ph=u/T*3,k=Math.min(3,Math.floor(ph)+ss((ph%1)));   // three quick days
      return{cam:{x:0,y:0,z:12.4-u*.55},bird:{x:-.7+.35*osc(ph,1),y:lerp(3.1,.85,k/3)+.12*osc(t,1.8),rot:-.15-.2*S(ph*3.14)**2,wing:osc(t,2.2),gx:.4,gy:.8,mouth:'smile'},
      fish:{x:.7+.3*osc(ph,1,2),y:lerp(-2.45,-.85,k/3),rot:.2,flip:1,gx:.4,gy:-.8,mouth:'smile'},env:{sunset:.5-.5*Math.cos(ph*6.283),night:.75*clamp(-Math.cos(ph*6.283+3.6)*1.6-.6),sunY:.34-.3*(.5-.5*Math.cos(ph*6.283))}}},
   breath(t){const u=t-cut.breath;return{cam:{x:0,y:key(u,[[0,-.9],[.7,-2.3]]),z:key(u,[[0,8],[2,7.2]])},
      bird:{x:-.72,y:key(u,[[0,1.4],[.6,-2.0]])+.06*osc(t,1),rot:key(u,[[0,-1.2],[.65,-.1]]),wing:.5*osc(t,1.7),puff:1,blue:key(u,[[.7,0],[2,.45]]),gx:.6,gy:.1,mouth:u>.9?'smile':'wobble',brow:u>1.1?-.8:0},
      fish:{x:.85,y:-2.35+.05*osc(t,.9),rot:.04,flip:1,gx:.55,gy:-.05,mouth:'smile',happy:u>.8&&u<1.5},env:{}}},
   leap(t){const k=clamp((t-lp[0])/(lp[1]-lp[0])),y=-1.6+4.7*Math.max(0,1)*S(k*3.14159)**.8*(1),x=lerp(-1.6,1.25,k),v=Math.cos(k*3.14159);const pre=t<lp[0]?(lp[0]-t)*-3:0;
      return{cam:{x:x*.45,y:key(t,[[cut.leap,.6],[lp[0]+.7,1.9],[lp[1]-.3,1.2],[lp[1]+.3,-.5]]),z:key(t,[[cut.leap,9.5],[lp[0]+.9,8.2],[lp[1],8.8]]),roll:.05*v},
      fish:{x,y:y+pre,rot:v*1.0,swim:14,gx:k>.3&&k<.8?.1:.5,gy:-.3,mouth:k<.3?'smile':'wobble',brow:k<.3?0:-1,blue:.7*S(k*3.14),pupil:k<.3?1:.65,puff:1},env:{}}},
   fine1(t){const u=t-cut.fine1;return{cam:{x:.12,y:-2.9,z:4.3-u*.22,roll:-.03},bird:{x:0+.015*osc(t,9),y:-3,rot:-.03,puff:1,blue:.62,wing:.25*osc(t,1.2),mouth:u>1?'wobble':'smile',brow:-1,gx:.1,gy:u>1?-.5:.05,pupil:.8,lid:.12},env:{}}},
   fine2(t){const u=t-cut.fine2;return{cam:{x:.85,y:.95,z:5.2-u*.22,roll:.035},fish:{x:.9,y:1.0+.05*Math.abs(osc(t,2.6)),rot:-.06+.07*osc(t,2.6),flip:1,swim:16,puff:1,blue:.75,mouth:u>1?'wobble':'smile',brow:-1,gx:.05,gy:.05,pupil:.75,lid:.12},rock:1,env:{}}},
   fine3(t){const u=t-cut.fine3;return{cam:{x:0,y:-.1,z:9.6+u*.35},bird:{x:-.85,y:-1.75+.05*osc(t,.8),rot:-.05,puff:1,blue:.7,wing:.2*osc(t,1),mouth:'wobble',brow:-1,gx:.2,gy:-.7,lid:.2},
      fish:{x:.85,y:1.0+.04*Math.abs(osc(t,2)),rot:.05*osc(t,2),flip:1,swim:13,blue:.75,mouth:'wobble',brow:-1,gx:.2,gy:.7,lid:.2},rock:1,env:{}}},
   fade(t){const a=w('fade',4),b=w('fade',7),c=w('fade',9),d=w('fade',15),c3=1-ramp(t,b,b+.5),c2=1-ramp(t,c,c+.5),c1=1-ramp(t,c+.9,d+.4),m=1-ramp(t,b,d+.6);
      return{cam:{x:0,y:0,z:key(t,[[cut.fade,8.2],[cut.wrong,6.9]]),roll:key(t,[[cut.fade,-.03],[cut.wrong,.03]])},
      bird:{x:-.42,y:1.15+.05*osc(t,1.1),rot:-.3,wing:.55*osc(t,lerp(1.1,1.7,m)),c1,c2,c3,gx:.35,gy:.6,mouth:t<a+.8?'sing':t<b+.6?'flat':'sad',brow:t>b?-1:0,lid:.42*(1-m),shine:m},
      fish:{x:.42,y:-1.15+.05*osc(t,.7),rot:.3,flip:1,c1,c2,c3,swim:3,gx:.35,gy:-.6,mouth:t<b+.6?'flat':'sad',brow:t>b?-1:0,lid:.42*(1-m),shine:m},env:{sat:lerp(.16,1,m),gloom:1-m},notes:a,drain:[[b,'#f2455c','#ffd257'],[c,'#ff8a3d','#8a5cf0'],[c+.9,'#ffc93c','#ff5f8f']]}},
   wrong(t){const u=t-cut.wrong;return{cam:{x:0,y:0,z:key(u,[[0,11.5],[1.6,11],[3.1,8.4]])},bird:{x:-.45,y:1.3+.06*osc(t,1),rot:-.28,wing:.5*osc(t,1.1),c1:0,c2:0,c3:0,gx:.35,gy:.6,mouth:'sad',brow:-1,lid:.42,shine:0},
      fish:{x:.45,y:-1.3+.05*osc(t,.7),rot:.28,flip:1,c1:0,c2:0,c3:0,swim:3,gx:.35,gy:-.6,mouth:'sad',brow:-1,lid:.42,shine:0},env:{sat:.16,gloom:1}}},
   need(t){const s=w('need',4)-.45,f=w('need',5)-.05;const y=key(t,[[cut.need,1.4],[s+1.0,9.2],[f,9.4],[f+1.05,-8.2],[cut.letgo,-9]]);
      return{cam:{x:0,y,z:key(t,[[cut.need,7],[s+1,13],[f+1.1,12]]),pitch:0},bird:{x:-.3,y:key(t,[[cut.need,1.3],[s+1.1,10.5]]),rot:.35,wing:osc(t,2),c1:.1,c2:.1,c3:.1,gx:.4,gy:-.8,mouth:'flat',brow:-.5,s:.9},
      fish:{x:.3,y:-8.6,rot:-.15,flip:1,c1:.1,c2:.1,c3:.1,gx:.5,gy:-.1,mouth:'flat',brow:-.5,s:.9},env:{sat:key(t,[[cut.need,.16],[s+.8,1]])}}},
   letgo(t){const u=t-cut.letgo,g=w('go',1);const k=ramp(t,g-.05,cut.why2+.5);const c=.12+.5*ramp(t,g+.4,cut.why2+.4);
      return{cam:{x:0,y:.05,z:key(t,[[cut.letgo,7],[g-.1,5.7],[cut.why2,10.8]])},
      bird:{x:-.3-.3*k,y:.98+k*2.1+.04*osc(t,1.2),rot:lerp(-.5,.25,k),wing:lerp(.35*osc(t,1.2),osc(t,2),k),c1:c,c2:c,c3:c,gx:.4,gy:.8,mouth:'sad',brow:-1,lid:.25,tear:t<g+.6?clamp((u-1.1)/1.9):0},
      fish:{x:.3+.3*k,y:-.98-k*1.05,rot:lerp(.5,-.2,k),flip:1,wing:-.4,c1:c,c2:c,c3:c,swim:3+3*k,gx:.4,gy:-.8,mouth:'sad',brow:-1,lid:.25},env:{sunset:1,sat:.55+.3*k}}},
   why2(t){const g=w('why2',9)-.05,k=ramp(t,g-.1,g+.7),b=ramp(t,g-.8,g);const c=.6+.4*k;return{cam:{x:0,y:0,z:key(t,[[cut.why2,10.8],[g,11.4],[g+.5,10.6],[cut.q,11]])},
      bird:{x:-.55,y:2.8+.1*osc(t,1.5)-.2*k,rot:.2,wing:key(t,[[g-.7,0],[g-.1,-.9],[g+.25,1]])||osc(t,1.5),puff:b*(1-k),c1:c,c2:c,c3:c,mouth:k>.3?'gasp':'flat',happy:k>.75,gx:.3,gy:-.6,lid:.2*(1-k),s:1+.12*b*(1-k)},
      fish:{x:.55,y:-2.03+.1*k,rot:-.1,flip:1,c1:c,c2:c,c3:c,mouth:k>.4?'smile':'flat',happy:k>.75,gx:.4,gy:.2,lid:.2*(1-k)},env:{sunset:1-k*.55,sat:.85+.15*k},burst:g+.15}},
   q(t){const u=t-cut.q;return{cam:{x:0,y:.35,z:15-u*.5},bird:{x:key(u,[[0,-1.6],[4,1.2]]),y:4.0+.2*osc(t,.35),rot:.05,wing:osc(t,1.6),gx:.5,gy:.5,mouth:'smile',lid:.1},fish:{x:key(u,[[0,1.6],[4,-1.2]]),y:-2.5+.15*osc(t,.4),rot:0,flip:1,gx:.5,gy:-.5,mouth:'smile',lid:.1},env:{sunset:.25}}},
   maybe(t){const u=t-cut.maybe;return{cam:{x:0,y:.4,z:13-u*.6},env:{sunset:.45+.25*u}}},
   sunset(t){const u=t-cut.sunset+off,e=L.end.s-cut.sunset+off,x=u*1.5,m=ramp(u,.5,3.1);const far=ramp(t,L.end.s+1.2,D-.3);
      const dip=.10*osc(t,.55);return{cam:{x:x+.1,y:lerp(key(u,[[0,1.6],[3,.05]]),.9,far),z:key(u,[[0,13],[3.2,6.2],[e+1.2,5.8],[D-cut.sunset+off,12.5]]),roll:.02*osc(t,.12)},
      bird:{x:x-lerp(3.6,.38,m),y:lerp(4.4,1.02,m)+dip,rot:-.12-.25*m+.05*osc(t,.55),wing:lerp(osc(t,2),.35+.4*osc(t,1.1),m),gx:.3,gy:.8,mouth:'smile',puff:m,happy:t>w('end',6)&&t<w('end',6)+1.1},
      fish:{x:x+lerp(3.2,.42,m),y:lerp(-4.2,-1.02,m)-dip,rot:.12+.22*m,flip:0,gx:-.35,gy:-.8,swim:8,wing:.6,mouth:'smile',puff:m,happy:t>w('end',6)&&t<w('end',6)+1.1},env:{sunset:1},wake:m,spark:t>cut.sunset+3.1-off&&t<cut.sunset+4.3-off?cut.sunset+3.1-off:0}},
  };
  return{D,cut,short,names,splash,at(t){let n=names[0];for(const k of names)if(t>=cut[k])n=k;return{name:n,t0:cut[n],...shots[n](t)}}};
}
