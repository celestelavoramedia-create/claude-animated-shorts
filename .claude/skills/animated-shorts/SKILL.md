---
name: animated-shorts
description: Make a 55-70 second vertical animated story short (YouTube Shorts, TikTok, Reels) - flat bean-head cartoon characters with ink outlines in a colourful painted 3D world, gliding cameras, voice narration, synthesized sound effects and march music, rendered in code with three.js and Remotion, no AI video generator. Use when the user asks for an animated short, a cartoon story video, a history or science short with cartoon characters, a new topic "in the bridge style", or a change, re-render or new voice for a short made with this skill.
---

# Animated story shorts (three.js + Remotion)

The worked example is **The Bridge That Fell for a Song**: 67 s, the 1831 Broughton bridge, 74 soldiers marching in step.
Every new short starts as a copy of it.

## Setup (once per machine or cloud container)
Run from the root of the user's repo. It is safe to re-run and never overwrites the user's files:
```bash
<this skill's folder>/scripts/setup.sh studio
```
It creates `studio/`: a Remotion project, a Python venv and the offline Kokoro voice (~350 MB, not committed).
All commands below run inside `studio/`.

| Command | Does |
|---|---|
| `node scripts/new-short.mjs <name>` | starts a short: `src/videos/<name>/` (picture) and `shorts/<name>/` (script, voice, audio). Composition id = name in PascalCase |
| `.venv/bin/python scripts/voice.py shorts/<name> [--voice am_michael] [--speed 1.1]` | `script.txt` → `voice/voice.wav` + `voice/words.json` |
| `cd shorts/<name>/audio && ../../../.venv/bin/python mix.py` | music + effects + voice → `mix.wav` (~90 s). Delete `_cache/` first when timing, music or effects changed |
| `COMP=<Id> node scripts/bridge-stills.mjs out/<name>/x_ 100,400 0.5` | still frames |
| `scripts/render.sh <name> 540` | preview with sound; `FRAMES=0-282` renders a part |
| `scripts/render.sh <name>` | 1440x2560 final with sound |
| `npx tsc --noEmit` | type check |

**Render time without a GPU** (cloud container, 4 cores): a still ~8 s, preview ~2 s per frame (~70 min for a whole short),
1080 wide ~6 s per frame (3+ hours). So: check stills first, preview only the parts that changed, run long renders in the
background, and suggest the user does the final render on a computer with a GPU (same commands; ~10 min according to the original author).

**Commit** `studio/` after each step (`.gitignore` leaves out the heavy folders): cloud containers are temporary.

**Props are optional.** Trees, bushes and banners are drawn in code. Small props (flowers, cart, stalls, lantern, canoe,
windmill, lily, grass) are Kenney CC0 models (kenney.nl: Nature Kit, Fantasy Town Kit); put the `.glb` files named in
`KENNEY` (`world.ts`) into `public/bridge/kenney/`. Missing ones are skipped.

## House rules (the user's defaults: edit this list to change the style)
- Story, characters and voice are always original. `references/` is for studying the look only: never publish those frames,
  copy their scripts, characters or shots, or name the channel they come from.
- No captions or labels in the video. One steady voice tone.
- **Narration is in Taglish** (natural everyday Tagalog-English mix) with a female Google Cloud voice: always pass
  `--voice fil-PH-Wavenet-A` to `voice.py` unless the user picks another (`--voice list:fil-PH` lists them).
  Talk to the user in the language they write in.
- Jokes are researched real facts, with the source noted in `SCRIPT.md`.
- Mix: voice on top, music +3 dB and effects -6 dB from their naive levels.
- Show the user the script and get a yes before building. After that, work through to the finished video.

## Pipeline
1. **Topic and facts.** Pick one surprising true story with a physical cause and effect (it should be visual), plus a simple everyday analogy that explains it.
   - Write the facts with their source at the top of `SCRIPT.md`.
2. **Script** (~3.7 words/s, 55-70 s). Beat formula from the bridge short:
   - **Hook:** the absurd fact in one line ("Seventy-four soldiers knocked down an iron bridge just by walking across it.").
   - **Setting:** year, place, pride.
   - **Action:** escalation over three or four beats, each a little bigger.
   - **Snap:** the moment it breaks.
   - **Deadpan double line:** "Luckily ... / Unluckily ...".
   - **Explanation:** one physics idea through an everyday analogy (the kid on a swing).
   - **Consequence:** the rule it created.
   - **Callback twist:** the ending.
   - Never describe on screen what the viewer already sees.
3. **Voice.** Put the spoken lines in `shorts/<name>/script.txt`, one per row, and run `voice.py`.
   - `[12.5]` before a line pins its start time. Remove the sample's pins for a new script; gaps are then automatic.
   - Google voices need an API key for `texttospeech.googleapis.com`, sent as the `X-Goog-Api-Key` header. In a cloud session ask
     with the secure credential form (`request_credential`); on a computer set `GOOGLE_TTS_KEY`. Never in chat or in a file.
   - Write numbers as words. Lines marked ESTIMATED have rough word timings: check them by ear.
   - For the user's own recording: save it as `voice/voice.wav` (48 kHz, 16- or 24-bit PCM) and write `voice/words.json`
     (`[{"w","s","e"}, ...]`, seconds) with any speech-to-text that gives word times.
   - Everything is timed to words.json.
4. **Shot plan** in `src/videos/<name>/story.ts` (made by `new-short.mjs`).
   - `SHOTS`: id, a/b frames, light day/golden, crowd mode, `tau` story time.
   - `XFADE`: crossfades at place/time changes.
   - `FLASH_AT`: a white flash after the hook.
   - `CAMS`: per-shot keys `{f, dur?, cut?, s: f => {pos, look, fov, roll}}`.
   - `KICKS`: impact flip-shakes.
   - `DOF`/`dofAt`: lens blur per beat.
   - `FOREGROUND`: near framing props.
   - Every visual reaction lands 0-3 frames before its word.
5. **World.**
   - `lights.ts`: LIGHTS plus the LOOK sky/river/cloud palette per light.
   - `shade.ts`: two-tone shading and `untone()`.
   - `build.ts`: town, houses and Kenney CC0 kit props, recoloured, with sight-line culling of anything blocking a camera.
   - `paint.ts`: HD Canvas2D painted textures with seams painted in as dark tints.
   - `world.ts`: sky shader, fog = horizon colour, river, per-frame posing, sun frozen per shot and camera-relative.
6. **Characters.**
   - `toon.ts`: the Canvas2D `Pen` drawing API, 600x1000 design canvas, soles at y = 975, bean heads, stick limbs, plum variable-width outline, face library.
   - `cast.ts`: camera-facing billboards, crowds, effect cards, blinks, walk cycles. All billboards go on the `NOINK` layer.
   - `cardshade.ts`: cards lit by the scene light, no emissive.
7. **Post** (`Bridge.tsx` + `ink.ts` + `lensblur.ts` + `grade.ts`).
   - Composer order: ink → lens pre → lens main → bloom → NEUTRAL tone map → grade (MSAA 4).
   - Every pixel parameter scales with output height / 1920.
8. **Sound** (`shorts/<name>/audio/`: timeline.py, sfx_gen.py, sfx.py, music.py, instruments.py, dsp.py, mix.py).
   - Event table → synthesized SFX plus an original score ducked under the voice.
   - Output: mix.wav (48 kHz, exact length), stems and cues.md.
   - `timeline.py` mirrors `story.ts` by hand (shots, TOTAL, event times), and `music.py` / `sfx.py` / the tables at the top
     of `mix.py` are written for the bridge story: rewrite them for every new story.
   - Lock the picture's time constants before the sound is made. Any later timing change means re-running the sound.
9. **Look checks.** Render stills (one or two per shot) and look at each one yourself.
   - Side-by-sides: `.venv/bin/python scripts/sbs_sheet.py out.jpg --ours ... --ref ../<this skill>/references/frames/...`.
   - Check against the look targets and the readability traps below.
10. **Render and QA.** `scripts/render.sh <name> 540` for the preview, `scripts/render.sh <name>` for the final, then:
    - `.venv/bin/python scripts/bridge_shots.py src/videos/<name>/story.ts out/<name>/shots.json`
    - `.venv/bin/python scripts/short_qa.py out/<name>/final.mp4 out/<name>/qa out/<name>/shots.json` checks every frame for
      black, white, frozen and pop frames, plus loudness and contact sheets. Fix anything it finds.
11. **Deliver.** Send the user the mp4 and commit the source.

## Final look values (bridge after 4 verifier rounds; all in `templates/bridge/`)
Start every new short from `templates/bridge/` (`new-short.mjs` copies it): the look lives in these values, the
story lives in story.ts / build.ts layout / cast.ts roles. Review scores at the end: colour day 7, golden 5-6,
lighting 5-6, ink 6, textures 5-6, characters 7, depth 6-7, composition 6-7 (from 5/3/4/5/4/7/4/6 at the start).
- **Light presets** (`lights.ts`, sun camera-relative and frozen per shot):
  - day: az 75 / el 48, lit [1.58,1.5,1.33], shade [.30,.29,.36], lift [.05,.06,.11] (cool tint ONLY in shade), sky
    top #3e7fd2 → horizon #b8d0ec, fog = horizon, 25→300 m, uSat 1.08, ~15 % blue haze past 60 m.
  - golden: az 6 / el 7 (backlit low sun), key toward #FFB36B ×1.5, violet-blue shade (facade ≈ #444380), sky
    #ffc47c → #8a6f8a, peach fog only past 50 m, sun disc #ffcf9e + bloom, contact blobs + real card shadows.
- **Albedos** (`paint.ts`/`build.ts`): muted brick / cream / ochre / terracotta houses with plinth, cornice, sills,
  hoods, door step, chimney + pot, heights 7 / 8.4 / 9.8 m; warm grey/beige stone (saturation −35 % from "storybook");
  ochre wood deck C* ~51-58 with near-black seams; iron dark and desaturated. Never lemon, never lavender lit faces.
- **Ink** (`ink.ts`): #030303, 5.1 px near (6 m) → 3.3 px far (90 m) at 1080x1920, creases ×0.8 from 35°, depth
  jumps from 1 %, fog tint 0.3 only far; character cards on layer `NOINK` (they carry their own plum ink).
- **Lens** (`lensblur.ts` + `dofAt` in story.ts): cInf px at 1080: hook/river CU 15-16, close-ups 12-14, MS 10-12,
  park 7, golden sway 5, wides/aerials 0. Focus on the eyes of the front row.
- **Post** (`Bridge.tsx`): ink → lens pre → lens main → bloom (thr 1.0, int .5, 6 levels, radius .6) → NEUTRAL tone
  map → grade; MSAA 4. Film grain exists but is OFF (reference measures no grain; it quadruples the file size).
- **Characters** (`toon.ts`/`cast.ts`/`cardshade.ts`): bean heads h/w .94, plum ink #241726, eyes .26 W apart, no blush,
  14 expressions; adults 3.5 head-heights; walk bob 5 %, lean 1-7°, planted 0.8 m stride; blinks 0.5-2.3 s; tight
  contact shadow ~.5 under the feet + sun-direction tail by day; golden rim inner only (never an offset outer copy).
- **Camera** (`story.ts`): cuts on big jumps, smootherstep glides 18-40 f, every hold creeps (no static hold ≥4 f),
  flip kicks decaying over 7 f on impacts, 4-4.6° rolls, foreground props (`FOREGROUND`) in ~1/3 of shots.

## Look targets (measured from the reference; see references/reports/)
- **Ink:**
  - World lines: about 3 px at 1080 wide, near-black #0b0a0c, nearly constant with distance. Silhouettes, depth jumps and normal creases only. No line on wall/floor joins or the horizon. Character cards are never outlined by the world ink.
  - Character ink: dark plum #201628-#2f1d28, thicker on the bottom/shadow side.
- **Colour:**
  - Day median luma ~.57. Non-ink p5 ~.23 (no crushed blacks). Lit chroma C* p90 ~55. Day sky top ~#5e93d9, horizon 1.28x brighter.
  - Golden: peach horizon #ffd08a, violet-blue shadows (never brown), backlit sun.
- **Depth:**
  - DOF on about 1/3 of screen time (CU, MS, inserts), cInf 10-16 px at 1080, focus on the eyes. Establishing and wide shots stay sharp.
  - Fog = horizon colour, 25→420 m day, 20→360 m golden.
  - Bloom only on HDR emissives: threshold 1.0.
- **Camera:**
  - Hard cuts on big jumps. Everything else is a smootherstep glide of 18-40 f, peak ≤ 25 px/f at 720p.
  - Every hold pushes in 0.15-0.35 %/f, with 0.6 %/f on punch words.
  - Rolls of 4-5°.
  - No hand-held float. Impact shakes flip sign every frame and decay over 7 f.
- **Characters:**
  - About 3.5 head-heights tall, legs 1.4 HH.
  - Stick limbs about 0.055 of head width, ink-dot hands.
  - Bean head (h/w ~0.93, narrower chin, pointier crown).
  - No blush or eye highlights. Faces at brightness ~.93.
  - Walk bob 3-7 %, lean 1-7°, planted feet.
  - Blinks every 0.5-2.3 s, lasting 4 f.

## Look-match loop (only when the user wants a new look matched with several agents)
This is how the bridge look was reached. It costs a lot of agent time, so use it only when the user asks for it.
For a sandbox entry start from `templates/studio/sandbox_index_example.tsx.txt`.
1. **Measure the reference first.** One analysis agent per topic (motion, depth, textures, characters, lighting, outlines, grade), each writing numbers, not adjectives, to `references/reports/<topic>.md`. Shared brief: `compare/CONTEXT.md`. Reports are the source of truth for every agent after.
2. **Sandboxes, one owner per file.** Copy the project folder to `src/videos/<name>_{cam,world,mat,char,post}` with entries `src/sandboxes/<n>/index.tsx` (same `index.tsx` as main, only the import path changed). Ownership used for the bridge:
   - cam: story.ts (camera keys, cuts, kicks, DOF table, foreground props)
   - world: world.ts, lights.ts, shade.ts, grade.ts (sun, sky, fog, river, colour, grade)
   - mat: paint.ts, build.ts (painted textures, buildings, props)
   - char: toon.ts, cast.ts, cardshade.ts (character drawing, posing, card lighting, fx cards)
   - post: ink.ts, Bridge.tsx, lensblur.ts (outline pass, composer, lens blur, bloom)
   Agents only edit their own files in their own sandbox and render stills with `BRIDGE_ENTRY=src/sandboxes/<n>/index.tsx node scripts/bridge-stills.mjs out/<name>/<n>/x_ <frames> 0.5`.
3. **Merge** with `SHORT=<name> .venv/bin/python scripts/bridge_merge.py [cam,world,mat,char,post]` (backs main up to `backup/bridge_<time>/`, copies owned files only). Then `npx tsc --noEmit` (filter to the project folder), then **re-sync every sandbox from main** (`cp -f src/videos/<name>/* src/videos/<name>_<n>/`) before the next round.
4. **Verify** with a fresh agent: side-by-side sheets (`python scripts/sbs_sheet.py out.jpg --ours a b --ref r1 r2`), score each area out of 10 (colour day / golden, lighting, ink, textures, characters, depth, composition) plus a numbered fix list with frame numbers. Map each fix to the file owner and resume that owner's agent with SendMessage (keeps its context). Bridge scores: round 1 5/3/4/5/4/7/4/6 → round 2 5/4/5/6/4/7/6/6 → round 3 see notes.
5. Contracts between owners live in exported constants (e.g. `NOINK` layer from ink.ts, `dofAt`/`FOREGROUND` from story.ts, `LIGHTS`/`LOOK` from lights.ts). Changing a contract means telling every owner that reads it.

## Gotchas
- Kenney nature-kit materials are teal: recolour them by material name in build.ts.
- Cameras end up inside houses: the sight-line culler in build.ts/world.ts removes anything blocking any camera ray.
- Ink in the same merged effect pass as DOF gets overwritten. Ink must be its own pass before the blur.
- Pixel-sized post parameters must scale with resolution: stills are at 0.5, the final at 1.333. R3F clamps dpr to ≥ 1, so `--scale 0.5` still renders a 1080x1920 buffer. The input prop `{"post":{"dpr":0.5}}` really halves it (previews only).
- **Disk:** every Remotion bundle copies `public/` into the temp folder. `render.sh` uses `studio/tmp/` and cleans it, and
  the stills script removes its own bundle. For other Remotion commands set `TMPDIR=$PWD/tmp` (`TEMP`/`TMP` on Windows).
- `--scale` must give whole pixels: use a fraction such as 1440/1080, not 1.3333. `render.sh` does.
- Remotion writes a silent audio track: mux with `-map 0:v:0 -map 1:a:0`.
- Scratch `.ts` files inside `out/` break `tsc`: name them `.txt`.
- With a GPU, 2K renders run ~4 fps (≈10 min for 67 s).
- Film grain at 2.5 % made the 2K file 910 MB instead of ~250 MB and will turn to mush on YouTube; the reference has none. Keep it off.

## Readability traps the verifier caught (check every new prop/shot for these)
- **A swing drawn as one rope that disappears behind the kid reads as a HANGING.** Always two ropes to a wide plank
  with the kid between them (`swingKid` in toon.ts), and a frame whose legs clear the arc (A-frame at each end).
- Props or flotsam closer than ~2 m to a lens become huge cut-off blobs at the frame edge. When a camera moves, re-check
  every prop near its new position (the river cameras moved into the floating hats).
- A foreground bush cut by the frame edge reads as a "green ball"; a foreground prop must be recognisable or gone.
- Flags: red + yellow star/diamond reads as Vietnam's. Use a period-correct flag (St George's cross for England 1831).
- Painted signs lit by a side sun go grey-blue and unreadable: give the sign face an unlit material.
- Golden rim light done as an offset outer copy turns every hat into a picture frame: inner rim only, head/torso only.
- Balcony/railing rails at chest height through characters: put the lens ~2.5 m up so rails cross legs, not torsos.
- Flat holds read as freezes in QA (frozen span ≥12 f): every hold needs a creeping push-in.
