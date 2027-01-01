# Offline voice-over (Kokoro, Apache-2.0 weights) + word timings (pocketsphinx forced alignment).
# usage: .venv/bin/python scripts/voice.py shorts/<name> [--voice am_michael] [--speed 1.1] [--gap 0.25]
# Google Cloud voices (Tagalog/Taglish and many more): --voice fil-PH-Wavenet-A. Any voice name with "-" goes to Google, which
# also returns exact word times. Key: injected by the cloud environment for texttospeech.googleapis.com, or set
# GOOGLE_TTS_KEY on your own computer. "--voice list:fil-PH" prints the voices of a language. Never write the key in a file.
# Reads script.txt (one spoken line per row; an optional "[12.5]" prefix pins the line's start in seconds) and writes
# voice/voice.wav (48 kHz mono 16-bit) + voice/words.json ([{"w","s","e"}, ...], seconds).
# A pinned line that is too long for its slot is sped up to fit (max 1.35x), and reported when it still does not fit.
import argparse, base64, html, io, json, os, re, sys, urllib.error, urllib.request
import numpy as np
import soundfile as sf
from math import gcd
from scipy.signal import resample_poly

ap = argparse.ArgumentParser()
ap.add_argument("dir"); ap.add_argument("--voice", default="am_michael")
ap.add_argument("--speed", type=float, default=1.1); ap.add_argument("--gap", type=float, default=0.25)
a = ap.parse_args()
SR = 48000
PAD = 0.3
API = os.environ.get("GOOGLE_TTS_URL", "https://texttospeech.googleapis.com/v1beta1")
GOOGLE = "-" in a.voice


def google(path, body=None):
    h = {"Content-Type": "application/json"}
    if os.environ.get("GOOGLE_TTS_KEY"): h["X-Goog-Api-Key"] = os.environ["GOOGLE_TTS_KEY"]
    try:
        with urllib.request.urlopen(urllib.request.Request(API + path, json.dumps(body).encode() if body else None, h), timeout=60) as f:
            return json.load(f)
    except urllib.error.HTTPError as e:
        sys.exit(f"Google voice failed: HTTP {e.code} {e.read().decode(errors='replace')[:400]}")


if a.voice.startswith("list:"):
    for v in google(f"/voices?languageCode={a.voice[5:]}").get("voices", []):
        print(v["name"], v["ssmlGender"])
    sys.exit()
if not GOOGLE:
    from kokoro_onnx import Kokoro
    from pocketsphinx import Decoder
    here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    tts = Kokoro(f"{here}/models/kokoro-v1.0.onnx", f"{here}/models/voices-v1.0.bin")
    dec = Decoder(samprate=16000, lm=None, beam=1e-100, pbeam=1e-100, wbeam=1e-80, loglevel="FATAL")


def to(x, sr, out):
    g = gcd(sr, out)
    return resample_poly(x, out // g, sr // g)


def say(text, speed):
    """-> samples at SR, word start times in seconds (None when the engine gives none)"""
    marks = None
    if GOOGLE:
        ws = text.split()
        ssml = "<speak>" + " ".join(f'<mark name="{i}"/>{html.escape(w)}' for i, w in enumerate(ws)) + "</speak>"
        res = google("/text:synthesize", {"input": {"ssml": ssml}, "voice": {"languageCode": "-".join(a.voice.split("-")[:2]), "name": a.voice},
                     "audioConfig": {"audioEncoding": "LINEAR16", "sampleRateHertz": 24000, "speakingRate": round(speed, 3)},
                     "enableTimePointing": ["SSML_MARK"]})
        x, sr = sf.read(io.BytesIO(base64.b64decode(res["audioContent"])))
        tp = {int(p["markName"]): p.get("timeSeconds", 0.0) for p in res.get("timepoints", [])}
        if len(tp) == len(ws): marks = [tp[i] for i in range(len(ws))]
    else:
        x, sr = tts.create(text, voice=a.voice, speed=speed, lang="en-us")
    on = np.flatnonzero(np.abs(x) > 0.01)  # trim the silence around the line
    i0 = max(0, on[0] - sr // 50)
    x = x[i0: on[-1] + sr // 20].astype(np.float64)
    if marks: marks = [min(max(0.0, m - i0 / sr), len(x) / sr) for m in marks]
    return to(x, sr, SR), marks


# rough letter-to-sound table: only has to be close enough to place a word that the dictionary does not know
LTS = {"th": "TH", "sh": "SH", "ch": "CH", "ph": "F", "ck": "K", "ng": "NG", "oo": "UW", "ee": "IY", "ea": "IY", "ou": "AW", "ow": "OW",
       "ai": "EY", "ay": "EY", "a": "AE", "b": "B", "c": "K", "d": "D", "e": "EH", "f": "F", "g": "G", "h": "HH", "i": "IH", "j": "JH",
       "k": "K", "l": "L", "m": "M", "n": "N", "o": "AA", "p": "P", "q": "K", "r": "R", "s": "S", "t": "T", "u": "AH", "v": "V",
       "w": "W", "x": "K S", "y": "IY", "z": "Z"}


def learn(word):
    if not dec.lookup_word(word):
        ph = " ".join(LTS[p] for p in re.findall("|".join(LTS), word))
        if ph: dec.add_word(word, ph, True)


def align(x, text, marks):
    """[(word, start, end)], exact?  Falls back to spacing by word length when the alignment fails
    (digits always do: write numbers as words)."""
    shown = text.split()
    if marks:
        return [(w, m, e) for w, m, e in zip(shown, marks, marks[1:] + [len(x) / SR])], True
    parts = [[p for p in re.sub(r"[^a-z' ]", " ", w.lower().replace("’", "'")).split() if p.strip("'")] for w in shown]
    flat = [p for ps in parts for p in ps]
    if not GOOGLE:
        for p in flat: learn(p)
    if not GOOGLE and all(parts) and all(dec.lookup_word(p) for p in flat):
        try:
            dec.set_align_text(" ".join(flat))
            dec.start_utt()
            pad = np.zeros(int(PAD * 16000))  # the aligner drops a final word that ends right at the cut
            y = np.concatenate([pad, to(x, SR, 16000), pad])
            y += np.random.default_rng(0).normal(0, 1e-4, len(y))
            dec.process_raw((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes(), full_utt=True)
            dec.end_utt()
            seg = [(max(0, s.start_frame / 100 - PAD), (s.end_frame + 1) / 100 - PAD) for s in dec.seg() if not s.word.startswith(("<", "["))]
            if len(seg) == len(flat):
                out, i = [], 0
                for w, ps in zip(shown, parts):
                    out.append((w, seg[i][0], seg[i + len(ps) - 1][1])); i += len(ps)
                return out, True
        except RuntimeError:
            pass
    n = np.cumsum([0] + [len(w) + 1 for w in shown]) / sum(len(w) + 1 for w in shown) * len(x) / SR
    return [(w, n[i], n[i + 1]) for i, w in enumerate(shown)], False


lines = []
for row in open(f"{a.dir}/script.txt", encoding="utf-8"):
    if row.strip():
        m = re.match(r"\s*(?:\[([\d.]+)\]\s*)?(.+)", row)
        lines.append((float(m[1]) if m[1] else None, m[2].strip()))

t, clips, words = 0.0, [], []
for i, (pin, text) in enumerate(lines):
    start = max(t, pin) if pin is not None else t
    if pin is not None and t > pin + 0.02:
        print(f"  ! line {i + 1} starts {t - pin:.2f} s late (previous line too long)")
    x, marks = say(text, a.speed)
    nxt = lines[i + 1][0] if i + 1 < len(lines) else None
    if nxt is not None:
        room = nxt - start - 0.12
        for _ in range(3):
            if len(x) / SR <= room: break
            sp = min(1.35, a.speed * len(x) / SR / max(room, 0.1) * 1.02)
            x, marks = say(text, sp)
    ws, exact = align(x, text, marks)
    words += [{"w": w, "s": round(start + s, 3), "e": round(start + e, 3)} for w, s, e in ws]
    clips.append((start, x))
    print(f"{start:6.2f}-{start + len(x) / SR:6.2f} {'aligned  ' if exact else 'ESTIMATED'} {text}")
    t = start + len(x) / SR + (a.gap if nxt is None else 0.1)

y = np.zeros(int(max(s * SR + len(x) for s, x in clips)) + SR // 10)
for s, x in clips:
    k = int(s * SR); y[k: k + len(x)] += x
y *= 0.8 / np.abs(y).max()
os.makedirs(f"{a.dir}/voice", exist_ok=True)
sf.write(f"{a.dir}/voice/voice.wav", y, SR, subtype="PCM_16")
json.dump(words, open(f"{a.dir}/voice/words.json", "w"), indent=0)
print(f"voice.wav {len(y) / SR:.2f} s, {len(words)} words ({len(words) / (len(y) / SR):.1f}/s)")
