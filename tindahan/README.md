# Tindahan: "May Pumapasok sa Tindahan Namin"

Character and set stills for the cartoon version of the Reel. Our own characters and store; the ink, lens blur and grade passes come from `../templates/bridge/`.

    npm install
    node render.mjs out/stills 1            # everything, 1080x1920
    node render.mjs out/stills 0.5 hook     # one shot, half size

- `src/people.ts`: Mama, Kuya, Mika and Bantay (poses, faces, props)
- `src/world.ts`: the store, the street, the goods
- `src/light.ts`: day, night and bulb lighting
- `src/shots.ts`: camera, light and cast per shot

Needs Playwright with Chromium.

## The animated short

    node frames.mjs <dir> 0.35 cuts 0.25,0.8            # check frames from every scene
    node film.mjs out/short.mp4 1 4 [narration.wav]     # full film, 4 workers, optional 48 kHz narration (out/narration.wav)
    CHUNKS=0,1 node film.mjs out/short.mp4 1 4          # re-render only some 48-frame pieces

- `src/story.json`: line times and captions; `src/film.ts`: every scene, at times that match it
- `audio/lines.py`: who says what, with the Tagalog pronunciation; `audio/voice.py`: speaks it in three character voices and writes `src/timing.json`, which scenes, captions, mouths and sound all follow
- `audio/recorded.py`: the same job for a recorded human reading: cuts it into story order, trims pauses, writes `src/timing.json` (current version; the recording itself is not in the repository)
- Voices: Kokoro-82M (Apache-2.0), run locally. Model: npm `kokoro-q8-shards@1.0.0` (join the parts); voice files: npm `kokoro-js@1.2.1` `voices/`
- `audio/sound.py`: original music and sound effects (numpy)
