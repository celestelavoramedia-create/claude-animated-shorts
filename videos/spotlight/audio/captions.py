"""words.json + voice.wav -> captions.ass (hard-swapped word captions). Re-aligns the 'shirt' line in two halves around its pause."""
import json,re,numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
from pocketsphinx import Decoder
W=json.load(open('words.json'));sr,v=wavfile.read('voice.wav')
D=Decoder(lm=None,loglevel='FATAL')
for w,p in {"manilow's":"M AE N IH L OW Z","barry":"B AE R IY"}.items():
    if D.lookup_word(w) is None: D.add_word(w,p,True)
S=[w for w in W if w['line']=='shirt']
for part,a,b in((S[:4],4.50,5.75),(S[4:13],5.85,8.62),(S[13:],8.55,10.68)):
    x=resample_poly(v[int(a*sr):int(b*sr)].astype(float),1,3).clip(-32768,32767).astype(np.int16)
    D.set_align_text(' '.join(w['w'].lower() for w in part));D.start_utt();D.process_raw(x.tobytes(),full_utt=True);D.end_utt()
    seg=[s for s in (D.seg() or []) if s.word[0] not in '<[']
    if len(seg)!=len(part): print('kept estimate:',[w['w'] for w in part]);continue
    for w,s in zip(part,seg): w['s'],w['e']=round(a+s.start_frame/100,3),round(a+(s.end_frame+1)/100,3)
print([(w['w'],w['s']) for w in S]); json.dump(W,open('words.json','w'),indent=0)
# display tokens with punctuation; "T-shirt" is two aligned words
T=[];i=0
for id,t in json.load(open('lines.json')):
    for d in t.split():
        k=len(re.findall(r"[A-Za-z']+",d));T.append([d,W[i]['s'],W[i+k-1]['e'],id]);i+=k
assert i==len(W)
G=[]
for d,s,e,id in T:
    g=G[-1] if G else None
    # glue very short words together (max 14 letters), never across punctuation or lines
    if g and g[3]==id and g[0][-1] not in ',.?' and (g[2]-g[1]<.2) and len(g[0])+1+len(d)<=14: g[0]+=' '+d;g[2]=e
    else: G.append([d,s,e,id])
f=lambda t:f"0:{int(t//60):02d}:{t%60:05.2f}"
o="""[Script Info]
PlayResX: 1080
PlayResY: 1920
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, OutlineColour, BackColour, Bold, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV
Style: W,Inter Black,112,&H00FFFFFF,&H000D080B,&H80000000,0,1,11,3,5,40,40,0
[Events]
Format: Layer, Start, End, Style, Text
"""
for j,(d,s,e,id) in enumerate(G):
    n=G[j+1][1] if j+1<len(G) else 56.1
    end=n if n-e<.35 else e+.25
    o+=f"Dialogue: 0,{f(s)},{f(end)},W,{{\\pos(540,1490)}}{d.rstrip(',.')}\n"
open('captions.ass','w').write(o);print(len(G),'captions; shortest',min(b[1]-a[1] for a,b in zip(G,G[1:])))
