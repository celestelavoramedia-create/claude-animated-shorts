"""Original score + synthesized SFX + mix for "The Island That Was a Warship". Every cue is timed from voice/timing.json.
Run: python score.py  ->  mix.wav (48 kHz stereo, exact picture length)"""
import json, math, os
import numpy as np
from dsp import *
import dsp, instruments as I, sfx_gen as X
H = os.path.dirname(os.path.abspath(__file__)); TM = json.load(open(H + "/../voice/timing.json"))
TOTAL = math.ceil((TM["dur"] + 0.95) * 30); DUR = TOTAL / 30; N = ns(DUR)
S = [s[0] for s in TM["spans"]]
def at(i, w, n=0): return [t for x, t in TM["words"][i] if x.lower().startswith(w)][n]
R = rng(1942); F = I.m2f
mus, sfx = np.zeros((2, N)), np.zeros((2, N))
def nrm(x): return x / (np.abs(x).max() + 1e-9)
def M(x, t, db, p=0.0): place(mus, pan(nrm(x), p) if np.ndim(x) == 1 else nrm(x), t, dbg(db))
def E(x, t, db, p=0.0): place(sfx, pan(nrm(x), p) if np.ndim(x) == 1 else nrm(x), t, dbg(db))

# ------------------------------------------------------------------ music: D minor -> F major, 120 bpm grid
B = 0.5
def bars(t0, t1):
    b = math.ceil(t0 / (4 * B) - 0.02)
    while b * 4 * B < t1 - 0.05: yield b, b * 4 * B; b += 1
def beats(t0, t1, step=B):
    k = math.ceil(t0 / step - 0.02)
    while k * step < t1 - 0.02: yield k, k * step; k += 1
CH = {"Dm": (38, [62, 65, 69]), "Gm": (43, [62, 67, 70]), "A": (45, [61, 64, 69]), "Bb": (46, [62, 65, 70]), "F": (41, [60, 65, 69]), "C": (36, [60, 64, 67]), "Am": (45, [60, 64, 69])}
warship, hiding = at(0, "warship"), at(0, "hiding"); prob = S[7]; freeze = at(8, "and"); over = at(9, "and"); engine = at(10, "engine"); dawn = at(11, "and"); why = S[12]; final = S[15]
def chord(prog, b): return CH[prog[b % len(prog)]]
def oompah(t0, t1, prog, v=1.0, snare=True):
    for k, t in beats(t0, t1):
        root, ch = chord(prog, k // 4)
        if k % 2 == 0: M(I.brass(F(root + (7 if k % 4 == 2 else 0)), 0.26, 0.6, R, "tuba"), t, -13 + 20 * math.log10(v), -0.1)
        else:
            for n in ch: M(I.pluck(F(n), 0.6, R, 0.35), t, -23 + 20 * math.log10(v), 0.3)
    if snare:
        for k, t in beats(t0, t1, B / 2):
            a = [1, 0, .45, .3, .8, 0, .5, .5][k % 8]
            if a: M(I.snare(0.5 * a + .2, R), t, -25 + 20 * math.log10(a * v), 0.15)
def tiptoe(t0, t1, prog, v=1.0, oct=0):
    pat = [0, None, 1, 2, None, 1, 0, None]
    for k, t in beats(t0, t1, B / 2):
        root, ch = chord(prog, k // 8); q = pat[k % 8]
        if q is not None: M(I.pluck(F(ch[q] + oct), 0.75, R, 0.4), t, -17 + 20 * math.log10(v), 0.25 * (-1) ** k)
        if k % 4 == 0: M(I.pluck(F(root + (7 if k % 8 == 4 else 0)), 0.9, R, 0.6, 0.3), t, -12 + 20 * math.log10(v), -0.1)
def tune(t0, notes, fn, db, p=0.0):
    for q, d, n in notes:
        t = t0 + q * B; f = F(n)
        x = {"glock": lambda: I.glock(f, .6, R, 1.2), "fife": lambda: I.fife(f, d * B * .9, .7, R), "horn": lambda: I.brass(f, d * B * .92, .6, R, "horn"), "vibes": lambda: I.vibes(f, .6, R, 1.4)}[fn]()
        M(x, t, db, p)
def pad(ch, t, d, db, warm=900): M(I.pad([F(n) for n in ch], d, .5, R, .3, .6, warm), t, db)
def hit(t, notes, db=-9, d=0.35, kind="stab"):
    for n in notes: M(I.brass(F(n), d, .85, R, kind), t, db - 5, 0.1 * (n % 5 - 2))
    M(I.timpani(F(notes[0]) if notes[0] > 35 else F(notes[0] + 12), .8, R, 1.4), t, db)

DM = ["Dm", "Gm", "A", "Dm"]; FJ = ["F", "Bb", "C", "F"]
tiptoe(0, warship - .1, DM); hit(warship, [38, 50, 57, 62, 65], -9); tiptoe(hiding, S[1] - .1, DM, .8)
oompah(S[1], S[2], DM, .85); tune(4.0, [(0, 1, 74), (1, .5, 72), (1.5, .5, 70), (2, 1, 69), (3, 1, 65), (4, 1.5, 67), (5.5, .5, 65), (6, 2, 64)], "fife", -22, .2)
for k, t in beats(S[2], S[3] - .1, B): M(I.brass(F(38 if k % 4 < 2 else 39), .4, .7, R, "tuba"), t, -14); M(I.snare(.3, R), t + B / 2, -30)
pad([50, 57, 62, 65], S[2], 2.4, -20); hit(at(2, "the", 1), [34, 46, 53, 58, 61], -11, .8, "soft"); M(I.pluck(F(74), .8, R, .5), at(2, "one"), -14); M(I.pluck(F(62), .8, R, .5), at(2, "gun"), -13)
tiptoe(S[3], at(3, "so") - .1, DM, .7); hit(at(3, "option"), [45, 57, 61, 64, 69], -13, .25); [M(I.snare(v_, R, buzz=True), t_, -34 + 14 * v_) for t_, v_ in I.snare_roll(at(3, "option"), S[4], .2, .8, R)]
hit(S[4], [41, 53, 60, 65, 69], -9, .7)
oompah(S[5], prob - .15, FJ, 1.0)
WORK = [(0, .5, 77), (.5, .5, 76), (1, .5, 77), (1.5, .5, 72), (2, 1, 69), (3, 1, 72), (4, .5, 74), (4.5, .5, 77), (5, 1, 74), (6, 1.5, 70), (8, .5, 76), (8.5, .5, 77), (9, .5, 79), (9.5, .5, 76), (10, 1, 72), (11, 1, 77)]
tune(18.5, WORK, "glock", -19, .3); tune(18.5, [(q, d, n - 12) for q, d, n in WORK], "horn", -23, -.3)
hit(prob, [38, 50], -12, .2); hit(at(7, "islands"), [38, 45, 50, 53, 57], -10, .3); hit(at(7, "move"), [37, 44, 49, 52, 58], -10, .5)
pad([62, 65, 69], S[8], 3, -22, 700)
for k, t in beats(S[8], over - .1, B): M(X.clink(R, 1900 if k % 2 else 1500, .08), t, -25 + 6 * min(1, max(0, (t - S[8]) / 9)), .2 * (-1) ** k)
for k, t in beats(freeze, over - .3, B * 2): M(I.timpani(F(38), .5, R, .8), t, -17); M(I.timpani(F(38), .4, R, .8), t + .22, -21)
pad([50, 57, 58], freeze, over - freeze - .2, -21, 500); pad([62, 63], at(9, "one"), over - at(9, "one") - .1, -23, 900)
hit(over, [37, 49, 52, 55, 58], -9, .6)
pad([50, 57, 62, 66, 69], S[10], 1.6, -17, 1200); tune(S[10], [(0, 1, 78), (1, 1, 74), (2, 1, 69)], "vibes", -21)
for i in range(4): M(I.pluck(F(38), .9, R, .5, .4), engine + .1 + i * .25, -14 + i * .7)
tiptoe(S[11], dawn - .05, DM, 1.15); oompah(S[11], dawn - .05, DM, .55, False); [M(I.triangle(.5, R), t, -30, .4) for k, t in beats(S[11], dawn, B) if k % 2]
pad([53, 60, 65, 69], dawn, 2.2, -19, 1300); hit(at(11, "brand"), [41, 53, 57, 60, 65], -11, .3); tiptoe(at(11, "that"), S[12] - .1, FJ, .7)
EXP = ["Dm", "Bb", "F", "C"]
tiptoe(S[12], final - .4, EXP, .75)
for b, t in bars(S[12], final): pad(chord(EXP, b)[1], t, 1.9, -25, 1000)
tune(S[13], [(0, .5, 74), (1, .5, 77), (2, .5, 76), (3, .5, 72)], "vibes", -22, .2); hit(at(13, "straight"), [38, 50, 57], -15, .2); hit(at(13, "long"), [36, 48, 55], -15, .3)
tune(at(14, "leaves"), [(k * .25, .3, n) for k, n in enumerate([65, 69, 72, 74, 77, 81])], "glock", -22); tune(at(14, "sitting"), [(k * .5, .3, n) for k, n in enumerate([77, 74, 72, 69])], "glock", -22)
oompah(final, DUR - .75, ["F", "Bb", "C", "F", "F", "Bb", "C", "F"], 1.05)
b0 = math.ceil(final / 2) * 2.0
FIN = [(0, 1, 72), (1, .5, 77), (1.5, .5, 77), (2, 1, 81), (3, 1, 77), (4, 1.5, 82), (5.5, .5, 81), (6, 2, 79), (8, 1, 76), (9, .5, 79), (9.5, .5, 79), (10, 1, 82), (11, 1, 79), (12, 1.5, 81), (13.5, .5, 79), (14, 2, 77)]
for off in (0, 16): tune(b0 + off * B * 1.0 * 1, [(q, d, n) for q, d, n in FIN if b0 + (off + q + d) * B < DUR - .75], "fife", -21, .25); tune(b0 + off * B, [(q, d, n - 12) for q, d, n in FIN if b0 + (off + q + d) * B < DUR - .75], "horn", -21, -.25)
hit(DUR - .72, [41, 53, 60, 65, 69, 77], -7, .3); M(I.cymbal(.6, R, 1.2), DUR - .72, -20)

# ------------------------------------------------------------------ sound effects
def drone(d, f=62, seed=1):  # radial engines: detuned pulses + prop beat
    t = tt(d); y = sum(np.tanh(2.5 * np.sin(TAU * f * k * t + p)) for k, p in ((1, 0), (1.013, 1), (0.988, 2), (1.5, .4))); y *= 1 + .35 * np.sin(TAU * 11 * t)
    return lp(y + .5 * rng(seed).standard_normal(len(t)), 700) * np.sin(np.pi * np.linspace(0, 1, len(t))) ** .8
def bubble(f0=380, up=2.2, d=.09): t = tt(d); return np.sin(TAU * f0 * (t + (up - 1) * t * t / (2 * d))) * np.exp(-t / (d * .35)) * np.minimum(1, t / .002)
def rustle(d, r): n = ns(d); e = np.interp(np.linspace(0, 1, n), [0, .15, 1], [0, 1, 0]); return bp(r.standard_normal(n), 1800, 7500, 1) * e * (0.4 + np.abs(smooth_noise(n, r, 40)))
def thud(f=70): t = tt(.5); return np.sin(TAU * (f * t + 25 * .04 * (1 - np.exp(-t / .04)))) * np.exp(-t / .12) + .3 * lp(R.standard_normal(len(t)), 500) * np.exp(-t / .05)
def sweep(d, t, db, hi=2200, p=0.0): E(X.whoosh(d, R, .45, 350, hi), t - d * .45, db, p)
def horn(d, f=116): t = tt(d); return lp(sum(np.tanh(1.6 * np.sin(TAU * f * k * t)) / k ** .6 for k in (1, 1.5, 2.01)), 1400) * np.interp(t, [0, .08, d - .25, d], [0, 1, 1, 0])
sea = X.water_bed(DUR, R, .7); sea = st(sea); sfx += nrm(sea)[:, :N] * dbg(-27)
E(rustle(.5, R), .3, -20, .4); E(bubble(300), .38, -17, .4)
for k in range(5): E(bubble(260 + 70 * k, 1.8), warship - .08 + k * .035, -16, -.6 + .3 * k)
E(rustle(.5, R), warship - .05, -15); E(thud(80), warship, -13); E(X.whoa(R), warship + .15, -21, -.2); E(X.whoa(R), warship + .22, -23, .3)
E(rustle(.6, R), hiding - .02, -14); sweep(.7, hiding + .1, -20); E(drone(3.2), hiding - .3, -17, -.2)
sweep(.5, S[1], -16, 4000); E(drone(2.6, 66, 2), S[2] - .3, -13); E(X.bubbles(1.8, R, 22), at(2, "the", 1), -20); E(X.creak(1.6, R, 60, 34, X.CHAIN), at(2, "the", 1) + .1, -20); E(X.clink(R, 1200, .3), at(2, "gun"), -16); E(X.creak(.5, R, 90, 170, X.SMALLMETAL), at(2, "real"), -25)
sweep(.45, at(3, "so"), -20); E(bubble(420), at(3, "so") - .22, -18); E(I.glock(F(84), .6, R), at(3, "option") + .02, -19); sweep(.8, S[4] + .3, -18)
c = at(5, "chop")
for k in range(4): E(X.wood_crack(R), c + .2 + k * .385, -14 - (k > 0) * 3, .2)
E(X.timber_tear(R, .8), at(5, "half") + .05, -14); E(thud(55), at(5, "half") + .85, -9); E(rustle(.7, R), at(5, "half") + .8, -14)
for i in range(11): t = at(5, "and") + .02 + i * .105; E(bubble(240 + 38 * i, 1.7), t, -16, .7 - .13 * i); E(rustle(.18, R), t, -21, .7 - .13 * i)
for k in range(9): E(bp(R.standard_normal(ns(.16)), 900, 4200, 1) * np.sin(np.pi * np.linspace(0, 1, ns(.16))), S[6] + .05 + k * .31, -21, .5 - .11 * k)
wsh = lp(R.standard_normal(ns(1.7)), 2600) * np.interp(np.linspace(0, 1, ns(1.7)), [0, .15, .8, 1], [0, 1, .8, 0]); E(wsh, S[7], -17); sweep(.6, at(7, "islands"), -17); E(X.whoa(R), at(7, "islands") + .5, -20, .3); E(horn(.35, 233), at(7, "move") + .05, -21)
gull = lambda: sum((np.sin(TAU * np.cumsum(np.interp(tt(.32), [0, .08, .32], [1250, 1750, 1000])) / SR) * k for k in (1,))) * np.interp(tt(.32), [0, .05, .2, .32], [0, 1, .5, 0])
for t, p in ((S[1] + .8, .5), (S[1] + 1.2, .6), (S[8] + .5, -.5), (S[8] + .95, -.4), (S[15] + .7, .5), (S[15] + 1.1, .4), (S[17] + .6, -.5)): E(gull(), t, -29, p)
E(rustle(.5, R), freeze + .05, -21); E(drone(3.6, 58, 3), at(8, "while") - .5, -11, -.1)
for w, n in (("one", 0), ("one", 1), ("one", 2)): sweep(.35, at(9, w, n), -23)
a0, a1 = at(9, "sneeze"), over; ah = nrm(X.whoa(R, 210, .7)); E(ah, a0 - .05, -19, .1)
E(bp(R.standard_normal(ns(.22)), 700, 6000, 1) * np.exp(-tt(.22) / .06), over - .03, -15); E(thud(60), over, -14)
E(X.crickets(engine - S[10] - .3 + 4.6, R), S[10] + 1.0, -27)
chug_t = engine - .42; k = 0
while chug_t < dawn - .1:
    g = min(1, (chug_t - engine + .6) / 1.2); E(lp(R.standard_normal(ns(.12)), 420) * np.exp(-tt(.12) / .03), chug_t, -17 + 2 * g + (k % 2) * 1.5); E(thud(48)[:ns(.15)], chug_t, -19); chug_t += .24 - .1 * min(1, k / 9) if chug_t < S[11] else .25; k += 1
E(X.creak(.5, R, 40, 120, X.CHAIN), engine - .45, -19)
E(X.bird_chirps(2.2, R), dawn, -25, -.3); E(bubble(200, 2.6, .16), at(11, "brand") - .08, -12, .3); E(rustle(.5, R), at(11, "brand") - .05, -16, .3); E(I.glock(F(89), .5, R), at(11, "there") if any(w[0].lower().startswith("there") for w in TM["words"][11]) else at(11, "that"), -23)
E(drone(final - S[12] + .4, 70, 5) * 1.0, S[12] - .1, -25)
E(bubble(700, 1.4), S[13] + .33, -18)
for k in range(3): E(np.sin(TAU * 1180 * tt(.06)) * np.exp(-tt(.06) / .03), S[13] + .5 + k * .14, -25)
for w in ("straight", "long"): E(bp(R.standard_normal(ns(.35)), 1500, 5000, 1) * np.sin(np.pi * np.linspace(0, 1, ns(.35))), at(13, w), -21)
for i in range(9): E(bubble(260 + 40 * i, 1.7), at(14, "leaves") + .06 + i * .1, -18, .5 - .1 * i)
sweep(1.1, at(14, "sitting") + .5, -21, 1400); E(drone(1.4, 74, 8), at(14, "sitting") + .5, -18, .3)
E(horn(1.0), S[15] + .15, -19, -.3); E(X.whoa(R), at(15, "very") + .3, -21, .4); sweep(.6, S[16], -22, 1500); sweep(.6, S[17], -22)
j = at(17, "actually"); E(bubble(240, 2.4, .14), j, -12, -.2); E(rustle(.4, R), j, -17); E(lp(R.standard_normal(ns(.12)), 2500) * np.exp(-tt(.12) / .02), j + .02, -15)
for k in range(7): E(X.hurrah(R, 130 + 22 * k, 1 + .03 * k, k > 4), j + .1 + .05 * k, -25, -.7 + .22 * k)
E(X.applause(DUR - j - .1, R), j + .2, -23)

# ------------------------------------------------------------------ mix
v = read_wav(H + "/../voice/voice.wav"); v = st(v[0] if isinstance(v, tuple) else v); vv = np.zeros((2, N)); m = min(N, v.shape[1]); vv[:, :m] = v[:, :m]; v = hp(vv, 75)
v = shelf(peq(v, 3200, 2.0, .9), 9000, 1.5); env = np.sqrt(lp(np.maximum(v[0] ** 2, 0), 12) .clip(0) + 1e-9); th = dbg(-20); v = v * np.where(env > th, (th / np.maximum(env, th)) ** .45, 1)
v *= dbg(-17 - integrated(v)); key = np.zeros(N)
for a, b, _ in TM["spans"]: key[ns(max(0, a - .08)): ns(b + .1)] = 1
key = lp(key, 3).clip(0, 1); ir = make_ir(1.1, 7); wet = lambda x, g: x + dbg(g) * convolve_st(x, ir)[:, :N]
mus = wet(mus, -14); mus *= dbg(-26.5 - integrated(mus)) * dbg(3.5 * (1 - key) ); sfx = wet(sfx, -18); sfx *= dbg(-26 - integrated(sfx)) * dbg(-1.5 * key)
# speech-band ducker: wherever the narrator talks, hold the bed at least MIN_GAP dB below the voice
MIN_GAP = 7.5; step = ns(.02)
q = lambda x: 10 * np.log10(np.convolve((bp(x[0] + x[1], 300, 5000, 1) ** 2), np.ones(ns(.2)) / ns(.2), "same")[::step] + 1e-9)
for _ in range(2):
    mg = q(v) - q(mus + sfx); need = np.clip(MIN_GAP - mg, 0, 11) * (key[::step] > .5) * (q(v) > np.median(q(v)) - 14)
    need = np.convolve(np.convolve(need, np.ones(1)), np.hanning(9) / np.hanning(9).sum(), "same"); duck = dbg(-np.interp(np.arange(N), np.arange(len(need)) * step, need)); mus, sfx = mus * duck, sfx * duck
y = v + mus + sfx; y[:, -ns(.25):] *= np.linspace(1, 0, ns(.25)) ** .7
pk = dbg(-2.2)
for _ in range(3):
    y *= dbg(-14.5 - integrated(y)); a = np.abs(y).max(0); w = ns(.004); from scipy.ndimage import maximum_filter1d, uniform_filter1d
    g = uniform_filter1d(np.minimum(1, pk / maximum_filter1d(np.maximum(a, 1e-9), 2 * w + 1)), 2 * w + 1); y = y * g
write_wav(H + "/mix.wav", y, 24); print("dur", y.shape[1] / SR, "LUFS", round(float(integrated(y)), 2), "TP", round(float(true_peak(y)), 2), "voice", round(float(integrated(v)), 1), "music", round(float(integrated(mus)), 1), "sfx", round(float(integrated(sfx)), 1))
bed = mus + sfx; step = ns(.1); q = lambda x: 10 * np.log10(np.convolve((bp(x[0] + x[1], 300, 5000, 1) ** 2), np.ones(ns(.2)) / ns(.2), "same")[::step] + 1e-9)
mg = q(v) - q(bed); sp = key[::step] > .9; loud = q(v) > np.median(q(v)[sp]) - 12  # voice-active windows, speech band
print("voice/bed margin dB (speech band) median %.1f p10 %.1f; windows under 3 dB: %s" % (np.median(mg[sp & loud]), np.percentile(mg[sp & loud], 10), [round(float(i) * .1, 1) for i in np.where(sp & loud & (mg < 3))[0]]))
