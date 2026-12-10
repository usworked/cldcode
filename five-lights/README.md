# FIVE LIGHTS

A wordless short film (146 s, 1920×1080, 24 fps) in the Rhythm Game Show style: a boy, his mother,
and the five daily prayers, told as five rounds of a rhythm game. The story and every shot are in
[TREATMENT.md](TREATMENT.md).

## Files

| File | What it is |
|---|---|
| `five-lights.mp4` | the film (AAC stereo, −14 LUFS, true peak ≤ −1 dBTP) |
| `stems/music.flac` · `ambience.flac` · `vocal.flac` · `sfx.flac` | the four separate audio tracks at the film's loudness (48 kHz, 24-bit, no limiter) |
| `five-lights_multitrack.mkv` | built by `build.sh` (not in git: 121 MB): the picture with five audio tracks, Mix, Music, Ambience, Vocal, SFX |
| `out/stems/*.wav` | built by `build.sh`: the pre-master stems; they sum exactly to `out/mix.wav` |
| `poster.jpg` | a still from the film |
| `TREATMENT.md` · `CREDITS` | the plan · what's in the film and the tools used |

## Build

Needs the Lemo-Opuscar library (`LIB=…`, default `/root/lemo-opuscar`) with its core packages, Node and ffmpeg.

```sh
sh build.sh                  # the whole film, stems, multitrack, poster
sh build.sh --list           # every scene and shot with its time range
sh build.sh --scene maghrib  # one scene  → out/scenes/maghrib/maghrib.mp4 + its own four stems (film levels)
sh build.sh --shot isha-14   # one shot   → out/shots/isha-14/isha-14.mp4  + its own four stems
sh build.sh --all-scenes     # every scene, each in its own folder
sh build.sh --all-shots      # every shot, each in its own folder
sh build.sh --audio          # only the four stems + mix
```

Scene ids: `hook fajr dhuhr asr maghrib isha coda`. The page also takes `?scene=`, `?shot=`,
`?from=&to=` and `?t=` in a browser.

## Source

- `src/timeline.js`: the single source of truth: tempo grid (120 BPM), scenes, all 248 shots, pose tracks, HUD, music plan, heartbeat and every sound event
- `src/kit.js` (drawing kit), `src/chars.js` (characters, faces, prayer rig), `src/props.js`, `src/shots.js` (one function per shot kind), `src/film.js` (page entry, range switch)
- `audio/lib.py` (synth instruments, wordless formant voice, foley, ambience), `audio/mix.py` (score + routing → four stems), `audio/master.py` (loudness, true-peak limiter, mux, multitrack)
- `tools/ranges.mjs` (scene and shot ranges), `tools/sheet.sh` (contact sheets)
