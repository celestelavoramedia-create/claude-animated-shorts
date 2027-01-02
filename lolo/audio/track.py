# Lays spoken phrases out along the story: writes out/narration.wav and src/timing.json (captions, mouths and scenes follow it).
import json, os, wave, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); SR = 48000; S = json.load(open(H + "/../src/story.json")); ls = S["lines"]; FPS = S["fps"]
def build(units, room=0.0):
    """units: story line -> [(sound, caption start times inside it, pause after)]"""
    t, L, place = 0.0, [], []
    for i, l in enumerate(ls):
        t += l["gap"]; s = t; caps = []
        for x, starts, pause in units.get(i, []): caps += [round(t + c, 3) for c in starts]; place.append((t, l["who"], l.get("cam", 0), x)); t += len(x) / SR + pause
        t += l.get("hold", 0); assert len(caps) == len(l["c"]), i; L.append({"s": round(s, 3), "e": round(t, 3), "caps": caps})
    end = t + .6; N = int(end * SR); out = np.zeros(N); env = {w: np.zeros(int(end * FPS) + 2) for w in ("bea", "lola", "rider")}
    for a, who, cam, x in place:
        i = int(a * SR); x = x[:N - i]; out[i:i + len(x)] += x
        if cam:
            r = np.sqrt(np.convolve(x ** 2, np.ones(1600) / 1600, "same"))
            for f in range(int(a * FPS), min(len(env[who]), int((a + len(x) / SR) * FPS) + 1)): env[who][f] = max(env[who][f], min(1, r[min(len(r) - 1, max(0, int((f / FPS - a) * SR)))] / .2))
    rm = np.zeros(N)
    for d, g in ((.019, .09), (.037, .06), (.058, .04)): n = int(d * SR); rm[n:] += out[:-n] * g * room
    out = np.clip(out + rm, -.98, .98); os.makedirs(H + "/../out", exist_ok=True); w = wave.open(H + "/../out/narration.wav", "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype("<i2").tobytes()); w.close()
    json.dump({"end": round(end, 3), "lines": L, "env": {k: [round(float(x), 2) for x in v] for k, v in env.items()}}, open(H + "/../src/timing.json", "w")); print("total", round(end, 1), [(i, q["s"], round(q["e"] - q["s"], 1)) for i, q in enumerate(L)])
