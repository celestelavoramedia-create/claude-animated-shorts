# Three character voices (Kokoro-82M, Apache-2.0) speaking Tagalog from the pronunciations in lines.py, then the film timing that fits them.
# python voice.py <kokoro.onnx> <voices dir>   needs: numpy onnxruntime kokoro-onnx(vocabulary file only) + ffmpeg
# writes out/narration.wav and src/timing.json
import json, os, subprocess, sys, wave, numpy as np, onnxruntime as ort, importlib.util
from lines import L
H = os.path.dirname(os.path.abspath(__file__)); SR = 48000; FPS = 24; story = json.load(open(H + "/../src/story.json")); ls = story["lines"]
V = json.load(open(os.path.dirname(importlib.util.find_spec("kokoro_onnx").origin) + "/config.json"))["vocab"]; net = ort.InferenceSession(sys.argv[1])
vf = lambda n: np.fromfile(f"{sys.argv[2]}/{n}.bin", np.float32).reshape(-1, 1, 256)
CAST = {  # voice blend, speed, pitch in semitones, level
    "mika": (0.55 * vf("af_heart") + 0.45 * vf("af_bella"), 1.22, 1.2, 1.0),
    "mama": (vf("ef_dora"), 0.96, -1.6, 1.05), "kuya": (vf("em_alex"), 1.06, -0.8, 1.0) }
MOOD = {4: (1.05, 1.2, 1.1), 7: (.92, 0, 1), 15: (1.0, 1.8, 1.12), 16: (.97, -.4, .85), 18: (.95, -.3, .85), 20: (.88, .2, .9), 22: (.95, .5, 1), 24: (.9, 0, 1), 25: (.86, 0, 1), 10: (.9, -1.2, 1), 14: (.95, -.5, .95)}  # speed, pitch, level per line
def ff(x, af):
    return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", "24000", "-ac", "1", "-i", "-", "-af", af, "-f", "f32le", "-ar", str(SR), "-ac", "1", "-"], input=x.astype("<f4").tobytes(), capture_output=True, check=True).stdout, "<f4")
def speak(who, ph, i):
    v, sp, pi, lv = CAST[who]; a, b, c = MOOD.get(i, (1, 0, 1)) if not (i in (16, 24) and who == "mika") else (1, 0, .95); ids = [V[q] for q in ph if q in V]
    x = net.run(None, {"input_ids": np.array([[0, *ids, 0]], np.int64), "style": v[len(ids)].astype(np.float32), "speed": np.array([sp * a], np.float32)})[0].ravel()
    x = ff(x, f"rubberband=pitch={2 ** ((pi + b) / 12):.5f}:pitchq=quality,highpass=f=80,acompressor=threshold=-22dB:ratio=3:attack=8:release=120")
    e = np.convolve(np.abs(x), np.ones(480) / 480, "same"); w = np.where(e > .012 * (e.max() / .15))[0]; x = x[max(0, w[0] - 1200):w[-1] + 2600].copy(); x[:240] *= np.linspace(0, 1, 240); x[-1400:] *= np.linspace(1, 0, 1400)
    return x / np.sqrt((x[np.abs(x) > .02] ** 2).mean()) * .13 * lv * c
K = story["scale"]; real, prev, amap, caps, place = 0.0, 0.0, [], {}, []
GAP = {15: 1.15, 10: .35, 23: .3}  # seconds held before a line (15 = the PAK)
for i, l in enumerate(ls):
    a, b = l["t"]; segs = [q for q in L if q[0] == i]; gap = GAP.get(i, max(.1, (a - prev) * K * .7)) if i else 0.06; st = real + gap; amap.append([a if i else 0.06, st]); nc = len(l["c"])
    if not segs: real = st + .85; amap.append([b, real]); prev = b; continue
    clips = [speak(q[1], q[3], i) for q in segs]; t = st; starts = []
    # captions: one voice shares all lines of text by length; two voices: the last caption belongs to the second speaker
    groups = [list(range(nc))] if len(segs) == 1 else [list(range(nc - 1)), [nc - 1]]
    tot = sum(len(c) for c in clips) / SR + .16 * (len(clips) - 1)
    for q, c, g in zip(segs, clips, groups):
        n = [len([ch for ch in l["c"][j] if ch.isalnum()]) + 2 for j in g]; u = t
        for w in n: starts.append(u); u += len(c) / SR * w / sum(n)
        place.append((t, q[1], q[2], c)); t += len(c) / SR + .16
    real = st + tot; amap.append([b, real]); caps[i] = [round(a + (s - st) / tot * (b - a), 3) for s in starts]; prev = b
end = real + 1.35; amap = [[0, 0]] + amap + [[story["end"], end]]; N = int(end * SR); out = np.zeros(N); env = {w: np.zeros(int(end * FPS) + 2) for w in CAST}
for t, who, cam, c in place:
    i = int(t * SR); c = c[:N - i]; out[i:i + len(c)] += c
    if cam:
        r = np.sqrt(np.convolve(c ** 2, np.ones(1600) / 1600, "same"))
        for f in range(int(t * FPS), min(len(env[who]), int((t + len(c) / SR) * FPS) + 1)): env[who][f] = max(env[who][f], min(1, r[min(len(r) - 1, max(0, int((f / FPS - t) * SR)))] / .2))
rm = np.zeros(N)
for d, g in ((.019, .1), (.037, .07), (.058, .045)): n = int(d * SR); rm[n:] += out[:-n] * g
out = np.clip(out + rm, -.98, .98); os.makedirs(H + "/../out", exist_ok=True); w = wave.open(H + "/../out/narration.wav", "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype("<i2").tobytes()); w.close()
json.dump({"end": round(end, 3), "map": [[round(a, 3), round(b, 3)] for a, b in amap], "caps": caps, "env": {k: [round(float(x), 2) for x in v] for k, v in env.items()}}, open(H + "/../src/timing.json", "w"))
print("total", round(end, 2), "s"); print([(i, round((q[1] - p[1]) / max(.01, (q[0] - p[0]) * K), 2)) for i, (p, q) in enumerate(zip(amap, amap[1:]))])
