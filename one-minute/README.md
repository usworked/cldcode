# ONE MINUTE

*A Brick Toy film, 2 min 34 s. No words: everything is acted.*

Every time his mother calls him to prayer, a boy raises one finger — *one minute* — until the day the minute runs out.

| File | What it is |
|---|---|
| `one-minute.mp4` | the film, 1920×1080, 24 fps, −14 LUFS |
| `poster.jpg` | a frame from the ending |
| `stems/` | the four separate audio tracks — `music.wav`, `ambience.wav`, `vocal.wav`, `sfx.wav` — and `master_mix.wav`. 48 kHz, 32-bit float, all at the master's gain: summed, they give the master before its limiter |
| `TREATMENT.md` | structures considered, logline, arc, shot list, beat sheet, cue map, sound design |
| `CREDITS` | every third-party asset and its licence |
| `build.sh` | one command to rebuild everything |

## Rebuild, or render one shot or one scene

```sh
sh build.sh                      # the whole film → one-minute.mp4, poster.jpg, stems/
sh build.sh --list               # the shot list: number, start, end, scene, what happens
sh build.sh --shot 27            # one shot  → out/shots/shot_27.mp4  (+ its own cut of the four stems)
sh build.sh --scene maghrib      # one scene → out/scenes/maghrib.mp4 (cold fajr dhuhr asr maghrib isha dawn)
sh build.sh --from 68 --to 110   # any span of film seconds
WORKERS=4 sh build.sh            # more parallel render workers
```

In a browser, the page itself takes the same selection: `index.html?shot=27`, `?scene=isha`, `?from=93&to=105`, or `?t=143.6` for a single frame.

Needs the [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) library (`LIB`, default `~/lemo-opuscar`) with its core tier installed, and ffmpeg. Rendering is resumable: frames already in `out/frames*/` are kept.

## How it is made

| | |
|---|---|
| `bricks.js` | brick, plate, tile and round-brick geometry with studs; clearcoat ABS plastic with a fingerprint roughness map |
| `actors.js` | the brick-built rig (hips, knees, waist, shoulders, elbows, neck), the prayer postures, and printed faces redrawn like stop-motion replacement faces |
| `set.js` | the walnut desk, the open dollhouse (prayer room, the boy's room, a wash nook), the courtyard, the skyline with its dome and minaret, the brick sun and moon, and the time-of-day looks |
| `props.js` | the two prayer mats, the wall clock, the alarm clock, the prayer beads, the game, the TV, the water, the duvet… |
| `shots.js` | the cut: 144 shots, each its own set-up, acting on twos (12 fps) with the camera on ones (24 fps) |
| `main.js` | renderer, post (depth of field, ambient occlusion, bloom, grade), the shot dispatcher, per-shot/scene spans |
| `audio/score.py` | the score, on the film's 120 BPM grid |
| `audio/voice.py` | the non-verbal voices (formant synthesis) |
| `audio/foley.py` | the foley |
| `mix.py` | the four stems, the ambience beds, the loudness master |
| `tools/render.mjs` | the resumable frame renderer that reuses identical stop-motion frames |
