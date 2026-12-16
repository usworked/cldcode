# The Valley, Five Times a Day — treatment

City Symphony film, about 54 s, 1920×1080 at 30 fps, English on screen, no narrator. An opener about the Rio Grande Valley of Texas, its Muslim community, and two of its mosques: the Rio Grande Valley Islamic Center in Weslaco (1993) and the Alkhair Islamic Society in Edinburg (2005). The recent fires are left out by the user's choice.

## Material (all public domain, see SOURCES.md)

There is no openly licensed footage of the Valley's mosques or people, so the film is cut from what the public record holds:

- **The clock:** a real 25-hour time-lapse from one fixed camera, GOES-East GeoColor (NOAA / NASA GIBS), 10-minute steps, 14–15 Dec 2026, centred on McAllen. Day, cloud streets over the Gulf, sunset crossing the Valley, the towns lighting up.
- **Night from orbit:** VIIRS Black Marble city lights (NASA): the Valley as a necklace of light along the river.
- **Top-down Valley:** NAIP orthoimagery (USDA / USGS, 0.6 m): river meanders, resacas, citrus rows, town grids, and the two mosques' blocks: 502 E Pike Blvd, Weslaco, and 1910 W Elsham Ave, Edinburg (the blue dome is visible from above).
- **Aerials:** USDA aerial photographs of the Valley, December 2025.
- **Archive:** Mercedes, Texas: the Mercedes Hotel (Robert Runyon, 1917) and the high school (1920).
- **The page:** Pickthall, *The Meaning of the Glorious Koran* (1930), scanned page with Sūrah 49:13.

## Three candidate structures

1. **One day, five prayers.** The satellite clock runs from night to night. The five prayer times of that day in Edinburg (Fajr 6:04, Dhuhr 12:29, Asr 15:23, Maghrib 17:43, Isha 18:51) are the five ticks on the day ring. Between returns of the clock the film descends from orbit onto the Valley, then onto the two mosques. The brake falls on Maghrib, the sunset prayer: time nearly stops as the terminator crosses the Valley.
2. **River to roof.** One unbroken descent: orbit → river → town → the roof of a mosque, done twice, with the score accelerating as the scale shrinks. Strong but single-minded; it leaves no place for the clock or the archive, and the two descents would read as a repeat.
3. **1917 / 1993 / 2005.** A dated march: the archive town, the laundromat that became the first mosque, the society founded twelve years later, today's grid. Clear, but a timeline is an explainer, not a symphony, and the archive is too thin to carry it.

**Chosen: 1**, with one descent per mosque from 2 and the archive as one counterpoint split from 3. The structure comes from the topic itself: a day in a Muslim life is already measured in five times, and the style's clock and day ring are exactly that measure. It also avoids the style's cliché opening (a city skyline at dawn): this film opens on a string of lights seen from space.

## Logline and arc

One day over the Rio Grande Valley, from orbit to two rooftops, measured by the five prayers.

- **Setup:** the Valley at night from orbit; the clock begins; the land in top-down fragments, and how many people live here.
- **Turn:** the counterpoint with 1917, then the two descents: a converted laundromat in Weslaco, a blue dome in Edinburg. The grid places both among the Valley's fields and streets.
- **Ending:** at Maghrib time almost stops; then night returns at full speed, the towns light up, and the film cuts hard to black at Isha. Coda: one verse on the page, then the same line over the lights of the Valley.

## Benchmark

- **Baraka (Fricke, 1992)**, for its time-lapse prayer sequences and the way it treats ritual time as rhythm. Learn: stillness set against speed, worship shown through time and place, not faces. Don't take: shots, music, titles.
- **NASA Earth-at-night sequences.** Learn: city lights as the human trace of a region. Don't take: their graphics or narration.

## Shot list

| # | Shot | Framing / angle | Move | Length | Why |
|---|---|---|---|---|---|
| 1 | Valley at night (Black Marble) | extreme wide, nadir | falling push 1.0→1.3 in 0.35 s, then slow push | 2 bars | the hook: the Valley as one string of light |
| 2 | Clock: night → morning (GOES 0→60) | wide, nadir, fixed | none: time is the move; frame-blended light river | 2 bars | the day begins; the ring and FAJR appear |
| 3–10 | Valley top-down fragments (NAIP + USDA): meander, resaca, citrus rows, fields, McAllen grid, canal, colonia streets, coast | medium-wide, nadir | slow push 1.00→1.08 on each | 30→15→10/5 frames | the texture of the land, on the beat |
| 11 | Number card over a town grid | wide | slow push | 2 bars | the scale of the place |
| 12 | Clock: noon (GOES 60→95) | wide | none | 1 bar | DHUHR; cloud streets over the Gulf |
| 13 | Counterpoint: Mercedes 1917 left, Mercedes from above today right | split | gutter grows from centre in 8 frames | 2 bars | the town before the Valley grew |
| 14 | Weslaco descent: 40 km → 6 km → 1.6 km → 400 m on 502 E Pike Blvd | nadir | stepped falling push, each step on a beat, cross-scale match cut | 3 bars | the first mosque, found from above; ASR |
| 15 | Edinburg descent onto the blue dome | nadir | same grammar, faster | 2 bars | the second mosque; the one image of a mosque the record holds |
| 16 | Grid 1×2 → 4×4 of Valley cells, the two mosque roofs among them | split grid | cells light in scattered order; sixteenth re-cuts in the last beat | 2 bars | the mosques as part of the Valley's fabric |
| 17 | Brake: GOES at sunset, 0.3× | wide | near stop | 2 bars | MAGHRIB: the slowest picture under the held chord |
| 18 | Return: GOES night at speed, towns light | wide | light river, max blend | 1 bar | ISHA |
| 19 | Reverse flashback | — | earlier shots in reverse order, 4 then 2 frames | 1 bar | the day rewinds into the hard stop |
| 20 | Black | — | hard cut on the bar line | — | the hard stop |
| 21 | Page, Pickthall 1930, 49:13 | close on the page | reading light, push 1.06→1.3 | ≈1.5 s | the source of the closing line |
| 22 | Quote over Black Marble | extreme wide | slow push | ≈4.5 s | the line laid over the Valley's lights |
| 23 | End card over the same shot, darkened | — | — | ≈4.5 s | credits |

## Beat sheet and cue map

120 BPM, 4/4, 30 fps: 1 beat = 15 frames, 1 bar = 2 s. All cut times come from `bar(n, beat)` in `tools/timeline.py`.

| Bars | Time | Section | Music | Picture and text |
|---|---|---|---|---|
| 0–2 | 0–4 s | Open | hit (bass drum + full chord), then eighth-note arpeggio | night Valley; title RIO GRANDE VALLEY / TEXAS · ONE DAY · FIVE PRAYERS |
| 2–4 | 4–8 s | Clock dawn | eighths, strings in | GOES night→day; ring fades in; FAJR at the tick |
| 4–8 | 8–16 s | The Valley | triplets over eighths | top-down cuts 30→15→7/8 frames; number card 1,377,882 locks on sixteenths (bars 6–8) |
| 8–9 | 16–18 s | Clock noon | eighths + winds | GOES noon; DHUHR |
| 9–11 | 18–22 s | Counterpoint | thinner: arpeggio + low strings | Mercedes 1917 / today; "1917" |
| 11–14 | 22–28 s | Weslaco | build: sixteenths enter | descent; card 1993 · WESLACO; ASR |
| 14–16 | 28–32 s | Edinburg | sixteenths | descent onto the dome; card 2005 · EDINBURG |
| 16–18 | 32–36 s | Grid | full ensemble, sixteenths; cymbal swell into the break | grid 1×2→2×2→3×3→4×4 |
| 18–20 | 36–40 s | Brake | all arpeggios stop: one held maj9 chord | GOES sunset at 0.3×; MAGHRIB; ring freezes and dims |
| 20–22 | 40–44 s | Return | full hit, sixteenths + triplets + horns | night at speed; ISHA; reverse flashback in bar 21 |
| 22 | 44 s | Hard stop | dry cut, reverb tail rings | black |
| 22–27 | 44–54 s | Coda | one soft unresolved chord; the opening figure in quarter notes | page → quote → end card |

## Sound design

Music only, as the style requires. No narrator, no sound effects, and no recorded call to prayer: the film shows the five times without borrowing anyone's voice.

| Section | Bed | Foley | Music state |
|---|---|---|---|
| Open | — | — | hit, eighths |
| Clock / Valley | — | — | additive: eighths → triplets |
| Numbers | — | — | one glockenspiel note per digit lock |
| Weslaco / Edinburg / Grid | — | — | sixteenths, full ensemble |
| Brake | — | — | one held chord (near silence 1) |
| Hard stop | — | — | dry cut; only the reverb tail (silence 2) |
| Coda | — | — | soft chord, quarter-note figure |

## Titles and type

Michroma for all Latin text, in capitals with wide tracking, left-aligned at x = 180, never centred and never on a box; a soft elliptical darkening behind each block. Colours: type `#EDE8DF`, secondary `#B0AAA0`, sodium accent `#D9772F` for rules, the ring's hand and source lines. English is the film's only language, so the style's upper (Chinese) line is set in English at the upper line's size.

- **Title:** RIO GRANDE VALLEY (Michroma 44 px) / TEXAS · ONE DAY · FIVE PRAYERS (16 px).
- **Number cards:** 1,377,882: PEOPLE IN THE VALLEY'S FOUR COUNTIES / U.S. CENSUS 2020. 1993: WESLACO · A SELF-SERVICE LAUNDRY BECOMES THE VALLEY'S FIRST MOSQUE. 2005: EDINBURG · ALKHAIR ISLAMIC SOCIETY OF THE RIO GRANDE VALLEY.
- **Ring:** a thin 24-hour ring, bottom right, with five sodium ticks at the prayer times; the prayer's name (Michroma 14 px) appears as the hand passes.
- **Archive date:** 1917, bottom left of the archive panel.
- **Closing quote:** "…WE HAVE MADE YOU NATIONS AND TRIBES THAT YE MAY KNOW ONE ANOTHER." Sūrah 49:13, tr. Marmaduke Pickthall, 1930.
- **End card:** sources and licences, 16 px fine print.
- `subtitles_en.srt` carries the on-screen text for muted playback.
