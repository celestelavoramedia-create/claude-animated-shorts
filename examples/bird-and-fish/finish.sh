#!/bin/sh
# mux frames + mix, write captions.srt
set -e
B=${BUILD:-build}; O=${OUT:-bird-and-fish}; export B O
G=$(ffmpeg -hide_banner -i $B/mix.wav -af ebur128 -f null - 2>&1 | grep 'I:' | tail -1 | awk '{print -14-$2}')
ffmpeg -y -loglevel error -framerate 30 -i $B/frames/%05d.jpg -i $B/mix.wav -map 0:v -map 1:a -vf format=yuv420p -c:v libx264 -preset veryfast -crf 20 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -af "volume=${G}dB,alimiter=limit=0.84:level=false" -ar 48000 -c:a aac -b:a 256k -shortest -movflags +faststart $O.mp4
python3 - <<'P'
import json,os
W=json.load(open(os.environ['B']+'/words.json'))['words'];o=[];c=[]
def fl():
    global c
    if c:o.append(c);c=[]
for w in W:
    if c and (c[0]['line']!=w['line'] or len(' '.join(x['w'] for x in c))>30):fl()
    c.append(w)
    if w['w'][-1] in '.?!' :fl()
fl();T=lambda s:'%02d:%02d:%02d,%03d'%(s//3600,s//60%60,s%60,round(s%1*1000)%1000)
open('captions.srt' if os.environ['O']=='bird-and-fish' else os.environ['O']+'.srt','w').write('\n'.join(f"{i+1}\n{T(c[0]['s'])} --> {T(c[-1]['e'])}\n{' '.join(x['w'] for x in c)}\n" for i,c in enumerate(o)))
P
