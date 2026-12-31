// Canvas2D drawing: characters and painted sprites. Ink = plum, thicker on the shadow side.
export const INK='#241726';
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,k)=>a+(b-a)*k;
export const rng=s=>()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
export function mix(a,b,k){const A=hex(a),B=hex(b);return'#'+A.map((v,i)=>Math.round(lerp(v,B[i],k)).toString(16).padStart(2,'0')).join('')}
const grey=(h,c)=>{const [r,g,b]=hex(h),l=Math.round((r*.3+g*.59+b*.11)*.86+12);const L='#'+[l,l+2,l+7].map(v=>Math.min(255,v).toString(16).padStart(2,'0')).join('');return mix(L,h,clamp(c))};
function shape(c,fill,w,path){c.beginPath();path(c);c.fillStyle=fill;c.fill();if(w){c.lineWidth=w;c.strokeStyle=INK;c.lineJoin=c.lineCap='round';c.stroke()}}
const line=(c,w,path,col=INK)=>{c.beginPath();path(c);c.lineWidth=w;c.strokeStyle=col;c.lineCap=c.lineJoin='round';c.stroke()};
const ell=(x,y,a,b,r=0)=>c=>c.ellipse(x,y,a,b,r,0,7);

// face: lid 0 open..1 shut, brow -1 sad..1 determined, happy = closed-arc eyes
function eyes(c,ex,ey,s,f){
  for(const [dx,k] of [[52,.88],[-30,1]]){
    const x=ex+dx*s,y=ey+(k<1?-4:0),a=39*s*k,b=47*s*k;
    if(f.happy){line(c,13*s,c=>c.arc(x,y+12*s,30*s*k,Math.PI*1.12,Math.PI*1.88));continue}
    c.save();shape(c,'#fffdf6',9*s,ell(x,y,a,b));c.beginPath();ell(x,y,a-3,b-3)(c);c.clip();
    const px=x+f.gx*17*s,py=y+f.gy*22*s,pr=(f.pupil??1)*24*s*k;
    c.fillStyle=INK;c.beginPath();c.ellipse(px,py,pr,pr*1.12,0,0,7);c.fill();
    c.fillStyle='#fff';c.globalAlpha=f.shine??1;c.beginPath();c.arc(px-pr*.32,py-pr*.42,pr*.33,0,7);c.arc(px+pr*.35,py+pr*.35,pr*.15,0,7);c.fill();c.globalAlpha=1;
    if(f.lid>0){const ly=y-b+f.lid*2*b;c.fillStyle=f.skin;c.fillRect(x-a-5,y-b-9,2*a+10,ly-y+b+9);line(c,9*s,c=>{c.moveTo(x-a,ly);c.quadraticCurveTo(x,ly+7*s,x+a,ly)})}
    c.restore();line(c,9*s,ell(x,y,a,b));
    const br=f.brow||0,by=y-b-18*s,sg=dx>0?1:-1;
    if(Math.abs(br)>.05)line(c,10*s,c=>{c.moveTo(x-26*s*k,by-br*13*s*-sg);c.lineTo(x+26*s*k,by-br*13*s*sg)});
  }
  if(f.tear>0){c.globalAlpha=clamp(f.tear*3);const ty=ey+(48+f.tear*75)*s,tx=ex-42*s;shape(c,'#bfeaff',6*s,c=>{c.moveTo(tx,ty-24*s);c.bezierCurveTo(tx+6*s,ty-8*s,tx+17*s,ty,tx+13*s,ty+12*s);c.bezierCurveTo(tx+6*s,ty+24*s,tx-14*s,ty+22*s,tx-14*s,ty+8*s);c.bezierCurveTo(tx-14*s,ty-2*s,tx-4*s,ty-10*s,tx,ty-24*s)});c.globalAlpha=1}
}
export const FACE={gx:.4,gy:0,lid:0,brow:0,mouth:'smile',c1:1,c2:1,c3:1,blue:0,puff:0,wing:0,spread:1,tear:0,shine:1};

// Both characters face RIGHT in a 1000x1000 design box centred on 0,0.
export function bird(c,p,t){
  const f={...FACE,...p};
  let body=grey('#ffc93c',f.c1),bodyS=grey('#f09a25',f.c1),belly=grey('#fff2c9',f.c1),wing=grey('#ff8a3d',f.c2),wingS=grey('#e2602f',f.c2),crest=grey('#f2455c',f.c3),beak=grey('#ff7a2f',f.c2);
  if(f.blue){body=mix(body,'#7d9cf5',f.blue);belly=mix(belly,'#c9d6f7',f.blue)}
  const W=11,fl=f.wing,b=1+f.puff*.05;
  const wingP=(x,y,a,k,col,colS)=>{c.save();c.translate(x,y);c.rotate(a);c.scale(k,k*f.spread);
    shape(c,col,W/k,c=>{c.moveTo(40,20);c.bezierCurveTo(20,-60,-60,-150,-190,-235);c.bezierCurveTo(-225,-250,-240,-215,-222,-190);c.bezierCurveTo(-262,-190,-262,-150,-232,-134);c.bezierCurveTo(-264,-124,-256,-84,-222,-78);c.bezierCurveTo(-236,-50,-206,-22,-172,-30);c.bezierCurveTo(-120,30,-20,60,40,20)});
    line(c,8,c=>{c.moveTo(-222,-190);c.quadraticCurveTo(-170,-160,-130,-110);c.moveTo(-232,-134);c.quadraticCurveTo(-180,-110,-135,-70);c.moveTo(-222,-78);c.quadraticCurveTo(-170,-60,-125,-32)},colS);c.restore()};
  // far wing
  wingP(40,-60,lerp(.75,-1.25,(fl+1)/2)+.2,.82,wingS,wingS);
  // tail
  for(const [a,col] of [[-.28,wingS],[.02,wing],[.3,wingS]]){c.save();c.translate(-150,40);c.rotate(a+Math.sin(t*5)*.04);shape(c,col,W,c=>{c.moveTo(20,-24);c.bezierCurveTo(-70,-46,-170,-40,-190,-6);c.bezierCurveTo(-184,24,-80,40,20,24)});c.restore()}
  // legs
  for(const x of [-34,18]){line(c,11,c=>{c.moveTo(x,150);c.quadraticCurveTo(x-20,182,x-52,196);c.moveTo(x-30,188);c.lineTo(x-58,176);c.moveTo(x-30,188);c.lineTo(x-46,214)},mix(beak,INK,.25))}
  // crest
  for(const [a,l] of [[-.75,95],[-.35,125],[.05,100]]){c.save();c.translate(62,-168);c.rotate(a+Math.sin(t*4+a*3)*.06);shape(c,crest,W,c=>{c.moveTo(-15,14);c.bezierCurveTo(-34,-30,-24,-l*.8,0,-l);c.bezierCurveTo(26,-l*.75,28,-28,15,14)});c.restore()}
  // body
  const bp=c=>{c.moveTo(-178,30);c.bezierCurveTo(-170,-80,-60,-205,70,-200*b);c.bezierCurveTo(178*b,-196,212*b,-100,196*b,-20);c.bezierCurveTo(180,110,80,176,-30,170);c.bezierCurveTo(-120,164,-182,110,-178,30)};
  shape(c,body,0,bp);c.save();c.beginPath();bp(c);c.clip();
  c.fillStyle=bodyS;c.beginPath();c.ellipse(-60,150,250,95,.25,0,7);c.fill();
  c.fillStyle=belly;c.beginPath();c.ellipse(95,95,130,105,-.5,0,7);c.fill();
  if(f.puff){c.fillStyle=mix('#ff9b86',body,.35);c.globalAlpha=.7*f.puff*f.c1;c.beginPath();c.ellipse(40,-2,48,34,0,0,7);c.fill();c.globalAlpha=1}
  c.restore();line(c,W,bp);
  // beak
  const m=f.mouth,bx=188+f.puff*6,by=-58;
  if(m=='gasp'||m=='sing'){shape(c,'#7a1f35',W,ell(bx+14,by+34,30,m=='sing'?34:40));shape(c,beak,W,c=>{c.moveTo(bx-30,by+6);c.quadraticCurveTo(bx+30,by-40,bx+100,by-6);c.quadraticCurveTo(bx+40,by+22,bx-30,by+6)});shape(c,beak,W,c=>{c.moveTo(bx-20,by+58);c.quadraticCurveTo(bx+30,by+62,bx+62,by+70);c.quadraticCurveTo(bx+10,by+98,bx-20,by+58)})}
  else{shape(c,beak,W,c=>{c.moveTo(bx-28,by-22);c.quadraticCurveTo(bx+30,by-46,bx+104,by+10);c.quadraticCurveTo(bx+40,by+52,bx-28,by+38);c.quadraticCurveTo(bx-44,by+8,bx-28,by-22)});
    const k=m=='smile'?18:m=='sad'?-20:m=='wobble'?0:2;line(c,8,c=>{c.moveTo(bx+92,by+10);if(m=='wobble')for(let i=1;i<=6;i++)c.lineTo(bx+92-i*20,by+10+(i%2?9:-5));else c.quadraticCurveTo(bx+30,by+10+k,bx-34,by+8-k*.9)})}
  eyes(c,104,-98,1.02,{...f,skin:body});
  // near wing
  wingP(-30,10,lerp(.55,-1.45,(fl+1)/2),1,wing,wingS);
}
export function fish(c,p,t){
  const f={...FACE,...p};
  const body=mix(grey('#ff5f8f',f.c1),'#b7a4d8',f.blue*.6),bodyS=grey('#d63a78',f.c1),belly=grey('#ffd3d6',f.c1),fin=grey('#8a5cf0',f.c2),finS=grey('#5f3ac4',f.c2),spot=grey('#ffd257',f.c3);
  const W=11,sw=a=>Math.sin(t*(f.swim??5)-a);
  // tail
  c.save();c.translate(-170,10);c.rotate(sw(0)*.16);
  for(const s of [-1,1])shape(c,s<0?fin:finS,W,c=>{const o=sw(1.2)*28;c.moveTo(24,-6*s);c.bezierCurveTo(-50,28*s,-110,140*s+o,-212,176*s+o);c.bezierCurveTo(-196,110*s+o,-150,60*s,-150+sw(.8)*8,6*s);c.bezierCurveTo(-90,-14*s,-30,-20*s,24,-6*s)});
  line(c,7,c=>{for(const s of [-1,1]){const o=sw(1.2)*28;c.moveTo(-40,28*s);c.quadraticCurveTo(-100,80*s,-165,130*s+o)}},mix(finS,INK,.25));c.restore();
  // dorsal
  shape(c,fin,W,c=>{const o=sw(1)*16;c.moveTo(90,-150);c.bezierCurveTo(60,-250,-30,-280+o,-130,-262+o);c.bezierCurveTo(-110,-222,-100,-170,-118,-96)});
  line(c,7,c=>{const o=sw(1)*16;for(const [x,X] of [[50,-10],[0,-55],[-55,-98]]){c.moveTo(x,-160);c.quadraticCurveTo(x-10,-210,X,-240+o)}},finS);
  // ventral
  shape(c,finS,W,c=>{const o=sw(2)*14;c.moveTo(10,130);c.bezierCurveTo(-10,190,-60,220+o,-104,214+o);c.bezierCurveTo(-86,180,-90,140,-70,110)});
  const bp=c=>{c.moveTo(-196,8);c.bezierCurveTo(-130,-110,-20,-172,80,-166);c.bezierCurveTo(180,-158,226,-80,224,-6);c.bezierCurveTo(218,92,130,154,30,152);c.bezierCurveTo(-60,148,-140,96,-196,8)};
  shape(c,body,0,bp);c.save();c.beginPath();bp(c);c.clip();
  c.fillStyle=bodyS;c.beginPath();c.ellipse(-60,135,240,70,.12,0,7);c.fill();
  c.fillStyle=belly;c.beginPath();c.ellipse(110,112,130,66,-.35,0,7);c.fill();
  c.fillStyle=spot;for(const [x,y,r] of [[-40,-84,22],[-92,-34,17],[-22,-30,15],[-140,0,12]]){c.beginPath();c.arc(x,y,r,0,7);c.fill()}
  line(c,7,c=>{for(const [x,y] of [[-90,30],[-50,10],[-50,52],[-128,34]]){c.moveTo(x,y-18);c.quadraticCurveTo(x-22,y,x,y+18)}},bodyS);
  if(f.puff){c.fillStyle='#ffb09a';c.globalAlpha=.7*f.puff*f.c1;c.beginPath();c.ellipse(64,24,40,28,0,0,7);c.fill();c.globalAlpha=1}
  c.restore();line(c,W,bp);
  // mouth
  const x=184,y=46,m=f.mouth;
  if(m=='gasp'||m=='sing')shape(c,'#7a1f35',W,ell(x,y+2,20,27));
  else line(c,11,c=>{if(m=='wobble'){c.moveTo(x-40,y);for(let i=1;i<=5;i++)c.lineTo(x-40+i*14,y+(i%2?8:-6))}else{const k=m=='smile'?26:m=='sad'?-22:0;c.moveTo(x-42,y-(k>0?4:-8));c.quadraticCurveTo(x-6,y+k,x+26,y-(k>0?16:-6))}});
  eyes(c,122,-48,1.05,{...f,skin:body});
  // pectoral
  c.save();c.translate(10,56);c.rotate(.25+f.wing*.75+sw(1.5)*.12);shape(c,fin,W,c=>{c.moveTo(24,-22);c.bezierCurveTo(-30,-44,-120,-30,-146,14);c.bezierCurveTo(-150,52,-70,58,24,22)});line(c,7,c=>{c.moveTo(-20,-8);c.lineTo(-104,8);c.moveTo(-16,10);c.lineTo(-90,32)},finS);c.restore();
}
// ---------- painted sprites (static) ----------
export function sprite(kind,seed=1){
  const cv=document.createElement('canvas'),R=rng(seed*977);let w=512,h=512;const c=cv.getContext('2d');
  const size=(a,b)=>{w=cv.width=a;h=cv.height=b};
  if(kind=='cloud'){size(1024,420);const pf=[];for(let i=0;i<9;i++){const k=i/8;pf.push([130+k*764,300-Math.sin(k*3.14)*120*(.7+R()*.5),70+Math.sin(k*3.14)*75*(.7+R()*.5)])}
    c.fillStyle=INK;c.globalAlpha=.55;for(const[x,y,r]of pf){c.beginPath();c.arc(x,y,r+5,0,7);c.fill()}c.fillRect(130,300,764,75);c.globalAlpha=1;
    c.globalCompositeOperation='source-over';c.fillStyle='#d5def2';for(const[x,y,r]of pf){c.beginPath();c.arc(x,y,r,0,7);c.fill()}c.fillRect(130,295,764,75);
    c.fillStyle='#ffffff';c.save();c.beginPath();for(const[x,y,r]of pf){c.moveTo(x+r,y);c.arc(x,y,r-1,0,7)}c.clip();for(const[x,y,r]of pf){c.beginPath();c.arc(x+8,y-24,r*.93,0,7);c.fill()}c.restore();c.clearRect(0,369,1024,60)}
  if(kind=='island'){size(1024,520);shape(c,'#6f7f96',9,c=>{c.moveTo(60,510);c.lineTo(140,360);c.lineTo(230,330);c.lineTo(300,170);c.lineTo(400,120);c.lineTo(470,60);c.lineTo(560,100);c.lineTo(620,230);c.lineTo(740,290);c.lineTo(800,400);c.lineTo(960,510)});
    shape(c,'#8d9db0',0,c=>{c.moveTo(300,180);c.lineTo(400,126);c.lineTo(470,68);c.lineTo(500,200);c.lineTo(430,330);c.lineTo(250,480);c.lineTo(80,505);c.lineTo(145,364);c.lineTo(234,334)});
    shape(c,'#5fae72',8,c=>{c.moveTo(292,186);c.lineTo(400,120);c.lineTo(470,58);c.lineTo(560,100);c.lineTo(606,200);c.quadraticCurveTo(560,170,530,215);c.quadraticCurveTo(480,150,440,200);c.quadraticCurveTo(370,160,292,186)})}
  if(kind=='rock'){size(900,620);shape(c,'#56627f',13,c=>{c.moveTo(20,612);c.bezierCurveTo(60,400,130,300,210,270);c.bezierCurveTo(260,150,400,70,520,96);c.bezierCurveTo(660,120,700,230,740,300);c.bezierCurveTo(850,380,870,500,884,612)});
    shape(c,'#7886a3',0,c=>{c.moveTo(215,280);c.bezierCurveTo(265,160,400,82,515,106);c.bezierCurveTo(600,130,560,220,480,250);c.bezierCurveTo(380,270,300,360,240,420);c.bezierCurveTo(180,470,120,480,70,560);c.bezierCurveTo(100,400,150,310,215,280)});
    line(c,9,c=>{c.moveTo(520,250);c.lineTo(560,340);c.lineTo(530,420);c.moveTo(560,340);c.lineTo(640,400)})}
  if(kind=='flatrock'){size(1000,900);shape(c,'#5b6783',13,c=>{c.moveTo(150,890);c.bezierCurveTo(170,600,60,420,90,260);c.bezierCurveTo(130,170,330,190,480,180);c.bezierCurveTo(660,170,860,170,910,260);c.bezierCurveTo(940,420,820,600,860,890)});
    shape(c,'#8b99b5',0,c=>{c.moveTo(98,262);c.bezierCurveTo(140,178,330,198,480,188);c.bezierCurveTo(660,178,850,178,902,256);c.bezierCurveTo(760,330,620,290,480,318);c.bezierCurveTo(330,340,200,320,98,262)});line(c,9,c=>{c.moveTo(300,420);c.lineTo(340,560);c.lineTo(290,690);c.moveTo(650,400);c.lineTo(690,540)})}
  if(kind=='coral'){size(700,800);const col=['#ff7d6e','#ffb04d','#c96bff','#ff6bb0'][seed%4],sh=mix(col,'#5b2a7a',.4);const br=[];const go=(x,y,a,l,w,d)=>{const X=x+Math.sin(a)*l,Y=y-Math.cos(a)*l;br.push([x,y,X,Y,w]);if(d)for(const s of[-1,1])go(X,Y,a+s*(.3+R()*.35),l*(.68+R()*.2),w*.74,d-1)};go(350,800,0,190,80,4);
    for(const[e,k]of[[26,INK],[0,sh]])for(const b of br)line(c,b[4]+e,c=>{c.moveTo(b[0],b[1]);c.lineTo(b[2],b[3])},k);for(const b of br)line(c,b[4]*.55,c=>{c.moveTo(b[0]+b[4]*.13,b[1]);c.lineTo(b[2]+b[4]*.13,b[3])},col)}
  if(kind=='kelp'){size(260,1200);const col=['#2f9e7e','#4bb06a'][seed%2];for(const sd of[0,1])for(let i=1;i<11;i++){const y=1200-i*105,s=i%2?1:-1;shape(c,sd?col:mix(col,INK,.3),8,c=>{c.moveTo(130,y+40);c.bezierCurveTo(130+s*40,y-30,130+s*105,y-30,130+s*120,y-72);c.bezierCurveTo(130+s*70,y+10,130+s*50,y+50,130,y+40)})}line(c,20,c=>{c.moveTo(130,1200);c.lineTo(130,40)});line(c,9,c=>{c.moveTo(130,1200);c.lineTo(130,44)},mix(col,'#ffffff',.2))}
  if(kind=='tiny'){size(220,130);const col=['#ffd257','#6fe0d0','#ff9a6b'][seed%3];shape(c,mix(col,INK,.2),9,c=>{c.moveTo(70,65);c.lineTo(14,22);c.lineTo(26,65);c.lineTo(14,108);c.closePath()});shape(c,col,9,ell(124,65,72,40));c.fillStyle=INK;c.beginPath();c.arc(162,54,9,0,7);c.fill()}
  if(kind=='gull'){size(300,120);line(c,15,c=>{c.moveTo(14,60);c.quadraticCurveTo(80,0,150,76);c.quadraticCurveTo(220,0,286,60)});line(c,6,c=>{c.moveTo(16,58);c.quadraticCurveTo(80,4,150,74);c.quadraticCurveTo(220,4,284,58)},'#fff')}
  return cv;
}
export function note(c,x,y,s,col,a){c.save();c.globalAlpha=a;c.translate(x,y);c.scale(s,s);for(const [e,k]of[[14,INK],[0,col]]){line(c,9+e,c=>{c.moveTo(13,10);c.lineTo(13,-58);c.quadraticCurveTo(20,-38,42,-32)},k);c.fillStyle=k;c.beginPath();c.ellipse(-2,12,17+e/2,13+e/2,-.35,0,7);c.fill()}c.restore()}
