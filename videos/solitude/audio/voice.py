"""Join the per-line narration (tts.mjs output folder in argv[1]) -> voice.wav (48 kHz) and words.json. Word times come from the voice model."""
import json,sys,numpy as np
from scipy.signal import resample_poly
from scipy.io import wavfile
SR=48000; GAP=dict(hook=.22,press=.75,rules=.32,pain=.55,skip=.45,gallery=.3,expect=.3,wrong=.5,same=.35,chair=.5,calm=.6,treat=.45,cup=.5)
out=[np.zeros(int(.06*SR))]; t=.06; words=[]
for id,txt in json.load(open('lines.json')):
    x=np.fromfile(f'{sys.argv[1]}/{id}.f32','<f4'); e=np.convolve(np.abs(x),np.ones(240)/240,'same'); on=np.where(e>.008)[0]
    a=max(0,on[0]-480); x=x[a:on[-1]+1200]; T=json.load(open(f'{sys.argv[1]}/{id}.json')); W=txt.split(); assert len(T)==len(W),id
    words+=[dict(w=w,line=id,s=round(t+max(0,p-a/24000),3),e=round(t+q-a/24000,3)) for w,(p,q) in zip(W,T)]
    y=resample_poly(x,2,1); n=int(GAP.get(id,0)*SR); out+=[y,np.zeros(n)]; t+=(len(y)+n)/SR
v=np.concatenate(out+[np.zeros(int(1.3*SR))]); wavfile.write('voice.wav',SR,(v/np.abs(v).max()*30000).astype(np.int16))
json.dump(dict(dur=round(len(v)/SR,3),words=words),open('words.json','w'),indent=0); print(len(v)/SR)
for id in dict.fromkeys(w['line'] for w in words): print(id,' '.join(f"{w['w']}@{w['s']:.2f}" for w in words if w['line']==id))
