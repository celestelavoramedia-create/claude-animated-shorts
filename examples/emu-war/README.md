# The Emu War (hook video)

A 13 s vertical hook (1080x1920, 30 fps) made with the cartoon short skill: the first beats of a story short, ending on the twist.

## Script
> In 1932, Australia went to war with birds. Twenty thousand emus. The army brought two machine guns, and ten thousand bullets. The emus brought legs. And the emus won.

**Facts.** November 1932, Campion district, Western Australia. Major G.P.W. Meredith of the Royal Australian Artillery was sent with
two Lewis guns and 10,000 rounds against an estimated 20,000 emus that were destroying wheat crops. The birds scattered and outran
the guns (a truck-mounted gun could not keep up), and the operation was withdrawn. "War" is the popular name; it was never formally declared.
(Written from general knowledge; check a source before you publish it as a fact video.)

## Files
| Path | What |
|---|---|
| `emu-war-hook.mp4` | the finished video |
| `src/story.ts` | shots, timing, cameras |
| `src/world.ts` | outback set, props, posing, effects |
| `src/emu.ts` | the emu drawing |
| `src/*.ts` (others) | copied from `templates/bridge/` (`toon.ts` gains a slouch hat) |
| `audio/make.py` | music, effects and mix; `voice.wav` is a synthetic voice (Kokoro, `bm_george`) |

## Rebuild
```bash
npm install && pip install numpy scipy soundfile
(cd audio && python3 make.py)
node render.mjs frames out/frames 0 395 2     # no GPU: GL=swangle, and CHROME=<path> to use your own browser
ffmpeg -framerate 30 -pattern_type glob -i 'out/frames/*.jpeg' -i public/mix.wav -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 256k -shortest emu-war-hook.mp4
```
