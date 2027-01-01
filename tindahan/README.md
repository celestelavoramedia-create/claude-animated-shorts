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
    node film.mjs out/short.mp4 1 4 [narration.wav]     # full film, 4 workers, optional 48 kHz narration
    CHUNKS=0,1 node film.mjs out/short.mp4 1 4          # re-render only some 48-frame pieces

- `src/story.json`: line times and captions; `src/film.ts`: every scene, at times that match it
- `audio/sound.py`: original music and sound effects (numpy)
