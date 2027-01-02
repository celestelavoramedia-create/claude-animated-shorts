# Generated voices (Kokoro-82M, Apache-2.0) for Bea, Lola and the rider, and the film timing that fits them.
# python voice.py <kokoro.onnx> <voices dir>   needs numpy onnxruntime kokoro-onnx ffmpeg; writes out/narration.wav and src/timing.json
import json, os, subprocess, sys, wave, numpy as np, onnxruntime as ort, importlib.util
H = os.path.dirname(os.path.abspath(__file__)); SR = 48000; S = json.load(open(H + "/../src/story.json")); ls = S["lines"]; FPS = S["fps"]
V = json.load(open(os.path.dirname(importlib.util.find_spec("kokoro_onnx").origin) + "/config.json"))["vocab"]; net = ort.InferenceSession(sys.argv[1])
vf = lambda n: np.fromfile(f"{sys.argv[2]}/{n}.bin", np.float32).reshape(-1, 1, 256)
CAST = {"bea": (.7 * vf("af_heart") + .3 * vf("af_bella"), .95, .4, 1.0), "lola": (.75 * vf("ef_dora") + .25 * vf("bf_emma"), .80, -2.6, 1.05), "rider": (.7 * vf("em_alex") + .3 * vf("pm_alex"), .90, -.2, 1.0)}  # blend, speed, semitones, level
# story line: phrases (caption numbers, pronunciation, pause after). Edit the IPA (stress mark before the vowel) to fix a word.
P = {0: [([0], "tatlˈoŋ taˈon naŋ patˈaj si lˈolo.", .45), ([1], "kaɡabˈi…", .4), ([2], "naɡɾiplˈaj sijˈa kaj lˈola.", 0)],
  1: [([0, 1], "ɡabˈi ɡabˈi, tˈinetekst ni lˈola aŋ lˈuma nˈijaŋ nˈambeɾ.", .5), ([2], "lˈaɡiŋ paɾˈeho.", 0)],
  2: [([0], "kumˈain ka na bˈa?", 0)],
  3: [([0], "walˈaŋ sumasaɡˈot.", .6), ([1], "haŋɡˈaŋ kaɡabˈi.", 0)],
  5: [([0], "nanlamˈiːɡ akˈo.", .7), ([1], "si lˈola, ŋˈumitˈi laŋ.", 0)],
  6: [([0], "kinabukˈasan,", .25), ([1], "tatlˈoŋ plˈato aŋ inihˈain nijˈa.", .55), ([2], "dˌɑːlɑwˈɑ laŋ kamˈi, sa bˈɑːhaj.", 0)],
  7: [([0], "lˈola, pˈaɾa kanˈino po jˈan?", 0)], 8: [([0], "inimbitˈa ko sijˈa.", 0)],
  9: [([0], "ˈalas ˈottso.", .7), ([1], "maj kumatˈok.", 0)],
  10: [([0], "isˈaŋ delˈiveɾi ɾˈajdeɾ.", .5), ([1], "basˈaŋ basˈa.", .5), ([2], "hˈawak aŋ sˈelfon.", 0)],
  11: [([0, 1], "sa ˈakin na po napuntˈa aŋ nˈambeɾ na tˈo.", .5), ([2, 3], "isˈaŋ taˈon ko na poŋ nabˈabasa aŋ maŋˈa tˈekst njˈo.", 0)],
  12: [([0, 1], "bˈakit ŋajˈon ka laŋ sumaɡˈot?", 0)],
  13: [([0], "walˈa na po akˈoŋ nˈanaj.", .6), ([1, 2, 3], "kajˈo na laŋ po aŋ naɡtatanˈoŋ kuŋ kumˈain na akˈo.", 0)],
  14: [([0, 1], "alˈam koŋ hindˈi ikˈaw aŋ asˈawa ko, ˈiho.", .6), ([2, 3], "hindˈi maɾˈunoŋ maɡ pˈo jˈon.", 0)],
  15: [([0], "kumˈain ka na bˈa?", .7), ([1], "juŋ totoˈo.", 0)], 16: [([0], "hindˈi pˈa po.", 0)]}
MOOD = {2: (.95, .3, .9), 5: (.95, -.3, .95), 8: (.95, 0, .95), 9: (.95, -.3, .95), 12: (.97, .2, .95), 13: (.93, -.4, .9), 15: (.93, 0, 1), 16: (.85, -.4, .85)}  # speed, pitch, level
def speak(who, ph, i):
    v, sp, pi, lv = CAST[who]; a, b, c = MOOD.get(i, (1, 0, 1)); miss = [q for q in ph if q not in V]; assert not miss, miss; ids = [V[q] for q in ph]
    x = net.run(None, {"input_ids": np.array([[0, *ids, 0]], np.int64), "style": v[len(ids)].astype(np.float32), "speed": np.array([sp * a], np.float32)})[0].ravel()
    x = np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", "-f", "f32le", "-ar", "24000", "-ac", "1", "-i", "-", "-af", f"rubberband=pitch={2 ** ((pi + b) / 12):.5f}:pitchq=quality,highpass=f=75,acompressor=threshold=-22dB:ratio=2.5:attack=8:release=140", "-f", "f32le", "-ar", str(SR), "-ac", "1", "-"], input=x.astype("<f4").tobytes(), capture_output=True, check=True).stdout, "<f4")
    e = np.convolve(np.abs(x), np.ones(480) / 480, "same"); w = np.where(e > .012 * (e.max() / .15))[0]; x = x[max(0, w[0] - 1400):w[-1] + 3600].copy(); x[:400] *= np.linspace(0, 1, 400); x[-2600:] *= np.linspace(1, 0, 2600)
    if ph.rstrip("?.,… ")[-1] in "aɑːoi":  # a line ending in a vowel: cut the breath hiss the model adds after it
        lo = np.array([np.abs(np.fft.rfft(x[k:k + 960]))[2:60].sum() for k in range(0, len(x) - 960, 480)]); k = np.where(lo > .09 * lo.max())[0][-1] * 480 + 1600; x = x[:min(len(x), k)].copy(); m = min(2400, len(x)); x[-m:] *= np.linspace(1, 0, m)
    return x / np.sqrt((x[np.abs(x) > .02] ** 2).mean()) * .13 * lv * c
t, L, place = 0.0, [], []
for i, l in enumerate(ls):
    t += l["gap"]; s = t; caps = []
    for g, ph, pause in P.get(i, []):
        x = speak(l["who"], ph, i); d = len(x) / SR; n = [sum(c.isalnum() for c in l["c"][j]) + 1 for j in g]; u = t
        for w in n: caps.append(round(u, 3)); u += d * w / sum(n)
        place.append((t, l["who"], l.get("cam", 0), x)); t += d + pause
    t += l.get("hold", 0); assert len(caps) == len(l["c"]), i; L.append({"s": round(s, 3), "e": round(t, 3), "caps": caps})
end = t + .6; N = int(end * SR); out = np.zeros(N); env = {w: np.zeros(int(end * FPS) + 2) for w in CAST}
for a, who, cam, x in place:
    i = int(a * SR); x = x[:N - i]; out[i:i + len(x)] += x
    if cam:
        r = np.sqrt(np.convolve(x ** 2, np.ones(1600) / 1600, "same"))
        for f in range(int(a * FPS), min(len(env[who]), int((a + len(x) / SR) * FPS) + 1)): env[who][f] = max(env[who][f], min(1, r[min(len(r) - 1, max(0, int((f / FPS - a) * SR)))] / .2))
rm = np.zeros(N)
for d, g in ((.019, .09), (.037, .06), (.058, .04)): n = int(d * SR); rm[n:] += out[:-n] * g
out = np.clip(out + rm, -.98, .98); os.makedirs(H + "/../out", exist_ok=True); w = wave.open(H + "/../out/narration.wav", "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype("<i2").tobytes()); w.close()
json.dump({"end": round(end, 3), "lines": L, "env": {k: [round(float(x), 2) for x in v] for k, v in env.items()}}, open(H + "/../src/timing.json", "w")); print("total", round(end, 1), [(i, q["s"], round(q["e"] - q["s"], 1)) for i, q in enumerate(L)])
