"""CUT=30 BUILD=build30 gives the 30 s version. Narration + word timings. usage: voice.py <kokoro_dir> <zipformer_dir>  -> build/voice.wav, build/words.json"""
import os,sys,json,re,difflib,numpy as np,soundfile as sf
from concurrent.futures import ThreadPoolExecutor
from kokoro_onnx import Kokoro
import sherpa_onnx
from scipy.signal import resample_poly
K,A=sys.argv[1:3]
# (id, text, pause after, speed)
L=[
("hook","This bird is drowning. On purpose.",.45,.92),
("why","Because the one it loves... lives down here.",.7,.92),
("meet","They met at the edge of the world, where the water touches the sky.",.35,.97),
("look","One look. That was it.",.55,.92),
("lower","Every day, the bird flew a little lower. And the fish swam a little higher.",.4,.98),
("breath","The bird learned to hold its breath.",.3,.96),
("leap","The fish learned to leap, and pretend the air didn't hurt.",.45,.96),
("fine1","I'm fine, said the bird.",.3,.92),
("fine2","I'm fine, said the fish.",.4,.92),
("fine3","Nobody was fine.",.65,.86),
("fade","They gave up a song. Then a color. Then another. Until there was almost nothing left to love.",.6,.93),
("wrong","And here's the cruel part. Nobody was wrong.",.4,.93),
("need","A bird needs the sky. A fish needs the sea.",.6,.92),
("letgo","So one evening, they did the hardest thing love can ask.",.45,.92),
("go","They let go.",1.3,.82),
("why2","Not because the love ran out. Because the air did.",.75,.9),
("q","So, if a bird falls in love with a fish, where do they live?",.55,.93),
("maybe","Maybe nowhere.",.6,.85),
("sunset","But every sunset, right where the water touches the sky, look closely.",.9,.92),
("end","Some loves never get a home. They get a horizon.",2.6,.86),
]
SHORT=[
("hook","This bird is drowning. On purpose.",.25,.95),
("why","Because the one it loves... lives down here.",.25,.96),
("lower","Every day, the bird flew a little lower. And the fish swam a little higher.",.3,1.04),
("fine1","I'm fine, said the bird.",.2,.96),
("fine2","I'm fine, said the fish.",.25,.96),
("fine3","Nobody was fine.",.4,.9),
("fade","They gave up a song. Then a color. Until there was nothing left to love.",.35,1.0),
("letgo","So they did the hardest thing love can ask.",.25,.97),
("go","They let go.",.6,.86),
("why2","Not because the love ran out. Because the air did.",.55,.96),
("end","Some loves never get a home. They get a horizon.",1.2,.9),
]
if os.environ.get("CUT")=="30": L=SHORT
B=os.environ.get("BUILD","build"); os.makedirs(B,exist_ok=True)
k=Kokoro(K+"/kokoro-v1.0.onnx",K+"/voices-v1.0.bin")
def syn(l):
    a,sr=k.create(l[1],voice="af_heart",speed=l[3],lang="en-us")
    n=np.where(np.abs(a)>.008)[0]; return a[max(0,n[0]-600):n[-1]+2400]
with ThreadPoolExecutor(2) as ex: au=list(ex.map(syn,L))
sr=24000; import glob
g=lambda p:glob.glob(f"{A}/{p}-epoch-99-avg-1.onnx")[0]
rec=sherpa_onnx.OfflineRecognizer.from_transducer(encoder=g("encoder"),decoder=g("decoder"),joiner=g("joiner"),tokens=A+"/tokens.txt",num_threads=4)
norm=lambda w:re.sub(r"[^a-z']","",w.lower())
t=.25; out=[np.zeros(int(t*sr))]; words=[]; lines=[]
for (i,txt,p,_),a in zip(L,au):
    s=rec.create_stream(); pad=np.zeros(4800)
    s.accept_waveform(16000,resample_poly(np.concatenate([pad,a,pad]),2,3).astype("float32")); rec.decode_stream(s)
    hw=[]
    for tok,ts in zip(s.result.tokens,s.result.timestamps):
        if tok[0] in " ▁" or not hw: hw.append([norm(tok),ts-.2])
        else: hw[-1][0]+=norm(tok)
    W=txt.split(); st=[None]*len(W); D=len(a)/sr
    for b in difflib.SequenceMatcher(None,[norm(w) for w in W],[h[0] for h in hw]).get_matching_blocks():
        for j in range(b.size): st[b.a+j]=max(0,hw[b.b+j][1]-.04)
    st[0]=0.; miss=[W[j] for j in range(len(W)) if st[j] is None]
    kn=[j for j in range(len(W)) if st[j] is not None]
    st=np.interp(range(len(W)+0),kn+[len(W)],[st[j] for j in kn]+[D])
    for j,w in enumerate(W):
        e=st[j+1] if j+1<len(W) else D
        words.append(dict(w=w,s=round(t+st[j],3),e=round(t+min(e,st[j]+.9),3),line=i))
    lines.append(dict(id=i,s=round(t,3),e=round(t+D,3))); print(f"{t:6.2f} {D:5.2f} {i:7} heard: {s.result.text}  miss={miss}")
    out+=[a,np.zeros(int(p*sr))]; t+=(len(a)+int(p*sr))/sr
v=np.concatenate(out); sf.write(B+"/voice.wav",v/np.abs(v).max()*.85,sr)
json.dump(dict(duration=round(t,3),words=words,lines=lines),open(B+"/words.json","w"),indent=0); print("total",t)
