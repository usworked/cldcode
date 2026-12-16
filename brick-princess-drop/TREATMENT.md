# Brick Princess Drop — treatment

Abstract, wordless music video in the Brick Toy style. 49.2 s, 1920×1080, 24 fps. Picture cut to the user's track (`audio/track.wav`); synthesized brick foley on top. No voice, no subtitles.

## The track (measured, `tools/ana.py`)
~122 BPM (beat ≈ 0.49 s). Sections by sub-bass energy:
| t | section |
|---|---|
| 0.00–3.15 | intro, sparse hits |
| 3.15 | first sub hit (false drop) |
| 3.6–12.0 | build: steady kick ~every 0.36 s, no sub |
| **12.02** | **DROP 1** — sustained sub to 27.6 |
| 27.6–35.6 | breakdown: bass gone, hats only |
| **35.66** | **DROP 2** — sub to 43.3 |
| 43.3–49.2 | outro, decaying hits |

## Three structures considered
1. **A ballroom that builds itself** — empty baseplate fills with princesses beat by beat until the drop sets them dancing. Clear but linear.
2. **One princess becomes a crowd** — a single brick princess alone on a desk at the start; every transient adds a copy; the drop is the crowd. Strong arc, scale reveal.
3. **Colour ballroom catalogue** — each section a new colour world. Pretty, no turn.

**Chosen: 2, with colour from 3.** One princess (red gown) alone on a dark desk → the build multiplies her in staccato inserts → DROP 1 explodes into a rainbow crowd dancing on a giant baseplate → breakdown: lights go low, crowd frozen, one princess spins in a single spotlight (the breath) → DROP 2: the crowd rebuilds into a spinning circle, camera orbits → outro: crowd freezes pose by pose, final cut back to the lone princess, same framing as shot 1 (echo).

## Logline and arc
A single toy princess on a desk dances and, beat by beat, becomes a whole kingdom of dancers. Setup: alone. Turn: the drop. Ending: alone again, but the crowd's crowns glint in the dark behind her.

## Benchmark
Fast-cut electronic music videos with object-based percussive editing; macro toy photography. Learn: cut-on-transient grammar, colour-blocked frames, hold the breath before a drop. Don't take: any shots, characters, logos, choreography.

## Native move
**Snap-together building at the drop**: at 12.02 a hundred princesses snap onto the baseplate in one frame (clicks pile up), plus **the scale reveal** (high wide over the full desk) at 35.66.

## Shot grammar (cut map)
Cuts land on detected onsets (`tools/ana.json`), filtered to ≥ 0.2 s apart during the drops and on bars elsewhere. Shot types cycle by section:
- **Intro/build**: macro insert on a crown, gown, stud, shoe; low-angle hero; rack focus; each kick = hard cut, new copy of the princess appears (stud-snap click).
- **Drop 1**: smash cut to high wide crowd, then staccato montage: orbit, low angle, plan view (kaleidoscope of gowns from above), close-ups of spinning crowns, colour-match cuts (red→red, blue→blue), shake on sub hits.
- **Breakdown**: long take (8 s) with one slow push, spotlight, the rest dim. Micro-inserts on hats only every bar.
- **Drop 2**: plan view of circle spinning, match cut circle→round brick stud, orbit, shake, colour flash cuts.
- **Outro**: decelerating cuts; last shot = shot 1 framing.

At least four camera moves: push, pull, orbit, crane up, track, handheld shake, rack focus.

## Sound design
| section | bed | foley | music |
|---|---|---|---|
| intro | room tone | single brick clicks on each new princess | track |
| build | room tone | clicks on kicks, plastic footsteps | track |
| drop 1 | — | crash of many clacks at 12.02, whoosh on whips | track full |
| breakdown | quiet room | music box-like ding on spin, tiny footsteps | track |
| drop 2 | — | clack crash 35.66, rattle | track |
| outro | room tone | last click on final cut | track decays |

## Titles
None (abstract). No end card text.
