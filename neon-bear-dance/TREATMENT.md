# Neon Bear Dance (Neon Tubes) — treatment

No voice and no subtitles: the story is told in light, poses and sound (STYLE.md §4). Music: the user's track `aabijax1.wav` (164.85 s, ~123 BPM, beat = 0.48794 s, first downbeat 0.378 s; sections on 8-bar blocks). Length = the whole song. 1920×1080, 30 fps.

## Three candidate structures
1. **A sign wakes up.** A dark rainy street; one sign comes on by itself: a little bear. It nods, then dances, and the street answers sign by sign until the whole block is its dance floor. At the breakdown the power sags and the bear fades; on the drop it strikes back to life. At the end the street switches off and the bear waves last.
2. **Two signs answer across the road.** The bear dances, a sign opposite copies the moves late. Fun, but needs a second character and halves screen time for the bear.
3. **Countdown to the drop.** Signs count down the build. Too mechanical for a cute dancer.

**Chosen: 1.** One subject, one goal (dance and light up the street), one turn (power sag at the breakdown → *strike = life*), ending that echoes (dark street again, one sign left).

**Logline:** On a rainy night street a little neon bear switches on by itself and dances until the whole block lights up with it.

## Benchmark (grammar only)
- Night street photography in rain: wet reflections doubling signs. Learn: values, puddles, colour only from light.
- Animated neon signs that cycle a few switched frames. Learn: pose economy, switch on the beat, never tween.
- Wordless cartoon dance shorts. Learn: strong poses, gathered vs stretched. Don't take: any characters, moves sequences, designs.

## Look
- Hero: the bear, one honey‑amber phosphor tube per pose (`#ffb43a`), pink cheek dots (`#ff5fa8`). No sign uses amber or pink.
- Signs: argon blue `#3d75ff`, turquoise `#1ff2d9`, green `#46ff7a`, violet `#b05bff`, neon red `#ff2a08`. Boards: navy, oxblood, aubergine, bottle green.
- Brick facade, shutters, shopfront, wet asphalt with puddles, rain at 7 m/s.

## Shot list / beat sheet / cue map (s)
| # | t | music | framing & move | why | action |
|---|---|---|---|---|---|
| 1 | 0–2.3 | silence (hum, rain) | wide dark street, locked, slight drift | hook: dark street, something will light | only rain and a transformer hum |
| 2 | 2.3–17.9 | intro (no kick) | macro on the bear's eye → pull back to medium | the object is glass; it wakes | bear strikes on the downbeat, blinks, nods on beats |
| 3 | 17.9–37.5 | verse | locked medium, then slow push | reading the dancer | first dance moves, one pose per beat |
| 4 | 37.5–49.2 | verse 2 | whip pan along facade to dark signs and back | "over there": the rest of the street is dark | bear points at them |
| 5 | 49.2–57.0 | pre-drop | lateral truck | a route | bear hops sign to sign, each landing strikes the sign (*strike in sequence*) |
| 6 | 57.0–74.5 | DROP 1 | pull back and rise to whole street | everything at once | all signs on, chasers in 16ths, bear dances big on 8ths |
| 7 | 74.5–88.2 | bridge | crane down to puddle level | the city doubled | bear dances on the low sign, its twin in the puddle |
| 8 | 88.2–103.8 | DROP 2 | lateral truck right, with hops | journey | bear hops across, signs strike as it lands, arrows chase |
| 9 | 103.8–119.4 | bridge 2 | locked medium close | performance | close moves: waves, winks, alternate‑circuit arms |
| 10 | 119.4–135.1 | DROP 3 | wide chorus, gentle push | the street answers | signs flash on beats with the bear |
| 11 | 135.1–146.8 | build | slow push on bear | attention | signs drop out one by one (falling notes) |
| 12 | 146.8–150.7 | breakdown (no kick) | locked close | the turn | bear's tube goes pale lavender, flickers, nearly dies; crackle |
| 13 | 150.7–156.5 | FINAL DROP | macro → whip back to wide | life | *strike = life* on the downbeat, whole street on |
| 14 | 156.5–164.85 | outro/end | rise to whole street, then tilt down to puddle | closing | signs switch off one per beat, bear waves last, one sign left doubled in a still puddle, then dark |

Camera moves used: pull, push, whip pan, lateral truck, crane down, rise, tilt.

## Sound design
| section | ambience | foley | music |
|---|---|---|---|
| all | rain on asphalt, drips, 100 Hz transformer hum | — | user's track |
| strikes | | click + buzz flash per strike, relay clack for sign on/off | ducked 2 dB under big strikes |
| dance | | soft relay tick per pose switch, glass thump on landings | |
| breakdown | hum swells, crackle | failing tube crackle, ting | music as is (it drops the kick) |
| end | hum alone after the music ends | relay clacks as signs go off, final plop in puddle | ends |

## Type
Only words on signs, as tubes (Latin monoline capitals): DANCE, OPEN, LATE, NIGHT. Passed by, not read as text.

## Revision 2: inserts cut to the music's transients
`tools/onsets.py` finds the kick, snare and hi-hat hits in the track (`cuts.json`, 1,234 transients). The page turns the strong ones into hard-cut inserts, with no dissolves: macros of the bear's eye, face, hands and feet; tube electrodes and letters; transformer boxes; chasers; rain on brick; the puddle (at the low sign); match cuts from the round signs to the bear's head; abstract defocused glass with a dutch tilt; and smash cuts (one white-hot frame) on the hardest kicks in the drops. Density follows the song: sparse in the intro, verses and bridges; staccato runs of 2–5 cuts in the drops, each followed by a return to the master shot; none in the breakdown or the ending. 143 cuts in all, each starting on its transient.
