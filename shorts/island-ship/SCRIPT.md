# The Island That Was a Warship (67.5 s, 1080x1920, 30 fps)

True story: HNLMS *Abraham Crijnssen*, Java Sea, March 1942. Fact-checked claims and sources:
- Last vessel to escape Java, reached Fremantle 20 March 1942: https://seapower.navy.gov.au/hmas-abraham-crijnssen and https://en.wikipedia.org/wiki/HNLMS_Abraham_Crijnssen_(1936)
- Cut trees and foliage, sailed close to the coast by night, hid by day: same Australian Navy page; https://www.awm.gov.au/exhibitions/alliesinadversity/australia/crijnssen
- Repainted in camouflage colours: https://tracesofwar.com/articles/2728/Escape-of-Hr-Ms-Abraham-Crijnssen.htm
- Museum ship at the Dutch Navy Museum, Den Helder: navy page above
- Dramatised, not sourced: the crew jokes, the fisherman, the sneeze, the exact reasoning of the pilots

## Voice-over
- 00.05  This island is actually a warship, and it's hiding from an entire fleet.
- 03.73  It's nineteen forty-two, and a little Dutch minesweeper is trapped in the Java Sea.
- 07.80  Japanese planes own the sky, the big warships are already at the bottom, and she's got one real gun.
- 13.38  She can't fight them. She can't outrun them. So the crew picks option three.
- 17.06  Become an island.
- 18.18  They row ashore, chop down half a jungle, and tie it to the deck.
- 21.17  Whatever still looks like a ship gets a camouflage paint job.
- 24.20  One problem. Islands don't move.
- 26.22  So all day, they sit at anchor by the shore, and the whole crew freezes under the leaves while bombers pass overhead.
- 31.75  One wave, one cigarette, one guy who really needs to sneeze, and it's over.
- 35.83  Then the sun goes down, and the island starts its engine.
- 38.80  All night, it sneaks south. And every morning, there's a brand new island that wasn't there yesterday.
- 43.54  So why does nobody notice? You see, a pilot isn't counting islands. There are thousands.
- 48.19  He's hunting for things nature never makes. Straight lines, and a long white wake.
- 52.30  Leaves break up the lines. Sitting still erases the wake.
- 55.37  And that's how, on March twentieth, a very leafy island pulls into a harbor in Australia.
- 59.99  She was the last ship to make it out of Java.
- 62.03  Today she's a museum in the Netherlands, and for the first time, she actually wants to be found.

## Rebuild
1. Voice (Kokoro, `am_michael`): `KOKORO_DIR=<folder with kokoro-v1.0.onnx + voices-v1.0.bin> python voice/say.py am_michael 1.32` (run in `voice/`) writes `voice.wav` + `timing.json`; picture and sound both read `timing.json`.
2. Sound: `cd audio && python score.py` writes `mix.wav` (needs numpy, scipy).
3. Picture: `npm i && node render.mjs video out/picture.mp4 1080 4` (needs Playwright + Chromium, ffmpeg). Finished frames are cached in `.build/frames1080`: delete them after changing `src/`. Test stills: `node render.mjs stills <dir> 432 60,500`.
4. Mux: `ffmpeg -i out/picture.mp4 -i audio/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 256k -movflags +faststart out/the-island-that-was-a-warship.mp4`
