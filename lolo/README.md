# Nag-Reply si Lolo

Second Tagalog cartoon short, in the style of `../tindahan` (shares its lighting). Animated, with captions, original music and sound effects; generated Tagalog voices.

    npm ci
    node render.mjs out/stills 1            # 7 scenes + 3 character sheets, 1080x1920
    node render.mjs out/check 0.5 hook door # a few, smaller

- `src/people.ts`: Lola Nena, Bea, Migs the rider, Lolo (photo only)
- `src/house.ts`: dining room, bedroom, rain; `src/art.ts`: phone screens, food
- `src/shots.ts`: camera, light and poses of each still
- `src/story.json`: lines and captions; `audio/timing.py` estimates `src/timing.json` from it
- `src/film.ts`: every shot as a function of time; `audio/sound.py`: score and effects

    python3 audio/timing.py                          # only while there is no voice recording
    node frames.mjs out/check 0.4 cuts 0.5           # one frame per shot
    node film.mjs out/lolo_preview.mp4 0.6666667 4   # whole film, 720p

Voices: `python audio/voice.py <kokoro.onnx> <voices dir>` writes `out/narration.wav` and re-times the film; then pass
`out/narration.wav` as the last argument of `film.mjs`. `MUSIC=0 python3 audio/sound.py out.wav out/narration.wav` gives voices and effects only.

`python audio/recorded.py <recording> <rider take>` does the same from a recorded reading (the cut points in `CUT` belong to one recording;
the recording itself is not in the repository). `audio/track.py` lays either one along the story.
