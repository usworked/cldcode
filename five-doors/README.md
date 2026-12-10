# FIVE DOORS

A 3-minute film in impasto (palette-knife oil paint), painted entirely in code: one day in the life of a
young Muslim man and the five daily prayers he keeps walking past, until sunset.

| File | What it is |
|---|---|
| `five-doors.mp4` | the film master, 1920×1080, 24 fps, −14 LUFS, subtitles burned in (386 MB, made by `build.sh`, not in git) |
| `five-doors_web.mp4` | the same film, smaller encode (71 MB), kept in git |
| `subtitles_en.srt` | the narration as subtitles |
| `stems/*.wav` (local) and `stems_flac/*.flac` (in git, lossless) | the three audio tracks: music, ambience (beds + foley) and vocal, aligned at 0 s, 48 kHz / 24-bit. Summed, they give the mix |
| `poster.jpg` | a still from the film |
| `TREATMENT.md` | structure, shot list, beat sheet, cue map, sound design |
| `CREDITS` | third-party assets and licences |

## Rebuild, whole or per shot / scene

Needs the Lemo-Opuscar library (`LIB`, default `~/lemo-opuscar`, `/root/lemo-opuscar` here) with its core, voice and
music tiers, Node 20+, ffmpeg and Python.

```sh
sh build.sh                 # the whole film → five-doors.mp4, stems/, poster.jpg
sh build.sh --list          # the 21 shots and 9 scenes with their times
sh build.sh --shot S14      # one shot  → out/shots/S14.mp4 + out/shots/S14/{stems/*.wav, mix.wav, subtitles_en.srt}
sh build.sh --scene maghrib # one scene → out/scenes/maghrib.mp4 (+ its stems and subtitles)
sh build.sh --all-shots     # every shot as its own file
sh build.sh --audio         # voice check, score, mix and stems only
```

Scenes: `hook title fajr dhuhr asr maghrib wudu isha coda`. In the page itself, `?shot=S07` or `?scene=asr`
sets `window.DUR` to that span, so any Lemo-Opuscar render tool renders just that part
(`node core/render/video.mjs <project> --q 'shot=S07' --out S07.mp4`); `python audio/mix.py --from 68 --to 98`
cuts every stem to the same span.

Source: `timeline.js` (shots, narration times, tempo grids, hit points), `film.js` (shots, cameras, transitions),
`scenes/sets.js` (the painted sets), `scenes/man.js` (the figure rig), `audio/score.py`, `audio/mix.py`,
`audio/lines.json` (the narration script).
