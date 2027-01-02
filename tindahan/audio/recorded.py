# Cuts a recorded reading into story order, tightens the pauses and times the film to it.
# python recorded.py <recording> [tempo=1.0]   writes out/narration.wav and src/timing.json
import json, os, subprocess, sys, wave, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); SR, FPS = 48000, 30; TEMPO = float(sys.argv[2]) if len(sys.argv) > 2 else 1.0
story = json.load(open(H + "/../src/story.json")); ls = story["lines"]; K = story["scale"]
# story line: (speaker, seen talking, phrases [start, end] in the recording, where each caption starts in the recording)
CUT = {0: [("mika", 0, [(.10, 2.08)], [.10, .90])], 1: [("mika", 0, [(2.91, 4.22), (4.78, 5.96)], [2.91, 4.78])], 2: [("mika", 0, [(6.57, 7.32), (7.62, 8.80)], [6.57, 7.62])],
  3: [("mika", 0, [(9.34, 10.23), (10.59, 11.57), (12.01, 13.85)], [9.34, 10.59, 12.01, 12.74])], 4: [("mika", 1, [(14.29, 14.62), (14.94, 16.06)], [14.29, 15.36])],
  5: [("mika", 0, [(17.18, 17.98)], [17.18]), ("mama", 1, [(69.57, 70.04)], [69.57])], 6: [("mika", 0, [(18.57, 19.09), (19.51, 21.90)], [18.57, 20.12, 21.08])], 7: [("mama", 1, [(22.52, 23.50)], [22.52])],
  8: [("mika", 0, [(24.30, 25.31), (25.69, 26.84), (27.16, 27.48), (27.77, 29.07)], [24.30, 25.69, 27.77])], 10: [("mika", 1, [(29.66, 30.77)], [29.66])],
  11: [("mika", 0, [(31.40, 32.48), (33.37, 34.23), (34.73, 35.85)], [31.40, 33.37, 34.73])], 12: [("mika", 0, [(36.44, 37.20), (37.62, 38.86), (39.37, 40.52)], [36.44, 37.62, 39.37])],
  13: [("mika", 0, [(41.05, 42.03), (42.60, 43.47)], [41.05, 42.60])], 14: [("mika", 0, [(44.83, 46.86)], [44.83, 45.78])], 15: [("mika", 1, [(48.13, 48.73), (49.12, 50.35)], [48.13, 49.12])],
  16: [("kuya", 1, [(59.84, 61.82)], [59.84, 60.84])], 17: [("kuya", 1, [(62.33, 64.60)], [62.33, 63.34])], 18: [("kuya", 1, [(65.19, 66.50)], [65.19, 65.82])],
  19: [("mika", 0, [(50.87, 51.87), (52.38, 52.95), (53.41, 54.53)], [50.87, 52.38, 53.41])], 20: [("kuya", 1, [(67.08, 67.43), (68.12, 69.16)], [67.08, 68.44])], 21: [("mama", 1, [(70.50, 71.90)], [70.50])],
  22: [("mama", 1, [(72.39, 72.85), (73.19, 75.61)], [72.39, 73.78, 74.90])], 23: [("mika", 0, [(54.95, 56.10), (56.51, 57.07), (57.31, 58.10)], [54.95, 56.51])],
  24: [("mama", 1, [(76.00, 76.81)], [76.00]), ("mika", 0, [(58.56, 59.42)], [58.56])], 25: [("mama", 1, [(77.07, 78.09)], [77.07])]}
PAK = (47.12, 47.73)  # the spoken "Pak!", placed on the hit
SIG = 1.1  # seconds of smoothing
SIL = {9: 1.3}; PAUSE = .36; GAP = {1: .45, 2: .8, 6: .8, 10: .6, 11: .8, 16: .8, 19: .9, 20: .9, 23: .9, 24: 1.0, 25: 1.0}  # silent captions; pause between phrases; breath before a line
raw = lambda af, inp=None: np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", *(["-i", sys.argv[1]] if inp is None else ["-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-"]), "-af", af, "-f", "f32le", "-ar", str(SR), "-ac", "1", "-"], input=None if inp is None else inp.astype("<f4").tobytes(), capture_output=True, check=True).stdout, "<f4")
rec = raw("highpass=f=75,acompressor=threshold=-24dB:ratio=2.5:attack=8:release=140")
def clip(a, b):
    a = max(0, a - .035); x = rec[int(a * SR):int((b + .07) * SR)].copy(); x[:900] *= np.linspace(0, 1, 900); x[-2600:] *= np.linspace(1, 0, 2600)
    if TEMPO != 1: x = raw(f"rubberband=tempo={TEMPO}:formant=preserved:pitchq=quality", x)
    return x
def level(xs, g=1.0): v = np.concatenate(xs); r = np.sqrt((v[np.abs(v) > .02] ** 2).mean()); return [x / r * .13 * g for x in xs]
real = prev = 0.0; amap = [[0, 0]]; caps, win, place = {}, {}, []
for i, l in enumerate(ls):
    a, b = l["t"]; st = real + (GAP.get(i, .55) if i else .04)
    if i == 15:  # the hit: scene "pak" starts at story time 39.0
        p = level([clip(*PAK)], 1.15)[0]; place.append((real + .05, "mika", 0, p)); st = real + max(1.7, .05 + len(p) / SR + .8)
    amap.append([a if i else .04, st])
    if i not in CUT: real = st + SIL[i]; win[i] = [st, real]; amap.append([b, real]); prev = b; continue
    t = st; starts = []
    for who, cam, ph, cp in CUT[i]:
        xs = level([clip(*q) for q in ph])
        for j, (q, x) in enumerate(zip(ph, xs)):
            end = ph[j + 1][0] if j + 1 < len(ph) else 1e9
            starts += [t + max(0, c - q[0]) / TEMPO for c in cp if q[0] <= c < end]; place.append((t, who, cam, x)); t += len(x) / SR + PAUSE - .1
        t += .06
    real = t - PAUSE + .04; amap.append([b, real]); assert len(starts) == len(l["c"]), i
    caps[i] = starts; win[i] = [st, real]; prev = b
end = real + 3.2; amap.append([story["end"], end]); 
# picture clock: the line-by-line pace, averaged over neighbouring seconds so movement keeps one calm speed; exact only at the hit and the end.
# captions, mouths and voice use real time and stay locked to each other.
P = np.array(sorted({a: b for a, b in amap}.items())); X = np.round(np.arange(0, story["end"] + .025, .05), 3); E = np.interp(X, P[:, 0], P[:, 1]); hit = int(round(39.0 / .05)); g = np.exp(-.5 * (np.arange(-80, 81) * .05 / SIG) ** 2); g /= g.sum(); Y = [0.0]
for a, b in ((0, hit), (hit, len(X) - 1)):
    v = np.convolve(np.pad(np.diff(E[a:b + 1]), 80, "reflect"), g, "valid"); v *= (E[b] - E[a]) / v.sum(); Y += list(Y[-1] + np.cumsum(v))
Y = np.array(Y); print("picture vs voice, worst offset", np.abs(Y - E).max().round(2), "s")
win = {i: [round(float(np.interp(v, Y, X)), 3) for v in q] for i, q in win.items()}
amap = list(zip(X.tolist(), Y.tolist())); assert (np.diff(Y) > 0).all(); caps = {i: [round(float(np.interp(s, Y, X)), 3) for s in v] for i, v in caps.items()}
N = int(end * SR); out = np.zeros(N); env = {w: np.zeros(int(end * FPS) + 2) for w in ("mika", "mama", "kuya")}
for t, who, cam, c in place:
    i = int(t * SR); c = c[:N - i]; out[i:i + len(c)] += c
    if cam:
        r = np.sqrt(np.convolve(c ** 2, np.ones(1600) / 1600, "same"))
        for f in range(int(t * FPS), min(len(env[who]), int((t + len(c) / SR) * FPS) + 1)): env[who][f] = max(env[who][f], min(1, r[min(len(r) - 1, max(0, int((f / FPS - t) * SR)))] / .2))
out = np.tanh(out * .95); os.makedirs(H + "/../out", exist_ok=True); w = wave.open(H + "/../out/narration.wav", "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((out * 32767).astype("<i2").tobytes()); w.close()
json.dump({"end": round(end, 3), "map": [[round(a, 3), round(b, 3)] for a, b in amap], "caps": caps, "lines": win, "env": {k: [round(float(x), 2) for x in v] for k, v in env.items()}}, open(H + "/../src/timing.json", "w"))
print("total", round(end, 2), "s, speech", round(sum(len(c) for *_, c in place) / SR, 1))
