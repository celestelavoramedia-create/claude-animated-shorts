"""words.json -> captions.ass (hard-swapped word captions)."""
import json,re,numpy as np
W=json.load(open('words.json'))
# display tokens with punctuation; "T-shirt" is two aligned words
END=json.load(open('warp.json'))[-1][1]-.05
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
    n=G[j+1][1] if j+1<len(G) else END
    end=n if n-e<.35 else e+.25
    o+=f"Dialogue: 0,{f(s)},{f(end)},W,{{\\pos(540,1490)}}{d.rstrip(',.')}\n"
open('captions.ass','w').write(o);print(len(G),'captions; shortest',min(b[1]-a[1] for a,b in zip(G,G[1:])))
