import os,json,sys,numpy as np,soundfile as sf
from kokoro_onnx import Kokoro
from scipy.signal import resample_poly
L=["This island is actually a warship, and it's hiding from an entire fleet.",
"It's nineteen forty-two, and a little Dutch minesweeper is trapped in the Java Sea.",
"Japanese planes own the sky, the big warships are already at the bottom, and she's got one real gun.",
"She can't fight them. She can't outrun them. So the crew picks option three.",
"Become an island.",
"They row ashore, chop down half a jungle, and tie it to the deck.",
"Whatever still looks like a ship gets a camouflage paint job.",
"One problem. Islands don't move.",
"So all day, they sit at anchor by the shore, and the whole crew freezes under the leaves while bombers pass overhead.",
"One wave, one cigarette, one guy who really needs to sneeze, and it's over.",
"Then the sun goes down, and the island starts its engine.",
"All night, it sneaks south. And every morning, there's a brand new island that wasn't there yesterday.",
"So why does nobody notice? You see, a pilot isn't counting islands. There are thousands.",
"He's hunting for things nature never makes. Straight lines, and a long white wake.",
"Leaves break up the lines. Sitting still erases the wake.",
"And that's how, on March twentieth, a very leafy island pulls into a harbor in Australia.",
"She was the last ship to make it out of Java.",
"Today she's a museum in the Netherlands, and for the first time, she actually wants to be found."]
GAP=[.3,.06,.08,.1,.3,.05,.12,.25,.06,.32,.32,.15,.06,.08,.2,.08,.15,.0]
k=Kokoro(os.environ.get("KOKORO_DIR",".")+"/kokoro-v1.0.onnx",os.environ.get("KOKORO_DIR",".")+"/voices-v1.0.bin")
v=sys.argv[1]; sp=float(sys.argv[2])
out=[np.zeros(int(.05*24000))];t=.05;spans=[];words=[]
import os
D=os.environ.get('KOKORO_DIR','.')
for s,g in zip(L,GAP):
    x,sr=k.create(s,voice=v,speed=sp,lang="en-us")
    i=np.where(np.abs(x)>.012)[0];x=x[max(0,i[0]-240):i[-1]+1400]
    x=x*(.09/np.sqrt((x[np.abs(x)>.02]**2).mean()))
    ws=s.split(); wt=[len(k.tokenizer.phonemize(w.strip('.,?'),'en-us'))+1+(4.5 if w[-1] in '.?' else 3 if w[-1]==',' else 0) for w in ws]
    wt[-1]-=4.5; c=np.concatenate([[0],np.cumsum(wt)])/sum(wt)*len(x)/sr
    words.append([[w,round(t+float(c[i]),3)] for i,w in enumerate(ws)])
    spans.append([round(t,3),round(t+len(x)/sr,3),s]);out+=[x,np.zeros(int(g*sr))];t+=len(x)/sr+g
y=np.concatenate(out);sf.write("voice.wav",resample_poly(y,2,1),48000);json.dump(dict(spans=spans,words=words,dur=t),open("timing.json","w"))
print(v,t)
