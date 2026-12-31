# Better Company (60 s vertical short)
Script and sources: `SCRIPT.md`. Uses `../engine/engine.ts` (renderer) and the cast, sets, voice and render scripts of `../spotlight`.

    ln -sfn ../spotlight/node_modules node_modules        # after `npm install` in ../spotlight
    (in a folder with kokoro) node ../spotlight/audio/tts.mjs af_heart 1.0 audio/lines.json
    cd audio && python3 voice.py <tts out/af_heart> && python3 score.py && python3 captions.py && cd ..
    node ../spotlight/render.mjs video out/film.mp4 1440 4
    ffmpeg -i out/film.mp4 -i audio/mix.wav -vf ass=audio/captions.ass -c:v libx264 -crf 16 -c:a aac -b:a 256k -shortest out/final.mp4
