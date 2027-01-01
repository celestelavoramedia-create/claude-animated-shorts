"""Subtitles from voice/timing.json -> out/subs.ass (burned in, spoken word highlighted) and out/<name>.srt (for uploads)."""
import json, re
W = json.load(open("voice/timing.json"))["words"]; NAME = "the-island-that-was-a-warship"
WEAK = {"a", "an", "the", "to", "of", "in", "and", "is", "for", "her", "its", "no", "by", "at", "so", "they", "she", "it's", "that", "on", "with", "i", "be", "out"}
def chunks(line):
    """Best split of a line: 2-4 words, at most 21 characters, breaking at punctuation and not after a weak word."""
    n, best = len(line), [(0, [])]
    def cost(c, last):
        txt = " ".join(x[0] for x in c); e = c[-1][0]
        if len(txt) > 21 and len(c) > 1: return 1e6
        x = abs(len(txt) - 14) * .12 + (5 if len(c) == 1 else 0) + (4 if c[-1][2] - c[0][1] < .5 else 0)
        x += 30 * sum(w[0][-1] in ".?!" for w in c[:-1]) + 7 * sum(w[0][-1] == "," for w in c[:-1])
        return x + (4 if e.lower() in WEAK and not last else 0) + (0 if e[-1] in ".,?!" else 1.5)
    for j in range(1, n + 1): best.append(min(((best[i][0] + cost(line[i:j], j == n), best[i][1] + [line[i:j]]) for i in range(max(0, j - 5), j)), key=lambda q: q[0]))
    return best[n][1]
C = [c for l in W for c in chunks(l)]
def ts(t, srt=False):
    u = round(t * (1000 if srt else 100)); k = 1000 if srt else 100; s = u // k
    return f"{s // 3600:02d}:{s // 60 % 60:02d}:{s % 60:02d},{u % k:03d}" if srt else f"{s // 3600}:{s // 60 % 60:02d}:{s % 60:02d}.{u % k:02d}"
head = """[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
WrapStyle: 2
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name,Fontname,Fontsize,PrimaryColour,SecondaryColour,OutlineColour,BackColour,Bold,Italic,Underline,StrikeOut,ScaleX,ScaleY,Spacing,Angle,BorderStyle,Outline,Shadow,Alignment,MarginL,MarginR,MarginV,Encoding
Style: S,Inter Black,94,&H00FFFFFF,&H00FFFFFF,&H00201410,&H80201410,0,0,0,0,100,100,0,0,1,9,4,5,0,0,0,1

[Events]
Format: Layer,Start,End,Style,Name,MarginL,MarginR,MarginV,Effect,Text
"""
ass, srt = [], []
for i, c in enumerate(C):
    nxt = C[i + 1][0][1] if i + 1 < len(C) else 1e9; end = min(nxt, c[-1][2] + .35); srt.append(f"{i + 1}\n{ts(c[0][1], 1)} --> {ts(end, 1)}\n{' '.join(w[0] for w in c)}\n")
    for k, w in enumerate(c):
        a, b = w[1], c[k + 1][1] if k + 1 < len(c) else end
        txt = " ".join((r"{\1c&H3CD8FF&}" + x[0] + r"{\1c&HFFFFFF&}") if j == k else x[0] for j, x in enumerate(c))
        pop = r"\fscx88\fscy88\t(0,90,\fscx100\fscy100)" if k == 0 else ""
        ass.append(f"Dialogue: 0,{ts(a)},{ts(b)},S,,0,0,0,,{{\\pos(540,1400){pop}}}{txt}")
open("out/subs.ass", "w").write(head + "\n".join(ass) + "\n"); open(f"out/{NAME}.srt", "w").write("\n".join(srt))
print(len(C), "|".join(" ".join(w[0] for w in c) for c in C)); print("longest", max(C, key=lambda c: len(" ".join(w[0] for w in c)))); print("shortest s", sorted(round(c[-1][2] - c[0][1], 2) for c in C)[:5])
