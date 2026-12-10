# FIVE DOORS — Treatment

Impasto oil painting (palette knife) · 180 s · 1920×1080 · 24 fps · English narration, burned-in subtitles.

## 0. Brief (defaults taken)

- Topic: a young Muslim man and his daily struggle to keep the five prayers (Fajr, Dhuhr, Asr, Maghrib, Isha).
- Length ~3 min (the user asked for it; longer than the library default).
- First 5 s: a suspense hook. After that the intensity keeps building up to a peak at Maghrib (sunset), then a release at Isha.
- Narration: one male voice, first person, calm and close. No past memory or outside material was used: story, script and score are original.
- Deliverables beyond the standard: separate stems (`music`, `ambience`, `vocal`) and render per shot or scene (`build.sh --shot S07`, `--scene asr`).
- Respect: no depiction of the Prophet, no Qur'anic text on screen, no sung adhan imitated (the call is suggested by a lone, distant woodwind line). Prayer postures are shown simply and with dignity.

## 1. Three candidate structures

1. **One day, five doors.** The film follows one day from the pre-dawn alarm to the night prayer, and each prayer time is a door he walks past: sleep, work, traffic and pride each win in turn, until something at sunset turns him. It ends with the next dawn, with the hook replayed and resolved. *The struggle builds by itself, because every missed door costs more than the last.*
2. **Real-time Asr countdown.** Three minutes from the last moments of the afternoon window, with flashbacks of excuses. Tense, but one setting and one note.
3. **A life in layers.** A face painted coarse to fine as the decades pass, from a boy praying beside his father to a man who stopped. Profound, but it drifts from "daily struggle" into biography.

**Chosen: 1.** It is the only one whose shape *is* the topic (five times a day), it gives an escalating ladder of intensity for free, and its ending can echo the hook exactly: the same phone, the same dark room, but this time he is awake before it calls.

## 2. Logline and arc

> A young man who keeps sleeping, working and walking past the five daily prayers sees an old man praying on cardboard in the middle of a rushing street at sunset, and finally understands that prayer was never time taken from his day.

- **Setup (0–38 s)**: Fajr missed. The alarm is snoozed and the sun rises without him.
- **Escalation (38–98 s)**: Dhuhr is buried by work and Asr is lost at the very gate of the mosque. Each refusal is closer to the door than the last.
- **Turn (98–131 s)**: Maghrib. From a rooftop he sees the old man; a hard silence follows, and he runs.
- **Release (131–170 s)**: wudu (ablution), then Isha. The green prayer mat, the only coloured thing in a grey world, unrolls and lays colour back into the room.
- **Echo (170–180 s)**: the next dawn. The same frame as the opening, the same 4:51, but now he turns the alarm off himself.

## 3. Benchmark (grammar only)

- **Terrence Malick-style voiced interiority** (whispered first-person narration over images that don't illustrate the words but answer them). *Learn:* narration as inner voice; light as the main character. *Don't take:* any shot, music or text.
- **Classic sound-design-led thrillers' cold opens** (the black screen, a mechanical sound, breath, an insert). *Learn:* withholding; a hook built from sound and an extreme close-up. *Don't take:* anything specific.

## 4. Look and colour logic

- **The one coloured thing** (native move): the world is painted grey (`grey: 1`) while he turns away. Only the **green prayer mat** keeps full colour in every scene it appears in, plus a green-gold glint on the mosque dome in Asr and the old man's mat (cardboard warm ochre) in Maghrib.
- **Colour re-laid by the knife** (native move, the emotional peak of the release): at Isha the mat unrolls and a reveal wave re-paints the room stroke by stroke, from grey to warm lamp colour.
- **Raking light** at the sunset peak and during sujood (prostration): the light drops to a grazing angle so every ridge of paint catches it.
- Temperatures: Fajr cold blue-grey; Dhuhr harsh white noon; Asr bruised amber and rain; Maghrib burning orange against violet; Isha umber with one warm lamp; the coda in pale gold dawn, in colour.

## 5. Shot list (as built: `timeline.js` is the source of truth)

| # | Time | Framing / angle | Camera | Content | Why |
|---|---|---|---|---|---|
| S01 | 0.0–2.6 | ECU, eye level | slow push-in | An eye in the dark, lit cold blue from below; it flutters at the first buzz, then opens wide | Hook: whose eye, what is lighting it? |
| S02 | 2.6–5.0 | insert, overhead | locked, push | The phone buzzes on the floorboards, "4:51 · FAJR", buzzes quickening. A hand reaches in, hovers trembling… and slams SNOOZE (4.70) → black, digital silence | The question answered with a choice; the slam is the cut |
| S03 | 5.0–10.0 | black canvas | locked | Frame drum (5.60), then FIVE DOORS knifed in, in mat green; "one day · five prayers" | Silence, then the first sound |
| S04 | 10.0–20.0 | wide, low | slow push-in | Grey pre-dawn bedroom; the sleeper breathing under the blanket; the rolled green mat in the corner, the only colour | The world, and the one coloured thing in it |
| S05 | 20.0–26.0 | insert, overhead | slow push | The alarm again; snooze; the minutes roll 5:02 → 5:48, "FAJR · MISSED"; morning light creeps over the boards | Time passing as a choice |
| S06 | 26.0–38.0 | wide window | **locked frame, light moves** | The sun clears the rooftops and minarets; a beam crosses the floor, touches the mat, moves on | The sun does not wait |
| S07 | 38.0–44.0 | wide | **whip-pan** in, then truck | The city at noon, harsh light, a crowd crossing | Energy jump; noise |
| S08 | 44.0–56.0 | medium profile | slow pull-back | At his desk; the phone lights "DHUHR" (48.6) and he flips it face down on the beat (51.1); a colleague crosses the lens | The refusal is a gesture |
| S09 | 56.0–68.0 | wall clock | accelerating push | The hands race 12:41 → 4:50 as the blind shadows swing and the light cools | Acceleration: time eats the day |
| S10 | 68.0–80.0 | over the shoulder, in a car | handheld drift + push | Rain, wipers on the beat, brake lights; a green-gold dome ahead (colour on the road), dashboard 5:14 | Pressure and nearness |
| S11 | 80.0–92.0 | full, from behind | **push-in through the line** | He stands at the mosque gate; shoes in a rack; warm light inside. "No one… but me." He turns his head away | The closest refusal |
| S12 | 92.0–98.0 | wide | track | He walks off down the wet street, head down, his reflection under him, the gate light behind | The cost |
| S13 | 98.0–110.0 | wide | **tilt-up** from a puddle | The puddle mirrors the sunset; up to him on a rooftop ledge, the city of domes and minarets below; he looks down | A first sight |
| S14 | 110.0–124.0 | overhead | **descending push-in that un-rotates** | A rushing street from above: the crowd parts around an old man praying on cardboard (stand, bow, prostrate, sit); he and his cardboard are in colour | The signature shot: the world narrows to one man |
| S15 | 124.0–131.0 | ECU profile | push-in, raking sunset light | His face. Blink. HARD SILENCE 127.0–129.0 (one heartbeat at 128). At 129 he rises out of frame | The turn |
| S16 | 131.0–136.0 | wide | track | He runs along a dusk street | Release of motion |
| S17 | 136.0–140.0 | insert | slow push | Wudu: water over his hands, the water in colour; his hands take colour as it touches them | The first colour he touches |
| S18 | 140.0–152.0 | wide, low (= S04) | slow push | Night, his room in grey. He pushes the green mat open (142.0): **colour is re-laid by the knife** in a wave from the mat. He stands | Before/after of the same wide |
| S19 | 152.0–164.0 | wide side | locked; the light drops to **raking** at the prostration | Prayer: standing, bowing, prostration (156.8), sitting, prostration | Stillness; the breath of the film |
| S20 | 164.0–170.0 | close profile | **pull-back** | His face, eyes closed, lamp-lit | Peace |
| S21 | 170.0–180.0 | wide (= S04) → closer | push-in; the light goes out (175.4) | Next dawn, in colour: he is already sitting up, and turns the alarm off (172.6) before it rings. Black, FIVE DOORS (176.2) | Echo of the hook, resolved |

Camera moves: push-in, pull-back, whip-pan, truck/track, tilt-up, descending overhead push with rotation, locked frame with moving light, handheld drift.
Transitions: hard cuts on beats and hits; paint-over sweeps (`appear`) into S04, S06, S08, S10, S13, S18, S19, S21, each with a knife scrape; a whip of horizontal knife smears into S07.

## 6. Beat sheet (narration placement)

| t | Line |
|---|---|
| 0.5 | L01 "Five times a day, a door opens." |
| 11.0 | L02 "I know the way. I have always known the way." |
| 15.0 | L03 "But the bed is warm, and the dark is persuasive. It whispers: later." |
| 28.5 | L04 "The sun does not argue. It simply rises — without me." |
| 39.0 | L05 "At noon, the world is loud enough to drown out anything." |
| 45.0 | L06 "Deadlines. Messages. A thousand small doors, all of them open." |
| 50.5 | L07 "We are never too busy for what we love — only for what we've forgotten we need." |
| 69.0 | L08 "By afternoon, the day is a race I'm already losing." |
| 81.0 | L09 "I stand at the gate. I could walk in. Four minutes. No one is stopping me." |
| 88.5 | L10 "No one… but me." |
| 100.0 | L11 "Then, at the edge of the light, I saw him." |
| 111.0 | L12 "An old man. Cardboard for a carpet. The whole city rushing past." |
| 117.5 | L13 "He was not escaping the world. He was standing up inside it." |
| 131.5 | L14 "And I understood: prayer was never a chore stolen from my day." |
| 141.0 | L15 "It was the day itself… given back to me." |
| 153.0 | L16 "The forehead goes down, and everything heavy goes with it." |
| 158.5 | L17 "Five doors. Not to keep me in. To keep me from getting lost." |
| 171.0 | L18 "Tomorrow, it will be hard again." |
| 175.0 | L19 "But I will be awake when it calls." |

Exact start times are taken from `timeline.js` after the voice is generated; lines are nudged so none overlaps the next.

## 7. Cue map

Score shape: **a pulse that quickens through the day and stops dead at sunset**, and **"the call"**, a flute motif (A Bb A G F# G A, D Hijaz) that returns at every prayer time and is cut off sooner or later each time: far away under the title, 2 notes at Dhuhr (swallowed by the city), 3 at Asr (swallowed by the rain), 6 at Maghrib (held, unfinished), and heard whole, landing on D, only at Isha.

| Section | Time | Tempo / grid | Instruments | Key hits |
|---|---|---|---|---|
| Hook | 0–4.7 | free; buzzes accelerate (0.8 s → 0.4 s apart) | cello + bass drone on D, violin tremolo Eb, phone buzz | 4.70 snooze slam → digital silence |
| Title | 5–10 | free | frame drum + timpani, far flute (the call, 1st) | 5.60 first sound after the silence |
| Fajr | 10–38 | free | cello drone D/A, harp drops, clarinet phrase; high violins at sunrise | 26–27 sunrise swell |
| Dhuhr | 38–68 | **96 bpm** | cello pizzicato ostinato, bass pizz, frame drum (from bar 3), woodblock ticks, violin spiccato, viola pizz; the call, 2 notes | 38.0 whip; 51.125 phone flip + timpani |
| Asr | 68–90 | **112 bpm** | cello spiccato drive, violin tremolo chords, timpani, frame drum, horn from 80; the call, 3 notes | 90.0 drop: one low cello D, falling harp |
| Maghrib | 98–127 | **72 bpm** | strings and horn: D – Eb – Cm – D, rising; the call, 6 notes (110.4); frame drum roll from 118; tremolo + timpani roll | crescendo cut to **digital zero at 127.0** |
| Silence | 127–129 | — | nothing; one heartbeat at 128.0 | — |
| Rise / run | 129–136 | **120 bpm** | tutti D major hit + timpani + drum; frame drum and spiccato drive | 129.0 |
| Wudu | 136–140 | free | harp glissando, high violins | 136.0 water |
| Isha | 140–170 | 66 bpm | harp arpeggios, cello pad, clarinet phrase landing on D; bass, horn, viola at the prostration; the call, whole, resolving to D (160.4–168) | 142.0 colour wave; 156.8 prostration |
| Coda | 170–180 | free | harp alone; final D (175.0) | 175.4 light out, 176.2 title |

## 8. Sound design table

| Section | Ambience bed | Foley | Music state |
|---|---|---|---|
| Hook | room tone, very low | phone buzz (pulses), heartbeat, sheet rustle, thumb slam | drone |
| Title | none (silence) → far wind | knife scrape (title laid in) | drum hit + far flute |
| Fajr | pre-dawn room, a far dog, birds from 26 s | blanket rustle, phone buzz, snooze tap | sparse |
| Dhuhr | city: traffic, crowd murmur, tram bell | keyboard typing, notification pings, phone flip thud, clock ticks | pulse |
| Asr | rain on a car roof, wipers, traffic hum | wiper thunks, horn, footsteps on wet stone, gate creak | driving |
| Maghrib | rooftop wind, city far below, swifts | crowd footsteps (from overhead), cardboard rustle | swelling |
| Silence | none (digital zero) | one heartbeat | none |
| Run / wudu | stairwell echo, street | running footsteps, door, tap water | driving |
| Isha | night room, crickets, far city | mat unrolling (cloth), knee on mat, breath | warm |
| Coda | dawn birds | sheet rustle, phone tap | resolution, then silence |

Stems: **music** (score, ducked under the voice), **ambience** (beds + foley), **vocal** (narration). Every stem is aligned at 0 s and runs the full film length; the three summed give the mix (before mastering).

## 9. Subtitles and titles

- Title "FIVE DOORS" laid with the knife in mat green over the dark canvas (Cormorant Garamond, bold), with a crisp serif DOM line under it: "one day · five prayers".
- Subtitles: plain serif (Cormorant Garamond), white with a soft dark plate, lower third, ≤ 2 lines, held ≥ max(1.8 s, speech + 0.6 s). Exported as `subtitles_en.srt` because they are burned in.
- On-screen prayer-time labels (phone screen, "FAJR 4:51") are crisp DOM text inside the painting.

## 10. Compared with the library's own demo film

Read after this treatment was drafted. Structure (one day / five prayer times vs. one square), opening (an eye and an alarm vs. a cello), signature shot (descending overhead push onto one man vs. a crane-out over a crowd), camera path and score shape (a pulse that stops + a call cut off four times) all differ. What is shared is the style's own grammar: the grey world with one coloured thing, and a wide repeated before and after.

## 11. Per-shot / per-scene rendering

`timeline.js` lists every shot with its start and end. The page reads `?shot=S07` or `?scene=asr`, sets `window.DUR` to that span and offsets time, so `video.mjs` renders only that span; `mix.py --from/--to` cuts the matching audio from every stem. `sh build.sh --shot S07` / `--scene asr` / `--all-shots` / `--list` wraps it; each span gets its own mp4, its own stems and subtitles in `out/shots/` or `out/scenes/`.
