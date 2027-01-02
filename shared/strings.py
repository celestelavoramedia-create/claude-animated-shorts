"""Original piano-and-strings score, shared by the shorts: 70 bpm, warm F sharp major, sparse at first, hushed in the middle, wide and bright at the end.
score(put, sections, end): put(x, seconds, gain, pan) mixes a mono 48 kHz sound; sections = [(start, stop, "sparse" | "warm" | "hush" | "swell")]"""
import numpy as np
SR = 48000; E8 = 60 / 70 / 2; _ = None
T = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)
def fade(x, a, b): n, m = int(a * SR), int(b * SR); x[:n] *= np.linspace(0, 1, n); x[-m:] *= np.linspace(1, 0, m); return x
def piano(m, d=3.4, bright=1.0):  # felt piano
    t = T(d); f = hz(m); return fade(sum(np.sin(2 * np.pi * f * k * (1 + .0003 * k * k) * t) * np.exp(-t * (.9 + .75 * k)) / k ** (2.3 - .5 * bright) for k in range(1, 8)) * np.minimum(t / .007, 1), .002, .35) * .4
def strings(m, d, bright=1.0, att=.5):  # three slightly detuned players with slow vibrato
    t = T(d); f = hz(m); o = np.zeros(len(t))
    for c, p in ((-.0022, .4), (0, 2.1), (.0025, 4.0)):
        ph = 2 * np.pi * f * (1 + c) * t + .0035 * f / 5.2 * np.minimum(t / .8, 1) * np.sin(2 * np.pi * 5.2 * t + p)
        o += sum(np.sin(k * ph + p * k) / k ** (2.0 - .45 * bright) for k in range(1, 9) if f * k < 9000)
    return fade(o, min(att, d * .4), min(.8, d * .45)) * .1
# I, V/3, vi, IV, I/3, IV, ii, V
CH = [(42, (61, 66, 70)), (41, (61, 65, 68)), (39, (58, 63, 66)), (47, (59, 63, 66)), (46, (61, 66, 70)), (47, (59, 63, 66)), (44, (59, 63, 68)), (37, (61, 65, 68))]
MEL = [(0, 73, 3), (3, 70, 1), (4, 78, 4), (8, 77, 3), (11, 73, 1), (12, 75, 4), (16, 70, 3), (19, 73, 1), (20, 75, 2), (22, 73, 2), (24, 71, 3), (27, 70, 1), (28, 68, 4),
  (32, 73, 3), (35, 75, 1), (36, 78, 4), (40, 82, 3), (43, 80, 1), (44, 78, 2), (46, 75, 2), (48, 80, 3), (51, 78, 1), (52, 75, 2), (54, 71, 2), (56, 73, 6)]  # eighth, note, length
ARP = (0, 1, 2, 1, 3, 2, 1, 2)
def score(put, sections, end):
    for a, b, mode in sections:
        n = max(1, round((b - a) / (8 * E8))); e = (b - a) / (8 * n); lim = .8 if mode != sections[-1][2] else 1  # whole bars, stretched a little to land on the scene change
        while e > E8 * 1.18: n += 1; e = (b - a) / (8 * n)
        for k in range(n):
            ro, ch = CH[k % 8]; r = a + k * 8 * e; tones = (*ch, ch[0] + 12); L = 8 * e
            if mode == "hush":
                put(strings(ro + 12, L + .9, .2, 1.0), r, .6, -.2); put(strings(ch[1], L + .9, .2, 1.2), r, .35, .2); put(piano(ch[2] + 12, 4, .4), r, .3, .2); put(piano(ch[1], 4, .4), r + 4 * e, .24, -.1); continue
            put(piano(ro, 4, .7), r, .6 if mode != "swell" else .75, -.15)
            for q in range(8):
                if mode != "sparse" or q % 2 == 0: put(piano(tones[ARP[q]], 2.4, .4), r + q * e, .26 if q else .2, -.25 + .06 * q)
            if mode == "warm": [put(strings(m, L + .9, .3, .8), r, .3, p) for m, p in zip(ch, (-.5, 0, .5))]
            if mode == "swell":
                g = .36 + .22 * min(1, k / 3)
                for m, p in zip((ro + 12, *ch), (0, -.6, .1, .6)): put(strings(m, L + .9, .7, .6), r, g, p)
        for bar0 in range(0, n, 8):
            if mode == "hush": break
            for q, m, l in MEL:
                if q >= 8 * (n - bar0): break
                r = a + (bar0 * 8 + q) * e; put(piano(m, 3.4, 1), r, .6, .12)
                if mode == "swell": g = .5 + .3 * min(1, (bar0 * 8 + q) / 24); put(strings(m, l * e + .45, .9, .16), r, g, .25); put(strings(m + 12, l * e + .45, .6, .2), r, g * .3, -.3)
    for i, m in enumerate((42, 54, 61, 66, 70, 73, 78)): put(piano(m, 4.5, .8), end + i * .1, .5, (i - 3) * .12)
    for m, p in ((54, 0), (61, -.5), (66, .2), (70, .5)): put(strings(m, 3.8, .5, .5), end, .45, p)
