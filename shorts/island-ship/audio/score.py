"""Soundtrack for "The Island That Was a Warship": sampled orchestra (FluidSynth + FluidR3 GM), soft SFX, voice chain, mix.
Every cue is timed from voice/timing.json. Run: python score.py -> mix.wav. Needs fluidsynth, FluidR3_GM.sf2, ffmpeg, numpy, scipy, mido."""
import json, math, os, subprocess
import mido, numpy as np
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from dsp import *
import sfx_gen as X
H = os.path.dirname(os.path.abspath(__file__)); TM = json.load(open(H + "/../voice/timing.json")); SF = os.environ.get("SF2", "/usr/share/sounds/sf2/FluidR3_GM.sf2")
TOTAL = math.ceil((TM["dur"] + 1.5) * 30); DUR = TOTAL / 30; N = ns(DUR); S = [s[0] for s in TM["spans"]]; END = TM["spans"][-1][1]
def at(i, w, n=0): return [t for x, t, _ in TM["words"][i] if x.lower().startswith(w)][n]
R = rng(1942)
# ------------------------------------------------------------------ sampled orchestra
INS = dict(pizz=(0, 45, 100, 50), tuba=(1, 58, 84, 58), horn=(2, 60, 84, 44), flute=(3, 73, 84, 78), glock=(4, 9, 74, 84), vibes=(5, 11, 92, 72), str=(6, 48, 82, 64), timp=(7, 47, 96, 60), bass=(8, 32, 104, 64),
           drum=(9, 0, 78, 64), celesta=(10, 8, 90, 90), clar=(11, 71, 84, 40), bsn=(12, 70, 92, 54), clap=(13, 126, 60, 64), harp=(14, 46, 92, 36), brass=(15, 61, 74, 64))  # channel, program, volume, pan
EV = []
def n(ins, p, t, d, v=80):
    t = max(0.02, t + (0 if ins in ("timp", "brass") else R.normal(0, .006))); v = int(np.clip(v + R.normal(0, 4), 8, 122)); c = INS[ins][0]
    EV.append((t, 1, c, int(p), v)); EV.append((min(t + d, DUR - .02), 0, c, int(p), 0))
B = 0.5
CH = {"Dm": (38, [62, 65, 69]), "Gm": (43, [62, 67, 70]), "A": (45, [61, 64, 69]), "Bb": (46, [62, 65, 70]), "F": (41, [60, 65, 69]), "C": (36, [60, 64, 67])}
def beats(a, b, st=B):
    k = math.ceil(a / st - .02)
    while k * st < b - .03: yield k, k * st; k += 1
def march(a, b, prog, v=1.0, snare=True):
    for k, t in beats(a, b):
        r, c = CH[prog[k // 4 % len(prog)]]
        if k % 2 == 0: n("tuba", r + (7 if k % 4 == 2 else 0) - (12 if r > 43 else 0), t, .34, 78 * v); n("bass", r + (7 if k % 4 == 2 else 0) - (12 if r > 43 else 0), t, .4, 70 * v)
        else: [n("pizz", p, t, .3, 66 * v) for p in c]; n("clar", c[1], t, .18, 46 * v)
    if snare:
        for k, t in beats(a, b, B / 2):
            x = [52, 0, 30, 22, 60, 0, 34, 34][k % 8]
            if x: n("drum", 38, t, .1, x * v)
def tiptoe(a, b, prog, v=1.0):
    for k, t in beats(a, b, B / 2):
        r, c = CH[prog[k // 8 % len(prog)]]; q = [0, None, 1, 2, None, 1, 0, None][k % 8]
        if q is not None: n("pizz", c[q], t, .25, 80 * v)
        if k % 4 == 0: p = r + (7 if k % 8 == 4 else 0); n("bass", p, t, .4, 84 * v); n("bsn", p + 12, t, .2, 58 * v)
def tune(t0, notes, ins, v, up=0, lim=1e9):
    for q, d, p in notes:
        if t0 + (q + d) * B <= lim: n(ins, p + up, t0 + q * B, d * B * .92, v)
def pad(ch, t, d, v=48, ins="str"): [n(ins, p, t, d, v) for p in ch]
def hit(t, ps, d=.4, v=92): [n("brass", p, t, d, v - 10) for p in ps[1:]]; [n("str", p, t, d + .15, v) for p in ps]; n("timp", 38 if ps[0] % 12 in (2, 9, 1) else 41, t, 1, v)
def after(t, st=2.0): return math.ceil(t / st - .02) * st
DM, FJ, EXP = ["Dm", "Gm", "A", "Dm"], ["F", "Bb", "C", "F"], ["Dm", "Bb", "F", "C"]
warship, hiding, over, engine, dawn, final = at(0, "warship"), at(0, "from"), at(9, "and"), at(10, "engine"), at(11, "and"), S[15]
pad([50, 57], 0, warship - .1, 40); tiptoe(0, warship - .15, DM, .9); hit(warship, [38, 50, 57, 62, 65], .4, 96); tiptoe(hiding, S[1] - .05, DM)
march(S[1], S[2] - .05, DM, .85); tune(after(S[1] - .6, 1), [(0, 1, 74), (1, .5, 72), (1.5, .5, 70), (2, 1, 69), (3, 1, 65), (4, 1.5, 67), (5.5, .5, 65), (6, 1, 64)], "flute", 66, 0, S[2] + .2)
pad([38, 50, 57, 62], S[2], at(2, "the", 1) - S[2], 66); [n("timp", 38, t, .5, 52) for k, t in beats(S[2], at(2, "the", 1), B)]
pad([34, 46, 53, 58, 61], at(2, "the", 1), 2.0, 62); n("timp", 34 + 7, at(2, "the", 1), 1.5, 70); n("pizz", 74, at(2, "one"), .3, 84); n("bsn", 50, at(2, "gun"), .35, 84)
tiptoe(S[3], at(3, "so") - .1, DM, .75); pad([57, 61, 64], at(3, "option"), S[4] - at(3, "option") - .05, 50); [n("drum", 38, t, .05, 14 + 34 * (t - at(3, "option"))) for k, t in beats(at(3, "option"), S[4] - .06, 1 / 18)]
hit(S[4], [41, 53, 60, 65, 69], .8, 90); [n("harp", p, S[4] + .3 + i * .05, .8, 70) for i, p in enumerate([65, 69, 72, 77, 81, 84])]
WORK = [(0, .5, 77), (.5, .5, 76), (1, .5, 77), (1.5, .5, 72), (2, 1, 69), (3, 1, 72), (4, .5, 74), (4.5, .5, 77), (5, 1, 74), (6, 1.5, 70), (8, .5, 76), (8.5, .5, 77), (9, .5, 79), (9.5, .5, 76), (10, 1, 72), (11, 1, 77), (12, .5, 77), (12.5, .5, 76), (13, .5, 77), (13.5, .5, 81), (14, 1.5, 77)]
march(S[5], S[7] - .2, FJ, .95); w0 = after(S[5] - .3); tune(w0, WORK, "glock", 60, 0, S[7] - .1); tune(w0, WORK, "clar", 66, -12, S[7] - .1); tune(w0, WORK, "flute", 58, 0, S[7] - .1)
hit(S[7], [38, 50], .25, 70); hit(at(7, "islands"), [38, 45, 50, 53, 57], .3, 84); hit(at(7, "move"), [37, 44, 49, 52, 58], .6, 80)
fz = at(8, "and"); pad([50, 57, 62, 65], S[8], fz - S[8], 44); tiptoe(S[8], fz - .1, DM, .55)
pad([38, 50, 57, 58], fz, over - fz - .15, 42); pad([62, 63], S[9], over - S[9] - .15, 38)
for k, t in beats(fz, over - .3, 1.0): n("timp", 38, t, .4, 44); n("timp", 38, t + .22, .4, 34)
for k, t in beats(S[9], over - .1): n("celesta", 86 if k % 2 else 81, t, .2, 48)
hit(over, [37, 49, 52, 55, 58], .7, 90)
pad([38, 50, 57, 62, 66, 69], S[10], 1.7, 56); tune(S[10] + .1, [(0, 1, 78), (1, 1, 74), (2, 1.5, 69)], "vibes", 66)
for i in range(4): n("bass", 38, engine + .1 + i * .25, .2, 64 + i * 8)
tiptoe(S[11], dawn - .1, DM, 1.05); march(S[11], dawn - .1, DM, .5, False); [n("drum", 42, t, .1, 24) for k, t in beats(S[11], dawn, .25)]
pad([41, 53, 60, 65, 69], dawn, at(11, "brand") - dawn, 52); tune(dawn, [(0, 1, 72), (1, 1, 77), (2, 1, 81)], "flute", 58); hit(at(11, "brand"), [41, 53, 57, 60, 65], .3, 82); tiptoe(at(11, "that"), S[12] - .1, FJ, .75)
tiptoe(S[12], final - .5, EXP, .8)
for k, t in beats(S[12], final - .5, 2.0): c = CH[EXP[k % 4]]; pad(c[1], t, min(1.95, final - .4 - t), 38); [n("harp", p + 12, t + i * .5, .6, 46) for i, p in enumerate(c[1])]
for w, c in (("straight", [50, 57, 62]), ("long", [48, 55, 60])): pad(c, at(13, w), .5, 74); n("timp", c[0] - 12 + 2, at(13, w), .6, 60)
[n("glock", p, at(14, "leaves") + i * .13, .3, 62) for i, p in enumerate([65, 69, 72, 77, 81, 84])]; [n("celesta", p, at(14, "sitting") + i * .25, .4, 60) for i, p in enumerate([84, 81, 77, 72, 69])]
march(final, END - .1, FJ, 1.0); f0 = after(final - .3); lim = END + .1
FIN = [(0, 1, 72), (1, .5, 77), (1.5, .5, 77), (2, 1, 81), (3, 1, 77), (4, 1.5, 82), (5.5, .5, 81), (6, 2, 79), (8, 1, 76), (9, .5, 79), (9.5, .5, 79), (10, 1, 82), (11, 1, 79), (12, 1.5, 81), (13.5, .5, 79), (14, 2, 77)]
for o in (0, 8.0): tune(f0 + o, FIN, "flute", 72, 0, lim); tune(f0 + o, FIN, "horn", 72, -12, lim); tune(f0 + o, FIN, "str", 56, -12, lim)
hit(END + .12, [41, 53, 60, 65, 69, 77], 1.1, 98); n("drum", 49, END + .12, 1.2, 62); [n("glock", p, END + .12 + i * .07, .8, 62) for i, p in enumerate([77, 81, 84, 89])]
act = at(17, "actually"); [n("clap", p, act + .15, DUR - act - .3, 70) for p in (55, 60, 64)]
def synth(evs, name):
    mf = mido.MidiFile(ticks_per_beat=1000); tr = mido.MidiTrack(); mf.tracks.append(tr); tr.append(mido.MetaMessage("set_tempo", tempo=1000000))
    for c, p, vol, pn in INS.values():
        tr.append(mido.Message("program_change", channel=c, program=p)); [tr.append(mido.Message("control_change", channel=c, control=k, value=v)) for k, v in ((7, vol), (10, pn), (91, 52), (93, 0))]
    last = 0
    for t, on, c, p, v in sorted(evs): tk = round(t * 1000); tr.append(mido.Message("note_on" if on else "note_off", channel=c, note=p, velocity=v, time=tk - last)); last = tk
    os.makedirs(H + "/_cache", exist_ok=True); mf.save(f"{H}/_cache/{name}.mid"); w = f"{H}/_cache/{name}.wav"
    subprocess.run(["fluidsynth", "-ni", "-q", "-g", "0.5", "-r", "48000", "-O", "s24", "-o", "synth.reverb.room-size=0.62", "-o", "synth.reverb.level=0.55", "-o", "synth.reverb.damp=0.35", "-o", "synth.polyphony=512", "-F", w, SF, f"{H}/_cache/{name}.mid"], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    x = read_wav(w)[0]; o = np.zeros((2, N)); m = min(N, x.shape[1]); o[:, :m] = x[:, :m]; return o
mus = synth([e for e in EV if e[2] != 13], "music"); crowd = synth([e for e in EV if e[2] == 13], "crowd")

# ------------------------------------------------------------------ sound effects: few, soft, rounded
sfx = np.zeros((2, N)); nrm = lambda x: x / (np.abs(x).max() + 1e-9)
def E(x, t, db, p=0.0): x = np.asarray(x, float); place(sfx, pan(nrm(x), p), t, dbg(db))
def drone(d, f=58, seed=1):
    t = tt(d); r = rng(seed); y = sum(a * np.sin(TAU * f * k * t + p) for k, a, p in ((1, 1, 0), (1.012, .9, 1), (2, .5, 2), (2.03, .45, .3), (3.01, .22, 1), (4.04, .1, 0)))
    return lp(y * (1 + .22 * np.sin(TAU * 9 * t)) + .25 * lp(r.standard_normal(len(t)), 350), 420) * np.sin(np.pi * np.linspace(0, 1, len(t))) ** 1.3
def pop(f=380, up=1.9, d=.1): t = tt(d); return np.sin(TAU * f * (t + (up - 1) * t * t / (2 * d))) * np.exp(-t / (d * .32)) * np.minimum(1, t / .004)
def rustle(d, r): m = ns(d); e = np.interp(np.linspace(0, 1, m), [0, .25, 1], [0, 1, 0]) ** 1.5; return bp(r.standard_normal(m), 900, 4800, 1) * e * (.4 + np.abs(smooth_noise(m, r, 28)))
def thud(f=62): t = tt(.6); return np.sin(TAU * (f * t + 1.1 * (1 - np.exp(-t / .04)))) * np.exp(-t / .14) * np.minimum(1, t / .003)
def whoosh(d): m = ns(d); u = np.linspace(0, 1, m); y = R.standard_normal(m); return (bp(y, 250, 900, 1) * (1 - u) + bp(y, 500, 1800, 1) * u * .8) * np.sin(np.pi * u) ** 2.2
def sw(t, d=.7, db=-22, p=0.0): E(whoosh(d), t - d / 2, db, p)
def horn(d, f=98): t = tt(d); return lp(sum(a * np.sin(TAU * f * k * t) for k, a in ((1, 1), (1.5, .7), (2, .5), (3, .35), (4, .15))), 900) * np.interp(t, [0, .15, d - .35, d], [0, 1, .9, 0])
t_ = np.arange(N) / SR; swell = .65 + .35 * np.sin(TAU * t_ / 5.3) * np.sin(TAU * t_ / 8.1 + 1)
sfx += np.stack([lp(R.standard_normal(N), 520) * swell, lp(R.standard_normal(N), 520) * np.roll(swell, ns(1.1))]) * dbg(-19)  # sea bed
E(rustle(.5, R), .34, -24, .4); sw(.45, 1.0, -24); sw(warship - .2, .5, -20)
for k in range(4): E(pop(280 + 70 * k), warship - .06 + k * .05, -19, -.5 + .3 * k)
E(rustle(.7, R), warship - .05, -19); E(thud(), warship, -12); E(rustle(.8, R), hiding - .05, -18); sw(hiding + .1); E(drone(3.4), hiding - .2, -14, -.2)
sw(S[1], .6, -18); E(drone(3.4, 62, 2), S[2] - .4, -12); E(X.bubbles(2.0, R, 14), at(2, "the", 1), -27); sw(at(2, "the", 1), .6, -23); E(pop(500), at(3, "so") - .22, -22); sw(at(3, "so"), .5, -25); sw(S[4] + .5, .9)
c = at(5, "chop"); h = at(5, "half")
for k in range(2): E(lp(X.wood_crack(R), 3200), c + .2 + k * .385, -17, .2)
E(lp(X.timber_tear(R, .8), 2600), h + .05, -21); E(thud(50), h + .85, -10); E(rustle(.8, R), h + .75, -19)
for i in range(9): t = at(5, "and") + .05 + i * .14; E(pop(260 + 36 * i), t, -20, .6 - .14 * i); E(rustle(.25, R), t, -26, .6 - .14 * i)
for k in range(8): E(bp(R.standard_normal(ns(.2)), 600, 2600, 1) * np.sin(np.pi * np.linspace(0, 1, ns(.2))) ** 2, S[6] + .05 + k * .37, -27, .4 - .1 * k)
E(lp(R.standard_normal(ns(1.9)), 1500) * np.sin(np.pi * np.linspace(0, 1, ns(1.9))), S[7], -20); sw(at(7, "islands"), .6, -21); sw(S[8], .8, -23)
E(rustle(.6, R), fz, -24); E(drone(4.0, 54, 3), at(8, "while") - .6, -10, -.1); [sw(at(9, "one", k), .35, -28) for k in (1, 2)]; E(thud(56), over, -13)
E(lp(X.crickets(dawn - S[10] - .8, R), 5200), S[10] + 1.0, -33)
t = engine - .42; k = 0
while t < dawn - .1: g = min(1, max(0, (t - engine + .6) / 1.2)); E(thud(46)[:ns(.2)] * np.linspace(1, 0, ns(.2)), t, -20 + 3 * g); E(lp(R.standard_normal(ns(.14)), 380) * np.exp(-tt(.14) / .035), t, -24 + 3 * g); t += .25; k += 1
E(lp(X.bird_chirps(2.4, R), 6000), dawn + .2, -31, -.3); E(pop(210, 2.3, .17), at(11, "brand") - .06, -15, .3); E(rustle(.6, R), at(11, "brand") - .05, -20, .3); sw(S[12], .5, -25)
E(drone(final - S[12], 66, 5), S[12] - .1, -24); E(pop(640, 1.3), S[13] + .35, -24); sw(at(13, "straight") - .1, .6, -23)
for i in range(8): E(rustle(.25, R), at(14, "leaves") + .08 + i * .11, -25, .5 - .12 * i)
sw(at(14, "sitting") + .7, 1.3, -23); E(horn(1.5), S[15] + .2, -20, -.3); sw(S[16], .7, -25); sw(S[17], .7, -25); E(pop(230, 2.2, .15), act, -14, -.2); E(rustle(.5, R), act, -21)

# ------------------------------------------------------------------ voice chain + mix
subprocess.run(["ffmpeg", "-nostdin", "-y", "-loglevel", "error", "-i", H + "/../voice/voice.wav", "-af", "highpass=f=70,equalizer=f=260:t=q:w=1:g=-2,acompressor=threshold=-24dB:ratio=2.5:attack=10:release=160:knee=6,deesser=i=0.35,equalizer=f=3200:t=q:w=1.2:g=1.5,highshelf=f=9000:g=2", "-c:a", "pcm_s24le", H + "/_cache/voice.wav"], check=True)
v0 = st(read_wav(H + "/_cache/voice.wav")[0]); v = np.zeros((2, N)); m = min(N, v0.shape[1]); v[:, :m] = v0[:, :m]
room = make_ir(.35, 3); v = v + dbg(-27) * convolve_st(v, room)[:, :N]; v *= dbg(-16.5 - integrated(v))
key = np.zeros(N)
for a, b, _ in TM["spans"]: key[ns(max(0, a - .1)): ns(b)] = 1
hall = make_ir(1.3, 7); mus = peq(mus, 2800, -2.5, .8); mus *= dbg(-22.5 - integrated(mus)); sfx = sfx + dbg(-15) * convolve_st(sfx, hall)[:, :N]; sfx *= dbg(-27.5 - integrated(sfx)); crowd = hp(crowd, 200); crowd *= dbg(-24) / (np.sqrt((crowd[:, ns(act + 1):] ** 2).mean()) + 1e-9)
STEP = ns(.02); q = lambda x: 10 * np.log10(np.maximum(uniform_filter1d(bp(x[0] + x[1], 300, 5000, 1) ** 2, ns(.3), mode="constant"), 0)[::STEP] + 1e-9)
def smooth(g, s): w = np.hanning(int(s / .02) | 1); return np.convolve(np.pad(g, len(w) // 2, "edge"), w / w.sum(), "valid")
def ride(x, gap, s):  # slow, inaudible ducking: hold x at least `gap` dB under the voice while it talks
    qv = q(v); on = (key[::STEP] > .5) & (qv > np.median(qv) - 9); need = np.clip(gap - (qv - q(x)), 0, 14) * on; need = maximum_filter1d(need, int(s / .02) | 1)
    return x * dbg(-np.interp(np.arange(N), np.arange(len(need)) * STEP, smooth(need, s)))
mus, sfx, crowd = ride(mus, 10, .7), ride(sfx, 13, .35), ride(crowd, 12, .5)
y = v + mus + sfx + crowd; y[:, -ns(.5):] *= np.cos(np.linspace(0, np.pi / 2, ns(.5))); pk = dbg(-2.0)
for _ in range(3): y *= dbg(-14.5 - integrated(y)); w = ns(.005); g = uniform_filter1d(np.minimum(1, pk / maximum_filter1d(np.maximum(np.abs(y).max(0), 1e-9), 2 * w + 1)), 2 * w + 1); gr = -20 * np.log10(g.min()); y = y * g
write_wav(H + "/mix.wav", y, 24)
sp = (key[::STEP] > .5) & (q(v) > np.median(q(v)) - 9); mg = (q(v) - q(mus + sfx + crowd))[sp]
print(f"dur {y.shape[1] / SR:.2f}  LUFS {integrated(y):.1f}  TP {true_peak(y):.1f}  LRA {lra(y):.1f}  limiter max {gr:.1f} dB | voice {integrated(v):.1f} music {integrated(mus):.1f} sfx {integrated(sfx):.1f} | voice over bed: median {np.median(mg):.1f} p5 {np.percentile(mg, 5):.1f} min {mg.min():.1f} dB")
