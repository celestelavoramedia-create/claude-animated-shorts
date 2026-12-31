"""Trim + join the per-line narration (from tts.mjs, folder in argv[1]) -> voice.wav (48k) and words.json (word times)."""
import json,re,sys,numpy as np
from scipy.signal import resample_poly
from scipy.io import wavfile
L=json.load(open('lines.json')); SR=48000
GAP=dict(hook=.5,shirt=.25,send=.22,eyes=.35,ask=.3,half=.35,room=.32,quarter=.45,brain=.3,others=.55,blind=.4,books=.45,judge=.38,wear=.5)
out=[np.zeros(int(.06*SR))]; t=.06; words=[]
for id,txt in L:
    x=np.fromfile(f'{sys.argv[1]}/{id}.f32','<f4')
    e=np.convolve(np.abs(x),np.ones(240)/240,'same'); on=np.where(e>.008)[0]; x=x[max(0,on[0]-480):on[-1]+1200]
    x0=max(0,on[0]-480)/24000; toks=[]; seg=[]
    for w,(p,q) in zip(txt.split(),json.load(open(f'{sys.argv[1]}/{id}.json'))):
        ps=re.findall(r"[A-Za-z']+",w); cut=[p+(q-p)*c for c in ((0,.42,1) if len(ps)==2 else (0,1))]
        for w_,c0,c1 in zip(ps,cut,cut[1:]): toks.append(w_); seg.append((w_,max(0,c0-x0),c1-x0))
    words+=[dict(w=w,line=id,s=round(t+a,3),e=round(t+b,3)) for w,(_,a,b) in zip(toks,seg)]
    print(id,round(t,2),[f'{w}@{t+a:.2f}' for w,(_,a,b) in zip(toks,seg)])
    y=resample_poly(x,2,1); n=int(GAP.get(id,0)*SR); out+=[y,np.zeros(n)]; t+=(len(y)+n)/SR
v=np.concatenate(out+[np.zeros(int(.9*SR))]); 
wavfile.write('voice.wav',SR,(v/np.abs(v).max()*30000).astype(np.int16)); json.dump(words,open('words.json','w'),indent=0); print('dur',len(v)/SR)

# time warp: picture and score were built on words_v1.json; map each story beat to where it falls in this reading
V1=json.load(open('words_v1.json')); assert len(V1)==len(words)
KEY=dict(hook=['science','nobody'],shirt=['hand','face'],send=['into'],eyes=['burning'],ask=['pull','how'],quarter=['less'],brain=['spotlight','star'],others=['everybody'],books=['books','songs','all+1'],judge=['two','by',"they're"],wear=['wear'],twist=['did',"he's",'his'])
A=[(0,0)];seen={}
for a,b in zip(V1,words):
    w=b['w'].lower();k=(b['line'],w);seen[k]=seen.get(k,0)+1
    first=not any(x[2:]==(b['line'],) for x in A)
    ks=KEY.get(b['line'],[])
    if first or (w in ks and seen[k]==1) or (w+'+1' in ks and seen[k]==2): A.append((a['s'],b['s'],b['line']))
end=len(v)/SR; A=[x[:2] for x in A]+[(56.15,round(end,3))]
json.dump(A,open('warp.json','w')); print('ratios',[round((q[1]-p[1])/(q[0]-p[0]),2) for p,q in zip(A[1:],A[2:])])
