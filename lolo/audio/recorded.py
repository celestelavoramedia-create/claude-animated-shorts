# Cuts a recorded reading into story order at a calm pace. python recorded.py <recording> [tempo=0.94]
import subprocess, sys, numpy as np
from track import build, SR, ls
TEMPO = float(sys.argv[2]) if len(sys.argv) > 2 else .94
# story line: phrases (start, end in the recording, where each caption starts in it, pause after)
CUT = {0: [(.14, 2.09, [.14], .45), (2.71, 3.43, [2.71], .45), (3.89, 5.14, [3.89], 0)], 1: [(5.8, 9.08, [5.8, 7.74], .5), (9.56, 10.56, [9.56], 0)], 2: [(36.95, 37.88, [36.95], 0)],
  3: [(11.15, 12.11, [11.15], .6), (12.69, 13.64, [12.69], 0)], 5: [(14.54, 15.88, [14.54], .6), (16.43, 17.17, [16.43], .3), (17.55, 18.39, [], 0)], 6: [(18.99, 20.01, [18.99], .25), (20.24, 22.06, [20.24], .5), (22.53, 23.86, [22.53], 0)],
  7: [(24.4, 24.9, [24.4], .3), (25.34, 26.49, [], 0)], 8: [(38.52, 39.53, [38.52], 0)], 9: [(26.98, 27.78, [26.98], .6), (28.3, 28.92, [28.3], 0)], 10: [(29.63, 31.33, [29.63], .5), (31.87, 32.72, [31.87], .5), (33.2, 34.32, [33.2], 0)],
  11: [(49.08, 51.34, [49.08, 50.16], .55), (52.15, 54.49, [52.15, 52.96], 0)], 12: [(34.95, 36.32, [34.95, 35.76], 0)], 13: [(55.25, 56.52, [55.25], .6), (57.35, 59.7, [57.35, 57.94, 58.6], 0)],
  14: [(40.94, 43.43, [40.94, 42.1], .55), (43.98, 45.7, [43.98, 44.76], 0)], 15: [(46.32, 47.2, [46.32], .7), (47.69, 48.54, [47.69], 0)], 16: [(60.14, 60.58, [60.14], .35), (61.18, 62.05, [], 0)]}
SEMI = {"bea": 0, "lola": -1.5, "rider": 0}; FIX = {16: (-6, .75)}  # pitch per character; line 16 was read high and loud: (semitones, level)
def ff(af, x=None): return np.frombuffer(subprocess.run(["ffmpeg", "-v", "error", *(["-i", sys.argv[1]] if x is None else ["-f", "f32le", "-ar", str(SR), "-ac", "1", "-i", "-"]), "-af", af, "-f", "f32le", "-ar", str(SR), "-ac", "1", "-"], input=None if x is None else x.astype("<f4").tobytes(), capture_output=True, check=True).stdout, "<f4")
rec = ff("highpass=f=70,acompressor=threshold=-24dB:ratio=2:attack=8:release=140")
def clip(i, a, b):
    x = rec[int(max(0, a - .04) * SR):int((b + .09) * SR)].copy(); x[:1400] *= np.linspace(0, 1, 1400); x[-3600:] *= np.linspace(1, 0, 3600); semi, lv = FIX.get(i, (SEMI[ls[i]["who"]], 1))
    x = ff(f"rubberband=tempo={TEMPO}:pitch={2 ** (semi / 12):.5f}:formant={'preserved' if i in FIX else 'shifted'}:pitchq=quality", x); return x / np.sqrt((x[np.abs(x) > .1 * np.abs(x).max()] ** 2).mean()) * .13 * lv
build({i: [(clip(i, a, b), [max(0, c - a) / TEMPO for c in cs], p) for a, b, cs, p in u] for i, u in CUT.items()})
