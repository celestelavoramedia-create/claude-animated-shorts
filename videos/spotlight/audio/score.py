"""Synthesised SFX + original score + mix, using the skill's instruments (templates/audio). -> mix.wav"""
import sys,os; sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../templates/audio'))
import numpy as np, instruments as I
from dsp import *
from sfx_gen import whoosh, bolt_snap, clink, boot, creak, crickets, swing_squeak
from scipy.ndimage import uniform_filter1d
import json; WP=np.array(json.load(open('warp.json'))); W=lambda t: float(np.interp(t,WP[:,0],WP[:,1])) # scene time -> current narration time
D=WP[-1,1]; N=int(D*SR); mus=np.zeros((2,N)); fx=np.zeros((2,N)); r=rng(5); F=I.m2f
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
# hook
S(whoosh(.7,r,.22),0.15,.5); M(I.pad([F(45),F(46),F(52)],1.2*1.07,.8,r,.05,.2,1500),0,.35)
M(I.pad([F(33),F(45),F(51)],1.35*1.07,.8,r,.3,.05,1300),1.42,.55); [S(tone(62,40,.3,.09),1.5+.42*i,.8) for i in range(4)]
S(clunk(),2.86,1.0); S(clunk(.7),2.94,.5,.4); M(lev(I.vibes(F(69),.5,r,1.4)),3.05,.18); S(swing_squeak(r),3.55,.25,-.4); S(whoosh(.45,r,.3),4.15,.5)
# hallway
walk(4.55,12.9,116,[Am,Am,E7,Am]); tune(4.55,116,[(8,76,.6),(8.5,75,.5),(9,76,.6),(10,72,.5),(11,69,.5)],I.glock,.12,.3)
S(whoosh(.35,r,.15),7.28,.5,.2); S(whoosh(.8,r,.4),8.0,.35)
for i,m in enumerate([81,85,88,93]): M(I.glock(F(m),.6,r),8.95+.07*i,.16)
S(creak(.5,r),11.85,.35); S(whoosh(.8,r,.4),12.2,.4); [S(boot(r,.7),12.0+.26*i,.3) for i in range(4)]
# stare
M(I.brass(F(38),.5,.9,r,"stab"),13.12,.4); M(I.pad([F(38),F(44),F(50),F(51)],2.9*1.07,.9,r,.5,.12,1700),13.15,.6); [S(tone(66,42,.3,.09),t,.9) for t in np.arange(13.3,16,.44)]
n=ns(1.6); siz=hp(r.standard_normal(n),3500)*np.linspace(.2,1,n)*(.6+.4*smooth_noise(n,r,30)); S(fades(siz,.05,.05),14.45,.09); S(lev(np.sin(phase(np.full(n,92.)))*np.linspace(.4,1,n)),14.45,.10)
S(whoosh(.4,r,.12),16.95,.8,-.2); S(popf(300),17.12,.5)
walk(17.4,20.9,116,[Dm,Am]); S(popf(420),19.68,.55); [S(popf(500+90*i),19.8+.09*i,.35) for i in range(5)]
# the truth
walk(21.0,26.0,92,[C,Fm,G,C],.5); tune(21.0,92,[(0,79,.5),(1,76,.4),(1.5,79,.4),(2,81,.5),(3.5,79,.4)],I.vibes,.16,.2)
[S(lev(bp(r.standard_normal(ns(.55)),250,900)*np.hanning(ns(.55))),23.35+.75*i,.16,-.3) for i in range(2)]
for t,m in((24.78,84),(25.05,88)): M(I.glock(F(m),.8,r),t,.3); S(popf(600),t,.3)
# brain + star
M(I.pad([F(45),F(52),F(60)],1.3*1.07,.7,r,.4,.1,900),26.25,.4); S(clunk(),27.56,1.0); M(I.pad([F(48),F(55),F(64),F(67)],4.,.8,r,.05,.5,1800),27.6,.32)
for m in(60,64,67,72): M(I.brass(F(m),.9,.8,r,"stab"),29.18,.15,(m-66)/20)
M(I.cymbal(.6,r),29.18,.22); [M(I.glock(F(m),.6,r),29.2+.08*i,.17,.3) for i,m in enumerate([84,88,91,96,100])]
# everyone's lamps: accelerating clunks + rising bells
ts=32.62+1.0*np.array([.0,.22,.38,.5,.61,.71,.8,.89,.97,1.05,1.13,1.2,1.27,1.34,1.41,1.48,1.55,1.62])
for i,t in enumerate(ts): S(clunk(),t,.62 if i<5 else .3,(-1)**i*.5); M(I.glock(F([72,76,79,81,84,88,91,93][i%8]+(12 if i>9 else 0)),.6,r),t,.13,(-1)**i*.4)
M(I.pad([F(41),F(48),F(57),F(60),F(64)],3.0*1.07,1.,r,1.4,.8,2200),32.5,.75); M(I.timpani(F(41),.8,r),34.0,.35)
# quiet truth
for t,d,ch in((35.4,3.1,(45,52,60,64)),(38.6,2.1,(41,53,57,64)),(40.75,1.6,(48,55,60,64)),(42.35,2.6,(43,55,59,62))): M(I.pad([F(m) for m in ch],d*1.07,.8,r,.35,.5,1100),t,.5)
tune(38.7,76,[(0,81,.5),(1,76,.4),(2,77,.5),(2.75,84,.5),(3.5,83,.4),(4.7,79,.5),(5.7,74,.4),(6.7,71,.4)],I.musicbox,.24)
S(clunk(.8),39.33,.6,-.3); S(clunk(.8),40.78,.6,.3); S(clunk(.5),42.35,.4); S(crickets(1.6,r),43.3,.12)
# judge
[S(clink(r,1900 if i%2 else 1500,.06),45.1+.5*i,.22,-.3) for i in range(5)]; walk(45.1,47.35,116,[Am],.5); S(popf(380),45.7,.45)
[S(clink(r,1700,.05),47.42+.055*i,.22) for i in range(13)]; S(whoosh(.8,r,.4),47.4,.4); M(I.glock(F(88),.9,r),48.25,.35); S(popf(520),48.25,.5); walk(48.25,49.85,116,[C],.5)
# wear it: little march, stop, reveal
q=60/126
for i in range(7):
    t=W(49.95)+i*q; RAW(I.brass(F((36,43)[i%2]),.2,.7,r,"tuba"),t,.26); [RAW(I.brass(F(m),.12,.5,r,"horn"),t+q/2,.1,.2) for m in(60,64,67)]; RAW(I.snare(.35,r),t+q/2,.18)
tune(49.95,126,[(0,84,.7),(.5,84,.5),(1,88,.7),(1.5,91,.7),(2,96,.8),(3,91,.6),(3.5,93,.6),(4,91,.7),(5,88,.6),(6,84,.6)],I.glock,.2)
S(swing_squeak(r),52.4,.18); walk(53.45,54.5,116,[Am],.45); S(whoosh(.35,r,.18),54.55,.8)
for m in(48,60,64,67,72): M(I.brass(F(m),.75,.9,r,"stab"),54.76,.17,(m-62)/30)
M(I.cymbal(.6,r),54.76,.25); [M(I.glock(F(m),.6,r),54.8+.07*i,.16) for i,m in enumerate([84,88,91,96])]; M(I.brass(F(48),.25,.8,r,"tuba"),55.55,.3)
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
c=.80; pk=np.abs(m).max(0); gr=np.minimum(1,c/np.maximum(pk,1e-9)); k=int(.004*SR); gr=uniform_filter1d(minimum_filter1d(gr,2*k+1),k); m*=gr
write_wav('mix.wav',m,16); print('LUFS',integrated(m),'TP',true_peak(m),'voice',integrated(v),'mus',integrated(mus),'fx',integrated(fx),'len',m.shape[1]/SR)
assert np.isfinite(m).all()
