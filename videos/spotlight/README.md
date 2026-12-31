# Nobody Is Looking at Your T-Shirt (about 60 s, vertical)
A short built on this repo's cartoon look: same character pen and face library, own cast, sets and score.
It renders with plain three.js in headless Chromium instead of Remotion, so it runs without a GPU.

| File | What it is |
|---|---|
| `SCRIPT.md`, `audio/lines.json` | Facts, sources and narration |
| `src/main.ts` | Story timeline, cameras, posing, post effects |
| `src/cast.ts`, `src/world.ts` | Characters and sets |
| `audio/tts.mjs` | Generates the narration lines |
| `audio/voice.py` | Joins the narration, writes word times (`words.json`) and the re-timing map (`warp.json`) from the first cut (`words_v1.json`) |
| `audio/score.py` | Synthesised music, sound effects and the final mix |
| `audio/captions.py` | Makes the word captions (`captions.ass`), burned in with ffmpeg's `ass` filter |
| `render.mjs` | `node render.mjs still out/s 540 0,60,960` or `node render.mjs video out/video.mp4 1440 4` |

Setup: `npm i`, Python with `numpy scipy`, ffmpeg and Playwright's Chromium.
The narration is the Kokoro-82M voice `af_heart` (Apache-2.0) at speed 1.0, one 24 kHz float32 file per line.
