# The Space Beside Her

A 2-minute tilt-shift miniature film with no dialogue, narration or on-screen text. A boy keeps putting off his five
daily prayers, and his mother keeps a small green prayer mat unrolled beside hers for him. The story is told through
action, faces, time-lapse, and four separate sound stems.

## Files

| Path | What it is |
|---|---|
| `the-space-beside-her.mp4` | the film (1920×1080, 24 fps, about −14 LUFS) |
| `poster.jpg` | poster frame |
| `stems/music.wav`, `stems/ambience.wav`, `stems/vocal.wav`, `stems/sfx.wav` | the four audio stems, 48 kHz / 24-bit, at the film's final gain (they sum to the mix before the limiter) |
| `TREATMENT.md` | structure, shot list, beat sheet, cue map, sound design, production changes |
| `CREDITS` | third-party material and licences |
| `build.sh` | one-command build: whole film, one scene, or one shot |
| `src/` | the picture: `shots.js` (every shot), `people.js` (character rig and painted faces), `acting.js` (poses, prayer positions), `town.js`, `props.js`, `sky.js`, `post.js` (tilt-shift lens) |
| `audio/`, `mix.py` | the sound: `score.py` (music), `fx.py` (foley, ambience), `voice.py` (wordless voice synthesis), `mix.py` (stems and mix) |

## Rendering per shot or per scene

```sh
LIB=/path/to/lemo-opuscar sh build.sh --list            # scenes and shot ids with their times
LIB=/path/to/lemo-opuscar sh build.sh --scene maghrib   # out/scenes/maghrib.mp4 + out/scenes/maghrib/stems/
LIB=/path/to/lemo-opuscar sh build.sh --shot M19        # out/shots/M19.mp4 + out/shots/M19/stems/
LIB=/path/to/lemo-opuscar sh build.sh                   # the whole film (renders scene by scene, resumable)
```

Scenes: `hook` (0–8 s), `fajr` (8–24), `dhuhr` (24–42), `asr` (42–58), `maghrib` (58–74), `isha` (74–98), `epilogue` (98–121.5).
The page also takes `?shot=<id>`, `?scene=<id>` or `?from=<s>&to=<s>` directly, and `mix.py --from <s> --to <s>` cuts
the stems to the same range. On a machine without a GPU, set `LEMO_ANGLE=swiftshader`.
