# Rani Mahal — a tilt-shift music film

Style: **Tilt-Shift Miniature**. Music: the user's track *Aa Bhi Ja* (Phase Cancelled Clean), 3:02.4, used as it is.
There is no voice, dialogue or subtitles, as the brief asks. The output is 1920×1080 at 24 fps.

## Three candidate structures

1. **One day in the palace.** One locked high vantage shows the princesses from dawn until the lamps are lit. It is lovely, but a single vantage can't carry 180 s of staccato cutting, and it fights the brief's call for many inserts.
2. **The relay of ornaments.** Each cut hands the eye from one circular object to the next (skirt → floor medallion → bangle → bell → lamp → sun), a chain of match cuts through the whole court. It fits the brief's "last frame of each shot matches the first frame of the next" exactly, but on its own it has no arc.
3. **The court wakes, gathers, erupts, rises** *(chosen)*. The relay of shapes from (2) is the way the film cuts, and its arc follows the track's energy map. A few princesses drift in an empty marble court. They gather into rings through the groove. At the bass drop, time crashes into real-time spins and the crowd becomes a spinning mandala. At the end the lens rises until the court is a single pattern, a jewel seen from the sky.

**Why (3):** the music already has the shape. There is a quiet intro, a mid-groove, a breakdown into silence at 73.8 s, the main drop at 76.73 s, then alternating drop and groove sections and a final drop. A structure that follows that shape makes every cut feel inevitable. The match-cut relay supplies the continuity the user asked for.

## Logline and arc

*On a palace court the size of a tabletop, a crowd of tiny princesses dances itself into a living mandala.*

- **Setup (0–23.6 s):** dawn-gold court, a few princesses. The first bass hit at 11.6 s brings the first spin.
- **Gathering (23.6–73.8 s):** the court fills. Rings form, cut in time-lapse stutter, with detail inserts on the transients (bangles, bells, earrings, silk).
- **Breath (73.8–76.7 s):** near silence. One princess stands alone in a sliver of sharp focus, and the band narrows.
- **Turn — the bass drop (76.73 s):** the time-lapse ends and real time starts: a smash cut to a top-down spinning mandala of skirts. Staccato cutting on every beat follows.
- **Ending (173.1–182.4 s):** the last drop rises from the court, and the court becomes a single glowing rosette that shrinks to the size of a bindi.

## Benchmark

- *The Sandpit* (Sam O'Hare): learn the high vantage, the band on a subject and the stutter of time-lapse. Take none of its places or music.
- Busby Berkeley's top-down kaleidoscope dance numbers: learn how a crowd becomes geometry when seen from above. Take none of their shots, costumes or sets.
- Music videos built on graphic match cuts (shape-on-shape relays): learn to keep the eye's point of attention on the same screen spot across the cut. Take no specific shots.

## Look

The world is a photoreal-ish model palace court: white marble with an inlaid geometric floor, cusped arches and a lotus fountain. It is a court of no particular real place, with no landmark.

The princesses are model-railway-sized figures. Each has a flared lehenga skirt (lathe-turned), a choli, a dupatta, a crown and jewellery. Every one is shaded with a two-colour gradient shader (hem to waist), a velvet sheen rim and gold zari bands.

The palette sits on a pale warm marble ground: rani pink, saffron, emerald, peacock blue, vermilion, indigo and turmeric, with gold everywhere. Shadows are blue, never grey.

Tilt-shift band and grade follow STYLE.md: a saturation boost, warm highlights and a vignette.

## Edit grammar

- **Every cut is a match cut.** Each shot has an *anchor*: one shape, usually a circle, sometimes a vertical line. It has a screen position, an apparent size and a colour.
  - The anchor at a shot's last frame sits on the same screen spot and has the same size and colour as the anchor at the next shot's first frame.
  - The camera is solved from the anchor's world position: a single world→screen function places the anchor where the eye already is.
- **Eye path:** within a shot the anchor drifts across screen (from the centre outward, then back), so the eye is guided and lands on the next shot's subject.
- **Cuts land on transients.** Picked from the detected onsets snapped to the 122.02 BPM grid. Density follows the energy:

| Section | Cut rate |
|---|---|
| Intro | 2–4 s |
| Groove | 1–2 beats, inserts on accents |
| Drops | every beat, half-beat bursts on fills, one-bar holds to breathe |
| Breakdowns | holds |

- **No dissolves anywhere.** The hard cuts include smash cuts on every drop entry.
- **Time-lapse stutter** (8 Hz stepping) applies to the crowd in groove sections. It turns silky in real time at the drops, and the camera stays smooth throughout.

## Shot list (vocabulary; the full list is generated from the cue map)

| Type | Framing / angle | Move | Why |
|---|---|---|---|
| WIDE | high oblique 50°, long lens | slow slide | the court as a model; many tiny dancers |
| TOP | straight down, rotating | rotate + push | the crowd as a mandala machine |
| FOLLOW | oblique, band on one princess | track | "this one": the saturated princess against the flow |
| CU | actor height, foreground blur | orbit | intimacy; the twirl at real speed |
| INSERT: bangles, bells, earring (jhumka), tikka, mirror-work, tassel | macro | push / spin | percussive detail on transients |
| TEXTURE: silk gradient, zari lattice, petals | macro / full frame | drift | rhythm fill, colour accents |
| ATMOS: lamps (diyas), fountain, petals falling | high / medium | rise / drift | mood, breath |
| RISE | top-down, logarithmic height | crane up | the ending scale reveal |

## Beat sheet

| Time | Section |
|---|---|
| 0.0–11.6 | intro (quiet build) |
| 11.6 | first bass hit |
| 12.2–23.6 | groove A |
| 23.7 | second bass hit |
| 24–64.8 | groove B: the court fills |
| 64.8, 72.8 | bass accents |
| 73.8–76.7 | breakdown, near silence |
| **76.73** | **DROP 1** |
| 84.6–92.4 | groove |
| 92.46–108.2 | DROP 2 (16 s) |
| 108.2–116.0 | groove |
| 116.06–123.9 | DROP 3 |
| 123.9–139.8 | groove |
| 139.8–143.6 | breakdown |
| 143.60 | DROP 4 |
| 151.4–155.4 | groove |
| 155.41 | DROP 5 |
| 163–167.2 | groove |
| 167.2–169.2 | hit |
| 169.2–173.1 | breakdown |
| 173.11 | final drop |
| 181.4 | end, then the last ring decays |

## Cue map

| Item | Value |
|---|---|
| Tempo | 122.02 BPM, beat = 0.49172 s, beat 0 at 0.017 s; downbeats are beats divisible by 4 (156 = DROP 1 at 76.726 s) |
| Instrumentation | the user's track; no added score |
| Cuts | from `cues.json`, every cut on a detected transient within ±30 ms of the grid |
| Drop entries | always a smash cut to a TOP mandala shot |

## Sound design

The user's track is the whole soundtrack, as the brief asks: no foley, no voice. It is mastered to −14 LUFS.

## Titles

None. The film is abstract and needs no on-screen text, and there is no end card.
