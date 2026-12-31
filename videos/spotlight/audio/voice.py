"""Trim + join the per-line narration (f32 24 kHz in argv[1]) -> voice.wav (48k) and words.json (word times)."""
import json,re,sys,numpy as np
from scipy.signal import resample_poly
from scipy.io import wavfile
from pocketsphinx import Decoder
L=json.load(open('lines.json')); SR=48000
GAP=dict(hook=.42,shirt=.12,send=.12,eyes=.3,ask=.22,half=.3,room=.28,quarter=.4,brain=.18,others=.5,blind=.3,books=.35,judge=.3,wear=.45)
D=Decoder(lm=None,loglevel='FATAL')
ALT={"manilow's":"M AE N IH L OW Z","t":"T IY","barry":"B AE R IY","cornell":"K AO R N EH L","psychologists":"S AY K AA L AH JH IH S T S","nineties":"N AY N T IY Z"}
for w,p in ALT.items():
    if D.lookup_word(w) is None: D.add_word(w,p,True)
for w in {w for _,t in L for w in re.findall(r"[a-z']+",t.lower().replace('-',' '))}:
    if D.lookup_word(w) is None: print('NOT IN DICT',w)
out=[np.zeros(int(.06*SR))]; t=.06; words=[]
for id,txt in L:
    x=np.fromfile(f'{sys.argv[1]}/{id}.f32','<f4')
    e=np.convolve(np.abs(x),np.ones(240)/240,'same'); on=np.where(e>.008)[0]; x=x[max(0,on[0]-480):on[-1]+1200]
    x16=(resample_poly(x,2,3)/np.abs(x).max()*20000).astype(np.int16)
    toks=re.findall(r"[A-Za-z']+",txt.replace('-',' ')); low=[w.lower() for w in toks]
    seg=[]
    try:
        D.set_align_text(' '.join(low)); D.start_utt(); D.process_raw(x16.tobytes(),full_utt=True); D.end_utt()
        seg=[(s.word,s.start_frame/100,(s.end_frame+1)/100) for s in D.seg() if not s.word.startswith('<') and not s.word.startswith('[')]
    except Exception as ex: print(id,ex)
    ok=len(seg)==len(toks)
    if not ok:
        c=np.cumsum([0]+[len(w)+1 for w in low])/sum(len(w)+1 for w in low)*len(x)/24000
        seg=[(w,c[i],c[i+1]) for i,w in enumerate(low)]
    words+=[dict(w=w,line=id,s=round(t+a,3),e=round(t+b,3)) for w,(_,a,b) in zip(toks,seg)]
    print(id,'ok' if ok else 'ESTIMATED',round(t,2),[f'{w}@{t+a:.2f}' for w,(_,a,b) in zip(toks,seg)])
    y=resample_poly(x,2,1); n=int(GAP.get(id,0)*SR); out+=[y,np.zeros(n)]; t+=(len(y)+n)/SR
v=np.concatenate(out+[np.zeros(int(.9*SR))]); 
wavfile.write('voice.wav',SR,(v/np.abs(v).max()*30000).astype(np.int16)); json.dump(words,open('words.json','w'),indent=0); print('dur',len(v)/SR)
