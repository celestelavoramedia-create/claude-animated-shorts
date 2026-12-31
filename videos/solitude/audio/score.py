"""Synthesised SFX + original score + mix, using the skill's instruments (templates/audio). -> mix.wav"""
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../templates/audio'))
import numpy as np, instruments as I
from dsp import *
from sfx_gen import whoosh, bolt_snap, clink, boot, creak, crickets, swing_squeak
from scipy.ndimage import uniform_filter1d
import json; J=json.load(open('words.json')); LN={}
for x in J['words']: LN.setdefault(x['line'],[]).append(x['s'])
w=lambda l,i=0: LN[l][i]
W=lambda t: t
D=J['dur']; N=int(D*SR); mus=np.zeros((2,N)); fx=np.zeros((2,N)); r=rng(5); F=I.m2f
RAW=lambda x,t,g=1.,p=0.: place(mus,pan(x,p) if np.ndim(x)==1 else x,t,g)
M=lambda x,t,g=1.,p=0.: RAW(x,W(t),g,p)
S=lambda x,t,g=1.,p=0.: place(fx,pan(x,p) if np.ndim(x)==1 else x,W(t),g)
def lev(x,pk=1.): x=np.asarray(x,float); return x*pk/(np.abs(x).max()+1e-9)
def tone(f0,f1,d,tau=.2): t=tt(d); f=f0*(f1/f0)**(t/d); return fades(np.sin(phase(f))*np.exp(-t/tau),.002,.02)
def clunk(big=1.): t=tt(.6); return lev(tone(130,48,.6,.12)*1.2+lp(r.standard_normal(len(t)),2600)*np.exp(-t/.012)+.35*np.sin(TAU_*410*t)*np.exp(-t/.05))*big
TAU_=2*np.pi
def popf(f=500): return lev(tone(f,f*2.1,.09,.04))
def pizz(m,t,v=.6,p=0.): RAW(lev(I.pluck(F(m),v,r,.8,.45))*v,t,.42,p)
def walk(t0,t1,bpm,bars,v=.6):
    q=60/bpm; i=0; t=W(t0); t1=W(t1)
    while t<t1-.05:
        ch=bars[(i//8)%len(bars)]; k=i%8
        if k%2==0: pizz(ch[0]-(5 if k==4 else 0),t,v,-.25)
        else:
            for m in ch[1:]: pizz(m,t,v*.42,.25)
        if k in(3,6): RAW(I.brush(.35,r),t,.25,.1)
        t+=q/2; i+=1
def tune(t0,bpm,notes,fn,g=.3,p=0.):
    q=60/bpm
    for b,m,v in notes: RAW(lev(fn(F(m),v,r))*v,W(t0)+b*q,g,p)
Am=(45,60,64,69);E7=(40,59,62,68);Dm=(50,57,62,65);C=(48,60,64,67);G=(43,59,62,67);Fm=(41,57,60,65)
def zap(d=.8):
    n=ns(d); t=tt(d); b=np.sign(np.sin(TAU_*58*t+3*np.sin(TAU_*7*t)))*(.5+.5*smooth_noise(n,r,40)); return lev(fades(lp(hp(b+.7*r.standard_normal(n)*(smooth_noise(n,r,60)>.2),180),4200),.004,.08))
def chord(t,d,ch,g=.4,br=1300,at=.3): M(I.pad([F(m) for m in ch],d*1.07,.8,r,at,.5,br),t,g)
def tick(t,g=.3): S(clink(r,2300,.03),t,g)
def ding(t,ms,g=.16,gap=.07): [M(I.glock(F(m),.6,r),t+gap*i,g) for i,m in enumerate(ms)]
def giggle_steps(t,n,gap=.26): [S(boot(r,.7),t+gap*i,.25) for i in range(n)]
# hook: hum of the room, button, a small zap
S(clunk(),.02,.9); chord(.02,1.6,(45,46,52),.45,1400,.03); S(whoosh(.7,r,.3),.6,.45)
walk(1.4,4.3,104,[Am,E7],.5); S(whoosh(.5,r,.3),w('hook',9),.45); [S(tone(62,40,.3,.09),w('hook',10)+.42*i,.8) for i in range(3)]
S(zap(.5),w('hook',16)+.05,.55); M(I.brass(F(38),.4,.8,r,"stab"),w('hook',16)+.02,.28)
# two of three press
h=w('press',4)+.12; [tick(w('press')+.25*i,.35) for i in range(4)]; S(clunk(),h-.03,1.); S(zap(.95),h,.85); M(I.cymbal(.6,r),h,.16); S(popf(260),h+.96,.5); ding(h+1.0,(76,72,69),.12,.12)
# fifteen minutes
t=w('rules')
while t<w('rules',9)-.2: tick(t,.32); t+=.5
chord(w('rules'),2.4,(45,57,60),.3,900); S(popf(700),w('rules',9)-.1,.5); S(whoosh(.35,r,.12),w('rules',9)+.4,.6,-.3); M(I.glock(F(84),.5,r),w('rules',11)-.1,.2); S(whoosh(.35,r,.12),w('rules',11)+.4,.6,.3)
th=w('rules', 13); chord(th,w('pain')-th+.1,(38,44,50,51),.7,1700,.6); S(lev(lp(r.standard_normal(ns(1.3)),420)*np.linspace(.1,1,ns(1.3))*(.6+.4*smooth_noise(ns(1.3),r,14))),th,.35)
# pain
h=w('pain',2); pizz(45,w('pain')+.1,.5); pizz(52,w('pain')+.4,.5); S(clunk(),h-.03,1.); S(zap(.85),h,.85); M(I.cymbal(.5,r),h,.13); ding(w('pain',4)+.35,(76,79,84),.16,.1); chord(h+.9,1.6,(48,55,64),.28)
# skip x3
s=w('skip'); chord(s,1.9,(38,45,50,53),.55,1200,.1); [S(tone(66,42,.3,.09),s+.44*i,.8) for i in range(4)]
walk(w('skip', 8),w('skip', 18),120,[Dm,Am],.55)
for i,k in enumerate((10,13,17)): t=w('skip',k)+.24; S(popf(560-90*i),t,.6); S(whoosh(.35,r,.15),t-.05,.55,(-1)**i*.3)
chord(w('skip', 18),1.6,(45,52,57,60),.4,800); S(crickets(1.2,r),w('skip', 18),.10)
# gallery
walk(w('gallery'),w('expect')-.1,96,[C,Am,Dm,G],.5); tune(w('gallery'),96,[(0,76,.5),(1,79,.4),(1.5,81,.4),(2,79,.5),(3.5,72,.4),(4,74,.5),(5,72,.4)],I.vibes,.16,.2); giggle_steps(w('gallery')+.1,6,.31)
chord(w('expect'),2.0,(45,51,57),.32,900); S(popf(420),w('expect',3),.55); S(tone(420,210,.5,.2),w('expect',4)+.05,.28)
x=w('wrong',2)+.08; S(clunk(),x,.9); M(I.brass(F(41),.4,.9,r,"stab"),x,.3); S(whoosh(.5,r,.3),w('wrong',3)-.1,.5)
en=w('wrong',3)+.35; S(tone(300,1100,.6,.5),en,.3)
for m in(60,64,67,72): M(I.brass(F(m),.8,.8,r,"stab"),en+.5,.13,(m-66)/20)
ding(en+.52,(84,88,91,96)); M(I.cymbal(.5,r),en+.5,.12)
# alone / lonely
chord(w('same')-.1,1.0,(45,57),.3,900); S(clunk(.8),w('same',2),.7,-.3); chord(w('same',2),1.7,(48,55,64,67),.4,1500); S(clunk(.8),w('same',4),.7,.3); chord(w('same',4),2.0,(45,53,57,60),.35,900)
n=ns(1.6); S(lev(fades(hp(r.standard_normal(n),2500)*(.7+.3*smooth_noise(n,r,30)),.1,.4)),w('same',4),.07,.3)
# chairs
chord(w('chair'),2.2,(45,52,57,60),.4,800); tune(w('chair'),76,[(0,76,.4),(1,72,.4),(1.75,71,.4)],I.musicbox,.18)
a=w('chair',7); walk(a,a+1.2,112,[C],.55); giggle_steps(a+.05,4,.24); S(creak(.5,r),a+.15,.3); S(clunk(.7),w('chair',11),.7); chord(w('chair',11),1.2,(48,55,60,64,67),.45,1700,.05); ding(w('chair',11)+.05,(79,84),.13)
# the hill
for t0,d,ch in((0,1.7,(41,53,57,64)),(1.6,1.6,(43,55,59,62)),(3.1,1.9,(48,55,60,64,67))): chord(w('calm')-.05+t0,d,ch,.5,1300,.4)
tune(w('calm'),72,[(0,81,.45),(1,79,.4),(1.75,76,.45),(2.5,79,.4),(3.2,84,.5),(4.2,83,.35),(4.7,79,.4)],I.musicbox,.22)
n=ns(4.5); S(lev(fades(lp(r.standard_normal(n),700)*(.4+.6*np.abs(np.sin(np.linspace(0,2*np.pi,n)))),.6,.6)),w('calm'),.09)
# movie and dessert
walk(w('treat'),w('cup')-.1,118,[C,Fm,C,G],.6); tune(w('treat'),118,[(0,84,.6),(.5,88,.5),(1,91,.6),(2,88,.5),(2.5,84,.5),(3.5,86,.5),(4,88,.6),(6,91,.6),(7,96,.6),(8,95,.5),(8.5,91,.5)],I.glock,.13,.2)
S(clunk(),w('treat', 8)-.02,1.); S(clink(r,1500,.1),w('treat', 8)+.02,.4); ding(w('treat', 8)+.1,(84,88,91,96),.14); [S(clink(r,1900,.05),w('treat', 10)+.45*i,.2) for i in range(3)]
# the cup
S(swing_squeak(r),w('cup',3),.12); giggle_steps(w('cup',4),5,.22); c0,c1=w('cup',6),w('cup',12); n=ns(c1-c0-.2); q=tt((n/SR)); f=np.linspace(350,1150,n)*(1+.10*smooth_noise(n,r,16)); S(lev(fades(np.sin(phase(f))*(.5+.5*smooth_noise(n,r,22))+.25*bp(r.standard_normal(n),600,2600),.05,.08)),c0+.1,.20)
chord(c0,1.9,(41,53,57,60,64),.5,1700,.6); walk(c1,w('twist')-.25,118,[C,G],.6); ding(c1-.3,(84,88,91),.12)
for m in(60,64,67,72): M(I.brass(F(m),.6,.8,r,"stab"),c1+.6,.12,(m-66)/20)
[S(clink(r,1700+130*i,.09),c1+.62+.06*i,.35) for i in range(4)]
# twist
s=w('twist'); chord(s,1.7,(45,46,52),.42,1300,.05); [tick(s+.5*i,.3) for i in range(4)]; S(whoosh(.4,r,.25),w('twist',10),.5); S(popf(480),w('twist',11)-.25,.5); S(popf(640),w('twist',11)-.12,.4)
lv=w('twist',12); n=ns(.55); S(lev(fades(bp(r.standard_normal(n),250,1100)*np.hanning(n),.02,.05)),lv,.4,.3); S(tone(520,230,.45,.25),lv+.25,.3)
y=w('twist',14); chord(y-.1,2.6,(48,55,60,64,67),.55,1700,.15); tune(y,100,[(0,76,.5),(.5,79,.5),(1,84,.6),(2,88,.6)],I.glock,.17); M(I.brass(F(48),.3,.8,r,"tuba"),y+1.2,.26); ding(y+1.2,(84,88,91,96),.13,.03)
# mix
vsr=read_wav('voice.wav')[0]; v=np.zeros((2,N)); x=np.stack([vsr[0]]*2)[:,:N]; v[:,:x.shape[1]]=x
v=hp(v,75); v=peq(v,3000,1.5,.8)
e=np.sqrt(np.maximum(uniform_filter1d(v[0]**2,int(.03*SR)),0)); g=np.minimum(1,(np.maximum(e,1e-5)/.12)**-.18); g=uniform_filter1d(g,int(.02*SR)); v=v*g
v*=dbg(-14.8-integrated(v))
wet=convolve_st(mus,make_ir(1.1,3))[:,:N]; mus=mus+.16*wet*np.sqrt((mus**2).mean()/(wet**2).mean()); fx=fx+0.
mus*=dbg(-25-integrated(mus)); fx*=dbg(-26-integrated(fx))
a=(uniform_filter1d(np.abs(v[0]),int(.18*SR))>.012).astype(float); a=uniform_filter1d(a,int(.22*SR)); mus*=10**(-6*a/20); fx*=10**(-4*a/20)
m=v+mus+fx; m*=dbg(-14-integrated(m)); 
from scipy.ndimage import minimum_filter1d
c=.77; pk=np.abs(m).max(0); gr=np.minimum(1,c/np.maximum(pk,1e-9)); k=int(.004*SR); gr=uniform_filter1d(minimum_filter1d(gr,2*k+1),k); m*=gr
write_wav('mix.wav',m,16); print('LUFS',integrated(m),'TP',true_peak(m),'voice',integrated(v),'mus',integrated(mus),'fx',integrated(fx),'len',m.shape[1]/SR)
assert np.isfinite(m).all()
