"""Narration: Kokoro TTS with exact word times read from the model's own duration predictor.
KOKORO_DIR=<folder with the onnx + voices> python say.py af_heart 1.12   ->  voice.wav (48 kHz), timing.json"""
import json, os, re, sys
import numpy as np, onnx, onnxruntime as ort, soundfile as sf
from kokoro_onnx.tokenizer import Tokenizer
from scipy.signal import resample_poly
L=["Look closely. This is not an island. It's a warship, hiding from an entire fleet.",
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
# pause after each line (s): short inside a thought, longer before a turn
GAP = [0.361, .1, .16, .2, .42, .1, .2, .36, .12, .46, .45, .22, .1, .14, .3, .14, .3, 0]
D = os.environ.get("KOKORO_DIR", "."); SR = 24000; HOP = 600
m = onnx.load(D + "/kokoro-v1.0.onnx"); m.graph.output.append(onnx.helper.make_tensor_value_info("/encoder/Clip_output_0", onnx.TensorProto.FLOAT, None))
S = ort.InferenceSession(m.SerializeToString()); V = np.load(D + "/voices-v1.0.bin"); tk = Tokenizer(); voice, speed = V[sys.argv[1]], float(sys.argv[2])
out, t, spans, words = [np.zeros(int(.12 * SR))], .12, [], []
for s, g in zip(L, GAP):
    ph = re.sub(r"(?<=[^ ])ðə(?= )", " ðə", tk.phonemize(s, "en-us").replace("ðɛɹˌɑːɹ", "ðɛɹ ˌɑːɹ").replace("ˌaʊɾəv", "ˌaʊɾ əv").replace("təbi ", "tə bi ")); tok = tk.tokenize(ph); ph = "".join(c for c in ph if c in tk.vocab); assert len(ph) == len(tok)
    au, du = S.run(None, {"tokens": np.array([[0, *tok, 0]]), "style": voice[len(tok)].astype(np.float32), "speed": np.array([speed], np.float32)})
    au, du = au.squeeze(), du.squeeze(); edge = np.concatenate([[0], np.cumsum(du)]) * HOP; assert abs(edge[-1] - len(au)) < 2 * HOP, (edge[-1], len(au))
    nz = np.where(np.abs(au) > .006)[0]; a, b = max(0, nz[0] - 360), min(len(au), nz[-1] + 1900)
    x = au[a:b].astype(float); f = int(.006 * SR); x[:f] *= np.linspace(0, 1, f); r = int(.05 * SR); x[-r:] *= np.linspace(1, 0, r) ** 2
    x *= .085 / np.sqrt((x[np.abs(x) > .02] ** 2).mean())
    ws, starts = s.split(), [i for i, c in enumerate(ph) if c != " " and (i == 0 or ph[i - 1] == " ") and c not in ".,?!"]; ends = [next((j for j in range(i, len(ph)) if ph[j] in " .,?!"), len(ph)) for i in starts]
    assert len(ws) == len(starts), (s, ph, len(ws), len(starts))
    words.append([[w, round(t + max(0, edge[i + 1] - a) / SR, 3), round(t + min(b - a, edge[e + 1] - a) / SR, 3)] for w, i, e in zip(ws, starts, ends)])
    spans.append([round(t, 3), round(t + len(x) / SR, 3), s]); out += [x, np.zeros(int(g * SR))]; t += len(x) / SR + g
sf.write("voice.wav", resample_poly(np.concatenate(out), 2, 1), 48000, "PCM_24"); json.dump(dict(spans=spans, words=words, dur=t), open("timing.json", "w")); print(sys.argv[1], round(t, 2), "s")
