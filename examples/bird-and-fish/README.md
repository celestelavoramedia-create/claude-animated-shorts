# The bird and the fish (65 s, 1080x1920, captions burned in)
Original script inspired by "If a birds falls in love with a fish, where will they live?" by seizei
(https://seizei.substack.com/p/if-a-birds-falls-in-love-with-a-fish). No text from the piece is used.

- `voice.py` narration (Kokoro) + word timings, `web/story.js` shots, `web/draw.js` characters, `web/main.js` world, captions, effects
- `sound.py` original score, SFX and mix. Every cue is read from the word timings.

Build (needs Playwright, ffmpeg, `three@0.170`, Python with kokoro-onnx, sherpa-onnx, scipy, soundfile):
1. `python voice.py <kokoro model dir> <sherpa zipformer-small-en dir>`
2. `node render.mjs <node_modules/three> all 3` (`stills 1,5,9` for a quick look)
3. `python sound.py && sh finish.sh`

If the script changes, rerun all three steps.

30 s version: run the same steps with `CUT=30 BUILD=build30 OUT=bird-and-fish-30s` set (shorter script, `SHORT` in `voice.py`).
