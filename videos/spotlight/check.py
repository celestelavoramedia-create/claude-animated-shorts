"""python3 check.py film.mp4 -> frame count, dark/bright frames, one-frame spikes, frozen stretches (decodes to small grey frames)."""
import subprocess,sys,numpy as np
b=subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-i',sys.argv[1],'-an','-vf','scale=180:320','-pix_fmt','gray','-f','rawvideo','pipe:1'],capture_output=True,check=True).stdout
a=np.frombuffer(b,np.uint8).reshape(-1,320*180).astype(np.int16); assert len(a)
v=a.mean(1); d=np.abs(np.diff(a,axis=0)).mean(1)
print(len(a),'frames, brightness',v.min().round(1),'to',v.max().round(1)); print('dark/bright',[i for i,x in enumerate(v) if x<8 or x>225])
print('one-frame spikes',[i for i in range(1,len(v)-1) if d[i-1]>12 and d[i]>12 and np.abs(a[i+1]-a[i-1]).mean()<.5*min(d[i-1],d[i])])
run=0; fr=[]
for i,x in enumerate(d):
    run=run+1 if x<.02 else 0
    if run==9: fr.append(i-8)
print('frozen 0.3 s+ from',fr)
