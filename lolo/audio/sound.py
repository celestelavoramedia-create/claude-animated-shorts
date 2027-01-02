# Original lullaby-waltz and sound effects, timed from src/timing.json. python3 sound.py out.wav [48k 16-bit narration.wav]
import json, sys, os, re, wave, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); Q = json.load(open(H + "/../src/timing.json")); L = Q["lines"]; SR = 48000; N = int(Q["end"] * SR); END = Q["end"]
rs = np.random.RandomState(7); mus = np.zeros((N, 2)); sfx = np.zeros((N, 2)); amb = np.zeros((N, 2)); s = lambda i: L[i]["s"]; e = lambda i: L[i]["e"]; cap = lambda i, k: L[i]["caps"][k]; mid = lambda i: (e(i) + s(i + 1)) / 2
TING, REPLY, LAUGH, KNOCK, OPEN, SMILE = .35, s(4), e(14) + .1, cap(9, 1) + .5, s(10) - 1.35, s(17) + 5.2  # as in film.ts
def put(bus, x, r, g=1.0, pan=0.0):
    i = int(r * SR)
    if i < 0 or i >= N: return
    x = x[:N - i] * g; bus[i:i + len(x), 0] += x * np.cos((pan + 1) * np.pi / 4) * 1.3; bus[i:i + len(x), 1] += x * np.sin((pan + 1) * np.pi / 4) * 1.3
def smooth(x, n): c = np.cumsum(np.r_[np.zeros(n // 2 + 1), x, np.zeros(n - n // 2 - 1)]); return np.r_[c[n - 1:n], c[n:] - c[:-n]][:len(x)] / n  # running mean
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
soft = lambda x, hi=2000: band(x, 40, hi)
def kalimba(m, d=1.6): t = T(d); f = hz(m); return fade((np.sin(2 * np.pi * f * t) * np.exp(-t * 3.6) + .28 * np.sin(4 * np.pi * f * t) * np.exp(-t * 7) + .12 * np.sin(2 * np.pi * f * 5.4 * t) * np.exp(-t * 26)) * np.minimum(t / .003, 1), .002, .2) * .5
def bass(m, d=.9): t = T(d); f = hz(m); return fade((np.sin(2 * np.pi * f * t) + .3 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 2.6) * np.minimum(t / .012, 1), .005, .15) * .55
def shaker(): t = T(.09); return band(noise(.09), 3500, 9000) * np.minimum(t / .02, 1) * np.exp(-t * 45) * .3
def snap(): t = T(.12); return band(noise(.12), 900, 3200) * np.exp(-t * 55) * .5
# ---------- music: one waltz melody; music box in the dark, bare under the knock, piano for the confession, everyone at the table ----------
def box(m, d=2.4): t = T(d); f = hz(m); return fade((np.sin(2 * np.pi * f * t) * np.exp(-t * 2.2) + .35 * np.sin(2 * np.pi * f * 3.01 * t) * np.exp(-t * 5) + .1 * np.sin(2 * np.pi * f * 6.2 * t) * np.exp(-t * 14)) * np.minimum(t / .002, 1), .001, .3) * .42
_ = None; E8 = 60 / 84 / 2
DM = [(38, (57, 62, 65)), (45, (57, 62, 65)), (43, (58, 62, 67)), (36, (55, 60, 64)), (41, (57, 60, 65)), (43, (58, 62, 67)), (45, (57, 61, 64)), (38, (57, 62, 65))]
FM = [(41, (57, 60, 65)), (45, (57, 60, 65)), (46, (58, 62, 65)), (36, (55, 60, 64)), (41, (57, 60, 65)), (46, (58, 62, 65)), (36, (58, 60, 64)), (41, (57, 60, 65))]
HM = [69, _, 74, _, 77, 76, 74, _, _, 69, _, _, 70, _, 74, _, 79, 77, 76, _, _, 72, _, _, 69, _, 74, _, 77, 81, 79, _, 77, _, 74, _, 76, _, 77, 76, 73, _, 74, _, _, _, _, _]
HJ = [72, _, 77, _, 81, 79, 77, _, _, 72, _, _, 74, _, 77, _, 82, 81, 79, _, _, 72, _, _, 72, _, 77, _, 81, 84, 82, _, 81, _, 77, _, 79, _, 81, 79, 76, _, 77, _, _, _, _, _]
def play(a, b, mel, ch, mode):
    k = 0; q8 = E8 * (1.25 if mode == "piano" else 1)
    while a + k * q8 < b - .05:
        r, (ro, tr), q = a + k * q8, ch[(k // 6) % 8], k % 6; m = mel[k % 48]
        if mode == "box":
            if m: put(mus, box(m + 12), r, .5, .15)
            if q == 0: put(mus, bass(ro + 12, 1.4), r, .4); put(mus, pad(tr, 6 * q8 + .9), r, .2)
            if q in (2, 4): put(mus, soft(guitar(tr[q // 2], 1.6)), r, .26, -.25)
        elif mode == "bare":
            if q == 0: put(mus, pad((ro + 12, tr[0]), 6 * q8 + .9), r, .26); put(mus, bass(ro + 12, 1.6), r, .4)
            if m and k % 12 < 4: put(mus, box(m, 3), r, .32, .2)
        elif mode == "piano":
            if m: put(mus, soft(piano(m, 3.2), 2600), r, .55, .12)
            if q == 0: put(mus, soft(piano(ro + 12, 3.4), 1500), r, .45, -.2); put(mus, pad(tr, 6 * q8 + 1), r, .28)
            if q in (2, 4): put(mus, soft(piano(tr[q // 2], 2.4), 1500), r, .24, -.1)
        else:
            if m: put(mus, kalimba(m), r, .6, .15); put(mus, soft(guitar(m - 12, 1.8)), r, .36, -.2); put(mus, box(m + 12), r, .12, .3)
            if q == 0: put(mus, bass(ro + 12, 1.2), r, .55); put(mus, pad(tr, 6 * q8 + .9), r, .26)
            if q in (2, 4):
                for n, c in enumerate(tr): put(mus, soft(guitar(c, 1.5)), r + n * .012, .22, (n - 1) * .3)
                put(mus, shaker(), r, .14, .4)
        k += 1
sys.path.insert(0, H + "/../../shared"); from strings import score; STR = os.environ.get("SCORE", "strings") == "strings"  # SCORE=hook: the earlier melody
if STR: score(lambda x, r, g, p: put(mus, x, r, g, p), [(.05, cap(3, 1), "sparse"), (mid(4), mid(8), "warm"), (mid(8) + .4, KNOCK - .3, "hush"), (OPEN + 1.9, mid(12), "hush"), (mid(12), LAUGH, "warm"), (LAUGH, END - 4.2, "swell")], END - 4.2)
else:
    play(.05, cap(3, 1), HM, DM, "box"); play(mid(4), mid(8), HM, DM, "box"); play(mid(8) + .4, KNOCK - .3, HM, DM, "bare"); play(OPEN + 1.9, mid(12), HM, DM, "bare"); play(mid(12), cap(14, 2), HM, DM, "piano")
    LAST = LAUGH + int((END - 4.2 - LAUGH) / (6 * E8)) * 6 * E8; play(LAUGH, LAST, HJ, FM, "warm")
    for n, m in enumerate((41, 53, 60, 65, 69, 72, 77)): put(mus, soft(guitar(m, 4.2), 2600), LAST + n * .09, .5); put(mus, box(m + 12, 3.5), LAST + n * .09, .2 if n > 3 else 0)
# ---------- sound effects ----------
def thud(f=70, d=.35, n=.5): t = T(d); return np.sin(2 * np.pi * (f + f * np.exp(-t * 35)) * t) * np.exp(-t * 14) + n * band(noise(d), 80, 900) * np.exp(-t * 28)
def step(): return thud(85, .16, .7) * .35
def whoosh(d=.35, lo=400, hi=3500): t = T(d); return band(noise(d), lo, hi) * np.sin(np.pi * t / d) ** 2 * .5
def ring(fs, d, k): t = T(d); return sum(np.sin(2 * np.pi * f * t) * np.exp(-t * k * (1 + i * .35)) / (1 + i * .4) for i, f in enumerate(fs)) * np.minimum(t / .001, 1)
clink = lambda: ring((2650, 4210, 6120), .5, 14) * .3
click = lambda: band(noise(.03), 1500, 9000) * np.exp(-T(.03) * 180) * .8
def rattle(): return sum(np.pad(ring((1900 + 300 * i, 3300, 5100), .12, 50) * .25, (int(i * .07 * SR), int((6 - i) * .07 * SR)))[:int(.5 * SR)] for i in range(6))
def creak(): d = .8; t = T(d); f = 190 + 90 * np.sin(2 * np.pi * 1.1 * t); return fade(band(np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (rs.rand(len(t)) > .3), 400, 2400) * .16, .1, .2)

def ting(): return ring((1319, 2637, 3951), 1.3, 4) * .3
def tick(): t = T(.04); return band(noise(.04), 1200, 6000) * np.exp(-t * 130) * .5
def knock(): t = T(.28); return (np.sin(2 * np.pi * (165 + 60 * np.exp(-t * 60)) * t) * np.exp(-t * 26) + .5 * band(noise(.28), 200, 1500) * np.exp(-t * 60))
put(sfx, ting(), TING, .9); put(sfx, ting(), TING + .13, .5)
t = mid(0) + .5
while t < e(1): put(sfx, tick(), t, .45, .1); t += .4545 * (1 if rs.rand() > .2 else 2)
put(sfx, whoosh(.35, 500, 2600), mid(2) + .3, .45); put(sfx, ting(), REPLY + .05, 1.1); put(sfx, ring((1568, 3136), 1.2, 4) * .25, REPLY + .22, .8)
for i in range(3): put(sfx, tick(), cap(3, 1) + .5 + i * .5, .25)
put(sfx, clink(), cap(6, 1) + 1.45, .8); put(sfx, thud(150, .15, .2), cap(6, 1) + 1.45, .25)
x = T(1.3); put(sfx, fade(band(noise(1.3), 500, 2600) * (.6 + .4 * np.sin(2 * np.pi * 11 * x + 3 * np.sin(2 * np.pi * 3 * x))) * .35, .2, .4), mid(7) + .15, .6, .3)
for i in range(3): put(sfx, knock(), KNOCK + i * .42, 1.5, .3)
put(sfx, creak(), OPEN + .15, .6, .3)
for i in range(2): put(sfx, step(), OPEN - .8 + i * .45, .8)
put(sfx, whoosh(1.4, 300, 2400), cap(11, 2), .2)
x = T(.75); put(sfx, fade(band(noise(.75), 150, 900) * (1 + .6 * np.sign(np.sin(2 * np.pi * 34 * x))) * .28, .1, .2), mid(14) + 1.1, .9); put(sfx, thud(110, .15, .5), mid(14) + 1.85, .4)
t = s(17) + .6
while t < SMILE + 1.5: put(sfx, clink() * .6, t, .28, rs.rand() - .5); t += 1.25 + rs.rand() * .9
for i, m in enumerate((81, 84, 89)): put(sfx, box(m, 2), SMILE + .2 + i * .16, .5)
# ---------- rain: soft on the roof, closer while the door is open ----------
w = noise(N / SR); w = np.pad(w, (0, max(0, N - len(w))))[:N]; tt = np.arange(N) / SR
roof, near = band(w, 250, 1500) * .05, band(np.roll(w, 4801), 700, 7000) * .09
op = np.interp(tt, [0, OPEN, OPEN + 1.5, mid(14), mid(14) + 1, END], [.06, .06, 1, 1, .06, .05]); sl = np.interp(tt, [0, REPLY - .2, REPLY, mid(4), mid(4) + 1, END], [1, 1, .5, .5, 1, .8])
amb[:, 0] += roof * sl + near * op * .5; amb[:, 1] += np.roll(roof, 977) * sl + np.roll(near, 1501) * op * .5
for dly, g in ((.061, .24), (.113, .17), (.171, .11)): n = int(dly * SR); mus[n:] += mus[:-n][:, ::-1] * g
nar = None
if len(sys.argv) > 2:
    f = wave.open(sys.argv[2]); assert f.getframerate() == SR and f.getsampwidth() == 2; q = np.frombuffer(f.readframes(f.getnframes()), "<i2").reshape(-1, f.getnchannels()).mean(1) / 32768; nar = np.zeros(N); nar[:min(N, len(q))] = q[:N]
    mus *= (1 - .45 * np.clip(smooth(smooth(np.abs(nar), 9600), 24000) / .03, 0, 1))[:, None]
mix = mus * .75 * float(os.environ.get("MUSIC", 1)) + sfx * .36 + amb * .8
if nar is not None: mix = mix * float(os.environ.get("BED", .4)) + nar[:, None]
n = int(2.2 * SR); mix[-n:] *= np.linspace(1, 0, n)[:, None]; mix = np.tanh(mix * .9); mix *= .89 / np.abs(mix).max()
f = wave.open(sys.argv[1], "wb"); f.setnchannels(2); f.setsampwidth(2); f.setframerate(SR); f.writeframes((mix * 32767).astype("<i2").tobytes()); f.close(); print("sound", round(N / SR, 2), "s")
