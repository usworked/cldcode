# FIVE — treatment

Impasto Oil Painting (palette knife). 1920×1080, 24 fps, **105 BPM, 4 bars = 16 beats = 9.143 s**, built to loop seamlessly. No voice, no subtitles (music video). Sound is entirely synthesized (numpy): score and foley.

## Three candidate structures

1. **A day in five plates.** Five different sets (bedroom, office, street, kitchen, rooftop), one per prayer; whip-pan between them. Lots of variety, but at 1.8 s per set nothing reads at thumbnail size, and five sets in 9 s is a slideshow.
2. **The pull of two corners.** One locked room: a desk with a glowing screen on the right, a prayer mat on the left under a window. Five times the screen pulls him in, five times he breaks away to the mat and prostrates on the beat; the sky in the window is re-laid by the knife for each prayer (dawn → noon → afternoon → sunset → night → dawn again). The struggle is the distance between the two corners, said five times, each time a little different.
3. **Countdown clock.** A wall clock as the subject; hands sweep, five chimes, the man only as a silhouette. Clear, but cold; the man is the subject, not time.

**Chosen: 2.** It gives the loop for free (Isha's night window becomes Fajr's dawn), turns repetition into rhythm (music-video grammar), and keeps one plate the knife can paint properly. Variation comes from the camera, the distraction and the sky.

## Logline and arc

A young man is pulled toward a glowing screen all day, and five times, on the beat, he breaks away to his prayer mat as the window paints the hours.

- Setup (Fajr): slumped asleep at the desk; alarm buzz; he drags himself to the mat.
- Development (Dhuhr, Asr): typing, scrolling; each break-away gets quicker, more certain.
- Turn (Maghrib): near-silence — the screen pulls hardest (he hesitates one beat, hand on the laptop), then shuts it. First sound after the silence: the laptop clap + the biggest chime.
- Ending (Isha): he stays in sujood longer; the screen is dark; the window goes from night back to dawn indigo → loop.

## Benchmark (grammar only)

- Music-locked editing in the vein of Edgar Wright: one action, one sound, one cut. *Learn*: actions on the grid, sound sells the cut. *Don't take*: shots, gags.
- Sorolla-style decisive strokes, warm light vs. cool shadow. *Learn*: few big planes, strong window light. *Don't take*: compositions.

## Colour plan

Room in cool umber/grey planes. **The one coloured thing**: the prayer mat (deep madder red + gold border) is always full chroma. The window sky is the second colour carrier, re-laid each prayer. The screen's glow is a cold cyan — the rival colour, it dies at the end.

| Prayer | Sky | Light on floor |
|---|---|---|
| Fajr | indigo → rose rim | faint cool |
| Dhuhr | high cobalt + white | hard warm white |
| Asr | warm gold | long ochre |
| Maghrib | orange/crimson | red-orange |
| Isha | deep navy + crescent | dark, lamp only |

## Shot list (one painted plate, camera moves across it)

| # | Beats | Framing / angle | Move | Why |
|---|---|---|---|---|
| 1 Fajr | 0–3 | wide, eye level | slow push-in | establish the room and its two poles |
| 2 Dhuhr | 3–6 | medium on desk → mat | whip-pan right→left on beat 4 | the yank away from work is the energy |
| 3 Asr | 6–9 | low medium | tilt-up from mat to window | the light, the afternoon sun |
| 4 Maghrib | 9–13 | close on man at desk | push-in through the silence, then snap out | inner pressure, the turn |
| 5 Isha | 13–16 | medium → wide | pull-back to the beat-0 frame | consequence; loop returns to shot 1 |

Transitions: each new prayer's sky is laid by a knife `appear` sweep across the window on the downbeat; hard cuts on beats; no dissolves.

## Beat sheet (beat = 0.5714 s)

- b0 Fajr chime, window sweeps to dawn; he is slumped at desk. b1 alarm buzz, he jolts. b2 he rises/steps to mat. b2.5 stand. b3- ruku → sujood lands just before b3.
- b3 Dhuhr sweep; typing at desk (whip-pan to desk), b4 whip back to mat, standing, b5 sujood.
- b6 Asr sweep; scrolling phone at desk, b7 to mat, b8 sujood.
- b9 Maghrib sweep; at desk, b10–b11 **near-silence**, hesitation: hand on laptop, push-in. b11.5 laptop shuts (clap). b12 to mat. b12.5 sujood.
- b13 Isha sweep (night, crescent), long sujood b13–b15.5, rises to sit at b15; b16 = loop to b0.

## Cue map

105 BPM, 4/4, 4 bars. Bars 1–2: kick on 1 & 3, synth sub-bass, plucked arpeggio (synth pluck, Dorian on D), closed hat 8ths. Bar 3: same + chime arp up. Beats 10–11: music drops to digital near-silence (only a faint room hiss and a heartbeat-like low thump). Beat 11.5: laptop clap + full return. Bar 4: pad swell under Isha, arpeggio thins to a 3-note resolve that hands back to bar 1 (loop).

Prayer chimes pitched as a rising arpeggio: D5, F5, A5, C6, D6 (bell FM synth).

## Sound design table

| Section | Bed | Foley | Music |
|---|---|---|---|
| Fajr | low room hiss, birds (synth chirps) | alarm buzz, chair scrape, knee thud on mat | groove enters |
| Dhuhr | hiss | key taps, whoosh (whip-pan), knife scrape | groove |
| Asr | hiss | phone tick, cloth rustle, knee thud | groove + chime arp |
| Maghrib | hiss only | breath-like noise swell, laptop clap | **drop** → slam back |
| Isha | night hiss, cricket chirps (synth) | knee thud, knife scrape | pad + thinning arp → loop |

## Titles

Bottom-left crisp DOM serif (Cormorant-like): a persistent row `FAJR · DHUHR · ASR · MAGHRIB · ISHA`, the current prayer lit in gold, the rest dim. No other text. No title card (it's a 9 s loop).
