"""Soundtrack for the Emu War hook: synthesized march + SFX under the voice. python3 make.py -> ../public/mix.wav"""
import json, os
import numpy as np
from scipy import signal
import soundfile as sf
import dsp as D, instruments as I, sfx_gen as G
from dsp import SR, ns, tt, place, pan, dbg, bp, lp, hp, rng

HERE = os.path.dirname(os.path.abspath(__file__)); FPS = 30; DUR = 396 / FPS; N = ns(DUR)
F = lambda f: f / FPS
BIRDS, POP, GUN1, GUN2, FIRE, FIRE_END, CHASE, LEGS, WON, HAT = map(F, (88, 110, 190, 201, 219, 263, 263, 291, 321, 348))
TADA = 12.03   # the sting waits for the last word to finish
mus, sfx, r = np.zeros((2, N)), np.zeros((2, N)), rng(7)
f = I.m2f

# ---------------- music: an original pompous little march that keeps getting interrupted
def oom(t, root, chord, v=0.6, p=0.25):
    place(mus, pan(I.brass(f(root), p * 0.8, v, r, "tuba"), -0.1), t, 0.8)
    for m in chord: place(mus, pan(I.brass(f(m), p * 0.35, v * 0.55, r, "horn"), 0.25), t + p, 0.42)
def tune(t0, notes, beat, v=0.6, g=0.42):
    t = t0
    for m, b in notes:
        if m: place(mus, pan(I.fife(f(m), b * beat * 0.85, v, r), 0.2), t, g); place(mus, pan(I.glock(f(m), v * 0.5, r, 0.7), -0.25), t, 0.22)
        t += b * beat
def sn(t, v): place(mus, pan(I.snare(v, r), 0.05), t, 0.5)
C, Gc, Fc = (60, 64, 67), (59, 62, 67), (60, 65, 69)
b = 0.46
for i, (ro, ch) in enumerate([(36, C), (43, C), (41, Fc), (43, Gc), (36, C), (43, C)]): oom(0.02 + i * b, ro, ch, 0.62, b / 2)
for k in range(24): (sn(0.02 + k * b / 4, 0.62 if k % 4 == 0 else 0.22 if k % 2 else 0.36) if 0.02 + k * b / 4 < BIRDS - 0.06 else None)
tune(0.02, [(79, 1), (84, .5), (86, .5), (88, 1), (84, 1), (81, .75), (83, .25), (84, .9)], b)
place(mus, I.timpani(f(36), 0.9, r), BIRDS, 0.7)                       # everything stops dead on "birds"
place(mus, I.pad([f(41), f(48), f(53), f(56)], 1.5, 0.6, r, att=1.0, rel=0.25), POP, 0.55)   # dread
for t, v in I.snare_roll(POP + 0.1, F(158) - 0.05, 0.08, 0.6, r): sn(t, v * 0.7)
place(mus, D.widen(I.cymbal(0.7, r), r), F(158), 0.4)
b2 = 0.42
for i, (ro, ch) in enumerate([(38, (62, 65, 69)), (43, Gc), (38, (62, 65, 69)), (43, Gc)]): oom(F(159) + i * b2, ro, ch, 0.6, b2 / 2)
for k in range(17): sn(F(159) + k * b2 / 4, 0.6 if k % 4 == 0 else 0.28)
tune(F(159), [(74, .5), (77, .5), (81, 1), (79, .5), (77, .5), (74, 1)], b2, 0.55)
for t, v in I.snare_roll(FIRE, FIRE_END, 0.3, 0.8, r): sn(t, v * 0.6)
b3 = 0.31                                                                # chase: galop
for i in range(6): oom(CHASE + i * b3, [36, 43, 41, 43, 36, 43][i], [C, C, Fc, Gc, C, Gc][i], 0.66, b3 / 2)
for k in range(24): sn(CHASE + k * b3 / 4, 0.55 if k % 4 == 0 else 0.4 if k % 4 == 2 else 0.22)
tune(CHASE, [(84, .25), (86, .25), (88, .25), (86, .25), (84, .5), (79, .5), (81, .25), (83, .25), (84, .25), (86, .25), (88, .5), (84, .5), (86, .25), (88, .25), (89, .25), (91, .25), (93, .4)], b3, 0.62)
for i, m in enumerate((55, 54, 53)): place(mus, pan(I.brass(f(m), 0.2, 0.5, r, "horn", fall=-1.5 if i == 2 else 0), 0.1), WON + 0.1 + i * 0.24, 0.6)   # sad trombone, short
for m in (36, 48, 55, 60, 64, 67, 72): place(mus, pan(I.brass(f(m), 0.75, 0.85, r, "stab" if m > 50 else "tuba"), (m - 55) / 40), TADA, 0.42)            # ta-da
place(mus, I.timpani(f(36), 1, r), TADA, 0.8); place(mus, D.widen(I.cymbal(0.9, r), r), TADA, 0.5)
place(mus, pan(I.glock(f(84), 0.7, r), 0), TADA + 0.8, 0.35)

# ---------------- sfx
def boom(v=1.0, f0=78, d=0.5):   # emus really do "drum": a deep hollow thump
    t = tt(d); return v * np.sin(2 * np.pi * (f0 * t + 5 * (1 - np.exp(-t / 0.05)))) * np.exp(-t / 0.13) * (1 - np.exp(-t / 0.006)) + 0.35 * v * np.sin(4 * np.pi * f0 * t) * np.exp(-t / 0.07)
def pop(p): t = tt(0.09); return np.sin(2 * np.pi * np.cumsum(p * (1 + 1.4 * t / 0.09)) / SR) * np.exp(-t / 0.022)
def shot(rr): n = ns(0.16); t = np.arange(n) / SR; z = rr.standard_normal(n); return 1.1 * bp(z, 250, 5200) * np.exp(-t / 0.018) + 0.9 * lp(z, 500) * np.exp(-t / 0.045) + 0.8 * np.sin(2 * np.pi * (70 * t + 3 * (1 - np.exp(-t / 0.01)))) * np.exp(-t / 0.04)
def thud(rr, v=1): n = ns(0.3); t = np.arange(n) / SR; return v * (np.sin(2 * np.pi * (62 * t + 3 * (1 - np.exp(-t / 0.02)))) * np.exp(-t / 0.07) + 0.5 * lp(rr.standard_normal(n), 1200) * np.exp(-t / 0.02))
def zip_(rr): n = ns(0.22); t = np.arange(n) / SR; fr = 2600 * np.exp(-t / 0.13) + 700; return (0.5 * np.sin(2 * np.pi * np.cumsum(fr) / SR) + 0.8 * bp(rr.standard_normal(n), 1500, 6000)) * np.sin(np.pi * t / t[-1]) ** 2
place(sfx, G.breeze(DUR, r), 0, 0.25)
place(sfx, G.whoosh(0.4, r, 0.12), F(85), 0.9); place(sfx, boom(1.3), BIRDS + 0.03, 1.0); place(sfx, boom(0.9), BIRDS + 0.32, 0.8)
place(sfx, G.whoosh(1.2, r, 0.75), F(108), 0.6)
for i in range(64):               # the horde popping up, near to far
    d = 3.2 + 90 * (i / 64) ** 1.25; place(sfx, pan(pop(r.uniform(260, 620)), r.uniform(-.8, .8)), POP + min(26, d * .36) / FPS + r.uniform(0, .1), 0.5 / (1 + d / 28))
for t, v in ((F(140), .7), (F(146), .8), (F(152), .9)): place(sfx, pan(boom(v, r.uniform(66, 84)), r.uniform(-.5, .5)), t, 0.8)
for t, p in ((GUN1, -0.1), (GUN2, 0.25)):
    place(sfx, G.whoosh(0.22, r, 0.17), t - 0.2, 0.5); place(sfx, pan(thud(r), p), t, 1.1)
    for k in range(4): place(sfx, pan(G.clink(r, dur=0.16), p), t + 0.01 + k * 0.035, 0.5)
for g, p in ((0, -0.2), (0.047, 0.25)):
    t = FIRE + g
    while t < FIRE_END - 0.03: place(sfx, pan(shot(r), p), t, 0.62); t += 0.094
for i in range(46): place(sfx, pan(G.clink(r, r.uniform(2600, 5200), 0.1), r.uniform(-.6, .3)), FIRE + 0.45 + i * 0.022, 0.16)
t = CHASE; k = 0
while t < WON - 0.05: place(sfx, pan(thud(r, .8), 0.1 * (-1) ** k), t, 0.75 if t >= LEGS else 0.5); t += 1 / 6.6; k += 1
for i in range(7): place(sfx, pan(zip_(r), r.uniform(-.8, .8)), CHASE + 0.1 + i * 0.24, 0.3)
place(sfx, G.whoosh(0.35, r, 0.1), LEGS - 0.07, 0.9)
place(sfx, G.whoosh(0.3, r, 0.22), HAT - 0.25, 0.7); place(sfx, thud(r, .6), HAT, 0.8)
place(sfx, boom(1.2), TADA + 0.5, 1.0)
for i in range(4): place(sfx, pan(G.clink(r, 1900 + 300 * i, 0.25), 0), WON + 0.05 + i * 0.16, 0.12)

# ---------------- mix: voice untouched but for gain; bed ducks under it
v, sr = sf.read(os.path.join(HERE, "voice.wav")); assert sr == 24000
v = signal.resample_poly(v, 2, 1); voice = np.zeros((2, N)); place(voice, v, 0)
voice *= dbg(-15.5 - D.integrated(voice))
env = np.zeros(N)
for a, z in json.load(open(os.path.join(HERE, "lines.json"))): env[ns(a - .05):ns(z)] = 1
env = signal.filtfilt(*signal.butter(1, 5 / (SR / 2)), env); duck = lambda db: dbg(db * env)
verb = D.make_ir(0.9, 3)
mus = mus + 0.12 * D.convolve_st(mus, verb); sfx = sfx + 0.08 * D.convolve_st(sfx, verb)
mus *= dbg(-20 - D.integrated(mus)) * duck(-4); sfx *= dbg(-20 - D.integrated(sfx)) * duck(-5)
mix = voice + mus + sfx
fade = np.ones(N); fade[-ns(.12):] = np.linspace(1, 0, ns(.12)); mix *= fade
mix *= dbg(-14.5 - D.integrated(mix))
c = dbg(-1.6); pk = np.abs(signal.resample_poly(mix, 4, 1, axis=1)).max(0).reshape(-1, 4).max(1)   # look-ahead limiter
g = np.minimum(1, c / np.maximum(pk, 1e-9)); w = ns(.004)
from scipy.ndimage import minimum_filter1d, uniform_filter1d
g = uniform_filter1d(minimum_filter1d(g, 2 * w + 1), w); mix *= g
os.makedirs(os.path.join(HERE, "../public"), exist_ok=True); sf.write(os.path.join(HERE, "../public/mix.wav"), mix.T, SR, "PCM_24")
print("LUFS %.1f  TP %.1f  max GR %.1f dB" % (D.integrated(mix), D.true_peak(mix), 20 * np.log10(g.min())))
for (a, z) in json.load(open(os.path.join(HERE, "lines.json"))):
    s = slice(ns(a), ns(z)); print("line %.2f-%.2f  voice-bed margin %.1f LU" % (a, z, D.integrated(voice[:, s]) - D.integrated((mus + sfx)[:, s])))
