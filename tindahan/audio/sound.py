# Original music and sound effects, synthesised and timed from src/story.json. Usage: python3 sound.py out.wav [narration.wav]
import json, sys, os, wave, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); J = json.load(open(H + "/../src/story.json")); Q = json.load(open(H + "/../src/timing.json")); SR = 48000; K = J["scale"]  # Q: voice timing
R = lambda t: float(np.interp(t, *zip(*Q["map"])))  # story time -> real seconds
N = int(Q["end"] * SR); rs = np.random.RandomState(7); mus = np.zeros((N, 2)); sfx = np.zeros((N, 2)); amb = np.zeros((N, 2))
def put(bus, x, t, g=1.0, pan=0.0):
    i = int(R(t) * SR);
    if i >= N or i < 0: return
    x = x[:N - i] * g; bus[i:i + len(x), 0] += x * np.cos((pan + 1) * np.pi / 4) * 1.3; bus[i:i + len(x), 1] += x * np.sin((pan + 1) * np.pi / 4) * 1.3
T = lambda d: np.arange(int(d * SR)) / SR
noise = lambda d: rs.randn(int(d * SR))
def band(x, lo, hi):
    F = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / SR); return np.fft.irfft(F * (1 / (1 + (lo / np.maximum(f, 1)) ** 4)) * (1 / (1 + (f / hi) ** 4)), len(x))
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
env = lambda t, a, d: np.minimum(t / a, 1) * np.exp(-t / d)
def fade(x, a=.01, b=.05):
    n, m = int(a * SR), int(b * SR); x = x.copy(); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def pizz(m): t = T(.7); f = hz(m); return sum(np.sin(2 * np.pi * f * k * t) * np.exp(-t * (7 + 5 * k)) / k ** 1.3 for k in range(1, 8)) * np.minimum(t / .003, 1) * .5
def piano(m, d=2.6): t = T(d); f = hz(m); return fade(sum(np.sin(2 * np.pi * f * k * (1 + .0004 * k * k) * t) * np.exp(-t * (1.1 + .7 * k)) / k ** 1.5 for k in range(1, 9)) * np.minimum(t / .004, 1) * .42, .002, .2)
def guitar(m, d=2.4):
    f = hz(m); p = SR / f; L = int(p); b = band(rs.randn(L + 1), 60, 4200)[:L]; b = b / (np.abs(b).max() + 1e-9); n = int(d * SR); o = np.empty(n); o[:L] = b
    for i in range(L, n, L - 1):
        e = min(n, i + L - 1); s = o[i - L:e - L]; q = o[i - L + 1:e - L + 1]; o[i:e] = (.5 * s + .5 * q[:e - i]) * .997
    return fade(o, .001, .3) * .5
def pad(ms, d, trem=0): t = T(d); x = sum(np.sin(2 * np.pi * hz(m) * r * t + p) * a for m in ms for r, p, a in ((1, 0, 1), (1.004, 1, .7), (2.001, 2, .25), (.5, 0, .4))); return fade(x * (1 - trem * (.5 + .5 * np.sin(2 * np.pi * 9 * t))) / (len(ms) * 2), .5, .7)
# ---------- music ----------
def riff(t0, t1, seq, step, g=.5):
    t, i = t0, 0
    while t < t1:
        if seq[i % len(seq)] is not None: put(mus, pizz(seq[i % len(seq)]), t, g, -.2 if i % 2 else .2)
        t += step; i += 1
riff(0, 14.2, [45, None, 57, 60, None, 59, 57, None, 44, None, 56, 59, None, 57, 56, None], .27); put(mus, pad([45, 52, 60], 5.2 * K + 1), 0, .3); put(mus, pad([41, 53, 57], 6.5), 5.3, .2); put(mus, pad([40, 52, 56], 4), 11.2, .2)
put(mus, pad([45, 51, 57], 2.6, .5), 14.3, .5); riff(16.7, 24.8, [57, 60, 64, 60, 56, 59, 64, 59], .36, .4); put(mus, pad([45, 57, 64], 5), 16.7, .22); put(mus, pad([44, 56, 62], 4.6), 20.6, .22)
def tick(): t = T(.05); return np.sin(2 * np.pi * 2300 * t) * np.exp(-t * 120) * .4
for i in range(30): put(mus, tick(), i * .5, .22, .5 if i % 2 else -.5)
# heartbeat and rising tension into PAK, then nothing
def heart(): t = T(.35); return np.sin(2 * np.pi * (46 + 40 * np.exp(-t * 30)) * t) * np.exp(-t * 13)
t = 28.0
while t < 38.8: g = .7 + .5 * (t - 28) / 11; put(mus, heart(), t, g); put(mus, heart(), t + .24, g * .6); t += 1.0 - .42 * (t - 28) / 11
for a, ms in ((28, [45, 52]), (31, [46, 53]), (34, [47, 54])): put(mus, pad(ms, 3.5, .7), a, .32)
d = R(39.0) - R(36.7); x = T(d); put(mus, fade(np.sin(2 * np.pi * np.cumsum(hz(57) * 2 ** (x / d * 1.6)) / SR) * (x / d) ** 2 * (1 - .6 * (.5 + .5 * np.sin(2 * np.pi * 13 * x))), .1, .01), 36.7, .4)
for a, ms in ((42.5, [45, 64, 60, 57]), (44.2, [41, 65, 60, 57]), (45.9, [48, 64, 60, 55]), (47.6, [43, 62, 59, 55])):
    for i, m in enumerate(ms): put(mus, piano(m), a + i * .4, .5 if i else .6, (i - 1.5) * .15)
put(mus, piano(69, 3), 52.5, .35); put(mus, piano(64, 3), 53.1, .3)
riff(54.1, 55.85, [60, 64, 67, 64], .24, .42); riff(57.0, 58.7, [62, 65, 69, 65], .24, .4)
CH = [(48, 55, 60, 64, 67), (43, 55, 59, 62, 67), (45, 57, 60, 64, 69), (41, 53, 57, 60, 65), (48, 55, 60, 64, 72)]
for c, a in zip(CH, (59.0, 60.5, 61.9, 63.1, 64.2)):
    for i, m in enumerate(c): put(mus, guitar(m), a + i * (.045 if a > 64 else .22), .55, (i - 2) * .2)
    put(mus, pad(c[1:4], 1.9), a, .26)
# ---------- sound effects ----------
def thud(f=70, d=.35, n=.5): t = T(d); return np.sin(2 * np.pi * (f + f * np.exp(-t * 35)) * t) * np.exp(-t * 14) + n * band(noise(d), 80, 900) * np.exp(-t * 28)
def step(): return thud(85, .16, .7) * .35
def whoosh(d=.35, lo=400, hi=3500): t = T(d); return band(noise(d), lo, hi) * np.sin(np.pi * t / d) ** 2 * .5
def ring(fs, d, k): t = T(d); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k * (1 + i * .35)) / (1 + i * .4) for i, f in enumerate(fs)) * np.minimum(t / .001, 1)
clink = lambda: ring((2650, 4210, 6120), .5, 14) * .3
click = lambda: band(noise(.03), 1500, 9000) * np.exp(-T(.03) * 180) * .8
def rattle(): return sum(np.pad(ring((1900 + 300 * i, 3300, 5100), .12, 50) * .25, (int(i * .07 * SR), int((6 - i) * .07 * SR)))[:int(.5 * SR)] for i in range(6))
def creak(): d = .8; t = T(d); f = 190 + 90 * np.sin(2 * np.pi * 1.1 * t); return fade(band(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (rs.rand(len(t)) > .3), 400, 2400) * .16, .1, .2)
def crow():
    o = []
    for d, a, b in ((.15, 620, 820), (.13, 800, 900), (.17, 900, 1040), (.85, 1120, 640)):
        t = T(d); f = a + (b - a) * (t / d) ** 1.5 + 18 * np.sin(2 * np.pi * 26 * t); p = 2 * np.pi * np.cumsum(f) / SR
        o += [fade(sum(np.sin(p * k) * w for k, w in ((1, .6), (2, .8), (3, .6), (4, .35), (5, .2))) * (1 + .12 * rs.randn(len(t))) * .3, .02, .05), np.zeros(int(.035 * SR))]
    return np.concatenate(o)
for i in range(5): put(sfx, step(), .2 + i * .34, .8, .2)
put(sfx, thud(55, .6, 1.0), 2.72, 1.1); put(sfx, band(noise(.5), 2500, 9000) * np.exp(-T(.5) * 9) * .25, 2.74, .6)
for a in (3.54, 3.82, 4.1, 4.38): put(sfx, thud(110, .15, .8), a, .35)
for i in range(3): put(sfx, step(), 5.3 + i * .31, .6)
put(sfx, whoosh(.3), 6.33, .6); put(sfx, whoosh(.5, 900, 5000), 8.5, .45)
for i in range(5): put(sfx, band(noise(.1), 2500, 9000) * np.exp(-T(.1) * 40), 9.37 + i * .06, .3)
put(sfx, ring((1318, 1976, 2637), .9, 6) * .25, 9.45, .7); put(sfx, whoosh(.25), 12.1, .35)
x = T(1.1); put(sfx, fade(np.sin(2 * np.pi * np.cumsum(330 * 2 ** (-x * .9)) / SR) * .25, .02, .2), 14.45, .7)
put(sfx, clink(), 18.1, .9); put(sfx, thud(140, .15, .3), 18.1, .4)
put(sfx, whoosh(.3), 22.5, .4)
for a, f in ((22.9, 1760), (23.0, 2217), (23.1, 2637)): put(sfx, ring((f, f * 2.01), .6, 8) * .25, a, .6)
x = T(.12); put(sfx, np.sin(2 * np.pi * (700 + 1500 * x / .12) * x) * np.exp(-x * 30) * .5, 23.5, .7); put(sfx, np.sin(2 * np.pi * (700 + 1500 * x / .12) * x) * np.exp(-x * 30) * .5, 25.5, .7)
put(sfx, ring((494,), .3, 12) * .3, 27.18, .5); put(sfx, whoosh(.3), 29.9, .7); put(sfx, ring((720, 1510), .4, 12) * .2, 30.1, .6)
put(sfx, rattle(), 31.25, .9); put(sfx, rattle() * .8, 31.6, .7); put(sfx, click(), 32.55, 1); put(sfx, click(), 33.15, .8); put(sfx, click(), 33.55, 1.6); put(sfx, ring((1500, 2600), .2, 30) * .4, 33.55, 1)
for i in range(3): put(sfx, step(), 34.3 + i * .3, .6, .5)
for i in range(9): put(sfx, thud(95, .12, .6), 34.6 + i * .24, .3, -.3)
put(sfx, creak(), 36.6, 1, .4)
for i in range(4): put(sfx, step(), 36.9 + i * .43, .9, .3)
put(sfx, whoosh(.32, 300, 5000), 38.7, 1.6)
put(sfx, ring((410, 873, 1290, 1985, 2870, 4120), 1.9, 2.6) * .55, 39.0, 1.5); put(sfx, thud(60, .5, 1.5), 39.0, 1.6)
for i in range(9): put(sfx, band(noise(.14), 900, 6000) * np.exp(-T(.14) * 30), 39.35 + i * .09 + rs.rand() * .05, .45, rs.rand() * 1.6 - .8)
for i, f in enumerate((1760, 2093, 1976, 2349)): put(sfx, ring((f,), .2, 18) * .2, 39.5 + i * .12, .5)
for i in range(4): put(sfx, step(), 45.4 + i * .37, .8)
put(sfx, click(), 49.6, 2); put(sfx, click(), 49.82, 1.2); x = T(3.0); put(sfx, fade(np.sin(2 * np.pi * 120 * x) * .03, .05, .8), 49.85, .8)
put(sfx, ring((523, 659), .5, 9) * .3, 54.1, .6); put(sfx, crow(), 55.9, .95, -.3)
for i in range(3): put(sfx, step(), 61.25 + i * .3, .6, .4)
put(sfx, clink(), 63.6, .7)
for i in range(7): put(sfx, thud(95, .12, .6), 63.7 + i * .25, .3, -.4)
# ---------- ambience: crickets at night, birds by day ----------
def crickets(d): t = T(d); return fade(np.sin(2 * np.pi * 4300 * t) * (np.sin(2 * np.pi * 27 * t) > 0) * (np.sin(2 * np.pi * 1.35 * t) > .1) * .05, .2, .25)
for a, b in ((0, 5.2), (16.7, 21.6), (27.9, 36.5), (36.6, 39), (40.2, 45.3), (47.6, 54)): put(amb, crickets(R(b) - R(a)), a, .75, .3)
for a in (5.6, 6.9, 8.3, 10.6, 12.4, 21.9, 23.9, 26.4, 26.9):
    x = T(.16); put(amb, fade(np.sin(2 * np.pi * (3200 + 900 * np.sin(2 * np.pi * 14 * x)) * x) * .06, .02, .05), a, .9, rs.rand() * 1.4 - .7)
# light room echo on music
for dly, g in ((.061, .22), (.113, .15), (.171, .1)): n = int(dly * SR); mus[n:] += mus[:-n][:, ::-1] * g
nar = None
if len(sys.argv) > 2:  # 48 kHz narration: duck the music under it
    w = wave.open(sys.argv[2]); assert w.getframerate() == SR and w.getsampwidth() == 2; q = np.frombuffer(w.readframes(w.getnframes()), "<i2").reshape(-1, w.getnchannels()).mean(1) / 32768; nar = np.zeros(N); nar[:min(N, len(q))] = q[:N]
    e = np.convolve(np.abs(nar), np.ones(9600) / 9600, "same"); mus *= (1 - .6 * np.clip(e / .03, 0, 1))[:, None]
mix = mus * .5 + sfx * .5 + amb * .8
if nar is not None: mix = mix * .55 + nar[:, None]
n = int(.45 * SR); mix[-n:] *= np.linspace(1, 0, n)[:, None]; mix = np.tanh(mix * .9); mix *= .89 / np.abs(mix).max()
w = wave.open(sys.argv[1], "wb"); w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((mix * 32767).astype("<i2").tobytes()); w.close(); print("sound", round(N / SR, 2), "s")
