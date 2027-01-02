# python3 timing.py   estimates src/timing.json from src/story.json (used until there is a voice recording)
import json, os
H = os.path.dirname(os.path.abspath(__file__)); S = json.load(open(H + "/../src/story.json")); t = 0.0; L = []
n = lambda s: sum(ch.isalnum() for ch in s)
for l in S["lines"]:
    t += l["gap"]; s = t; caps = []
    for c in l["c"]: caps.append(round(t, 3)); t += .28 + .072 * n(c)
    t += l.get("hold", 0); L.append({"s": round(s, 3), "e": round(t, 3), "caps": caps})
json.dump({"end": round(t + .6, 3), "lines": L}, open(H + "/../src/timing.json", "w")); print("total", round(t + .6, 1), "s")
