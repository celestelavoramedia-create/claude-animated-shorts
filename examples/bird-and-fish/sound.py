"""Original score + synthesized SFX, ducked under build/voice.wav. Reads build/words.json and build/info.json -> build/mix.wav"""
import os,json,numpy as np,soundfile as sf
from scipy.signal import butter,sosfilt,fftconvolve,resample_poly
B=os.environ.get("BUILD","build"); SR=48000; W=json.load(open(B+"/words.json")); I=json.load(open(B+"/info.json")); C=I["cut"]; D=I["D"]; N=int(D*SR); rs=np.random.RandomState(7)
ids={w["line"] for w in W["words"]}; short="sunset" not in ids; off=2.3 if short else 0
def word(l,n):
    a=[w for w in W["words"] if w["line"]==l]; return a[min(n,len(a)-1)]["s"] if a else -99
f=lambda m:440*2**((m-69)/12)
def filt(x,fc,k="low"): return sosfilt(butter(2,fc,k,fs=SR,output="sos"),x,axis=0)
def put(b,x,t,g=1,pan=0):
    i=int(t*SR)
    if t<-5:return
    if i<0: x=x[-i:];i=0
    n=min(len(x),len(b)-i)
    if n<=0:return
    if x.ndim==1:x=np.stack([x*np.cos((pan+1)*np.pi/4),x*np.sin((pan+1)*np.pi/4)],1)*1.2
    b[i:i+n]+=x[:n]*g
def piano(m,d=3.,v=1.):
    t=np.arange(int(d*SR))/SR;F=f(m);x=0
    for k in range(1,8): x=x+np.sin(2*np.pi*F*k*np.sqrt(1+.0004*k*k)*t+k)*np.exp(-t*(1.0+.55*k)*(F/300)**.35)*v**(k*.25)/k**1.6
    x*=1-np.exp(-t*400); x+=filt(rs.randn(len(t)),900)*np.exp(-t*70)*.12
    return x*np.minimum(1,(d-t)*8)*.35*v
def pad(ms,d,v=1.,br=1200):
    t=np.arange(int((d+1.6)*SR))/SR;o=np.zeros((len(t),2))
    for m in ms:
        for dt,ch in((-.05,0),(.04,1),(.0,0),(.02,1)):
            p=2*np.pi*f(m+dt)*t+rs.rand()*6;o[:,ch]+=sum(np.sin(k*p)/k**1.5 for k in range(1,6))
    e=np.minimum(1,t/1.3)*np.minimum(1,np.maximum(0,(d+1.6-t)/1.6));return filt(o*e[:,None],br)*.035*v
mus=np.zeros((N+SR*4,2)); fx=np.zeros((N+SR*4,2))
# chords (MIDI), one per ~bar; sections follow the story
Dm=[50,57,62,65];Bb=[46,58,62,65];Fm=[53,57,60,65];Cc=[48,55,60,64];Gm=[43,58,62,67];Am=[45,57,60,64];Dj=[50,57,62,66];G=[43,59,62,67];A=[45,57,61,64];Bm=[47,59,62,66];FsM=[42,57,61,66]
def section(a,b,ch,step,arp,v,br=1300,bass=True,oct=12):
    if b-a<.3:return
    n=max(1,round((b-a)/ (step*8)));L=(b-a)/n;st=L/8
    for i in range(n):
        c=ch[i%len(ch)];t0=a+i*L;put(mus,pad(c[1:],L,v,br),t0)
        if bass:put(mus,piano(c[0]-(0 if c[0]<46 else 12)+12*0,3.5,.7*v),t0,.9)
        for j,k in enumerate(arp):
            if k is None:continue
            nt=c[1+k%3]+oct*(1+k//3);put(mus,piano(nt,2.6,(.55 if j%4 else .75)*v),t0+j*st+rs.rand()*.012,.8,pan=.35*np.sin(j+i))
sp=[0,None,1,None,2,None,1,None];fl=[0,1,2,3,4,3,2,1];lo=[0,None,None,None,2,None,None,None]
section(0,C["meet"],[Dm,Bb],.38,sp,.9,900)
section(C["meet"],C["lower"],[Dj,G],.36,fl,1.0,1700)
section(C["lower"],C["fine1"],[Bm,G,Dj,A],.29,fl,1.0,1600)
section(C["fine1"],C["fade"],[Bm,G],.35,lo,.8,900)
section(C["fade"],C["need"],[Gm,Dm,Bb,Am],.4,lo,.85,750,oct=0)
section(C["need"],C["letgo"],[Bb,Cc],.23,sp,.9,1300)
section(C["letgo"],C["why2"],[Dm,Bb],.37,sp,.85,1000)
g=word("why2",9)
section(C["why2"],g,[Gm],.4,lo,.7,900)
section(g,C["maybe"],[Dj,G,Bm,A],.27,fl,1.15,2400)
section(C["maybe"],C["sunset"],[G],.3,lo,.5,900)
section(C["sunset"],D-2.2,[Dj,FsM,Bm,G],.31,fl,1.1,2100)
put(mus,pad([62,66,69,74],2.2,1.3,2200),D-2.2)
for j,m in enumerate([38,50,57,62,66,69,74,78]):put(mus,piano(m,4,.75),D-2.2+j*.07,.9)
# simple melody on the emotional turns
for t0,ns in[(C["meet"],[(0,78,.7),(1.1,76,.7),(1.8,74,.8),(2.9,69,.8)]),(g,[(0,81,.9),(.7,78,.8),(1.4,74,.8)]),(C["sunset"],[(0,78,.8),(1.2,76,.7),(1.9,74,.8),(3.0,81,.8),(4.2,78,.8),(5.4,76,.7),(6.1,74,.8)])]:
    if t0==C['meet'] and 'meet' not in ids:continue
    for dt,m,v in ns:put(mus,piano(m,3.5,v),t0+dt,1.0)
# reverb
ir=rs.randn(int(2.6*SR),2)*np.exp(-np.arange(int(2.6*SR))/SR*2.4)[:,None];ir=filt(filt(ir,4200),180,"high");ir/=np.sqrt((ir**2).sum(0))
rev=lambda x,w:x+w*np.stack([fftconvolve(x[:,c],ir[:,c])[:len(x)] for c in(0,1)],1)
mus=rev(mus,.45)
# ---- SFX
def noise(d):return rs.randn(int(d*SR))
def splash(t,g=1.):
    n=noise(1.5);tt=np.arange(len(n))/SR;x=filt(filt(n,5200),500,"high")*np.minimum(1,tt*120)*np.exp(-tt*4.2)+filt(n,220)*np.exp(-tt*9)*3
    put(fx,x,t,.42*g);[bubble(t+.12+rs.rand()*.9,.5*g) for _ in range(14)]
def bubble(t,g=1.):
    d=.05+rs.rand()*.09;tt=np.arange(int(d*SR))/SR;F=380+rs.rand()*750;put(fx,np.sin(2*np.pi*(F*tt+F*3.2*tt**2))*np.sin(np.pi*tt/d)**.6,t,.10*g*(.4+rs.rand()),rs.rand()*1.4-.7)
def chime(t,ms,g=.2,dt=.06):[put(fx,piano(m,2.5,.9),t+i*dt,g*2) for i,m in enumerate(ms)]
def whoosh(t,d=.7,g=.3,up=True):
    n=noise(d);x=np.linspace(0,1,len(n));lo_=filt(n,600);hi=filt(n,3000);k=x if up else 1-x;put(fx,(lo_*(1-k)*2+hi*k)*np.sin(np.pi*x)**2,t,g)
def flap(t,g=.16):
    n=noise(.13);put(fx,filt(n,900)*np.sin(np.pi*np.linspace(0,1,len(n)))**2,t,g*2)
def thump(t,g=.5):
    tt=np.arange(int(.3*SR))/SR;put(fx,np.sin(2*np.pi*(52*tt+3*np.exp(-tt*18)*-1))*np.exp(-tt*13)*np.minimum(1,tt*300),t,g)
for i,s in enumerate(I["splash"]):splash(s["t"],([1.15,.18] if short else [1.15,.9,.8,1.,.18])[i])
def under(a,b,r=9):
    if a<0:return
    for t in np.arange(a,b,1/r):
        if rs.rand()<.75:bubble(t+rs.rand()*.1,.75)
for a,b in[(.2,C["meet"]-.2),(C["breath"]+.2,C["leap"]),(C["fine1"],C["fine2"]),(C["fine3"],C["fade"])]:under(a,b)
for a,b in[(C["meet"],C["look"]),(C["lower"],C["breath"]),(C["sunset"],C["sunset"]+3),(C["q"],C["maybe"])]:[flap(t) for t in np.arange(a,b,.46)]
for a,b in[(C["fine2"],C["fine3"]),(C["fine3"],C["fade"])]:[flap(t,.3) for t in np.arange(a+.1,b,.38)]
hit=word("look",2)
for k in range(3):thump(hit+k*.85);thump(hit+.24+k*.85,.32)
chime(hit,[86,90,93,98]);[chime(word("fade",4)+i*.13,[m],.2) for i,m in enumerate([81,85,86,88,86,85,81,78])]
for n,m in((7,74),(9,69),(9,62)):
    t=word("fade",n)+(.9 if m==62 else 0);chime(t,[m,m-1,m-3],.16,.09);whoosh(t,.6,.14,False)
for t in np.arange(C["wrong"],C["need"]-.5,1.5):thump(t,.34)
if not short:whoosh(C["need"]+.5,1.3,.3);whoosh(word("need",5)-.05,1.,.34,False);splash(word("need",5)+.42,.7);under(word("need",5)+.6,C["letgo"]-.1)
if not short:whoosh(C["meet"]-.4,.6,.25)
whoosh(word("go",1)-.05,1.7,.2);whoosh(g-.8,.85,.4);chime(g+.1,[74,78,81,86,90,93],.26,.05);splash(g+.12,.35)
chime(C["sunset"]+3.1-off,[86,90,93,98],.18);chime(word("end",6),[74,81,86],.15,.1)
fx=rev(fx,.16)
# ambience: sea + underwater rumble
tt=np.arange(len(fx))/SR;sea=filt(filt(rs.randn(len(fx),2),1500),250,"high")*(.6+.4*np.sin(2*np.pi*tt/5.3))[:,None]*.05;rum=filt(rs.randn(len(fx),2),130)*.28
uw=np.zeros(len(tt))
for a,b in[(.15,C["meet"]-.1),(C["breath"]+.15,C["leap"]),(C["fine1"],C["fine2"]),(word("need",5)+.35,C["letgo"])]:
    if a<0:continue
    uw[(tt>=a)&(tt<b)]=1
k=int(.12*SR);uw=np.convolve(uw,np.ones(k)/k,"same")[:,None]
amb=sea*(1-uw)+rum*uw; mus=mus*(1-uw)+filt(mus,900)*uw*1.25
vo,sr=sf.read(B+"/voice.wav");vo=resample_poly(vo,2,1);v=np.zeros(len(fx));v[:len(vo)]=vo[:len(v)]
v=filt(v,75,"high");env=np.sqrt(np.convolve(v**2,np.ones(4800)/4800,"same"));v=v/np.maximum(1,(np.maximum(env,1e-6)/.11)**.35)
duck=np.convolve(np.clip(env/.05,0,1),np.hanning(14400)/np.hanning(14400).sum(),"same")
rms=lambda x:np.sqrt((x**2).mean()); mus*=.085/rms(mus); v*=.115/rms(v[np.abs(v)>.01])
m=mus*(1-.5*duck)[:,None]+fx*.62*(1-.3*duck)[:,None]+amb*.8+v[:,None]*1.35
m=m[:N];m[-int(1.2*SR):]*=np.linspace(1,0,int(1.2*SR))[:,None]**.8
m=np.tanh(m*1.1)/1.1;sf.write(B+"/mix.wav",m/np.abs(m).max()*.9,SR,subtype="PCM_24")
print("voice/bed dB while speaking:",20*np.log10(rms((v*1.35)[:N][duck[:N]>.6])/rms((m-v[:N,None]*1.35)[duck[:N]>.6])))
