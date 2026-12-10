# A River at the Door

A 3-minute palette-knife oil-painting film, made entirely in code: a young Muslim man and his struggle to keep the five daily prayers. Story, shots and sound are in `TREATMENT.md`; third-party material in `CREDITS`.

## Files

| File | What it is |
|---|---|
| `a-river-at-the-door.mp4` | the master: 1080p24, −14 LUFS (not in git: over GitHub's 100 MB limit; `build.sh` makes it) |
| `a-river-at-the-door_web.mp4` | a smaller copy of the same film (in git) |
| `a-river-at-the-door_multitrack.mp4` | the film with five audio tracks: Mix, Music, Ambience, Voice, SFX (not in git; `tools/multitrack.sh`) |
| `stems/1-music.flac`, `2-ambience.flac`, `3-voice.flac`, `4-sfx.flac` | the soundtrack split in four, 48 kHz 24-bit; together they make the mix |
| `subtitles_en.srt`, `poster.jpg` | subtitles (also burned into the picture) and a poster frame |

## Rebuilding

`sh build.sh` rebuilds everything (voice, checks, mix and stems, picture, master, multitrack). The picture renders in about an hour on a CPU.

## One shot or one scene at a time

```sh
sh tools/render_shot.sh list              # 28 shots and 15 scenes with their times
sh tools/render_shot.sh 25                # shot 25 by number ...
sh tools/render_shot.sh prayer street     # ... or by name
sh tools/render_shot.sh sunset            # a whole scene
sh tools/render_shot.sh shots             # every shot as its own file (or: scenes)
sh tools/render_shot.sh sunset --stems    # with that scene's slice of each stem
sh tools/render_shot.sh sunset --cut      # cut from the finished film instead of rendering again (fast)
```

Files go to `out/shots/`, each with its slice of the soundtrack; parts start and end on the frame grid. The page also takes `?shot=<n|name>` or `?scene=<name>` directly, so the library's still and video tools work on one part (for example `node core/render/still.mjs <project> 0 1 2 --q shot=prayer`). The shot list lives in `timeline.js` (`SHOTS`), and the page refuses to load if it no longer matches the edit in `film.js`.
