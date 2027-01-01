# The Island That Was a Warship (76.9 s, 1080x1920, 30 fps)

True story: HNLMS *Abraham Crijnssen*, Java Sea, March 1942. Fact-checked claims and sources:
- Last vessel to escape Java, reached Fremantle 20 March 1942: https://seapower.navy.gov.au/hmas-abraham-crijnssen and https://en.wikipedia.org/wiki/HNLMS_Abraham_Crijnssen_(1936)
- Cut trees and foliage, sailed close to the coast by night, hid by day: same Australian Navy page; https://www.awm.gov.au/exhibitions/alliesinadversity/australia/crijnssen
- Repainted in camouflage colours: https://tracesofwar.com/articles/2728/Escape-of-Hr-Ms-Abraham-Crijnssen.htm
- Museum ship at the Dutch Navy Museum, Den Helder: navy page above
- Dramatised, not sourced: the crew jokes, the fisherman, the sneeze, the exact reasoning of the pilots

## Voice-over
- 00.12  Look closely. This is not an island. It's a warship, hiding from an entire fleet.
- 05.03  It's nineteen forty-two, and a little Dutch minesweeper is trapped in the Java Sea.
- 09.46  Japanese planes own the sky, the big warships are already at the bottom, and she's got one real gun.
- 15.62  She can't fight them. She can't outrun them. So the crew picks option three.
- 19.73  Become an island.
- 21.07  They row ashore, chop down half a jungle, and tie it to the deck.
- 24.62  Whatever still looks like a ship gets a camouflage paint job.
- 27.98  One problem. Islands don't move.
- 30.24  So all day, they sit at anchor by the shore, and the whole crew freezes under the leaves while bombers pass overhead.
- 36.04  One wave, one cigarette, one guy who really needs to sneeze, and it's over.
- 40.56  Then the sun goes down, and the island starts its engine.
- 43.88  All night, it sneaks south. And every morning, there's a brand new island that wasn't there yesterday.
- 49.30  So why does nobody notice? You see, a pilot isn't counting islands. There are thousands.
- 54.60  He's hunting for things nature never makes. Straight lines, and a long white wake.
- 59.34  Leaves break up the lines. Sitting still erases the wake.
- 62.76  And that's how, on March twentieth, a very leafy island pulls into a harbor in Australia.
- 67.98  She was the last ship to make it out of Java.
- 70.34  Today she's a museum in the Netherlands, and for the first time, she actually wants to be found.

## Rebuild
1. Voice (Kokoro, `af_heart`): `cd voice && KOKORO_DIR=<folder with kokoro-v1.0.onnx + voices-v1.0.bin> python say.py af_heart 1.12` writes `voice.wav` + `timing.json` (exact word times from the model; needs onnx, onnxruntime, kokoro-onnx). Picture, sound and subtitles all read `timing.json`.
2. Sound: `cd audio && python score.py` writes `mix.wav` (needs fluidsynth, the FluidR3 GM soundfont, ffmpeg, numpy, scipy, mido).
3. Picture: `npm i && node render.mjs video out/picture.mp4 1080 4` (needs Playwright + Chromium, ffmpeg). Finished frames are cached in `.build/frames1080`: delete them after changing `src/` or `timing.json`. Test stills: `node render.mjs stills <dir> 432 60,500`.
4. Subtitles: `python subs.py` writes `out/subs.ass` and an `.srt` (font: Inter Black).
5. Final: `./final.sh` encodes frames + sound + burned-in subtitles to `out/the-island-that-was-a-warship.mp4`.
