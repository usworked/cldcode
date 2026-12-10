# The River at His Door

A 2:20 film in the **Memphis Diorama** style, made entirely in code: a young Muslim man who believes, and means to pray, lets five doors close every day until the night his phone dies and he hears the river that has always run past his door.

## What is here

| | |
|---|---|
| `the-river-at-his-door.mp4` | the film, 1920×1080, 60 fps, −14 LUFS, subtitles burned in |
| `the-river-at-his-door_no-music.mp4` | the same picture with voice, ambience and sound effects only |
| `stems/` | the four audio tracks, separate: `music.wav`, `ambience.wav`, `vocal.wav`, `sfx.wav` (48 kHz, 24-bit, pre-master, at mix level: they sum to the mix) |
| `subtitles_en.srt` | the narration as subtitles (already burned into the picture) |
| `poster.jpg` | a still from the title shot |
| `TREATMENT.md` | structure, script, every shot, cue map, sound design |
| `CREDITS` | every third-party asset and its licence |
| `build.sh`, `src/`, `audio/` | the source: picture (three.js), timeline, score and mix (Python) |

## Render it, or any part of it

Needs the [Lemo-Opuscar](https://github.com/lemomo-ai/lemo-opuscar) library installed (`sh setup.sh deps voice`), with `LIB` pointing at it.

```sh
sh build.sh                    # the whole film, both masters, stems, subtitles, poster, checks
sh build.sh --list             # every scene and shot with its times
sh build.sh --scene maghrib    # one scene  → parts/scene_maghrib.mp4 + parts/scene_maghrib_stems/
sh build.sh --shot 24          # one shot   → parts/shot_024.mp4      + parts/shot_024_stems/
sh build.sh --per-scene        # every scene to its own file
sh build.sh --per-shot         # every shot to its own file (130 shots)
sh build.sh --picture | --sound
```

Scenes: `hook` · `dawn` · `dhuhr` · `asr` · `maghrib` · `isha` · `montage` · `silence` · `river` · `prayer` · `coda`.
In a browser the page takes `?scene=river`, `?shot=24` or `?from=46&to=50.5`; frame numbers and grain are those of the whole film, so parts cut back together seamlessly.

`src/timeline.js` is the single source of truth: change a shot there and both the picture and the sound follow.
