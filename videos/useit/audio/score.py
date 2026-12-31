"""Synthesised SFX + original score + mix, using the skill's instruments (templates/audio). -> mix.wav"""
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../templates/audio'))
import numpy as np, instruments as I
from dsp import *
from sfx_gen import whoosh, bolt_snap, clink, boot, creak, crickets, swing_squeak
from scipy.ndimage import uniform_filter1d
import json; J=json.load(open('words.json')); LN={}
for x in J['words']: LN.setdefault(x['line'],[]).append((x['w'].strip(',.?'),x['s']))
def w(l,q=None,n=0): return LN[l][0][1] if q is None else [s for a,s in LN[l] if a==q][n]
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
# hook: bouncy juggling tune, brain pops
def toss(t,n=1): [S(popf(330+60*(i%3)),t+.35*i,.16,(-1)**i*.3) for i in range(n)]
S(clunk(.8),.02,.6); S(popf(420),.05,.5); walk(.05,w('hook','parts')-.1,118,[C,Am,Dm,G],.6); tune(.05,118,[(0,76,.6),(.5,79,.5),(1,84,.6),(2,81,.5),(2.5,79,.5),(3,76,.5),(4,77,.5),(4.5,81,.5),(5,79,.5)],I.glock,.12,.2); toss(.4,8)
p,g=w('hook','parts'),w('hook','grew'); S(tone(220,700,g-p,1.2),p,.22); chord(p,1.2,(43,55,59,65),.4,1500); S(popf(300),p,.5)
def fan(t,g=.13): [M(I.brass(F(m),.6,.8,r,"stab"),t,g,(m-66)/20) for m in(60,64,67,72)]; M(I.cymbal(.5,r),t,.13); ding(t+.03,(84,88,91,96),.13)
S(clunk(),g,.9); fan(g+.02); S(tone(300,900,.35,.4),w('scan','grew')-.05,.3); S(clunk(.8),w('scan','grew'),.7); ding(w('scan','grew')+.05,(88,91,96,100),.12)
# scan
s=w('scan','You'); chord(s,1.8,(48,55,62,67),.42,1500,.1); [S(lev(fades(np.sin(TAU_*880*tt(.09)),.005,.02)),s+.1+.4*i,.10) for i in range(4)]; S(whoosh(.4,r,.2),s-.1,.4); ding(w('scan','see'),(79,83,86),.12,.12)
# three months
a=w('months'); walk(a,w('months','was')-.1,124,[Am,Dm],.55); [S(whoosh(.2,r,.08),a+.45+.62*i,.35,-.3) for i in range(3)]
for q in('dropping','balls'): t=w('months',q)+.1; S(tone(240,120,.16,.06),t,.7); S(popf(260),t,.4); [S(clunk(.4),t+.55+.4*k,.35/(1+k)) for k in range(3)]
g=w('months','Growth'); S(tone(260,900,.5,.6),w('months','was'),.2); S(clunk(),g,.8); fan(g)
# they stopped
a=w('stop'); chord(a,1.7,(45,52,57,60),.45,900,.2); [S(clunk(.5),a+.37+.2*i,.55,.3) for i in range(3)]; m=w('stop','three'); chord(m,2.4,(41,53,56,60),.45,800,.3); [S(whoosh(.2,r,.08),m+.3+.42*i,.3,.3) for i in range(2)]; tune(a,72,[(0,76,.4),(1,72,.4),(2,69,.4),(3,68,.35)],I.musicbox,.2)
for i in range(3): S(lev(fades(lp(r.standard_normal(ns(.7)),380)*np.hanning(ns(.7)),.05,.05)),m+.1+.9*i,.10)
S(tone(600,130,.7,.6),w('stop','The'),.32); S(popf(240),w('stop','gone')+.06,.6)
# rule
u,l=w('rule'),w('rule','lose'); S(clunk(),u,.9,-.3); fan(u,.11); S(clunk(),l,.9,.3); M(I.brass(F(38),.6,.9,r,"stab"),l,.3); chord(l,1.1,(38,45,50,53),.5,900,.05)
# path
a,wk,sp=w('path'),w('path','Walk'),w('path','Stop'); chord(a,1.8,(48,55,60,64),.42,1300,.3); chord(a+1.7,1.7,(41,53,57,64),.42,1300,.3); tune(a,84,[(0,79,.4),(1,76,.4),(2,81,.45),(3,79,.4)],I.vibes,.15,.2); walk(wk,sp-.05,108,[C,G],.55); giggle_steps(a+.2,int((sp-a)/.3),.3); tune(wk,108,[(0,84,.5),(1,86,.5),(2,88,.6),(3,91,.5)],I.glock,.11)
chord(sp,2.6,(38,45,51,56),.55,1200,.5); n=ns(1.9); S(lev(fades(hp(r.standard_normal(n),2200)*(.35+.65*smooth_noise(n,r,14))*np.linspace(.2,1,n),.1,.3)),sp+.3,.13); S(tone(160,340,1.6,2.),sp+.4,.12)
# old / the other way round
a=w('old'); chord(a,2.6,(48,55,57,64),.38,1000,.2); S(popf(300),w('old','stop')+.2,.5); S(tone(420,200,.5,.25),w('old','old'),.22)
a=w('flip'); chord(a,3.0,(45,51,57,60),.5,1000,.3); [tick(a+.4*i,.22) for i in range(7)]; S(popf(420),w('flip','get'),.6); S(popf(280),w('flip','old'),.7); M(I.brass(F(41),.35,.8,r,"stab"),w('flip','old')+.02,.22); S(tone(520,150,.7,.6),w('flip','stop'),.25)
# be terrible
walk(w('bad'),w('quit')-.15,128,[C,Am,Fm,G],.6); b=w('bad','ball'); S(tone(900,300,b-w('bad','Drop'),.6),w('bad','Drop'),.12); S(tone(240,110,.2,.07),b,.9); S(clink(r,1300,.1),b,.35); [S(clunk(.4),b+.4+.3*k,.4/(1+k)) for k in range(3)]
n=w('bad','wrong'); [S(lev(I.pluck(F(m),.8,r,1.2,.5)),w('bad','Play')+.12*i,.22) for i,m in enumerate((52,59,64))]; [S(lev(I.pluck(F(m),.9,r,.9,.7)),n+.01*i,.30) for i,m in enumerate((52,57.4,58.3,63.5,66.6))]
b=w('bad','Burn'); n=ns(1.5); S(lev(fades(hp(r.standard_normal(n),3000)*(.3+.7*(smooth_noise(n,r,45)>.3)),.05,.3)),b,.12); S(popf(260),w('bad','pancakes')+.2,.5)
# just don't quit
a,j,q=w('quit'),w('quit','just'),w('quit','quit'); chord(a,1.6,(45,52,57,60),.42,900,.2); chord(j,1.3,(41,53,57,60,65),.5,1500,.3); S(clunk(.8),q,.7); chord(q,1.2,(48,55,60,64,67),.55,1900,.05); ding(q,(84,88,91,96),.15); S(tone(300,620,.3,.4),w('quit','not'),.2)
# he keeps picking them up
a,d,pk,bk=w('twist'),w('twist','drops'),w('twist','picking'),w('twist','back'); walk(a,d,112,[C,Am],.5); tune(a,112,[(0,76,.5),(.5,79,.5),(1,84,.5),(2,81,.45),(3,79,.45)],I.glock,.12); toss(a+.2,6); S(tone(620,200,.45,.3),d+.05,.25); [S(clunk(.4),d+.55+.45*k,.5/(1+k)) for k in range(3)]
S(whoosh(.4,r,.2),pk-.2,.35); S(popf(420),pk+.12,.5); S(tone(300,760,.5,.5),pk+.15,.2); chord(bk,2.2,(48,55,60,64,67),.55,1900,.1); tune(bk,118,[(0,79,.5),(.5,84,.6),(1,88,.6),(1.5,91,.6),(2.5,96,.7)],I.glock,.16); fan(bk+.4,.11); M(I.brass(F(48),.3,.8,r,"tuba"),bk+1.27,.26)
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
